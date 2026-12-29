// B064: Hold/offload utilities — move projects to/from T7 SSD holding area
import { promises as fs } from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import type { HoldVerification, HoldStatus, HoldOperationResult } from '../../../shared/types.js';
import {
  HELD_OLDER,
  MARKERS,
  deleteProven,
  driveIsThere,
  hasNoFiles,
  listFiles,
  nothingIn,
  type CopyProof,
} from './provenCopy.js';

// ---------------------------------------------------------------------------
// WU3: Rsync exclude patterns. Only the files macOS makes by itself are left behind: everything
// else, `-trash/` and `s3-staging/` included, travels and is checked (provenCopy.ts).
// ---------------------------------------------------------------------------
export const HOLD_EXCLUDES = ['.DS_Store', '._*'];

export function holdExcludeArgs(): string[] {
  // The includes come first and end in '/', so a FOLDER with such a name is still copied.
  return [
    ...HOLD_EXCLUDES.flatMap(pattern => ['--include', `${pattern}/`]),
    ...HOLD_EXCLUDES.flatMap(pattern => ['--exclude', pattern]),
    // FliHub's own notes, at the top of a copy only (provenCopy.ts).
    ...MARKERS.flatMap(name => ['--exclude', `/${name}`]),
  ];
}

// ---------------------------------------------------------------------------
// A copy never writes over a file that differs: the older one is moved to `-held-older/<stamp>/`.
// ---------------------------------------------------------------------------

/** `<name>/YYYYMMDD-HHMMSS`, in local time. */
export function olderFolder(name = HELD_OLDER, now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0');
  const day = `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}`;
  const time = `${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}`;
  return path.join(name, `${day}-${time}`);
}

/**
 * What rsync needs to keep, under `keep`, whatever in `dest` it would replace. Differences are found by
 * contents, not by size and date. Nothing extra for a destination with nothing in it.
 */
export async function keepOlderArgs(dest: string, keep: string): Promise<string[]> {
  const there = await fs.access(dest).then(() => true, () => false);
  if (!there || (await hasNoFiles(dest))) return [];
  return ['--checksum', '--backup', `--backup-dir=${keep}`];
}

// ---------------------------------------------------------------------------
// B064: Internal helper — recursive dir stats (file count + total bytes)
// Returns { fileCount: 0, totalBytes: 0 } if dir does not exist or any error.
// For sizes on the screen only: no delete may rest on it.
// ---------------------------------------------------------------------------
export async function getDirStats(
  dirPath: string,
): Promise<{ fileCount: number; totalBytes: number }> {
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true, recursive: true });
    let fileCount = 0;
    let totalBytes = 0;
    await Promise.all(
      entries.map(async (entry) => {
        if (entry.isFile()) {
          try {
            // Node 20+: parentPath; older: path fallback
            const dirent = entry as { name: string; isFile(): boolean; parentPath?: string; path?: string };
            const parent = dirent.parentPath ?? dirent.path ?? dirPath;
            const fullPath = path.join(parent, entry.name);
            const stat = await fs.stat(fullPath);
            fileCount++;
            totalBytes += stat.size;
          } catch {
            // File removed between readdir and stat — skip
          }
        }
      })
    );
    return { fileCount, totalBytes };
  } catch {
    return { fileCount: 0, totalBytes: 0 };
  }
}

