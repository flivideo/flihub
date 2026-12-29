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
/** Where a file that a copy would have written over is kept, in the project or in its held copy. */
export const HELD_OLDER = '-held-older';
/** The same for the archive copy: what Archive replaces or removes there is moved here. */
export const ARCHIVE_OLDER = '-archive-older';

// Notes FliHub leaves at the top of a project copy while a job on it is unfinished. They are never copied
// and no proof lists them.
/** In the archive copy: an Archive has started and its proof has not passed. */
export const ARCHIVING = '.flihub-archiving';
/** In this Mac's folder: an Unarchive has started and its proof has not passed. */
export const UNARCHIVING = '.flihub-unarchiving';
/** In this Mac's folder: everything was proved to be in the archive and the folder is being removed. */
export const REMOVING = '.flihub-removing';
export const MARKERS = [ARCHIVING, UNARCHIVING, REMOVING];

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
   * `file` is `stamp` without the change time, which moves when another name of the same file is removed.
   */
  entries: Map<
    string,
    { path: string; link: string | null; size: number; stamp: string; file: string }
  >;
  /** What could not be listed or looked at. Never skipped: any one of these refuses. */
  unreadable: string[];
}

/** One file or link as it is now; null for anything else. */
async function lookAt(full: string) {
  const st = await fs.lstat(full, { bigint: true });
  if (!st.isFile() && !st.isSymbolicLink()) return null;
  const link = st.isSymbolicLink() ? await fs.readlink(full) : null;
  const file = [st.dev, st.ino, st.size, st.mtimeNs, link].join(' ');
  return { link, size: Number(st.size), stamp: `${file} ${st.ctimeNs}`, file };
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
      if (isMacFile(entry.name) || (!dir && MARKERS.includes(entry.name))) continue;
      try {
        const full = path.join(root, rel);
        const seen = await lookAt(full);
        if (!seen) {
          listing.unreadable.push(rel);
          continue;
        }
        const key = rel.normalize('NFC');
        // Two names that differ only in spelling cannot be matched with the other side.
        if (listing.entries.has(key)) listing.unreadable.push(rel);
        listing.entries.set(key, { path: rel, ...seen });
      } catch {
        listing.unreadable.push(rel);
      }
    }
  };
  await walk('');
  return listing;
}

/** Whether a folder has nothing in it that a copy could overwrite. What can't be read counts as something. */
export async function hasNoFiles(dir: string): Promise<boolean> {
  const { entries, unreadable } = await listFiles(dir);
  return entries.size === 0 && unreadable.length === 0;
}

/** Nothing to copy: the folder is not there, or has no files in it. */
export async function nothingIn(dir: string): Promise<boolean> {
  const there = await fs.stat(dir).then(
    (st) => st.isDirectory(),
    () => false
  );
  return !there || (await hasNoFiles(dir));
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
  /** Files of `from` that are in `to` under another path: that path, by the file's own. */
  stands: Map<string, string>;
}

