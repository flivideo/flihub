// kill -9 of a real FliHub server (`index.ts`, its own port, home and state folders) while it archives,
// unarchives or removes the Mac copy, then the same button again. Seeded. Made-up projects only.
import { execFileSync, spawn, type ChildProcess } from 'child_process';
import { createHash } from 'crypto';
import * as fs from 'fs';
import { createServer } from 'net';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const serverDir = fileURLToPath(new URL('../..', import.meta.url));
const SEED = Number(process.env.KILL_SEED ?? 20261228);
const POINTS = 10;
const FILES = 240;

let temp: string;
let projects: string;
let holding: string;
let published: string;
let child: ChildProcess | undefined;
let base: string;
let token: string;
let log = '';

let seed = SEED;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const freePort = () =>
  new Promise<number>((resolve) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as { port: number };
      probe.close(() => resolve(port));
    });
  });

async function start() {
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  const control = path.join(temp, 'home', 'Library', 'Application Support', 'flihub', 'control.json');
  fs.rmSync(control, { force: true });
  log = '';
  child = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
    cwd: serverDir,
    // Its own process group, so its copies can be killed with it.
    detached: true,
    env: {
      PATH: process.env.PATH,
      HOME: path.join(temp, 'home'),
      PORT: String(port),
      NODE_ENV: 'test',
      FLIHUB_STATE_DIR: path.join(temp, 'state'),
      FLI_EVENTS_URL: 'off',
      FLI_TOOLTRAIL_URL: 'off',
    },
  });
  child.stdout!.on('data', (d) => (log += d));
  child.stderr!.on('data', (d) => (log += d));
  const until = Date.now() + 30_000;
  for (;;) {
    try {
      token = JSON.parse(fs.readFileSync(control, 'utf8')).token;
      return;
    } catch {
      if (Date.now() > until || child.exitCode !== null) throw new Error(`no server:\n${log}`);
      await pause(50);
    }
  }
}

/** `group` takes the server's rsync with it (as a power cut would); without, the copy carries on. */
async function kill(group = true) {
  if (!child || child.exitCode !== null || child.signalCode) return;
  const gone = new Promise((done) => child!.once('exit', done));
  process.kill(group ? -child.pid! : child.pid!, 'SIGKILL'); // only what this file started
  await gone;
}

/** A copy left running by a server killed alone still writes: wait for it, by this run's folder. */
async function copiesEnded() {
  for (;;) {
    try {
      execFileSync('pgrep', ['-f', `rsync .*${temp}`]);
    } catch {
      return;
    }
    await pause(100);
  }
}

beforeAll(async () => {
  temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'flihub-kill-')));
  projects = path.join(temp, 'projects');
  holding = path.join(temp, 'drive', 'youtube-HOLDING', 'test');
  published = path.join(temp, 'drive', 'youtube-PUBLISHED', 'test');
  for (const dir of [projects, holding, published]) fs.mkdirSync(dir, { recursive: true });
  for (const dir of ['home', 'state', 'watch']) fs.mkdirSync(path.join(temp, dir));
  fs.writeFileSync(
    path.join(temp, 'state', 'config.json'),
    JSON.stringify({
      watchDirectory: path.join(temp, 'watch'),
      imageSourceDirectory: path.join(temp, 'watch'),
      projectsRootDirectory: projects,
      holdingPath: holding,
      publishedPath: published,
    })
  );
  await start();
}, 40_000);

afterAll(async () => {
  await kill();
  fs.rmSync(temp, { recursive: true, force: true });
});

async function call(method: string, url: string) {
  const res = await fetch(`${base}${url}`, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-fli-principal': 'human:ui',
      authorization: `Bearer ${token}`,
    },
    body: method === 'GET' ? undefined : '{}',
  });
  return { status: res.status, body: (await res.json().catch(() => ({}))) as any };
}
const press = (code: string, verb: string) => call('POST', `/api/projects/${code}/${verb}`);
const tree = async (code: string) => (await call('GET', `/api/projects/${code}/storage-tree`)).body;

