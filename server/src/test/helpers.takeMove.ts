// Two made-up projects in one temp root, and a byte-for-byte listing of them. Used by the take-move tests,
// their kill child and the attack script.
import { createHash } from 'node:crypto';
import fs from 'fs-extra';
import os from 'node:os';
import path from 'node:path';
import type { MoveDeps } from '../utils/takeMove.js';

export interface World {
  dir: string;
  root: string;
  movesDir: string;
  p1: string;
  p2: string;
}

export const rec = (project: string) => path.join(project, 'hub', 'recordings');
export const trs = (project: string) => path.join(project, 'hub', 'transcripts');

export function put(file: string, text: string): void {
  fs.ensureDirSync(path.dirname(file));
  fs.writeFileSync(file, text);
}

/** A take with its words: video, three transcripts and one engine copy. */
export function take(project: string, base: string, ext = 'mov'): void {
  put(path.join(rec(project), `${base}.${ext}`), `video ${base} ${'x'.repeat(base.length * 7)}`);
  for (const t of ['txt', 'srt', 'json']) put(path.join(trs(project), `${base}.${t}`), `${base} ${t}`);
  put(path.join(trs(project), 'engines', `${base}.groq.txt`), `${base} groq`);
}

export function makeWorld(): World {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'take-move-'));
  const root = path.join(dir, 'v-made-up');
  const p1 = path.join(root, 'p01-source');
  const p2 = path.join(root, 'p02-target');
  fs.ensureDirSync(rec(p1));
  fs.ensureDirSync(rec(p2));
  return { dir, root, movesDir: path.join(dir, 'home', '.flihub', 'moves'), p1, p2 };
}

export function deps(w: World, extra: Partial<MoveDeps> = {}): MoveDeps {
  return {
    root: w.root,
    movesDir: w.movesDir,
    holdingRoot: path.join(w.dir, 'drive', 'holding'),
    publishedRoot: path.join(w.dir, 'drive', 'published'),
    otherRoots: [],
    activeJob: null,
    queue: [],
    by: 'agent:test',
    settleMs: 0,
    ...extra,
  };
}

/** Every file under `dir`: relative path → size and hash. */
export function listing(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (at: string) => {
    for (const e of fs.readdirSync(at, { withFileTypes: true })) {
      const p = path.join(at, e.name);
      if (e.isDirectory()) walk(p);
      else {
        const bytes = fs.readFileSync(p);
        out[path.relative(dir, p)] = `${bytes.length} ${createHash('sha256').update(bytes).digest('hex')}`;
      }
    }
  };
  walk(dir);
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

/** The projects only: the journal is outside the root. */
export const snapshot = (w: World) => listing(w.root);

/** Every content in the projects, with how often it is there: nothing lost, nothing doubled. */
export const contents = (w: World) => Object.values(snapshot(w)).sort();
