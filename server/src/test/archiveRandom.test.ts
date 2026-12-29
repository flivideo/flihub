// The random check: 200 small made-up projects, each with one random harm or none, each put through one
// button that deletes. After every run, each file the project had must still exist somewhere with its own
// contents. Real temp folders, real rsync, the real routes. Seeded, so a failure repeats.
// The last four harms are the held-project ones: a held copy that differs or was restored, and FliHub's
// own state writes and list route running while the button works.
import { once } from 'node:events';
import * as fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHoldRoutes } from '../routes/hold.js';
import { createRoutes } from '../routes/index.js';
import { createStorageRoutes } from '../routes/storage.js';
import { setRecordingParked, writeProjectState, createEmptyState } from '../utils/projectState.js';
import type { Config } from '../../../shared/types.js';

const RUNS = 300;
const SEED = Number(process.env.ARCHIVE_SEED ?? 20261228);

const VERBS = [
  'archive',
  'held-archive',
  'hold',
  'delete-local',
  'delete-holding',
  'batch-delete-local',
] as const;
const HARMS = [
  'none',
  'drop',
  'change',
  'add',
  'unreadable',
  'extra',
  'held differs',
  'restored',
  'state write',
  'list polled',
  // What a killed or repeated job leaves. These four are always put through Archive.
  'unarchive then edit',
  'kill during archive',
  'kill during unarchive',
  'offload queued behind archive',
] as const;
const AFTER_ARCHIVE: readonly Harm[] = [
  'unarchive then edit',
  'kill during archive',
  'kill during unarchive',
  'offload queued behind archive',
];
type Verb = (typeof VERBS)[number];
type Harm = (typeof HARMS)[number];

const NAMES = [
  'recordings/01-1-intro.mov',
  'recordings/02-1-middle.mov',
  'recordings/-trash/01-0-old.mov',
  'recording-transcripts/01-1-intro.srt',
  'final/film.mp4',
  's3-staging/cut.mp4',
  '-trash/gone.mov',
  'assets/thumb.png',
  'fli.project.json',
  'notes.md',
];
const HEAVY = /^(recordings|final)\//;

let seed = SEED;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];

let temp: string;
beforeAll(() => {
  temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'flihub-random-')));
});
afterAll(() => {
  openUp(temp);
  fs.rmSync(temp, { recursive: true, force: true });
});

function put(root: string, file: string, body: string) {
  const full = path.join(root, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, body);
}

/** Every file under `root` by relative path, with its contents. */
function read(root: string, dir = root, out = new Map<string, string>()): Map<string, string> {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) read(root, full, out);
    else out.set(path.relative(root, full), fs.readFileSync(full, 'utf8'));
  }
  return out;
}

/** Give back every permission taken away, so the folders can be read and removed. */
function openUp(dir: string) {
  if (!fs.existsSync(dir)) return;
  const st = fs.lstatSync(dir);
  if (st.isSymbolicLink()) return;
  fs.chmodSync(dir, st.isDirectory() ? 0o755 : 0o644);
  if (st.isDirectory()) for (const name of fs.readdirSync(dir)) openUp(path.join(dir, name));
}

