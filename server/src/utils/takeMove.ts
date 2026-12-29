/**
 * Move takes from one project to another of the same brand (one sitting → several videos), and undo it.
 *
 * These are the only copies of the recordings, so:
 *  - a file is moved by giving it its new name first (`link`, which never writes over anything) and only then
 *    dropping the old one (`unlink`), after checking both names are the same file. Never a copy, never a delete;
 *  - the whole plan is in a journal on disk (`~/.flihub/moves/`) before the first link, and each step is marked
 *    as it lands, so a killed move is found and undone;
 *  - every refusal is decided before the journal is written.
 */
import fs from 'fs-extra';
import { randomBytes } from 'crypto';
import { realpathSync, statSync } from 'fs';
import { open, rename, rmdir } from 'fs/promises';
import os from 'os';
import path from 'path';
import { allSetPaths, getProjectPaths, type ProjectPaths } from '../../../shared/paths.js';
import {
  isRecordingFile,
  nextSequenceOnDisk,
  stripRecordingExtension,
} from '../../../shared/naming.js';
import type {
  ChapterOverride,
  ProjectState,
  ChapterState,
  RecordingState,
  TranscriptionJob,
} from '../../../shared/types.js';
import { combineChapterTranscript } from './chapterCombine.js';
import { cutReferences, inEditManifest, referencedBy } from './cutGuard.js';
import { holdForMove, isMoving } from './projectLock.js';
import { readProjectState, writeProjectState } from './projectState.js';
import { artifactsOf, type Take } from './segmentOps.js';
import { isBusy } from './storageBusy.js';
import { getStorageTree } from './storageTree.js';
import { ENGINE_COPIES_DIR, engineCopiesFor } from './transcriptFiles.js';
import { recordTakeRename, takeKey } from './transcriptFollow.js';

/** How long a take must keep its size and time before it counts as finished (the incoming watcher's settle value). */
export const SETTLE_MS = 2000;

export const defaultMovesDir = () => path.join(os.homedir(), '.flihub', 'moves');

/** Where a test may step in: between the two reads, around each file, and between the two state writes. */
export type MovePoint = 'settling' | 'start' | 'linked' | 'unlinked' | 'done' | 'state';

export interface MoveDeps {
  /** The current brand's projects root. */
  root: string;
  movesDir: string;
  holdingRoot: string | null;
  publishedRoot: string | null;
  /** The other brands' roots, to tell "another brand's project" from "no such project". */
  otherRoots: string[];
  activeJob: TranscriptionJob | null;
  queue: TranscriptionJob[];
  /** Who is calling. */
  by: string;
  settleMs?: number;
  /** The drive a folder is on; replaced only by tests. */
  devOf?: (dir: string) => number;
  hook?: (point: MovePoint, step: number) => void;
}

export interface MoveInput {
  from: string;
  to: string;
  takes: string[];
  place?: { kind: 'after' } | { kind: 'into'; chapter: string };
  dryRun?: boolean;
}

export type RefusalCode =
  | 'invalid'
  | 'in-a-cut'
  | 'not-on-mac'
  | 'busy'
  | 'still-recording'
  | 'transcribing'
  | 'other-brand'
  | 'no-target'
  | 'same-project'
  | 'other-drive'
  | 'not-a-take'
  | 'state-unreadable'
  | 'clash'
  | 'stopped-move'
  | 'failed'
  | 'changed'
  | 'in-the-way'
  | 'nothing-to-undo';

export interface Refusal {
  code: RefusalCode;
  line: string;
  files: string[];
}

export interface MoveResult {
  /** Null for a dry run and for a refusal. */
  moveId: string | null;
  steps: Array<{ take: string; newName: string; companions: string[] }>;
  /** Project-relative paths of what stays in the source. */
  staysHere: string[];
  /** The chapters the target has now, for the choice of where the takes go. */
  targetChapters: string[];
  /** Titles of chapters takes are leaving that stay in the source: part of a chapter, or the target has its own. */
  titlesStay: Array<{ chapter: string; title: string }>;
  refused?: Refusal;
}

export interface UndoResult {
  moveId: string | null;
  from?: string;
  to?: string;
  takes: string[];
  /** Companion files that were gone from the target, so could not come back. */
  missing: string[];
  /** Files made in the target for a moved take since the move; they stay there. */
  leftInTarget: string[];
  /** Older chapter titles not put back, because one typed since the move is there now. */
  titlesNotRestored: MoveResult['titlesStay'];
  refused?: Refusal;
}

interface FileStep {
  src: string;
  dst: string;
  ino: number;
  size: number;
  mtimeMs: number;
  done: boolean;
  video: boolean;
}

interface StateEntry {
  from: string;
  to: string;
  entry?: RecordingState;
  /** Its place in the source's state file, so undo writes it back as it was. */
  index: number;
  /** An entry the target already had under the new name (left over from a take long gone). */
  targetBefore?: RecordingState;
}

/** What a move does to one chapter's saved fields (its title): the rule is the chapter override's. */
interface ChapterMove {
  from: string;
  to: string;
  /** The source's, which moves. Absent: only a title left over at the new number is cleared. */
  entry?: ChapterState;
  /** What the target had under the new number. */
  targetBefore?: ChapterState;
  /** The whole chapter left for a number no take had, so a title found there on undo belongs to it. */
  whole: boolean;
  /** Their places in the two state files, so undo writes them back as they were. */
  index: number;
  targetIndex: number;
}

interface OverrideMove {
  entry: ChapterOverride;
  toChapter: number;
  index: number;
}

export type MoveState = 'running' | 'done' | 'undone' | 'stopped';

export interface Journal {
  version: 1;
  moveId: string;
  at: string;
  by: string;
  from: string;
  to: string;
  fromDir: string;
  toDir: string;
  fromSet: string | null;
  toSet: string | null;
  takes: Array<{ take: string; newName: string }>;
  state: MoveState;
  steps: FileStep[];
  stateEntries: StateEntry[];
  stateApplied: boolean;
  chapters?: ChapterMove[];
  overrides: OverrideMove[];
  overridesApplied: boolean;
  createdDirs: string[];
  undoneAt?: string;
}