const sha = (file: string) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
/** Every file under `root` but FliHub's notes and rsync's part-files, by path, with its fingerprint. */
function read(root: string, dir = root, out = new Map<string, string>()) {
  let entries: fs.Dirent[] = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) read(root, full, out);
    else if (!e.name.startsWith('.')) out.set(path.relative(root, full), sha(full));
  }
  return out;
}
const count = (root: string) => {
  try {
    return fs.readdirSync(path.join(root, 'recordings')).length;
  } catch {
    return 0;
  }
};

function make(code: string) {
  const dir = path.join(projects, code, 'recordings');
  fs.mkdirSync(dir, { recursive: true });
  for (let i = 0; i < FILES; i++) {
    fs.writeFileSync(path.join(dir, `${String(i).padStart(3, '0')}.mov`), `${code} ${i} `.repeat(6000));
  }
  return read(path.join(projects, code));
}

/** The files of `wanted` that are nowhere: not here, not in the archive at their path or moved aside. */
function lost(code: string, wanted: Map<string, string>) {
  const places = [read(path.join(projects, code)), read(path.join(published, code))];
  const all = new Set(
    places.flatMap((p) =>
      [...p].map(([f, print]) => `${f.replace(/^-archive-older\/\d{8}-\d{6}\//, '')} ${print}`)
    )
  );
  return [...wanted].filter(([f, print]) => !all.has(`${f} ${print}`)).map(([f]) => f);
}

const listing = (code: string) =>
  `local ${fs.existsSync(path.join(projects, code)) ? count(path.join(projects, code)) : '-'}, ` +
  `published ${fs.existsSync(path.join(published, code)) ? count(path.join(published, code)) : '-'}`;

let kills = 0;

/** Press, wait until `when` says so (or the answer comes), kill -9, and start the server again. */
async function killDuring(code: string, verb: string, when: () => boolean) {
  let done = false;
  const pressed = press(code, verb)
    .catch(() => null)
    .finally(() => (done = true));
  while (!done && !when()) await new Promise((r) => setImmediate(r));
  const inTime = !done;
  // Every other kill takes the copy with it; the rest leave it running.
  const group = kills++ % 2 === 0;
  await kill(group);
  await pressed;
  await copiesEnded();
  await start();
  return inTime;
}
const after = (ms: number) => {
  const at = Date.now() + ms;
  return () => Date.now() >= at;
};

async function timed(code: string, verb: string) {
  const from = Date.now();
  const res = await press(code, verb);
  expect([res.status, res.body.error]).toEqual([200, undefined]);
  return Date.now() - from;
}

async function finish(code: string, verb: string, wanted: Map<string, string>, what: string) {
  const seen = await tree(code);
  const disk = listing(code);
  expect(seen.degraded, `${what}: ${seen.error}`).toBeUndefined();
  expect(lost(code, wanted), what).toEqual([]);
  // Killed after the job was done: there is nothing left to press.
  const finished =
    verb === 'archive'
      ? seen.state === 'archived'
      : !seen.unarchiveIncomplete && seen.state === 'active';
  if (!finished) {
    // The killed run's dated folder is never merged into, and two runs in one second share the date.
    await pause(1100);
    const res = await press(code, verb);
    if (res.status !== 200) throw new Error(`${what}: ${res.status} ${res.body.error}`);
  }
  expect(lost(code, wanted), what).toEqual([]);
  const end = read(path.join(verb === 'archive' ? published : projects, code));
  for (const [file, print] of wanted) expect(end.get(file), `${what}: ${file}`).toBe(print);
  if (verb === 'archive') expect(fs.existsSync(path.join(projects, code)), what).toBe(false);
  return (
    `${what}: killed with ${disk}; tree ${seen.state}` +
    `${seen.archiveCopy ? ` archiveCopy=${seen.archiveCopy}` : ''}` +
    `${seen.macCopy ? ` macCopy=${seen.macCopy}` : ''}` +
    `${seen.unarchiveIncomplete ? ' unarchiveIncomplete' : ''}` +
    `; ${finished ? 'already done' : 'pressed again, 200'}; 0 lost`
  );
}

