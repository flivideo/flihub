// storage-panel WU1: Storage routes — per-project Hold + Archive verbs.
//
// Endpoints:
//   GET  /api/projects/:code/storage-tree
//   POST /api/projects/:code/hold           — evacuate HEAVY subfolders to HOLDING (person only; throwaway projects only for now)
//   POST /api/projects/:code/restore-held   — bring back from HOLDING whatever isn't here
//   POST /api/projects/:code/archive        — copy whole folder to PUBLISHED, prove it, delete local
//   POST /api/projects/:code/held-archive   — the same, from a held project
//   (either way a held copy goes into the archive too, and is then removed)
//   POST /api/projects/:code/unarchive      — copy whole folder from PUBLISHED back to local; the copy stays
//
// All mutations:
//   - Re-derive state from disk before acting (never trust client-supplied state).
//   - Pass holdExcludeArgs() to every rsync call.
//   - Delete a project copy only through `deleteProven` (utils/provenCopy.ts).
//   - Never write over or remove a file in another copy: what would go is moved to -held-older/ (HOLDING)
//     or -archive-older/ (PUBLISHED).
//   - An unfinished Archive or Unarchive leaves a note that says so (utils/copyMarkers.ts).
//   - Mark the project busy while it is copied or removed (utils/storageBusy.ts).
//   - Write flat: `<brand>/<code>/` — never with range buckets.
//   - Never touch youtube-FAILS.
//   - Refuse when tree.degraded === true (P8).
//
// Response envelope (P5):
//   Mutations return { success: boolean, error?, newState? }.
//   `success` replaces the earlier `ok` field for consistency with every other
//   FliHub route. `newState` stays at the top level (not wrapped in `data`)
//   so Wave-B client code can read it alongside success/error — this matches
//   the shape used by /ssd-status (flat `{ success, ssdMounted, ... }`) rather
//   than the deeper `{ success, data }` shape used by /hold/status. Tests and
//   hooks should destructure `{ success, newState, error }`.
import { Router, Request, Response } from 'express';
import { promises as fs } from 'fs';
import path from 'path';
import { expandPath, queryString } from '../utils/pathUtils.js';
import {
  holdExcludeArgs,
  checkSsdMounted,
  holdingHas,
  archivedAlready,
  keepOlderArgs,
  olderFolder,
  spawnAsync,
} from '../utils/holdUtils.js';
import {
  ARCHIVE_OLDER,
  ARCHIVING,
  HELD_OLDER,
  NO_FILES,
  NOTHING_DELETED,
  REMOVING,
  UNARCHIVING,
  deleteProven,
  fingerprints,
  hasNoFiles,
  notKept,
  nothingIn,
  proveContained,
  proveCopy,
  removeTree,
  whyNot,
  type CopyProof,
  type ProofOptions,
} from '../utils/provenCopy.js';
import { whileBusy } from '../utils/storageBusy.js';
import { hasMarker, removeMarker, writeMarker } from '../utils/copyMarkers.js';
import {
  heavySubfoldersFor,
  getStorageTree,
} from '../utils/storageTree.js';
import {
  appendStorageActivity,
  readStorageActivity,
  defaultStorageActivityLogPath,
} from '../utils/storageActivityLog.js';
import { holdDeleteRefusal, isInside } from '../utils/holdDeleteGuard.js';
import type {
  Config,
  StorageMutationResponse,
  StorageTreeResponse,
  StorageState,
  StorageActivityAction,
  StorageActivityResponse,
} from '../../../shared/types.js';

const CANT_CHECK_HOLDING =
  "Can't check the holding drive, so nothing was archived. Plug it in and try again. Nothing was changed.";
const ARCHIVE_INCOMPLETE = 'The archive copy is incomplete; Archive again first.';
const UNARCHIVE_INCOMPLETE = "This Mac's copy is incomplete. Unarchive again to finish it.";
const halfRemoved = (code: string) =>
  `${code}'s Mac copy is half removed. Press Archive to finish first, then Unarchive.`;
const HELD_LEFTOVER = 'A held copy is still on T7 HOLDING. Archive again to finish.';
const MARKED_INCOMPLETE =
  'The archive copy on T7 is marked incomplete; Archive again to finish it.';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isValidCode(code: string): boolean {
  if (!code) return false;
  if (/[/\\]/.test(code)) return false;
  if (code.includes('..')) return false;
  return true;
}

