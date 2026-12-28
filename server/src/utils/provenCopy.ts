// A project copy is removed only when every file in it is proved to be in the other copy: the same
// SHA-256 fingerprint, read from both sides in the same run. `deleteProven` is the only function that
// removes a project copy, and it takes the proof itself.
import { createHash } from 'crypto';
import { createReadStream, promises as fs } from 'fs';
import path from 'path';
import { pipeline } from 'stream/promises';

/** What macOS makes by itself. Files only: a folder with such a name is copied and checked. */
export const isMacFile = (name: string) => name === '.DS_Store' || name.startsWith('._');

const FILES_AT_A_TIME = 4;
export const NO_FILES = 'there are no files in it';

// ---------------------------------------------------------------------------
// Is the drive there?
// ---------------------------------------------------------------------------

/**
 * A drive under /Volumes is there only as a real folder on its own device: an empty folder left behind
 * with the drive's name is not a drive. Elsewhere, the folder two levels up must exist. Never throws.
 * `volumes` and `look` are replaced only by tests.
 */
export async function driveIsThere(
  root: string,
  volumes = '/Volumes',
  look: Pick<typeof fs, 'lstat' | 'stat'> = fs
): Promise<boolean> {
  try {
    const inside = path.relative(volumes, path.resolve(root));
    const name = inside.split(path.sep)[0];
    if (!name || name === '..' || path.isAbsolute(inside)) {
      await fs.access(path.dirname(path.dirname(root)));
      return true;
    }
    const [drive, parent] = await Promise.all([
      look.lstat(path.join(volumes, name)),
      look.stat(volumes),
    ]);
    return drive.isDirectory() && drive.dev !== parent.dev;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Listing
// ---------------------------------------------------------------------------

export interface Listing {
  /**
   * Every file and link by relative path: what it is, its size and its change times. The key is the path
   * in one Unicode spelling (NFC), because exFAT hands names back decomposed; `path` is as it was read.
   */
  entries: Map<string, { path: string; link: string | null; size: number; stamp: string }>;
  /** What could not be listed or looked at. Never skipped: any one of these refuses. */
  unreadable: string[];
}

export async function listFiles(root: string): Promise<Listing> {
  const listing: Listing = { entries: new Map(), unreadable: [] };
  const walk = async (dir: string): Promise<void> => {
    let entries: import('fs').Dirent[];
    try {
      entries = await fs.readdir(path.join(root, dir), { withFileTypes: true });
    } catch {
      listing.unreadable.push(dir || '.');
      return;
    }
    for (const entry of entries) {
      const rel = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(rel);
        continue;
      }
      if (isMacFile(entry.name)) continue;
      try {
        const full = path.join(root, rel);
        const st = await fs.lstat(full, { bigint: true });
        if (!st.isFile() && !st.isSymbolicLink()) {
          listing.unreadable.push(rel);
          continue;
        }
        const link = st.isSymbolicLink() ? await fs.readlink(full) : null;
        const key = rel.normalize('NFC');
        // Two names that differ only in spelling cannot be matched with the other side.
        if (listing.entries.has(key)) listing.unreadable.push(rel);
        listing.entries.set(key, {
          path: rel,
          link,
          size: Number(st.size),
          stamp: [st.dev, st.ino, st.size, st.mtimeNs, st.ctimeNs, link].join(' '),
        });
      } catch {
        listing.unreadable.push(rel);
      }
    }
  };
  await walk('');
  return listing;
}

// ---------------------------------------------------------------------------
// Proving
// ---------------------------------------------------------------------------

export interface CopyProof {
  ok: boolean;
  from: string;
  to: string;
  files: number;
  bytes: number;
  missing: string[];
  extra: string[];
  different: string[];
  unreadable: string[];
  /** A reason that is not about one file. */
  problem?: string;
  /** Both sides as they were when fingerprinted. */
  snapshot: { from: Listing; to: Listing };
}

async function fingerprint(file: string): Promise<string> {
  const hash = createHash('sha256');
  await pipeline(createReadStream(file), hash);
  return hash.digest('hex');
}

const canRead = (file: string) =>
  fs.open(file, 'r').then(
    (handle) => handle.close().then(() => true),
    () => false
  );

const sameFolder = (a: { dev: number; ino: number }, b: { dev: number; ino: number }) =>
  a.dev === b.dev && a.ino === b.ino;

/** Whether `inner` is `outer`, or sits inside it, with links followed. */
async function isWithin(inner: string, outer: string): Promise<boolean> {
  const target = await fs.stat(outer);
  for (let dir = await fs.realpath(inner); ; dir = path.dirname(dir)) {
    if (sameFolder(await fs.stat(dir), target)) return true;
    if (dir === path.dirname(dir)) return false;
  }
}

async function folderProblem(from: string, to: string): Promise<string | undefined> {
  for (const [dir, what] of [
    [from, 'the folder to remove'],
    [to, 'the copy'],
  ]) {
    try {
      if (!(await fs.lstat(dir)).isDirectory()) return `${what} is not a real folder`;
    } catch {
      return `${what} is not there`;
    }
  }
  if ((await isWithin(to, from)) || (await isWithin(from, to))) {
    return 'the two copies are the same folder, or one is inside the other';
  }
  return undefined;
}

async function prove(from: string, to: string, extraIsFine: boolean): Promise<CopyProof> {
  const empty = (): Listing => ({ entries: new Map(), unreadable: [] });
  const proof: CopyProof = {
    ok: false,
    from,
    to,
    files: 0,
    bytes: 0,
    missing: [],
    extra: [],
    different: [],
    unreadable: [],
    snapshot: { from: empty(), to: empty() },
  };
  try {
    proof.problem = await folderProblem(from, to);
    if (proof.problem) return proof;

    const [source, copy] = await Promise.all([listFiles(from), listFiles(to)]);
    proof.snapshot = { from: source, to: copy };
    const unreadable = new Set([...source.unreadable, ...copy.unreadable]);

    const pairs: [string, string][] = [];
    for (const [rel, entry] of source.entries) {
      if (entry.link === null) {
        proof.files++;
        proof.bytes += entry.size;
      }
      const other = copy.entries.get(rel);
      if (!other) {
        // A file that didn't arrive may be one that can't be read: say which.
        if (entry.link === null && !(await canRead(path.join(from, entry.path))))
          unreadable.add(rel);
        else proof.missing.push(rel);
      } else if (entry.link !== null || other.link !== null) {
        if (entry.link !== other.link) proof.different.push(rel);
      } else pairs.push([entry.path, other.path]);
    }
    if (!extraIsFine) {
      proof.extra = [...copy.entries.keys()].filter((rel) => !source.entries.has(rel));
    }

    const next = pairs.values();
    await Promise.all(
      Array.from({ length: FILES_AT_A_TIME }, async () => {
        for (const [rel, there] of next) {
          try {
            const a = await fingerprint(path.join(from, rel));
            const b = await fingerprint(path.join(to, there));
            if (a !== b) proof.different.push(rel);
          } catch {
            unreadable.add(rel);
          }
        }
      })
    );

    proof.unreadable = [...unreadable];
    proof.different.sort();
    const lists = [proof.missing, proof.extra, proof.different, proof.unreadable];
    if (lists.every((list) => list.length === 0) && proof.files === 0) {
      proof.problem = NO_FILES;
    }
    proof.ok = !proof.problem && lists.every((list) => list.length === 0);
  } catch (err) {
    proof.problem = `it could not be checked (${err instanceof Error ? err.message : String(err)})`;
  }
  return proof;
}

/** `from` and `to` hold the same files, each with the same contents. */
export const proveCopy = (from: string, to: string) => prove(from, to, false);

/** Every file in `from` is in `to` with the same contents; `to` may have more. */
export const proveContained = (from: string, to: string) => prove(from, to, true);

// ---------------------------------------------------------------------------
// Deleting
// ---------------------------------------------------------------------------

/** `after` says what is left: it must never claim nothing went when something did. */
export type Deletion = { ok: true } | { ok: false; reason: string; after: string };

export const NOTHING_DELETED = 'Nothing was deleted.';
const PARTLY_DELETED = 'Every file had first been checked against the other copy.';

type Remover = Pick<typeof fs, 'readdir' | 'unlink' | 'rmdir'>;

/**
 * Remove `dir`/`name`. On exFAT, macOS lists a name decomposed but removes it only by the spelling it
 * was made with, so the other spelling is tried. Already gone is fine: macOS takes a `._` file away with
 * its partner, and `rmdir` still refuses a folder that has anything left in it.
 */
async function removeName(remove: (file: string) => Promise<unknown>, dir: string, name: string) {
  for (const spelling of new Set([name, name.normalize('NFC'), name.normalize('NFD')])) {
    try {
      await remove(path.join(dir, spelling));
      return;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    }
  }
}

/** Remove a folder and everything in it. Links are removed, never followed. */
export async function removeTree(dir: string, io: Remover = fs): Promise<void> {
  for (const entry of await io.readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) await removeTree(path.join(dir, entry.name), io);
    else await removeName((file) => io.unlink(file), dir, entry.name);
  }
  await removeName((folder) => io.rmdir(folder), path.dirname(dir), path.basename(dir));
}