// ---------------------------------------------------------------------------
// B064: Promise wrapper around child_process.spawn
// Resolves with exit code 0, rejects on non-zero or spawn error.
// Exported (storage-panel P6) — single implementation shared across routes/utils.
// ---------------------------------------------------------------------------
export function spawnAsync(cmd: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args);
    proc.on('error', (err) => reject(err));
    proc.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${cmd} exited with code ${code}`));
      }
    });
  });
}

// ---------------------------------------------------------------------------
// B064: 1. checkSsdMounted — the one drive check (provenCopy.ts). Never throws.
// ---------------------------------------------------------------------------
export const checkSsdMounted = (holdingRoot: string): Promise<boolean> => driveIsThere(holdingRoot);

/** Whether the holding drive has anything at all of a project; 'unknown' when we can't tell. */
export async function holdingHas(
  holdingRoot: string,
  projectCode: string,
): Promise<'nothing' | 'something' | 'unknown'> {
  if (!(await checkSsdMounted(holdingRoot))) return 'unknown';
  try {
    const entries = await fs.readdir(path.join(holdingRoot, projectCode));
    return entries.length > 0 ? 'something' : 'nothing';
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === 'ENOENT' ? 'nothing' : 'unknown';
  }
}

// ---------------------------------------------------------------------------
// B064: 2. verifyHoldingMatch
// Compare local and holding by file names and sizes, ignoring the macOS files. It runs each time a
// project's status is shown, so it reads no contents: NO DELETE MAY USE IT.
// match is false when both are empty, or anything could not be read. Never throws.
// ---------------------------------------------------------------------------
export async function verifyHoldingMatch(localDir: string, holdingDir: string): Promise<HoldVerification> {
  const [local, holding] = await Promise.all([listFiles(localDir), listFiles(holdingDir)]);
  // The older files kept on the drive have no twin here, and are not a mismatch.
  for (const rel of holding.entries.keys()) {
    if (rel.startsWith(HELD_OLDER + path.sep) && !local.entries.has(rel)) holding.entries.delete(rel);
  }
  const bytes = (side: typeof local) =>
    [...side.entries.values()].reduce((sum, e) => sum + e.size, 0);
  const match =
    local.unreadable.length === 0 &&
    holding.unreadable.length === 0 &&
    local.entries.size > 0 &&
    local.entries.size === holding.entries.size &&
    [...local.entries].every(([rel, e]) => holding.entries.get(rel)?.size === e.size);
  return {
    match,
    localFiles: local.entries.size,
    holdingFiles: holding.entries.size,
    localBytes: bytes(local),
    holdingBytes: bytes(holding),
  };
}

// ---------------------------------------------------------------------------
// B064: 3. getHoldStatus
// Full status check for a project: SSD mount, local/holding existence,
// and (when location === 'both') verification.
// ---------------------------------------------------------------------------
export async function getHoldStatus(
  projectCode: string,
  projectDir: string,
  holdingRoot: string,
): Promise<HoldStatus> {
  // B064: Holding path is flat inside brand folder — no range subfolder
  const holdingPath = path.join(holdingRoot, path.basename(path.normalize(projectDir)));

  // B064: Run all independent checks in parallel
  const [ssdMounted, localAccessErr, holdingAccessErr] = await Promise.all([
    checkSsdMounted(holdingRoot),
    fs.access(projectDir).then(() => null).catch((e: unknown) => e),
    fs.access(holdingPath).then(() => null).catch((e: unknown) => e),
  ]);

  const localExists = localAccessErr === null;
  const holdingExists = holdingAccessErr === null;

  // B064: Determine location state
  let location: HoldStatus['location'];
  if (localExists && holdingExists) {
    location = 'both';
  } else if (localExists) {
    location = 'local-only';
  } else if (holdingExists) {
    location = 'holding-only';
  } else {
    location = 'unknown';
  }

  const status: HoldStatus = {
    location,
    holdingPath: holdingExists ? holdingPath : undefined,
    ssdMounted,
  };

  // B064: Auto-verify when project exists in both locations
  if (location === 'both') {
    status.verification = await verifyHoldingMatch(projectDir, holdingPath);
  }

  return status;
}

export const archivedAlready = (code: string) =>
  `${code} has an archive copy on T7 PUBLISHED; Archive it again instead.`;

export const notOnThisMac = (code: string) =>
  `${code} is not on this Mac any more (archived or moved). Nothing was copied.`;

// ---------------------------------------------------------------------------
// B064: 4. holdProject
// rsync local project → T7 holding area (flat, no range folder).
// Creates the brand subfolder if it doesn't exist yet.
// ---------------------------------------------------------------------------
export async function holdProject(
  projectDir: string,
  holdingRoot: string,
): Promise<HoldOperationResult> {
  const code = path.basename(path.normalize(projectDir));
  const destDir = path.join(holdingRoot, code);

  try {
    // Nothing is made on the drive for a project that has gone while this waited its turn.
    if (await nothingIn(projectDir)) {
      const gone = notOnThisMac(code);
      return { success: false, message: gone, holdingPath: destDir, error: gone };
    }

    // B064: Create brand subfolder on T7 if it doesn't exist yet
    await fs.mkdir(holdingRoot, { recursive: true });

    const older = path.join(destDir, olderFolder());
    const keep = await keepOlderArgs(destDir, older);
    if (keep.length && (await fs.access(older).then(() => true, () => false))) {
      const already = `${older} is already there; try again in a moment. Nothing was changed.`;
      return { success: false, message: 'Hold failed', holdingPath: destDir, error: already };
    }

    // B064: rsync with array args — no shell string interpolation
    // Trailing slash on source means "copy contents into dest"
    await spawnAsync('rsync', ['-a', ...holdExcludeArgs(), ...keep, projectDir + '/', destDir + '/']);

    return {
      success: true,
      message: `Project held at ${destDir}`,
      holdingPath: destDir,
    };
  } catch (err) {
    return {
      success: false,
      message: 'Hold failed',
      holdingPath: destDir,
      error: String(err),
    };
  }
}

// ---------------------------------------------------------------------------
// B064: 5. restoreFromHolding
// rsync T7 holding → local project directory.
// Creates the local dir if project was fully deleted.
// ---------------------------------------------------------------------------
export async function restoreFromHolding(
  holdingDir: string,
  localDir: string,
): Promise<HoldOperationResult> {
  try {
    // B064: Create local dir if project was fully deleted
    await fs.mkdir(localDir, { recursive: true });

    // B064: rsync with array args — no shell string interpolation. A file already here is never overwritten.
    await spawnAsync('rsync', ['-a', ...holdExcludeArgs(), '--ignore-existing', holdingDir + '/', localDir + '/']);

    return {
      success: true,
      message: `Project restored to ${localDir}`,
      holdingPath: holdingDir,
    };
  } catch (err) {
    return {
      success: false,
      message: 'Restore failed',
      holdingPath: holdingDir,
      error: String(err),
    };
  }
}

// ---------------------------------------------------------------------------
// B064: 6 and 7. deleteLocalProject / deleteHoldingProject
// Gates on the path, then `deleteProven`, which needs the proof that the other copy has every file.
// ---------------------------------------------------------------------------
async function deleteCopy(
  proof: CopyProof,
  root: string,
  what: { gate: string; rootName: string; done: string },
): Promise<HoldOperationResult> {
  const resolved = path.resolve(proof.from);
  const resolvedRoot = path.resolve(root);
  const refuse = (message: string, error: string) => ({ success: false, message, error });

  // Gate — never the root itself (check before startsWith), and strictly inside it
  if (resolved === resolvedRoot) {
    return refuse(
      `Safety gate failed: ${what.gate} path equals ${what.rootName}`,
      `Refusing to delete the ${what.rootName} directory`,
    );
  }
  if (!resolved.startsWith(resolvedRoot + path.sep)) {
    return refuse(
      `Safety gate failed: ${what.gate} path is outside ${what.rootName}`,
      `${resolved} is not inside ${resolvedRoot}`,
    );
  }
  try {
    await fs.access(proof.from);
  } catch {
    return refuse(
      `Safety gate failed: ${what.gate} directory does not exist`,
      `${proof.from} is not accessible`,
    );
  }

  const result = await deleteProven(proof, root);
  if (!result.ok) {
    return refuse(
      `Not deleted: ${result.reason}. ${result.after}`,
      `Not deleted: ${result.reason}. ${result.after}`,
    );
  }
  return { success: true, message: `${what.done}: ${proof.from}` };
}

export const deleteLocalProject = (proof: CopyProof, projectsRoot: string) =>
  deleteCopy(proof, projectsRoot, {
    gate: 'project',
    rootName: 'projectsRoot',
    done: 'Local project deleted',
  });

export const deleteHoldingProject = (proof: CopyProof, holdingRoot: string) =>
  deleteCopy(proof, holdingRoot, {
    gate: 'holding',
    rootName: 'holdingRoot',
    done: 'Holding project deleted',
  });