function resolveRoots(config: Config): {
  projectsRoot: string | null;
  holdingRoot: string | null;
  publishedRoot: string | null;
} {
  const projectsRoot = config.projectsRootDirectory
    ? expandPath(config.projectsRootDirectory)
    : null;
  const holdingRoot = config.holdingPath ? expandPath(config.holdingPath) : null;
  const publishedRoot = config.publishedPath ? expandPath(config.publishedPath) : null;
  return { projectsRoot, holdingRoot, publishedRoot };
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

function okResponse(newState: StorageState): StorageMutationResponse {
  return { success: true, newState };
}

function errResponse(error: string, newState?: StorageState): StorageMutationResponse {
  return { success: false, error, ...(newState ? { newState } : {}) };
}

/** Copy what `from` has into `to`. A failure is returned, not thrown: the proof then names the files. */
async function copyInto(from: string, to: string, extra: string[] = []): Promise<unknown> {
  try {
    await fs.mkdir(to, { recursive: true });
    await spawnAsync('rsync', ['-a', ...holdExcludeArgs(), ...extra, from + '/', to + '/']);
    return null;
  } catch (err) {
    return err;
  }
}

/** Copy, then fingerprint both sides. `why` is set when anything stands in the way of deleting `from`. */
async function copyAndProve(
  from: string,
  to: string,
  fromName: string,
  toName: string,
  { args = [], contained = false, ...options }: ProofOptions & { args?: string[]; contained?: boolean } = {},
): Promise<{ proof: CopyProof; why: string }> {
  const failed = await copyInto(from, to, args);
  const proof = await (contained ? proveContained : proveCopy)(from, to, options);
  if (!proof.ok) return { proof, why: whyNot(proof, fromName, toName) };
  return { proof, why: failed ? `the copy failed (${String(failed)})` : '' };
}

/** Where the held copy kept older files, on every run so far. */
async function olderStamps(dir: string): Promise<string[]> {
  const stamps: string[] = [];
  for (const top of [HELD_OLDER, ARCHIVE_OLDER]) {
    const names = await fs.readdir(path.join(dir, top)).catch(() => []);
    stamps.push(...names.map((name) => path.join(top, name)));
  }
  return stamps;
}

/** A `-held-older` or `-archive-older` folder is never merged into. */
const alreadyThere = (verb: string, folder: string) =>
  `${verb}: ${folder} is already there; try again in a moment. Nothing was deleted.`;

// ---------------------------------------------------------------------------
// Router factory
// ---------------------------------------------------------------------------

export function createStorageRoutes(
  getConfig: () => Config,
  getLogPath: () => string = defaultStorageActivityLogPath,
  /** Why Hold may not delete from a project (`utils/holdDeleteGuard.ts`). Replaced only by tests. */
  holdRefusal: typeof holdDeleteRefusal = holdDeleteRefusal,
): Router {
  const router = Router();

  // WU5: append one entry per successful mutation. Failures here are
  // best-effort — never surface as a mutation error (the disk work is done).
  // P7: explicit try/catch in addition to the swallow inside
  // `appendStorageActivity` so a refactor of the latter can never propagate
  // a throw back into the mutation handler.
  async function logActivity(
    projectCode: string,
    action: StorageActivityAction,
    sizeBytes: number,
  ): Promise<void> {
    try {
      await appendStorageActivity(
        { projectCode, action, sizeBytes, timestamp: new Date().toISOString() },
        getLogPath(),
      );
    } catch (err) {
      console.warn('[storage] activity log failed:', err);
    }
  }

  /** A route that copies or removes a project runs with the project marked busy (utils/storageBusy.ts). */
  const whileProject = async (code: string, job: () => Promise<void>) => {
    const { projectsRoot } = resolveRoots(getConfig());
    if (!projectsRoot || !isValidCode(code)) return job();
    await whileBusy(path.join(projectsRoot, code), job);
  };

  // -------------------------------------------------------------------------
  // GET /:code/storage-tree
  // -------------------------------------------------------------------------
  router.get('/:code/storage-tree', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    if (!isValidCode(code)) {
      res.status(400).json({ success: false, error: 'Invalid project code' });
      return;
    }
    const config = getConfig();
    const { projectsRoot, holdingRoot, publishedRoot } = resolveRoots(config);
    if (!projectsRoot) {
      res.status(400).json({ success: false, error: 'projectsRootDirectory not configured' });
      return;
    }

    try {
      const tree: StorageTreeResponse = await getStorageTree(code, {
        projectsRoot,
        holdingRoot,
        publishedRoot,
      });
      res.json(tree);
    } catch (error) {
      console.error(`[storage-panel] storage-tree error for ${code}:`, error);
      res.status(500).json({ success: false, error: String(error) });
    }
  });

  // -------------------------------------------------------------------------
  // POST /:code/hold
  // Evacuate HEAVY subfolders from local to HOLDING/<brand>/<code>/.
  // Light files + folder shell stay on local.
  //
  // P3: transactional two-pass —
  //   Pass 1: rsync every heavy subfolder to HOLDING and prove it. If ANY fails,
  //           STOP and return 500 with no local deletion. HOLDING may have
  //           partial copies of subfolders already rsynced — caller is told
  //           which so they can clean up manually.
  //   Pass 2: only if every Pass-1 step verified, delete heavy subfolders
  //           from local.
  // -------------------------------------------------------------------------
  router.post('/:code/hold', async (req, res) => {
    await whileProject(queryString(req.params.code), async () => {
    const code = queryString(req.params.code);
    if (!isValidCode(code)) {
      res.status(400).json(errResponse('Invalid project code'));
      return;
    }
    const config = getConfig();
    const { projectsRoot, holdingRoot, publishedRoot } = resolveRoots(config);

    if (!projectsRoot) {
      res.status(400).json(errResponse('projectsRootDirectory not configured'));
      return;
    }
    if (!holdingRoot) {
      res.status(400).json(errResponse('holdingPath not configured'));
      return;
    }

    const localDir = path.join(projectsRoot, code);
    const holdingDir = path.join(holdingRoot, code);

    // The old Hold had a dry run. This one deletes, so a caller asking for one is refused, never obeyed.
    const { dryRun } = (req.body ?? {}) as { dryRun?: unknown };
    if (dryRun !== undefined && dryRun !== false) {
      res.status(400).json(errResponse('Hold has no dry run: nothing was changed.'));
      return;
    }

    try {
      const refusal = await holdRefusal(projectsRoot, code);
      if (refusal) {
        res.status(403).json(errResponse(refusal));
        return;
      }

      // Mount check first — if T7 is unplugged, we cannot safely derive state
      // (holding / published probes would report false negatives).
      if (!(await checkSsdMounted(holdingRoot))) {
        res.status(400).json(errResponse('Holding SSD is not mounted'));
        return;
      }

      // Re-derive state from disk
      const tree = await getStorageTree(code, {
        projectsRoot,
        holdingRoot,
        publishedRoot,
      });

      // P8: refuse when storage is degraded
      if (tree.degraded) {
        res.status(409).json(
          errResponse(
            `Project is in a degraded storage state; resolve manually before mutating. Details: ${tree.error ?? 'unknown'}`,
            tree.state,
          ),
        );
        return;
      }

      if (tree.unarchiveIncomplete) {
        res.status(409).json(errResponse(UNARCHIVE_INCOMPLETE, tree.state));
        return;
      }

      if (tree.archiveCopy || tree.macCopy) {
        res.status(409).json(errResponse(archivedAlready(code), tree.state));
        return;
      }

      if (tree.state !== 'active') {
        res.status(400).json(errResponse(`Cannot hold: project is in state '${tree.state}'`, tree.state));
        return;
      }

      // P9: refuse when there is nothing heavy to hold
      if (tree.sizes.heavyTotal === 0) {
        res.status(400).json(errResponse('No heavy content to hold', tree.state));
        return;
      }

      // Ensure destination exists
      await fs.mkdir(holdingDir, { recursive: true });

      // A held file that differs is moved here, never written over.
      const older = path.join(holdingDir, olderFolder());
      if (await pathExists(older)) {
        res.status(409).json(errResponse(alreadyThere('Not held', older), tree.state));
        return;
      }

      // P3 Pass 1: copy and prove every heavy subfolder that exists locally.
      const proofs: { sub: string; proof: CopyProof }[] = [];
      const copied: string[] = []; // for caller cleanup hint on failure

      for (const sub of await heavySubfoldersFor(localDir, holdingDir)) {
        const src = path.join(localDir, sub);
        const dest = path.join(holdingDir, sub);
        try {
          const stat = await fs.stat(src);
          if (!stat.isDirectory()) continue;
        } catch {
          // Subfolder doesn't exist on local — skip
          continue;
        }
        await fs.mkdir(dest, { recursive: true });
        // A link out of the project, or a holding copy that IS the local folder, would lose the files.
        if (!(await isInside(localDir, src)) || (await fs.realpath(src)) === (await fs.realpath(dest))) {
          res.status(409).json(
            errResponse(
              `Hold refused for '${sub}': it leads outside the project, or is the same folder as its holding copy. Local NOT modified.`,
              tree.state,
            ),
          );
          return;
        }
        copied.push(sub);
        const keep = await keepOlderArgs(dest, path.join(older, sub));
        const { proof, why } = await copyAndProve(src, dest, 'this Mac', 'the T7', { args: keep });
        // A folder with no files on either side has nothing to hold: it is left where it is.
        if (proof.problem === NO_FILES) {
          continue;
        }
        if (why) {
          res.status(500).json(
            errResponse(
              `Not held: in '${sub}', ${why}. Nothing was deleted. A partial copy is left in ${holdingDir} (${copied.join(', ')}).`,
              tree.state,
            ),
          );
          return;
        }
        proofs.push({ sub, proof });
      }

      // P3 Pass 2: ALL proofs passed — now delete from local.
      const removed: string[] = [];
      for (const { sub, proof } of proofs) {
        const result = await deleteProven(proof, localDir);
        if (!result.ok) {
          const moved = removed.length
            ? `Already moved to the T7, every file checked: ${removed.join(', ')}.`
            : result.after;
          res
            .status(500)
            .json(errResponse(`Not held: '${sub}': ${result.reason}. ${moved}`, tree.state));
          return;
        }
        removed.push(sub);
      }

      await logActivity(code, 'hold', tree.sizes.heavyTotal);
      res.json(okResponse('held'));
    } catch (error) {
      console.error(`[storage-panel] hold error for ${code}:`, error);
      res.status(500).json(errResponse(String(error)));
    }
    });
  });

  // -------------------------------------------------------------------------
  // POST /:code/restore-held
  // Bring back whatever the held copy has that isn't here. HOLDING copy stays.
  // -------------------------------------------------------------------------
  router.post('/:code/restore-held', async (req, res) => {
    await whileProject(queryString(req.params.code), async () => {
    const code = queryString(req.params.code);
    if (!isValidCode(code)) {
      res.status(400).json(errResponse('Invalid project code'));
      return;
    }
    const config = getConfig();
    const { projectsRoot, holdingRoot, publishedRoot } = resolveRoots(config);

    if (!projectsRoot) {
      res.status(400).json(errResponse('projectsRootDirectory not configured'));
      return;
    }
    if (!holdingRoot) {
      res.status(400).json(errResponse('holdingPath not configured'));
      return;
    }

    const localDir = path.join(projectsRoot, code);
    const holdingDir = path.join(holdingRoot, code);

    try {
      if (!(await checkSsdMounted(holdingRoot))) {
        res.status(400).json(errResponse('Holding SSD is not mounted'));
        return;
      }

      const tree = await getStorageTree(code, {
        projectsRoot,
        holdingRoot,
        publishedRoot,
      });

      // P8: refuse when storage is degraded
      if (tree.degraded) {
        res.status(409).json(
          errResponse(
            `Project is in a degraded storage state; resolve manually before mutating. Details: ${tree.error ?? 'unknown'}`,
            tree.state,
          ),
        );
        return;
      }

      if (tree.state !== 'held') {
        res.status(400).json(
          errResponse(`Cannot restore-held: project is in state '${tree.state}'`, tree.state),
        );
        return;
      }

      // Everything in the held copy that isn't here. A file already here is never overwritten.
      const failed = await copyInto(holdingDir, localDir, ['--ignore-existing']);
      if (failed) {
        res.status(500).json(errResponse(`Restore failed: ${String(failed)}`, tree.state));
        return;
      }

      await logActivity(code, 'restore-held', tree.sizes.heldTotal);
      res.json(okResponse('active'));
    } catch (error) {
      console.error(`[storage-panel] restore-held error for ${code}:`, error);
      res.status(500).json(errResponse(String(error)));
    }
    });
  });

  // -------------------------------------------------------------------------
  // POST /:code/archive        (an active project, with or without an archive copy already)
  // POST /:code/held-archive   (a held one)
  // Both end with one copy, in PUBLISHED. When the holding drive has a copy:
  //   1) bring back what isn't here; a held file that differs from this Mac's goes to -held-older/
  // Then always:
  //   With the folder half removed (.flihub-removing), 2 copies without --delete and 3 proves only that
//   everything here is in the archive: a file gone from the Mac by then was not removed by anyone.
//   2) mark the archive copy incomplete, then copy the whole project to PUBLISHED. What the copy would
  //      replace or remove there goes to -archive-older/<stamp>/
  //   3) prove the copy, and that every file the archive copy had before is still in it
  //   4) prove that every held file is in PUBLISHED, at its own path or under that -held-older/
  //   5) only with every proof good: note that local is being removed, take the mark off, delete local,
  //      then holding
  // With no local folder and a held copy left over, POST /:code/archive does 4 and 5 for it.
  // -------------------------------------------------------------------------

  /** An Archive that stopped while removing the held copy: prove it against the archive and remove it. */
  const removeHeldLeftover = async (
    res: Response,
    tree: StorageTreeResponse,
    holdingRoot: string,
    code: string,
    publishedDir: string,
  ) => {
    const holdingDir = path.join(holdingRoot, code);
    const held = await proveContained(holdingDir, publishedDir, {
      elsewhere: await olderStamps(publishedDir),
    });
    const gone = held.ok ? await deleteProven(held, holdingRoot) : null;
    if (!gone?.ok) {
      const why = gone ? `${gone.reason}. ${gone.after}` : `${whyNot(held, 'the held copy', 'the archive')}. ${NOTHING_DELETED}`;
      res.status(500).json(errResponse(`Held copy not removed: ${why}`, tree.state));
      return;
    }
    await logActivity(code, 'archive', tree.sizes.heldTotal);
    res.json(okResponse('archived'));
  };

  /** Only folders are left here: remove them, when there is a whole archive copy to stand behind it. */
  const removeEmptyShell = async (
    res: Response,
    tree: StorageTreeResponse,
    holdingRoot: string | null,
    code: string,
    localDir: string,
    publishedDir: string,
  ) => {
    const refuse = (why: string) =>
      void res.status(409).json(errResponse(`Not archived: ${why}. ${NOTHING_DELETED}`, tree.state));
    if (await nothingIn(publishedDir)) return refuse(`${code} has no files here and none on T7 PUBLISHED`);
    if (await hasMarker(publishedDir, ARCHIVING)) {
      return refuse(`${code} has no files here and its archive copy is incomplete`);
    }
    let held: CopyProof | null = null;
    const holdingDir = holdingRoot ? path.join(holdingRoot, code) : null;
    if (holdingDir && (await pathExists(holdingDir)) && !(await hasNoFiles(holdingDir))) {
      held = await proveContained(holdingDir, publishedDir, {
        elsewhere: await olderStamps(publishedDir),
      });
      if (!held.ok) return refuse(whyNot(held, 'the held copy', 'the archive'));
    }
    // Stops at the first file, should one arrive.
    await removeTree(localDir, fs, async (file) => {
      throw new Error(`${file} arrived in ${code}; nothing else was removed`);
    });
    if (held) {
      const gone = await deleteProven(held, holdingRoot!);
      if (!gone.ok) return refuse(`the held copy was not removed: ${gone.reason}`);
    }
    await logActivity(code, 'archive', tree.sizes.heldTotal);
    res.json(okResponse('archived'));
  };

  const archiveProject = async (verb: 'archive' | 'held-archive', req: Request, res: Response) => {
    const code = queryString(req.params.code);
    await whileProject(code, async () => {
      if (!isValidCode(code)) {
        res.status(400).json(errResponse('Invalid project code'));
        return;
      }
      const { projectsRoot, holdingRoot, publishedRoot } = resolveRoots(getConfig());
      if (!projectsRoot) {
        res.status(400).json(errResponse('projectsRootDirectory not configured'));
        return;
      }
      if (verb === 'held-archive' && !holdingRoot) {
        res.status(400).json(errResponse('holdingPath not configured'));
        return;
      }
      if (!publishedRoot) {
        res.status(400).json(errResponse('publishedPath not configured'));
        return;
      }

      const localDir = path.join(projectsRoot, code);
      const publishedDir = path.join(publishedRoot, code);

      try {
        if (verb === 'held-archive' && !(await checkSsdMounted(holdingRoot!))) {
          res.status(400).json(errResponse('Holding SSD is not mounted'));
          return;
        }
        if (!(await checkSsdMounted(publishedRoot))) {
          res.status(400).json(errResponse('Published SSD is not mounted'));
          return;
        }
        // Not while we can't tell what the holding drive has of this project.
        if (holdingRoot && (await holdingHas(holdingRoot, code)) === 'unknown') {
          res.status(409).json(errResponse(CANT_CHECK_HOLDING));
          return;
        }

        const tree = await getStorageTree(code, { projectsRoot, holdingRoot, publishedRoot });

        if (tree.unarchiveIncomplete) {
          res.status(409).json(errResponse(UNARCHIVE_INCOMPLETE, tree.state));
          return;
        }
        // P8: refuse when storage is degraded
        if (tree.degraded) {
          res.status(409).json(
            errResponse(
              `Project is in a degraded storage state; resolve manually before mutating. Details: ${tree.error ?? 'unknown'}`,
              tree.state,
            ),
          );
          return;
        }
        // Half removed by an Archive that stopped; or folders with no files in them beside an archive copy.
        const half = verb === 'archive' && tree.macCopy === 'partial';
        const empty =
          verb === 'archive' &&
          tree.state === 'active' &&
          (half || tree.archiveCopy !== undefined) &&
          (await hasNoFiles(localDir));
        if (empty) {
          await removeEmptyShell(res, tree, holdingRoot, code, localDir, publishedDir);
          return;
        }
        if (verb === 'archive' && tree.heldLeftover) {
          await removeHeldLeftover(res, tree, holdingRoot!, code, publishedDir);
          return;
        }
        if (verb === 'held-archive' && tree.state !== 'held') {
          res.status(400).json(
            errResponse(`Cannot held-archive: project is in state '${tree.state}'`, tree.state),
          );
          return;
        }
        if (verb === 'archive' && tree.state !== 'active') {
          const why =
            tree.state === 'archived'
              ? 'Already archived'
              : `Cannot archive: project is in state '${tree.state}' (restore first)`;
          res.status(400).json(errResponse(why, tree.state));
          return;
        }
        let marked = false;
        const refuse = (why: string, after = NOTHING_DELETED) => {
          const next = marked ? ` ${MARKED_INCOMPLETE}` : '';
          res.status(500).json(errResponse(`Not archived: ${why}. ${after}${next}`, tree.state));
        };

        const holdingDir = holdingRoot ? path.join(holdingRoot, code) : null;
        const hasHeld =
          holdingDir !== null && (await pathExists(holdingDir)) && !(await hasNoFiles(holdingDir));
        const older = olderFolder();
        const aside = olderFolder(ARCHIVE_OLDER);
        for (const taken of [
          path.join(publishedDir, aside),
          path.join(localDir, aside),
          ...(hasHeld ? [path.join(localDir, older)] : []),
        ]) {
          if (await pathExists(taken)) {
            res.status(409).json(errResponse(alreadyThere('Not archived', taken), tree.state));
            return;
          }
        }

        if (hasHeld && half) {
          // Only what the archive doesn't have is brought back, and never over its newer files.
          const check = await proveContained(holdingDir, publishedDir, {
            elsewhere: await olderStamps(publishedDir),
          });
          if (check.unreadable.length) {
            refuse(whyNot(check, 'the held copy', 'the archive'));
            return;
          }
          for (const file of [...check.missing, ...check.different]) {
            const own = path.join(localDir, file);
            const taken = !check.missing.includes(file) || (await pathExists(own));
            await fs.cp(path.join(holdingDir, file), taken ? path.join(localDir, older, file) : own, {
              preserveTimestamps: true,
              verbatimSymlinks: true,
              force: false,
              errorOnExist: true,
            });
          }
        } else if (hasHeld) {
          const failed = await copyInto(holdingDir, localDir, ['--ignore-existing']);
          if (failed) {
            const check = await proveContained(holdingDir, localDir);
            refuse(
              check.unreadable.length
                ? whyNot(check, 'the T7', 'this Mac')
                : `the held files could not be brought back (${String(failed)})`,
            );
            return;
          }
          // Held files that differ from this Mac's: kept beside them, so the archive has both.
          const { different, unreadable } = await proveContained(holdingDir, localDir);
          if (unreadable.length) {
            refuse(`${unreadable.slice(0, 5).join(', ')} couldn't be read`);
            return;
          }
          for (const file of different) {
            await fs.cp(path.join(holdingDir, file), path.join(localDir, older, file), {
              preserveTimestamps: true,
              verbatimSymlinks: true,
              force: false,
              errorOnExist: true,
            });
          }
        }

        // An empty folder here would move the whole archive copy aside.
        if (await nothingIn(localDir)) {
          refuse(NO_FILES);
          return;
        }

        // What the archive copy has now: all of it must still be there after.
        await fs.mkdir(publishedDir, { recursive: true });
        const before = await fingerprints(publishedDir);
        if (before.unreadable.length) {
          const which = before.unreadable.slice(0, 5).join(', ');
          res
            .status(409)
            .json(errResponse(`Not archived: ${which} couldn't be read on the T7. ${NOTHING_DELETED}`, tree.state));
          return;
        }

        // Half removed: what is missing here was removed by the last Archive, not by anyone's edit.
        if (!half) {
          await writeMarker(publishedDir, ARCHIVING);
          marked = true;
        }
        const published = await copyAndProve(localDir, publishedDir, 'this Mac', 'the T7', {
          args: [
            '--checksum',
            // -after: with --delete and --backup, rsync 3.4 can fail making one -archive-older folder twice.
            ...(half ? [] : ['--delete-after']),
            '--backup',
            `--backup-dir=${path.join(publishedDir, aside)}`,
            // Older files already moved aside are never "removed" by a later copy.
            `--filter=P /${ARCHIVE_OLDER}/`,
          ],
          extraUnder: ARCHIVE_OLDER,
          contained: half,
        });
        if (published.why) {
          refuse(published.why);
          return;
        }
        const gone = await notKept(before.held, publishedDir, aside);
        if (gone.length) {
          refuse(`the archive copy no longer has ${gone.slice(0, 5).join(', ')}`);
          return;
        }
        let held: CopyProof | null = null;
        if (hasHeld) {
          held = await proveContained(holdingDir, publishedDir, {
            elsewhere: half ? await olderStamps(publishedDir) : older,
          });
          if (!held.ok) {
            refuse(whyNot(held, 'the held copy', 'the archive'));
            return;
          }
        }

        // In this order, so one of the two notes is there until the folder is gone.
        await writeMarker(localDir, REMOVING);
        await removeMarker(publishedDir, ARCHIVING);
        marked = false;
        const local = await deleteProven(published.proof, projectsRoot);
        if (!local.ok) {
          // Nothing went, so the folder is whole and must not say otherwise.
          if (!half && local.after === NOTHING_DELETED) await removeMarker(localDir, REMOVING);
          refuse(local.reason, local.after);
          return;
        }
        if (held) {
          const removed = await deleteProven(held, holdingRoot!);
          if (!removed.ok) {
            res.status(500).json(
              errResponse(
                `Archived, and the local folder deleted, but the held copy was not removed: ${removed.reason}. ${removed.after} It is at ${holdingDir}.`,
              ),
            );
            return;
          }
        }

        await logActivity(code, verb, tree.sizes.heldTotal + tree.sizes.localTotal);
        res.json(okResponse('archived'));
      } catch (error) {
        console.error(`[storage-panel] ${verb} error for ${code}:`, error);
        res.status(500).json(errResponse(String(error)));
      }
    });
  };

  router.post('/:code/archive', (req, res) => archiveProject('archive', req, res));
  router.post('/:code/held-archive', (req, res) => archiveProject('held-archive', req, res));

  // -------------------------------------------------------------------------
  // POST /:code/unarchive
  // Copy whole PUBLISHED folder → local. T7 copy stays.
  //
  // P2: refuse when local dir already exists (even empty shell).
  // -------------------------------------------------------------------------
  router.post('/:code/unarchive', async (req, res) => {
    await whileProject(queryString(req.params.code), async () => {
    const code = queryString(req.params.code);
    if (!isValidCode(code)) {
      res.status(400).json(errResponse('Invalid project code'));
      return;
    }
    const config = getConfig();
    const { projectsRoot, holdingRoot, publishedRoot } = resolveRoots(config);

    if (!projectsRoot) {
      res.status(400).json(errResponse('projectsRootDirectory not configured'));
      return;
    }
    if (!publishedRoot) {
      res.status(400).json(errResponse('publishedPath not configured'));
      return;
    }

    const localDir = path.join(projectsRoot, code);
    const publishedDir = path.join(publishedRoot, code);

    try {
      if (!(await checkSsdMounted(publishedRoot))) {
        res.status(400).json(errResponse('Published SSD is not mounted'));
        return;
      }

      const tree = await getStorageTree(code, {
        projectsRoot,
        holdingRoot,
        publishedRoot,
      });

      // P8: refuse when storage is degraded
      if (tree.degraded) {
        res.status(409).json(
          errResponse(
            `Project is in a degraded storage state; resolve manually before mutating. Details: ${tree.error ?? 'unknown'}`,
            tree.state,
          ),
        );
        return;
      }

      // A folder with the note in it is an Unarchive that stopped: go on with it.
      const resume = tree.unarchiveIncomplete === true;
      if (tree.macCopy) {
        res.status(409).json(errResponse(halfRemoved(code), tree.state));
        return;
      }
      if (tree.archiveCopy === 'incomplete') {
        res.status(409).json(errResponse(ARCHIVE_INCOMPLETE, tree.state));
        return;
      }
      if (tree.heldLeftover) {
        res.status(409).json(errResponse(HELD_LEFTOVER, tree.state));
        return;
      }
      // P2: refuse when local dir already exists at all.
      if (!resume && tree.archiveCopy && (await pathExists(localDir))) {
        res.status(409).json(
          errResponse(
            'Local folder already exists; resolve manually before unarchiving',
            tree.state,
          ),
        );
        return;
      }
      if (tree.state !== 'archived') {
        res.status(400).json(
          errResponse(`Cannot unarchive: project is in state '${tree.state}'`, tree.state),
        );
        return;
      }

      if (!resume) {
        // The folder appears under its own name with the note already in it, or not at all.
        const starting = path.join(projectsRoot, `.flihub-unarchive-${code}`);
        await fs.mkdir(starting, { recursive: true });
        await writeMarker(starting, UNARCHIVING);
        await fs.rename(starting, localDir);
      }

      const failed = await copyInto(publishedDir, localDir, [
        '--checksum',
        '--backup',
        `--backup-dir=${path.join(localDir, olderFolder(ARCHIVE_OLDER))}`,
      ]);
      // Everything in the archive copy must be here. This Mac may have more: it is incomplete only by what is missing.
      const proof = await proveContained(publishedDir, localDir);
      if (failed || !proof.ok) {
        const why = proof.ok ? `the copy failed (${String(failed)})` : whyNot(proof, 'the T7', 'this Mac');
        res
          .status(500)
          .json(errResponse(`Not unarchived: ${why}. ${UNARCHIVE_INCOMPLETE}`, tree.state));
        return;
      }
      await removeMarker(localDir, UNARCHIVING);

      await logActivity(code, 'unarchive', tree.sizes.archivedTotal);
      res.json(okResponse('active'));
    } catch (error) {
      console.error(`[storage-panel] unarchive error for ${code}:`, error);
      res.status(500).json(errResponse(String(error)));
    }
    });
  });

  // -------------------------------------------------------------------------
  // GET /:code/storage-activity?limit=10 — WU5: recent activity for project.
  // Returns most-recent-first. Tolerant of missing log file (returns []).
  // -------------------------------------------------------------------------
  router.get('/:code/storage-activity', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    if (!isValidCode(code)) {
      res.status(400).json({ success: false, error: 'Invalid project code', entries: [] } satisfies StorageActivityResponse);
      return;
    }
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 100) : 10;
    try {
      const entries = await readStorageActivity({
        projectCode: code,
        limit,
        logPath: getLogPath(),
      });
      res.json({ success: true, entries } satisfies StorageActivityResponse);
    } catch (error) {
      console.error(`[storage-panel] storage-activity error for ${code}:`, error);
      res.status(500).json({ success: false, error: String(error), entries: [] } satisfies StorageActivityResponse);
    }
  });

  return router;
}