/** What has changed since the fingerprint: all of `from`, and every file of `to` that stands for one of them. */
async function changedSince(proof: CopyProof): Promise<string[]> {
  const [from, to] = await Promise.all([listFiles(proof.from), listFiles(proof.to)]);
  const changed = new Set([...from.unreadable, ...to.unreadable]);
  for (const rel of new Set([...proof.snapshot.from.entries.keys(), ...from.entries.keys()])) {
    if (from.entries.get(rel)?.stamp !== proof.snapshot.from.entries.get(rel)?.stamp) {
      changed.add(rel);
    }
    if (to.entries.get(rel)?.stamp !== proof.snapshot.to.entries.get(rel)?.stamp) {
      changed.add(rel);
    }
  }
  return [...changed].sort();
}

/**
 * The only way a project copy is removed. `proof.from` goes, and only if the proof passed, it is strictly
 * inside `root` with links followed, the drive is still there, and nothing has changed since.
 */
export async function deleteProven(proof: CopyProof, root: string): Promise<Deletion> {
  const no = (reason: string, after = NOTHING_DELETED): Deletion => ({ ok: false, reason, after });
  try {
    if (!proof.ok) return no('the copy was not proved');
    if (!(await driveIsThere(proof.from)) || !(await driveIsThere(proof.to))) {
      return no('the drive is not there any more');
    }
    if (!(await fs.lstat(proof.from)).isDirectory()) return no('it is not a real folder');
    const [target, base] = await Promise.all([fs.realpath(proof.from), fs.realpath(root)]);
    if (!target.startsWith(base + path.sep)) return no(`it is not inside ${base}`);
    const changed = await changedSince(proof);
    if (changed.length) return no(`${some(changed)} changed after being checked`);
    try {
      await removeTree(proof.from);
    } catch (err) {
      const why = err instanceof Error ? err.message : String(err);
      return no(`it was only partly removed (${why})`, PARTLY_DELETED);
    }
    return { ok: true };
  } catch (err) {
    return no(err instanceof Error ? err.message : String(err));
  }
}

// ---------------------------------------------------------------------------
// Saying what happened
// ---------------------------------------------------------------------------

/** Up to five names. */
function some(names: string[]): string {
  return names.slice(0, 5).join(', ') + (names.length > 5 ? ', ...' : '');
}

/** Why a proof failed, in one line. `from` and `to` are what to call the two sides. */
export function whyNot(proof: CopyProof, from: string, to: string): string {
  const say = (list: string[], one: string, many: string) =>
    list.length
      ? `${list.length} ${list.length === 1 ? `file ${one}` : `files ${many}`} (${some(list)})`
      : '';
  return [
    proof.problem ?? '',
    say(proof.unreadable, "or folder couldn't be read", "or folders couldn't be read"),
    say(proof.different, `on ${to} differs from ${from}`, `on ${to} differ from ${from}`),
    say(proof.missing, `is not on ${to}`, `are not on ${to}`),
    say(proof.extra, `on ${to} is not on ${from}`, `on ${to} are not on ${from}`),
  ]
    .filter(Boolean)
    .join('; ');
}