class Refused extends Error {
  constructor(
    readonly code: RefusalCode,
    line: string,
    readonly files: string[] = []
  ) {
    super(line);
  }
  get refusal(): Refusal {
    return { code: this.code, line: this.message, files: this.files };
  }
}

// ── Journal ──────────────────────────────────────────────────────────────────────────────────────

/** Moves this process is running now; any other journal still `running` was stopped partway. */
const inFlight = new Set<string>();

async function syncAt(file: string): Promise<void> {
  const handle = await open(file, 'r');
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}

/** Written whole or not at all, and on the disk before this answers. */
async function persist(movesDir: string, journal: Journal): Promise<void> {
  await fs.ensureDir(movesDir);
  const file = path.join(movesDir, `${journal.moveId}.json`);
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(journal, null, 2)}\n`);
  await syncAt(tmp);
  await rename(tmp, file);
  await syncAt(movesDir);
}

/** Every journal, newest first, its state as it really is now. */
async function journals(movesDir: string): Promise<Journal[]> {
  const names = await fs.readdir(movesDir).catch(() => [] as string[]);
  const out: Journal[] = [];
  for (const name of names.filter((n) => n.endsWith('.json'))) {
    try {
      const j = JSON.parse(await fs.readFile(path.join(movesDir, name), 'utf8')) as Journal;
      if (j.version !== 1 || !Array.isArray(j.steps)) continue;
      if (j.state === 'running' && !inFlight.has(j.moveId)) j.state = 'stopped';
      out.push(j);
    } catch (error) {
      console.error(`[take-move] cannot read the journal ${name}:`, error);
    }
  }
  return out.sort((a, b) => b.moveId.localeCompare(a.moveId));
}

/** At server start: write `stopped` on every move that never finished. */
export async function markStoppedMoves(movesDir: string = defaultMovesDir()): Promise<void> {
  for (const j of await journals(movesDir)) {
    if (j.state === 'stopped') await persist(movesDir, j);
  }
}

export interface MoveListing {
  moveId: string;
  at: string;
  by: string;
  from: string;
  to: string;
  state: MoveState;
  takes: Array<{ take: string; newName: string }>;
}

const real = (dir: string) => {
  try {
    return realpathSync.native(dir);
  } catch {
    return path.resolve(dir);
  }
};

const inRoot = (j: Journal, root: string) => real(path.dirname(j.fromDir)) === real(root);

/** The moves on disk, newest first; of one project when `code` is given, of one brand when `root` is. */
export async function listMoves(
  code: string | undefined,
  movesDir: string = defaultMovesDir(),
  root?: string
): Promise<MoveListing[]> {
  return (await journals(movesDir))
    .filter((j) => (!code || j.from === code || j.to === code) && (!root || inRoot(j, root)))
    .map(({ moveId, at, by, from, to, state, takes }) => ({
      moveId,
      at,
      by,
      from,
      to,
      state,
      takes,
    }));
}

// ── Guards ───────────────────────────────────────────────────────────────────────────────────────

const plainName = (name: unknown): name is string =>
  typeof name === 'string' && name !== '' && !name.startsWith('.') && !/[/\\]/.test(name);

const isDir = (dir: string) => {
  try {
    return statSync(dir).isDirectory();
  } catch {
    return false;
  }
};

/** The two project folders, or a refusal. Synchronous, so nothing can slip in before the lock is taken. */
function folders(from: unknown, to: unknown, deps: MoveDeps) {
  if (!plainName(from) || !isDir(path.join(deps.root, from)))
    throw new Refused('not-a-take', `There is no project "${String(from)}" to move takes from.`);
  if (!plainName(to) || !isDir(path.join(deps.root, to))) {
    if (plainName(to) && deps.otherRoots.some((r) => isDir(path.join(r, to))))
      throw new Refused(
        'other-brand',
        `${to} belongs to another brand; pick a project of this brand.`
      );
    throw new Refused(
      'no-target',
      `There is no project "${String(to)}" in this brand; create it first with project.create.`
    );
  }
  const [fromCode, toCode] = [from, to].map((name) =>
    path.basename(real(path.join(deps.root, name)))
  );
  if (fromCode === toCode)
    throw new Refused('same-project', 'The takes are already in that project; pick another one.');
  return {
    from: fromCode!,
    to: toCode!,
    fromDir: path.join(deps.root, fromCode!),
    toDir: path.join(deps.root, toCode!),
  };
}

const hasContent = (dir: string) =>
  fs
    .readdir(dir)
    .then((names) => names.some((n) => n !== '.DS_Store' && !n.startsWith('._')))
    .catch(() => false);

/** Refusals 2 and 3: the storage panel's own reading of the project, so there is one rule. */
async function guardProject(code: string, dir: string, deps: MoveDeps): Promise<void> {
  if (isBusy(dir))
    throw new Refused(
      'busy',
      `${code} is being copied to or from the drive; try again when it has finished.`
    );
  const tree = await getStorageTree(code, {
    projectsRoot: deps.root,
    holdingRoot: deps.holdingRoot,
    publishedRoot: deps.publishedRoot,
  });
  const why =
    tree.state !== 'active'
      ? `${code} is ${tree.state}; bring it back to this Mac first.`
      : tree.degraded
        ? `${code}: ${tree.error}`
        : tree.macCopy === 'partial'
          ? `${code} is only partly on this Mac; finish that on its storage panel first.`
          : tree.archiveCopy === 'incomplete'
            ? `${code} has an unfinished archive copy; finish archiving it first.`
            : deps.holdingRoot && (await hasContent(path.join(deps.holdingRoot, code)))
              ? `${code} has a held copy on the drive; restore it and clear the held copy first.`
              : null;
  if (why) throw new Refused('not-on-mac', why);
}

/** A state file that can't be read would be written back empty, losing every flag in the project. */
async function guardState(paths: ProjectPaths): Promise<void> {
  const shared = getProjectPaths(paths.project, paths.layout, null).stateFile;
  for (const file of new Set([paths.stateFile, shared])) {
    if (!(await fs.pathExists(file))) continue;
    try {
      const state = JSON.parse(await fs.readFile(file, 'utf8')) as ProjectState;
      if (state.version === 1 && state.recordings && typeof state.recordings === 'object') continue;
    } catch {
      // unreadable: refused below
    }
    throw new Refused(
      'state-unreadable',
      `${path.basename(paths.project)}'s .flihub-state.json cannot be read; fix it by hand first.`,
      [file]
    );
  }
}