describe(`kill -9 at random points, seed ${SEED}`, () => {
  it(
    'a first Archive',
    async () => {
      make('k00-time');
      const took = await timed('k00-time', 'archive');
      const list: string[] = [];
      for (let i = 1; i <= POINTS; i++) {
        const code = `k${String(i).padStart(2, '0')}-first`;
        const wanted = make(code);
        const ms = Math.round(random() * took);
        await killDuring(code, 'archive', after(ms));
        list.push(await finish(code, 'archive', wanted, `${code} at ${ms} ms of ${took}`));
      }
      console.log(list.join('\n'));
    },
    180_000
  );

  it(
    'an Archive over an archive copy, and an Unarchive',
    async () => {
      make('u00-time');
      await timed('u00-time', 'archive');
      const unTook = await timed('u00-time', 'unarchive');
      const reTook = await timed('u00-time', 'archive');
      const list: string[] = [];
      for (let i = 1; i <= POINTS; i++) {
        const code = `u${String(i).padStart(2, '0')}-again`;
        const first = make(code);
        await timed(code, 'archive');

        const un = Math.round(random() * unTook);
        await killDuring(code, 'unarchive', after(un));
        list.push(await finish(code, 'unarchive', first, `${code} unarchive at ${un} ms of ${unTook}`));

        // Edit one, remove one, add one, then Archive over the copy and kill that.
        const rec = path.join(projects, code, 'recordings');
        fs.writeFileSync(path.join(rec, '000.mov'), `${code} edited`);
        fs.rmSync(path.join(rec, '001.mov'));
        fs.writeFileSync(path.join(rec, '900.mov'), `${code} added`);
        const wanted = read(path.join(projects, code));
        const ms = Math.round(random() * reTook);
        await killDuring(code, 'archive', after(ms));
        list.push(await finish(code, 'archive', wanted, `${code} re-archive at ${ms} ms of ${reTook}`));
        expect(lost(code, first), `${code}: the older versions`).toEqual([]);
      }
      console.log(list.join('\n'));
    },
    240_000
  );

  it(
    'the removal of the Mac copy',
    async () => {
      const list: string[] = [];
      let partial = 0;
      for (let i = 1; i <= POINTS + 2; i++) {
        const code = `d${String(i).padStart(2, '0')}-removing`;
        const wanted = make(code);
        const dir = path.join(projects, code);
        const note = path.join(dir, '.flihub-removing');
        // Ten during the removal; two as soon as the note is there, the archiving mark perhaps still on.
        const left = i <= POINTS ? 1 + Math.floor(random() * (FILES - 1)) : FILES;
        const inTime = await killDuring(
          code,
          'archive',
          () => fs.existsSync(note) && (i > POINTS || count(dir) <= left)
        );
        const seen = await tree(code);
        if (seen.macCopy === 'partial') partial++;
        const extra = i === 3 && fs.existsSync(dir);
        if (extra) {
          fs.mkdirSync(path.join(dir, 'recordings'), { recursive: true });
          fs.writeFileSync(path.join(dir, 'recordings', '901.mov'), `${code} new take`);
          wanted.set('recordings/901.mov', sha(path.join(dir, 'recordings', '901.mov')));
          const edit = fs.readdirSync(path.join(dir, 'recordings')).sort()[0];
          fs.writeFileSync(path.join(dir, 'recordings', edit), `${code} edited after`);
        }
        const before = extra ? read(dir) : new Map<string, string>();
        const what = `${code} with ${left} left wanted (${inTime ? 'in time' : 'late'})${extra ? ', new take and edit' : ''}`;
        if (extra) for (const [f, print] of before) wanted.set(f, print);
        list.push(await finish(code, 'archive', wanted, what));
        if (!extra) expect(fs.existsSync(path.join(published, code, '-archive-older')), what).toBe(false);
      }
      console.log(list.join('\n'));
      expect(partial).toBeGreaterThan(0);
    },
    240_000
  );
});