async function run(i: number) {
  const code = `z${String(i).padStart(3, '0')}-made-up`;
  const base = path.join(temp, code);
  const projects = path.join(base, 'projects');
  const holding = path.join(base, 'drive', 'youtube-HOLDING', 'test');
  const published = path.join(base, 'drive', 'youtube-PUBLISHED', 'test');
  for (const dir of [projects, holding, published]) fs.mkdirSync(dir, { recursive: true });
  const local = path.join(projects, code);
  const held = path.join(holding, code);

  const chosen: Verb = pick(VERBS);
  const harm: Harm = pick(HARMS);
  const verb: Verb = AFTER_ARCHIVE.includes(harm) ? 'archive' : chosen;
  const archive = path.join(published, code);
  const files = NAMES.filter(() => random() < 0.45);
  if (!files.some((f) => HEAVY.test(f))) files.push('recordings/01-1-intro.mov');
  const body = (f: string) => `${code} ${f} newest`;

  // The starting places for each button. Delete buttons start with a full copy in holding.
  for (const f of files) {
    if (verb === 'held-archive') {
      put(held, f, body(f));
      if (!HEAVY.test(f) && random() < 0.5) put(local, f, body(f));
    } else {
      put(local, f, body(f));
      if (verb.includes('delete')) put(held, f, body(f));
    }
  }
  fs.mkdirSync(local, { recursive: true });
  // A held copy beside an active project: restored, or older work that differs.
  if (harm === 'restored') for (const f of files) put(held, f, body(f));
  if (harm === 'held differs') {
    for (const f of files) {
      if (random() < 0.5) continue;
      const other = verb === 'held-archive' ? local : held;
      put(
        other,
        f,
        body(f).replace('newest', random() < 0.5 ? 'oldest' : 'a longer, other version')
      );
    }
  }
  const archiving = verb === 'archive' || verb === 'held-archive';

  // One harm.
  const drive = verb === 'archive' || verb === 'hold' ? null : held;
  const victimRoot = drive && read(drive).size > 0 ? drive : local;
  const victims = [...read(victimRoot).keys()];
  const victim = victims.length ? pick(victims) : null;
  if (victim && harm === 'drop' && victimRoot === held && verb !== 'held-archive') {
    fs.rmSync(path.join(held, victim));
  }
  // An older copy, the same size: the number of files and bytes still match.
  if (victim && harm === 'change') {
    put(victimRoot, victim, body(victim).replace('newest', 'oldest'));
  }
  if (harm === 'add') put(local, 'recordings/09-1-added.mov', body('added'));
  if (victim && harm === 'unreadable') {
    const full = path.join(victimRoot, victim);
    fs.chmodSync(random() < 0.5 ? full : path.dirname(full), 0o000);
  }
  if (harm === 'extra') put(drive ?? held, 'recordings/99-only-on-drive.mov', body('extra'));

  // What must survive: this Mac's version of a file, or the drive's where only the drive has it.
  const modes = takeModes(base);
  openUp(base);
  // Every file there is now, wherever it is: each must still be somewhere after, at its path or kept.
  const originals = [...read(held), ...read(local)].filter(
    ([file]) => !file.endsWith('.flihub-state.json')
  );
  const before = names(local, held);
  if (harm === 'kill during archive') {
    // Part of the files got across before the kill, and the mark is still on.
    for (const f of files) if (random() < 0.5) put(archive, f, body(f));
    put(archive, '.flihub-archiving', 'killed');
  }
  if (harm === 'kill during unarchive') {
    // The whole copy is on the drive; only part of it got back.
    for (const [f, text] of read(local)) {
      put(archive, f, text);
      if (random() < 0.5) fs.rmSync(path.join(local, f));
    }
    put(local, '.flihub-unarchiving', 'killed');
  }
  putModes(modes);

  const config = {
    projectsRootDirectory: projects,
    projectDirectory: local,
    activeProject: code,
    holdingPath: holding,
    publishedPath: published,
    fileExtensions: ['.mov', '.mp4'],
    availableTags: [],
    commonNames: [],
  } as unknown as Config;
  const app = express();
  app.use(express.json());
  const list = createRoutes(
    new Map(),
    config,
    () => config,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    async () => ({ status: 'ok', checkedAt: new Date().toISOString(), holes: [] }) as never
  );
  app.use('/api', list);
  app.use(
    '/p',
    createHoldRoutes(() => config)
  );
  app.use(
    '/p',
    createStorageRoutes(
      () => config,
      () => path.join(base, 'activity.jsonl'),
      async () => null
    )
  );
  // Its own port on 127.0.0.1: left to supertest, another program holding the same port there answers.
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const calls = {
    archive: () => request(server).post(`/p/${code}/archive`).send({}),
    'held-archive': () => request(server).post(`/p/${code}/held-archive`).send({}),
    hold: () => request(server).post(`/p/${code}/hold`).send({}),
    'delete-local': () => request(server).delete(`/p/${code}/local`).send({ confirmCode: code }),
    'delete-holding': () =>
      request(server).delete(`/p/${code}/holding`).send({ confirmCode: code }),
    'batch-delete-local': () =>
      request(server)
        .post('/p/batch-delete-local')
        .send({ projects: [code] }),
  };
  if (harm === 'unarchive then edit') {
    expect((await calls.archive()).status).toBe(200);
    expect((await request(server).post(`/p/${code}/unarchive`).send({})).status).toBe(200);
    for (const [file] of read(local)) {
      const roll = random();
      if (roll < 0.25) fs.rmSync(path.join(local, file));
      else if (roll < 0.5) {
        const text = body(file).replace('newest', 'edited since');
        put(local, file, text);
        originals.push([file, text]);
      }
    }
    put(local, 'recordings/09-1-added.mov', body('added'));
    originals.push(['recordings/09-1-added.mov', body('added')]);
  }
  if (harm === 'kill during unarchive') {
    expect((await request(server).post(`/p/${code}/unarchive`).send({})).status).toBe(200);
  }
  const behind =
    harm === 'offload queued behind archive'
      ? request(server)
          .post('/p/batch-offload')
          .send({ projects: [code] })
          .then((r) => r)
      : null;
  // Something else of FliHub's keeps happening to the project until the button answers.
  let done = false;
  const pressed = calls[verb]().then((res) => ((done = true), res));
  let parked = false;
  while (!done && (harm === 'state write' || harm === 'list polled')) {
    if (harm === 'list polled') await request(server).get('/api/recordings');
    else if (fs.existsSync(local)) {
      parked = !parked;
      const state = setRecordingParked(createEmptyState(), '01-1-intro.mov', parked);
      await writeProjectState(local, state).catch(() => {});
      await new Promise((resolve) => setImmediate(resolve));
    } else await new Promise((resolve) => setImmediate(resolve));
  }
  const res = await pressed;
  await behind;
  // With no other harm, a press that FliHub itself spoils is a failure of its own.
  const spoiled =
    archiving && (harm === 'state write' || harm === 'list polled') && res.status !== 200;
  server.close();
  openUp(base);
  const left = new Set(names(local, held));
  const deleted = before.some((name) => !left.has(name));

  const after = [read(local), read(held), read(archive)];
  const kept = (file: string, text: string) =>
    after.some((place) =>
      [...place].some(
        ([at, body]) =>
          body === text && (at === file || at.replace(/^-(held|archive)-older\/\d{8}-\d{6}\//, '') === file)
      )
    );
  const lost = originals.filter(([file, text]) => !kept(file, text));
  // The killed and repeated ones must be finished by the press.
  if (AFTER_ARCHIVE.includes(harm) && harm !== 'offload queued behind archive') {
    expect(`${code} ${harm} ${res.status} ${res.body.error}`).toBe(`${code} ${harm} 200 undefined`);
  }
  // An archive that worked leaves one copy.
  const twoCopies = archiving && res.status === 200 && fs.existsSync(held);
  return { code, verb, harm, deleted, spoiled, twoCopies, lost: lost.map(([f]) => f) };
}

/** Every name in the places a button may delete from. */
const names = (...roots: string[]) =>
  roots.flatMap((root) => [...read(root).keys()].map((file) => `${root}/${file}`));

function takeModes(dir: string, out: [string, number][] = []): [string, number][] {
  const st = fs.lstatSync(dir);
  const mode = st.mode & 0o777;
  if (mode === 0) out.push([dir, mode]);
  else if (st.isDirectory()) for (const n of fs.readdirSync(dir)) takeModes(path.join(dir, n), out);
  return out;
}
const putModes = (modes: [string, number][]) => {
  for (const [p, mode] of modes) fs.chmodSync(p, mode);
};

describe('the random check', () => {
  it(`${RUNS} made-up projects, one harm each or none: no file is ever lost`, async () => {
    const results: Awaited<ReturnType<typeof run>>[] = [];
    for (let i = 0; i < RUNS; i++) results.push(await run(i));
    const lost = results.filter((r) => r.lost.length);
    const tally = (list: typeof results, key: 'verb' | 'harm') =>
      Object.fromEntries(
        [...new Set(list.map((r) => r[key]))].map((k) => [
          k,
          list.filter((r) => r[key] === k).length,
        ])
      );
    console.log(
      `RANDOM CHECK seed ${SEED}: ${RUNS} projects, ${lost.length} with losses, ` +
        `${lost.reduce((n, r) => n + r.lost.length, 0)} files lost, ` +
        `${results.filter((r) => r.deleted).length} runs deleted something\n` +
        `losses by button ${JSON.stringify(tally(lost, 'verb'))}\n` +
        `losses by harm ${JSON.stringify(tally(lost, 'harm'))}\n` +
        `deletes by button ${JSON.stringify(
          tally(
            results.filter((r) => r.deleted),
            'verb'
          )
        )}\n` +
        lost
          .slice(0, 8)
          .map((r) => `  ${r.code} ${r.verb}/${r.harm}: ${r.lost.join(', ')}`)
          .join('\n') +
        `\nspoiled by FliHub's own writes: ${results.filter((r) => r.spoiled).length}; ` +
        `archives that left two copies: ${results.filter((r) => r.twoCopies).length}`
    );
    expect(results.filter((r) => r.spoiled).map((r) => r.code)).toEqual([]);
    expect(results.filter((r) => r.twoCopies).map((r) => r.code)).toEqual([]);
    expect(lost).toEqual([]);
    // Not vacuous: with no harm, the buttons really do delete.
    for (const verb of VERBS) {
      expect(results.filter((r) => r.verb === verb && r.deleted).length, verb).toBeGreaterThan(0);
    }
  }, 180_000);
});