export interface ProofOptions {
  /** Files that only `to` has are fine under this folder. */
  extraUnder?: string;
  /** A file not the same at its own path in `to` may be the same under one of these folders. */
  elsewhere?: string | string[];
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

async function prove(
  from: string,
  to: string,
  extraIsFine: boolean,
  { extraUnder, elsewhere }: ProofOptions = {}
): Promise<CopyProof> {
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
    stands: new Map(),
  };
  try {
    proof.problem = await folderProblem(from, to);
    if (proof.problem) return proof;

    const [source, copy] = await Promise.all([listFiles(from), listFiles(to)]);
    proof.snapshot = { from: source, to: copy };
    const unreadable = new Set([...source.unreadable, ...copy.unreadable]);

    /** Each file to fingerprint, with the places in `to` that could stand for it. */
    const pairs: { rel: string; path: string; places: [string, string][] }[] = [];
    for (const [rel, entry] of source.entries) {
      if (entry.link === null) {
        proof.files++;
        proof.bytes += entry.size;
      }
      const found = [rel, ...[elsewhere ?? []].flat().map((dir) => path.join(dir, rel))].flatMap((key) => {
        const other = copy.entries.get(key);
        return other ? [{ key, other }] : [];
      });
      const alike = found.filter(({ other }) => other.link === entry.link);
      if (!found.length) {
        // A file that didn't arrive may be one that can't be read: say which.
        if (entry.link === null && !(await canRead(path.join(from, entry.path))))
          unreadable.add(rel);
        else proof.missing.push(rel);
      } else if (!alike.length) {
        proof.different.push(rel);
      } else if (entry.link !== null) {
        if (alike[0].key !== rel) proof.stands.set(rel, alike[0].key);
      } else {
        const places = alike.map(({ key, other }): [string, string] => [key, other.path]);
        pairs.push({ rel, path: entry.path, places });
      }
    }
    if (!extraIsFine) {
      proof.extra = [...copy.entries.keys()].filter(
        (rel) => !source.entries.has(rel) && !(extraUnder && rel.startsWith(extraUnder + path.sep))
      );
    }

    const next = pairs.values();
    await Promise.all(
      Array.from({ length: FILES_AT_A_TIME }, async () => {
        for (const file of next) {
          try {
            const wanted = await fingerprint(path.join(from, file.path));
            let same = false;
            for (const [key, there] of file.places) {
              same = (await fingerprint(path.join(to, there))) === wanted;
              if (!same) continue;
              if (key !== file.rel) proof.stands.set(file.rel, key);
              break;
            }
            if (!same) proof.different.push(file.path);
          } catch {
            unreadable.add(file.rel);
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
export const proveCopy = (from: string, to: string, options?: ProofOptions) =>
  prove(from, to, false, options);

/** Every file in `from` is in `to` with the same contents; `to` may have more. */
export const proveContained = (from: string, to: string, options?: ProofOptions) =>
  prove(from, to, true, options);

// ---------------------------------------------------------------------------
// Deleting
// ---------------------------------------------------------------------------

/** `after` says what is left: it must never claim nothing went when something did. */
export type Deletion = { ok: true } | { ok: false; reason: string; after: string };

export const NOTHING_DELETED = 'Nothing was deleted.';
const PARTLY_DELETED = 'Every file that was removed had first been checked against the other copy.';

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

/**
 * Remove a folder and everything in it. Links are removed, never followed. `check` is asked about each file
 * just before it goes, and stops the removal by throwing.
 */
export async function removeTree(
  dir: string,
  io: Remover = fs,
  check: (rel: string) => Promise<void> = async () => {},
  inside = ''
): Promise<void> {
  let note = false;
  for (const entry of await io.readdir(dir, { withFileTypes: true })) {
    // The note that says this folder is being removed goes last, so a removal cut short still says so.
    if (!inside && entry.name === REMOVING) {
      note = true;
      continue;
    }
    const rel = path.join(inside, entry.name);
    if (entry.isDirectory()) {
      await removeTree(path.join(dir, entry.name), io, check, rel);
      continue;
    }
    if (!isMacFile(entry.name) && !(!inside && MARKERS.includes(entry.name))) await check(rel);
    await removeName((file) => io.unlink(file), dir, entry.name);
  }
  if (note) {
    // Only when nothing else is left: a file that arrived meanwhile keeps the note with it.
    const left = await io.readdir(dir, { withFileTypes: true });
    if (left.every((e) => e.name === REMOVING || isMacFile(e.name))) {
      await removeName((file) => io.unlink(file), dir, REMOVING);
    }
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
    const twin = proof.stands.get(rel) ?? rel;
    if (to.entries.get(twin)?.stamp !== proof.snapshot.to.entries.get(twin)?.stamp) {
      changed.add(rel);
    }
  }
  return [...changed].sort();
}

/** The last look, just before one file goes: it and its twin are still the ones that were fingerprinted. */
async function stillProved(proof: CopyProof, rel: string): Promise<void> {
  const key = rel.normalize('NFC');
  for (const [root, side, at] of [
    [proof.from, proof.snapshot.from, key],
    [proof.to, proof.snapshot.to, proof.stands.get(key) ?? key],
  ] as const) {
    const entry = side.entries.get(at);
    const now = entry && (await lookAt(path.join(root, entry.path)).catch(() => null));
    if (!now || now.file !== entry.file) throw new Error(`${rel} changed after being checked`);
  }
}

/**
 * Put the other copy on the drive itself. A file just copied can still be only in memory, and is lost if the
 * drive is pulled out. Node's `sync` asks the drive to empty its own memory too (F_FULLFSYNC on macOS).
 */
async function flush(proof: CopyProof): Promise<void> {
  const files: string[] = [];
  const folders = new Set([path.dirname(proof.to), proof.to]);
  for (const key of proof.snapshot.from.entries.keys()) {
    const entry = proof.snapshot.to.entries.get(proof.stands.get(key) ?? key);
    if (!entry) continue;
    if (entry.link === null) files.push(path.join(proof.to, entry.path));
    for (let dir = path.dirname(entry.path); dir !== '.'; dir = path.dirname(dir)) {
      folders.add(path.join(proof.to, dir));
    }
  }
  for (const list of [files, [...folders]]) {
    const next = list.values();
    await Promise.all(
      Array.from({ length: FILES_AT_A_TIME }, async () => {
        for (const name of next) {
          const handle = await fs.open(name, 'r').catch((err: NodeJS.ErrnoException) => {
            if (err.code === 'ENOENT') return null; // Gone: `changedSince` finds it, and names it.
            throw err;
          });
          if (!handle) continue;
          try {
            await handle.sync();
          } finally {
            await handle.close();
          }
        }
      })
    );
  }
}

/** One removal at a time. Two at once could each rest on the copy the other is removing. */
let last: Promise<unknown> = Promise.resolve();
export function deleteProven(proof: CopyProof, root: string): Promise<Deletion> {
  const mine = last.then(() => removeProven(proof, root));
  last = mine;
  return mine;
}

/**
 * The only way a project copy is removed. `proof.from` goes, and only if the proof passed, it is strictly
 * inside `root` with links followed, the drive is still there, and nothing has changed since.
 */
async function removeProven(proof: CopyProof, root: string): Promise<Deletion> {
  const no = (reason: string, after = NOTHING_DELETED): Deletion => ({ ok: false, reason, after });
  try {
    if (!proof.ok) return no('the copy was not proved');
    if (!(await driveIsThere(proof.from)) || !(await driveIsThere(proof.to))) {
      return no('the drive is not there any more');
    }
    if (!(await fs.lstat(proof.from)).isDirectory()) return no('it is not a real folder');
    const [target, base] = await Promise.all([fs.realpath(proof.from), fs.realpath(root)]);
    if (!target.startsWith(base + path.sep)) return no(`it is not inside ${base}`);
    try {
      await flush(proof);
    } catch (err) {
      const why = err instanceof Error ? err.message : String(err);
      return no(`the other copy could not be written through to its drive (${why})`);
    }
    const changed = await changedSince(proof);
    if (changed.length) return no(`${some(changed)} changed after being checked`);
    try {
      await removeTree(proof.from, fs, (rel) => stillProved(proof, rel));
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

// ---------------------------------------------------------------------------
// What was there is still there
// ---------------------------------------------------------------------------

/** What each file and link under `root` holds now, to be asked about after a copy into it. */
export async function fingerprints(
  root: string
): Promise<{ held: Map<string, string>; unreadable: string[] }> {
  const { entries, unreadable } = await listFiles(root);
  const held = new Map<string, string>();
  const next = entries.values();
  await Promise.all(
    Array.from({ length: FILES_AT_A_TIME }, async () => {
      for (const entry of next) {
        try {
          held.set(entry.path, entry.link ?? (await fingerprint(path.join(root, entry.path))));
        } catch {
          unreadable.push(entry.path);
        }
      }
    })
  );
  return { held, unreadable };
}

/** The files of `before` that are no longer in `root`, at their own path or under `aside`. */
export async function notKept(
  before: Map<string, string>,
  root: string,
  aside: string
): Promise<string[]> {
  const now = await fingerprints(root);
  const byKey = new Map([...now.held].map(([file, print]) => [file.normalize('NFC'), print]));
  return [...before]
    .filter(([file, print]) =>
      [file, path.join(aside, file)].every((at) => byKey.get(at.normalize('NFC')) !== print)
    )
    .map(([file]) => file)
    .sort();
}