function guardTranscribing(files: string[], deps: MoveDeps): void {
  const jobs = [...(deps.activeJob ? [deps.activeJob] : []), ...deps.queue];
  const wanted = new Set(files.map(takeKey));
  const hit = jobs
    .filter((j) => wanted.has(takeKey(j.videoPath)))
    .map((j) => path.basename(j.videoPath));
  if (hit.length)
    throw new Refused(
      'transcribing',
      `${hit.join(', ')} is being transcribed; wait for it to finish.`,
      hit
    );
}

async function guardCuts(paths: ProjectPaths, takes: string[]): Promise<void> {
  const cuts = await cutReferences(paths.project);
  const state = await readProjectState(paths.project, paths.set);
  const code = path.basename(paths.project);
  for (const take of takes) {
    const cut = referencedBy(cuts, paths.project, paths.recordings, take);
    if (cut)
      throw new Refused(
        'in-a-cut',
        `${take} is used by ${cut} in ${code}; take it out of that cut first.`,
        [take]
      );
    if (inEditManifest(state, take))
      throw new Refused(
        'in-a-cut',
        `${take} is listed in ${code}'s edit manifest (copied to an edit folder); clear it there first.`,
        [take]
      );
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function guardSettled(files: string[], deps: MoveDeps): Promise<void> {
  const read = () => Promise.all(files.map((f) => fs.stat(f)));
  const before = await read();
  deps.hook?.('settling', 0);
  await sleep(deps.settleMs ?? SETTLE_MS);
  const after = await read();
  const moving = files.filter(
    (_f, i) => before[i]!.size !== after[i]!.size || before[i]!.mtimeMs !== after[i]!.mtimeMs
  );
  if (moving.length) {
    const names = moving.map((f) => path.basename(f));
    throw new Refused(
      'still-recording',
      `${names.join(', ')} is still being written; stop recording and try again.`,
      names
    );
  }
}

/** The drive of the folder, or of the nearest folder above it that exists. */
function driveOf(dir: string, deps: MoveDeps): number {
  let at = dir;
  while (!isDir(at) && at !== path.dirname(at)) at = path.dirname(at);
  return deps.devOf ? deps.devOf(at) : statSync(at).dev;
}

// ── Planning ─────────────────────────────────────────────────────────────────────────────────────

const TAKE = /^(\d{2})-(\d+)-(.+)\.(mov|mp4)$/i;

interface Named extends Take {
  sequence: string;
}

const asTake = (filename: string): Named | null => {
  const m = TAKE.exec(filename);
  return m
    ? { filename, chapter: m[1]!, segment: Number(m[2]), sequence: m[2]!, rest: `${m[3]}.${m[4]}` }
    : null;
};

const pad = (n: number) => String(n).padStart(2, '0');
const numberOf = (t: Named) => `${t.chapter}-${t.segment}`;
const recordingsIn = async (dir: string) =>
  (await fs.readdir(dir).catch(() => [] as string[])).filter(
    (f) => isRecordingFile(f) && !f.startsWith('.')
  );

interface Plan {
  from: ProjectPaths;
  to: ProjectPaths;
  steps: MoveResult['steps'];
  files: Array<Omit<FileStep, 'done'>>;
  staysHere: string[];
  targetChapters: string[];
  stateEntries: StateEntry[];
  chapters: ChapterMove[];
  titlesStay: MoveResult['titlesStay'];
  overrides: OverrideMove[];
}

function checkInput(input: MoveInput): void {
  const { takes, place } = input;
  if (!Array.isArray(takes) || takes.length === 0 || new Set(takes).size !== takes.length)
    throw new Refused('invalid', 'takes must be one or more different recording file names.');
  if (place === undefined) return;
  if (place?.kind === 'after') return;
  if (place?.kind === 'into' && typeof place.chapter === 'string' && /^\d{2}$/.test(place.chapter))
    return;
  throw new Refused(
    'invalid',
    "place must be { kind: 'after' } or { kind: 'into', chapter: '01' }."
  );
}

/** Where each take goes: its new chapter and sequence. */
function numbering(
  takes: Named[],
  there: string[],
  place: NonNullable<MoveInput['place']>
): Array<{ take: Named; newName: string; chapter: string }> {
  const named = (take: Named, chapter: string, sequence: string) => ({
    take,
    chapter,
    newName: `${chapter}-${sequence}-${take.rest}`,
  });
  const chapters = [...new Set(takes.map((t) => t.chapter))];
  if (place.kind === 'into') {
    if (chapters.length > 1)
      throw new Refused(
        'invalid',
        'Takes go into one chapter only when they all come from one chapter; move them as new chapters instead.'
      );
    const first = Number(nextSequenceOnDisk(there, place.chapter));
    return takes.map((t, i) => named(t, place.chapter, String(first + i)));
  }
  const last = Math.max(0, ...there.map((f) => Number(/^(\d{1,2})-/.exec(f)?.[1] ?? 0)));
  if (last + chapters.length > 99)
    throw new Refused(
      'invalid',
      'The target has no free chapter numbers left (99 is the highest).'
    );
  return takes.map((t) => named(t, pad(last + 1 + chapters.indexOf(t.chapter)), t.sequence));
}

/** Names a new take would need that the target already uses, in its recordings, transcripts or trash. */
async function clashes(to: ProjectPaths, newBase: string): Promise<string[]> {
  const mine = (f: string) =>
    f.startsWith(`${newBase}.`) && /^([^.]+\.)?[^.]+$/.test(f.slice(newBase.length + 1));
  const found: string[] = [];
  for (const dir of [to.recordings, to.transcripts, to.trash]) {
    const names = await fs.readdir(dir).catch(() => [] as string[]);
    found.push(...names.filter(mine).map((f) => path.join(dir, f)));
  }
  const copies = await engineCopiesFor(to.transcripts, newBase);
  return [...found, ...copies.map((f) => path.join(to.transcripts, ENGINE_COPIES_DIR, f))];
}

async function readOverrides(file: string): Promise<ChapterOverride[]> {
  if (!(await fs.pathExists(file))) return [];
  try {
    const list = JSON.parse(await fs.readFile(file, 'utf8')) as ChapterOverride[];
    if (Array.isArray(list)) return list;
  } catch {
    // unreadable: refused below
  }
  throw new Refused(
    'state-unreadable',
    `${path.basename(path.dirname(file))}'s .chapter-overrides.json cannot be read; fix it by hand first.`,
    [file]
  );
}

async function plan(
  input: MoveInput,
  fromDir: string,
  toDir: string,
  deps: MoveDeps
): Promise<Plan> {
  const from = getProjectPaths(fromDir);
  const to = getProjectPaths(toDir);
  const stopped = (await journals(deps.movesDir)).find(
    (j) =>
      j.state === 'stopped' &&
      [j.fromDir, j.toDir].some((d) => [fromDir, toDir].some((x) => real(x) === real(d)))
  );
  if (stopped)
    throw new Refused(
      'stopped-move',
      `A move of ${stopped.from} to ${stopped.to} stopped partway. Undo it first.`,
      [stopped.moveId]
    );
  await guardProject(input.from, fromDir, deps);
  await guardProject(input.to, toDir, deps);
  await guardState(from);
  await guardState(to);

  const takes: Named[] = [];
  for (const name of input.takes) {
    const take = plainName(name) ? asTake(name) : null;
    const stat = take
      ? await fs.lstat(path.join(from.recordings, take.filename)).catch(() => null)
      : null;
    if (!take || !stat?.isFile())
      throw new Refused(
        'not-a-take',
        `${String(name)} is not a take in ${input.from}'s recordings.`,
        [String(name)]
      );
    takes.push(take);
  }
  takes.sort(
    (a, b) =>
      Number(a.chapter) - Number(b.chapter) ||
      a.segment - b.segment ||
      a.filename.localeCompare(b.filename)
  );
  const videos = takes.map((t) => path.join(from.recordings, t.filename));
  await guardCuts(
    from,
    takes.map((t) => t.filename)
  );
  guardTranscribing(videos, deps);

  const there = await recordingsIn(to.recordings);
  const numbered = numbering(takes, there, input.place ?? { kind: 'after' });

  // Takes that stay, to know what they share with a take that leaves.
  const moving = new Set(takes.map((t) => t.filename));
  const here = await recordingsIn(from.recordings);
  const staying = here.filter((f) => !moving.has(f));
  const stayingBases = new Set(staying.map(stripRecordingExtension));
  const stayingNumbers = new Set(staying.flatMap((f) => (asTake(f) ? [numberOf(asTake(f)!)] : [])));
  for (const other of allSetPaths(fromDir)) {
    if (other.recordings === from.recordings) continue;
    for (const f of await recordingsIn(other.recordings)) {
      const t = asTake(f);
      if (t) stayingNumbers.add(numberOf(t));
    }
  }

  const files = new Map<string, Omit<FileStep, 'done'>>();
  const stays = new Set<string>();
  const steps: MoveResult['steps'] = [];
  const taken: string[] = [];
  const rel = (file: string) => path.relative(fromDir, file).split(path.sep).join('/');

  for (const { take, newName, chapter } of numbered) {
    const oldBase = stripRecordingExtension(take.filename);
    const newBase = stripRecordingExtension(newName);
    const newNumber = `${chapter}-${newName.split('-')[1]}`;
    taken.push(...(await clashes(to, newBase)));
    const companions: string[] = [];
    for (const src of await artifactsOf(from, take)) {
      const dir = path.dirname(src);
      const name = path.basename(src);
      const video = src === path.join(from.recordings, take.filename);
      const image = dir === from.images;
      if (image ? stayingNumbers.has(numberOf(take)) : !video && stayingBases.has(oldBase)) {
        stays.add(rel(src));
        continue;
      }
      const dst = video
        ? path.join(to.recordings, newName)
        : image
          ? path.join(to.images, `${newNumber}-${name.slice(`${numberOf(take)}-`.length)}`)
          : path.join(
              to.transcripts,
              path.relative(from.transcripts, dir),
              newBase + name.slice(oldBase.length)
            );
      if (files.has(src)) continue;
      if (await fs.pathExists(dst)) taken.push(dst);
      const stat = await fs.lstat(src);
      if (!stat.isFile())
        throw new Refused(
          'not-a-take',
          `${rel(src)} is a link, not a file; FliHub moves only files.`,
          [rel(src)]
        );
      files.set(src, { src, dst, ino: stat.ino, size: stat.size, mtimeMs: stat.mtimeMs, video });
      if (!video) companions.push(rel(src));
    }
    steps.push({ take: take.filename, newName, companions });
  }

  // Derived from the whole chapter: they stay, and are made again where they already exist.
  for (const chapter of new Set(takes.map((t) => t.chapter))) {
    const combined = path.join(from.transcripts, `${chapter}-chapter.txt`);
    if (await fs.pathExists(combined)) stays.add(rel(combined));
    for (const f of await fs.readdir(from.chapters).catch(() => [] as string[])) {
      if (f.startsWith(`${chapter}-`)) stays.add(rel(path.join(from.chapters, f)));
    }
  }

  if (taken.length) {
    const names = [...new Set(taken)].map((f) => path.relative(toDir, f).split(path.sep).join('/'));
    throw new Refused(
      'clash',
      `${input.to} already has ${names.join(', ')}; rename or move that first. Nothing was moved.`,
      names
    );
  }

  const drive = driveOf(fromDir, deps);
  const dirs = [
    toDir,
    ...[...files.values()].flatMap((f) => [path.dirname(f.src), path.dirname(f.dst)]),
  ];
  if (dirs.some((d) => driveOf(d, deps) !== drive))
    throw new Refused(
      'other-drive',
      `${input.to} is on another drive than ${input.from}; FliHub never copies recordings, so move them on one drive.`
    );

  const state = await readProjectState(fromDir, from.set);
  const targetState = await readProjectState(toDir, to.set);
  const order = Object.keys(state.recordings);
  const stateEntries = steps.map(({ take, newName }) => ({
    from: take,
    to: newName,
    index: order.indexOf(take),
    ...(state.recordings[take] ? { entry: state.recordings[take] } : {}),
    ...(targetState.recordings[newName] ? { targetBefore: targetState.recordings[newName] } : {}),
  }));

  const chapterMoves: ChapterMove[] = [];
  const titlesStay: MoveResult['titlesStay'] = [];
  for (const chapter of new Set(numbered.map((n) => n.take.chapter))) {
    const toChapter = numbered.find((n) => n.take.chapter === chapter)!.chapter;
    const whole = !staying.some((f) => f.startsWith(`${chapter}-`));
    const fresh = !there.some((f) => f.startsWith(`${toChapter}-`));
    const mine = state.chapters?.[chapter];
    const theirs = targetState.chapters?.[toChapter];
    const entry = whole && mine && (fresh || !theirs?.title) ? mine : undefined;
    if (mine?.title && !entry) titlesStay.push({ chapter, title: mine.title });
    const targetBefore = fresh || entry ? theirs : undefined;
    if (entry || targetBefore)
      chapterMoves.push({
        from: chapter,
        to: toChapter,
        whole: whole && fresh,
        index: Object.keys(state.chapters ?? {}).indexOf(chapter),
        targetIndex: Object.keys(targetState.chapters ?? {}).indexOf(toChapter),
        ...(entry ? { entry } : {}),
        ...(targetBefore ? { targetBefore } : {}),
      });
  }

  const sourceOverrides = await readOverrides(from.chapterOverrides);
  const targetOverrides = await readOverrides(to.chapterOverrides);
  const overrides: OverrideMove[] = [];
  sourceOverrides.forEach((entry, index) => {
    const chapter = pad(entry.chapter);
    const mine = numbered.filter((n) => n.take.chapter === chapter);
    if (!mine.length || staying.some((f) => f.startsWith(`${chapter}-`))) return;
    const toChapter = Number(mine[0]!.chapter);
    if (targetOverrides.some((o) => o.chapter === toChapter && o.name === entry.name)) return;
    overrides.push({ entry, toChapter, index });
  });

  await guardSettled(videos, deps);

  return {
    from,
    to,
    steps,
    files: [...files.values()],
    staysHere: [...stays].sort(),
    targetChapters: [...new Set(there.flatMap((f) => asTake(f)?.chapter ?? []))].sort(),
    stateEntries,
    chapters: chapterMoves,
    titlesStay: titlesStay.sort((a, b) => a.chapter.localeCompare(b.chapter)),
    overrides,
  };
}

// ── Moving files and what FliHub remembers about them ─────────────────────────────────────────────

const lstat = (file: string) => fs.lstat(file).catch(() => null);

/**
 * Give the file at `a` the name `b` and drop the name `a`. `link` refuses to write over anything, and `a` is
 * dropped only while it and `b` are one file, so no bytes can be lost.
 */
async function rehome(a: string, b: string, step: number, deps: MoveDeps): Promise<void> {
  deps.hook?.('start', step);
  await fs.ensureDir(path.dirname(b));
  await fs.link(a, b);
  deps.hook?.('linked', step);
  await dropName(a, b);
  deps.hook?.('unlinked', step);
}

/** Remove the name `gone`, only while `kept` is the same file. */
async function dropName(gone: string, kept: string): Promise<void> {
  const [g, k] = [await lstat(gone), await lstat(kept)];
  if (!g || !k || g.ino !== k.ino || g.dev !== k.dev)
    throw new Error(`${path.basename(gone)} changed while it was being moved`);
  await fs.unlink(gone);
}

type Back = 'move' | 'drop-target' | 'none' | 'missing' | { code: 'changed' | 'in-the-way' };

/** What putting one step back takes, from what is on disk now. */
async function howBack(step: FileStep): Promise<Back> {
  const src = await lstat(step.src);
  const dst = await lstat(step.dst);
  if (src && dst) {
    if (src.ino === dst.ino && src.dev === dst.dev) return 'drop-target';
    // Not marked done, but the target name is our file and something else holds the source name: both are
    // on disk and neither may go, so it cannot be called put back.
    return step.done || dst.ino === step.ino ? { code: 'in-the-way' } : 'none';
  }
  if (dst) {
    if (step.video && (dst.ino !== step.ino || dst.size !== step.size)) return { code: 'changed' };
    return 'move';
  }
  if (src) {
    if (src.ino === step.ino || !step.done) return 'none';
    return { code: 'in-the-way' };
  }
  if (!step.done) return 'none';
  return step.video ? { code: 'changed' } : 'missing';
}

/** Put every step back, last first, marking each one. Throws on the first that fails. */
async function putBack(journal: Journal, deps: MoveDeps): Promise<void> {
  let n = 0;
  for (const step of [...journal.steps].reverse()) {
    const how = await howBack(step);
    if (typeof how === 'object') throw new Error(`${path.basename(step.dst)} cannot be put back`);
    if (how === 'move') await rehome(step.dst, step.src, n, deps);
    if (how === 'drop-target') await dropName(step.dst, step.src);
    step.done = false;
    await persist(deps.movesDir, journal);
    deps.hook?.('done', n++);
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

async function writeIfChanged(
  dir: string,
  set: string | null,
  before: ProjectState,
  after: ProjectState
) {
  if (
    !same(before.recordings, after.recordings) ||
    !same(before.chapters ?? {}, after.chapters ?? {})
  )
    await writeProjectState(dir, after, set);
}

async function moveState(journal: Journal, deps: MoveDeps): Promise<void> {
  const source = await readProjectState(journal.fromDir, journal.fromSet);
  const target = await readProjectState(journal.toDir, journal.toSet);
  const out = { ...source, recordings: { ...source.recordings } };
  const into = { ...target, recordings: { ...target.recordings } };
  for (const e of journal.stateEntries) {
    delete into.recordings[e.to];
    const entry = out.recordings[e.from];
    if (entry) into.recordings[e.to] = entry;
    delete out.recordings[e.from];
  }
  const outChapters = { ...source.chapters };
  const intoChapters = { ...target.chapters };
  for (const c of journal.chapters ?? []) {
    delete intoChapters[c.to];
    const entry = c.entry && outChapters[c.from];
    if (entry) intoChapters[c.to] = entry;
    if (c.entry) delete outChapters[c.from];
  }
  out.chapters = outChapters;
  into.chapters = intoChapters;
  await writeIfChanged(journal.toDir, journal.toSet, target, into);
  deps.hook?.('state', 0);
  await writeIfChanged(journal.fromDir, journal.fromSet, source, out);
  journal.stateApplied = true;
}

/**
 * `record` without the keys in `drop`, then each row with a value set at its old place. Chapter keys such as
 * "01" keep the order they were added in, so a plain assignment would leave the file differently ordered.
 */
function putRows<T>(
  record: Record<string, T> | undefined,
  rows: Array<{ key: string; at: number; value: T | undefined }>,
  drop: string[] = []
): Record<string, T> {
  const out = Object.entries(record ?? {}).filter(([key]) => !drop.includes(key));
  for (const { key, at, value } of [...rows].sort((a, b) => a.at - b.at)) {
    if (value === undefined) continue;
    const found = out.findIndex(([k]) => k === key);
    if (found >= 0) out[found] = [key, value];
    else out.splice(at < 0 ? out.length : Math.min(at, out.length), 0, [key, value]);
  }
  return Object.fromEntries(out);
}

/** The entries go back as they are now; before the move's state writes finished, as they were. */
async function restoreState(journal: Journal): Promise<MoveResult['titlesStay']> {
  const source = await readProjectState(journal.fromDir, journal.fromSet);
  const target = await readProjectState(journal.toDir, journal.toSet);
  const into = { ...target, recordings: { ...target.recordings } };
  const rows = Object.entries(source.recordings);
  for (const e of [...journal.stateEntries].sort((a, b) => a.index - b.index)) {
    const entry = journal.stateApplied ? target.recordings[e.to] : e.entry;
    delete into.recordings[e.to];
    if (e.targetBefore) into.recordings[e.to] = e.targetBefore;
    const at = rows.findIndex(([name]) => name === e.from);
    if (at >= 0) {
      if (entry) rows[at] = [e.from, entry];
    } else if (entry) {
      rows.splice(e.index < 0 ? rows.length : Math.min(e.index, rows.length), 0, [e.from, entry]);
    }
  }
  const chapterMoves = journal.chapters ?? [];
  const now = (c: ChapterMove) => (journal.stateApplied ? target.chapters?.[c.to] : undefined);
  // A title the source has now, other than the one coming back, was typed since the move: it stays.
  const notRestored: MoveResult['titlesStay'] = [];
  const coming = chapterMoves.map((c) => {
    let value = journal.stateApplied ? (c.entry || c.whole ? now(c) : undefined) : c.entry;
    const typed = source.chapters?.[c.from]?.title;
    if (value?.title && typed && typed !== value.title) {
      notRestored.push({ chapter: c.from, title: value.title });
      value = undefined;
    }
    return { key: c.from, at: c.index, value };
  });
  const outChapters = putRows(source.chapters, coming);
  const intoChapters = putRows(
    target.chapters,
    chapterMoves.map((c) => ({ key: c.to, at: c.targetIndex, value: c.targetBefore })),
    chapterMoves.map((c) => c.to)
  );
  into.chapters = intoChapters;
  await writeIfChanged(journal.fromDir, journal.fromSet, source, {
    ...source,
    recordings: Object.fromEntries(rows),
    chapters: outChapters,
  });
  await writeIfChanged(journal.toDir, journal.toSet, target, into);
  return notRestored.sort((a, b) => a.chapter.localeCompare(b.chapter));
}

const overrideFiles = (journal: Journal) => ({
  from: getProjectPaths(journal.fromDir, undefined, journal.fromSet).chapterOverrides,
  to: getProjectPaths(journal.toDir, undefined, journal.toSet).chapterOverrides,
});

async function writeOverrides(file: string, list: ChapterOverride[]): Promise<void> {
  const tmp = `${file}.tmp`;
  await fs.writeJson(tmp, list, { spaces: 2 });
  await rename(tmp, file);
}

const is = (chapter: number, name: string) => (o: ChapterOverride) =>
  o.chapter === chapter && o.name === name;

async function moveOverrides(journal: Journal): Promise<void> {
  if (!journal.overrides.length) return;
  const files = overrideFiles(journal);
  const source = await readOverrides(files.from);
  const target = await readOverrides(files.to);
  for (const { entry, toChapter } of journal.overrides) {
    if (!target.some(is(toChapter, entry.name))) target.push({ ...entry, chapter: toChapter });
  }
  await writeOverrides(
    files.to,
    target.sort((a, b) => a.chapter - b.chapter)
  );
  await writeOverrides(
    files.from,
    source.filter((o) => !journal.overrides.some((m) => is(m.entry.chapter, m.entry.name)(o)))
  );
  journal.overridesApplied = true;
}

async function restoreOverrides(journal: Journal): Promise<void> {
  if (!journal.overrides.length) return;
  const files = overrideFiles(journal);
  const source = await readOverrides(files.from);
  let target = await readOverrides(files.to);
  const inTarget = target.length;
  for (const { entry, toChapter, index } of [...journal.overrides].sort(
    (a, b) => a.index - b.index
  )) {
    const now = target.find(is(toChapter, entry.name));
    const back = journal.overridesApplied ? now && { ...now, chapter: entry.chapter } : entry;
    target = target.filter((o) => o !== now);
    if (back && !source.some(is(entry.chapter, entry.name)))
      source.splice(Math.min(index, source.length), 0, back);
  }
  if (target.length !== inTarget) await writeOverrides(files.to, target);
  await writeOverrides(files.from, source);
}

/** Combined chapter transcripts that exist are made again; a failure leaves the old text and the move standing. */
async function refreshCombined(dir: string, chapters: Iterable<string>): Promise<void> {
  for (const chapter of new Set(chapters)) {
    if (!(await fs.pathExists(path.join(dir, `${chapter}-chapter.txt`)))) continue;
    await combineChapterTranscript(dir, chapter).catch((error) =>
      console.error(`[take-move] could not refresh ${chapter}-chapter.txt:`, error)
    );
  }
}

/** After files have changed project: transcription watches follow, and combined transcripts are refreshed. */
async function settleAfter(journal: Journal, back: boolean): Promise<void> {
  const from = getProjectPaths(journal.fromDir, undefined, journal.fromSet);
  const to = getProjectPaths(journal.toDir, undefined, journal.toSet);
  for (const { take, newName } of journal.takes) {
    const a = path.join(from.recordings, take);
    const b = path.join(to.recordings, newName);
    if (back) recordTakeRename(b, a);
    else recordTakeRename(a, b);
  }
  await refreshCombined(
    from.transcripts,
    journal.takes.map((t) => t.take.slice(0, 2))
  );
  await refreshCombined(
    to.transcripts,
    journal.takes.map((t) => t.newName.slice(0, 2))
  );
}

// ── The move ─────────────────────────────────────────────────────────────────────────────────────

async function run(input: MoveInput, planned: Plan, deps: MoveDeps): Promise<string> {
  const at = new Date().toISOString();
  const moveId = `${at.replace(/[:.]/g, '-')}-${randomBytes(3).toString('hex')}-${input.from}-${input.to}`;
  const createdDirs = [...new Set(planned.files.map((f) => path.dirname(f.dst)))].filter(
    (d) => !isDir(d)
  );
  const journal: Journal = {
    version: 1,
    moveId,
    at,
    by: deps.by,
    from: input.from,
    to: input.to,
    fromDir: planned.from.project,
    toDir: planned.to.project,
    fromSet: planned.from.set,
    toSet: planned.to.set,
    takes: planned.steps.map(({ take, newName }) => ({ take, newName })),
    state: 'running',
    steps: planned.files.map((f) => ({ ...f, done: false })),
    stateEntries: planned.stateEntries,
    stateApplied: false,
    chapters: planned.chapters,
    overrides: planned.overrides,
    overridesApplied: false,
    createdDirs,
  };
  inFlight.add(moveId);
  try {
    // On disk before the first file is touched.
    await persist(deps.movesDir, journal);
    try {
      for (const [i, step] of journal.steps.entries()) {
        await rehome(step.src, step.dst, i, deps);
        step.done = true;
        await persist(deps.movesDir, journal);
        deps.hook?.('done', i);
      }
      await moveState(journal, deps);
      await moveOverrides(journal);
      journal.state = 'done';
      await persist(deps.movesDir, journal);
    } catch (error) {
      await rollBack(journal, deps, error);
    }
    await settleAfter(journal, false);
    return moveId;
  } finally {
    inFlight.delete(moveId);
  }
}

/** Put a failed move back and refuse; what cannot go back leaves the journal `stopped`, to be undone. */
async function rollBack(journal: Journal, deps: MoveDeps, cause: unknown): Promise<never> {
  const why = cause instanceof Error ? cause.message : String(cause);
  const taken = (cause as NodeJS.ErrnoException)?.code === 'EEXIST';
  console.error(`[take-move] ${journal.moveId} failed: ${why}`);
  try {
    await putBack(journal, deps);
    await restoreState(journal);
    await restoreOverrides(journal);
    await removeEmpty(journal.createdDirs);
    journal.state = 'undone';
    journal.undoneAt = new Date().toISOString();
    await persist(deps.movesDir, journal);
  } catch (error) {
    console.error(`[take-move] ${journal.moveId} could not be put back:`, error);
    journal.state = 'stopped';
    await persist(deps.movesDir, journal).catch(() => undefined);
    throw new Refused(
      'failed',
      `The move stopped partway (${why}). Undo it to put the files back.`
    );
  }
  if (taken) {
    const name = path.basename((cause as { dest?: string }).dest ?? 'a file');
    throw new Refused(
      'clash',
      `${name} arrived in ${journal.to} while the takes were moving; rename or move it first. Nothing was moved.`,
      [name]
    );
  }
  throw new Refused('failed', `Nothing was moved: ${why} (every file was put back).`);
}

/** Folders the move made, removed again only when empty (`rmdir` refuses otherwise). */
async function removeEmpty(dirs: string[]): Promise<void> {
  for (const dir of [...dirs].sort((a, b) => b.length - a.length))
    await rmdir(dir).catch(() => undefined);
}

const nothing = (refused?: Refusal): MoveResult => ({
  moveId: null,
  steps: [],
  staysHere: [],
  targetChapters: [],
  titlesStay: [],
  ...(refused ? { refused } : {}),
});

/** `take.move`: plan, guard and (unless a dry run) do it. A refusal is answered, never thrown. */
export async function moveTakes(input: MoveInput, deps: MoveDeps): Promise<MoveResult> {
  try {
    checkInput(input);
    const { fromDir, toDir, ...codes } = folders(input.from, input.to, deps);
    input = { ...input, ...codes };
    const answer = (planned: Plan, moveId: string | null): MoveResult => ({
      moveId,
      steps: planned.steps,
      staysHere: planned.staysHere,
      targetChapters: planned.targetChapters,
      titlesStay: planned.titlesStay,
    });
    const busy = new Refused(
      'busy',
      'Takes are already moving in one of these projects; wait for that to finish.'
    );
    if (input.dryRun) {
      if (isMoving(fromDir) || isMoving(toDir)) throw busy;
      return answer(await plan(input, fromDir, toDir, deps), null);
    }
    const held = holdForMove(fromDir, toDir, async () => {
      const planned = await plan(input, fromDir, toDir, deps);
      return answer(planned, await run(input, planned, deps));
    });
    if (!held) throw busy;
    return await held;
  } catch (error) {
    if (error instanceof Refused) return nothing(error.refusal);
    throw error;
  }
}

// ── Undo ─────────────────────────────────────────────────────────────────────────────────────────

async function undo(journal: Journal, deps: MoveDeps): Promise<UndoResult> {
  const from = getProjectPaths(journal.fromDir, undefined, journal.fromSet);
  const to = getProjectPaths(journal.toDir, undefined, journal.toSet);
  await guardProject(journal.from, journal.fromDir, deps);
  await guardProject(journal.to, journal.toDir, deps);
  await guardState(from);
  await guardState(to);

  // The dry run: every step must be able to go back, or none does.
  const missing: string[] = [];
  const atTarget: string[] = [];
  const problems: Array<{ code: 'changed' | 'in-the-way'; file: string; video: boolean }> = [];
  for (const step of journal.steps) {
    const how = await howBack(step);
    if (how === 'missing') missing.push(path.relative(journal.toDir, step.dst));
    if (how === 'move' && step.video) atTarget.push(path.basename(step.dst));
    if (typeof how !== 'object') continue;
    const file = path.basename(how.code === 'changed' ? step.dst : step.src);
    problems.push({ code: how.code, file, video: step.video });
  }
  if (problems.length) {
    const lines = (['changed', 'in-the-way'] as const).flatMap((code) => {
      const mine = problems.filter((p) => p.code === code);
      if (!mine.length) return [];
      const named = mine.find((p) => p.video) ?? mine[0]!;
      const more = mine.length - 1;
      const file = `${named.file}${more ? ` (and ${more} more file${more === 1 ? '' : 's'})` : ''}`;
      return code === 'changed'
        ? [`${journal.to} ${file} was renamed or replaced since the move.`]
        : [`${journal.from} has a new ${file} where the moved one was.`];
    });
    throw new Refused(
      problems[0]!.code,
      lines.join(' '),
      problems.map((p) => p.file)
    );
  }
  await guardCuts(to, atTarget);
  guardTranscribing(
    atTarget.map((f) => path.join(to.recordings, f)),
    deps
  );

  const moved = new Set(journal.steps.map((s) => s.dst));
  const takesBack = journal.takes.filter((t) => atTarget.includes(t.newName)).map((t) => t.take);
  const leftInTarget = new Set<string>();
  for (const name of atTarget) {
    const take = asTake(name);
    for (const file of take ? await artifactsOf(to, take) : []) {
      if (!moved.has(file) && path.dirname(file) !== to.images)
        leftInTarget.add(path.relative(journal.toDir, file));
    }
  }

  let titlesNotRestored: MoveResult['titlesStay'] = [];
  inFlight.add(journal.moveId);
  try {
    // `running` while files go back, so a kill here is found and Undo finishes it.
    journal.state = 'running';
    await persist(deps.movesDir, journal);
    try {
      await putBack(journal, deps);
      titlesNotRestored = await restoreState(journal);
      await restoreOverrides(journal);
      await removeEmpty(journal.createdDirs);
    } catch (error) {
      journal.state = 'stopped';
      await persist(deps.movesDir, journal);
      console.error(`[take-move] undo of ${journal.moveId} stopped:`, error);
      throw new Refused(
        'failed',
        'Undo stopped partway; run it again to finish. Nothing was deleted.'
      );
    }
    journal.state = 'undone';
    journal.undoneAt = new Date().toISOString();
    await persist(deps.movesDir, journal);
    await settleAfter(journal, true);
  } finally {
    inFlight.delete(journal.moveId);
  }
  return {
    moveId: journal.moveId,
    from: journal.from,
    to: journal.to,
    takes: takesBack,
    missing,
    leftInTarget: [...leftInTarget].sort(),
    titlesNotRestored,
  };
}

/** `take.move.undo`: the move named, or the newest that is not undone. All or nothing. */
export async function undoMove(moveId: string | undefined, deps: MoveDeps): Promise<UndoResult> {
  const empty = { moveId: null, takes: [], missing: [], leftInTarget: [], titlesNotRestored: [] };
  try {
    const all = (await journals(deps.movesDir)).filter((j) => inRoot(j, deps.root));
    const journal = moveId
      ? all.find((j) => j.moveId === moveId)
      : all.find((j) => j.state !== 'undone');
    if (!journal || journal.state === 'undone')
      throw new Refused('nothing-to-undo', 'There is no move to undo.');
    const held = holdForMove(journal.fromDir, journal.toDir, () => undo(journal, deps));
    if (!held)
      throw new Refused(
        'busy',
        'Takes are already moving in one of these projects; wait for that to finish.'
      );
    return await held;
  } catch (error) {
    if (error instanceof Refused) {
      const { code, line } = error.refusal;
      // A refusal comes before any file is touched; `failed` is the one that stopped partway.
      const said =
        code === 'failed' || code === 'nothing-to-undo' ? line : `${line} Nothing was put back.`;
      return { ...empty, refused: { ...error.refusal, line: said } };
    }
    throw error;
  }
}
