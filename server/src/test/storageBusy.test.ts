// Nothing writes into a project while its copy is being proved. The whole real server (`index.ts`) on its
// own port with its own home and state folders: the real list route polls while the project is archived.
import { execFileSync, spawn, type ChildProcess } from 'child_process';
import { randomBytes } from 'crypto';
import { promises as fs } from 'fs';
import { createServer } from 'net';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const serverDir = fileURLToPath(new URL('../..', import.meta.url));
const BUSY = 'This project is being copied to the T7; try again in a moment.';

let temp: string;
let projects: string;
let holding: string;
let published: string;
let child: ChildProcess;
let base: string;
let token: string;
let log = '';

const exists = (file: string) =>
  fs.access(file).then(
    () => true,
    () => false
  );
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

const freePort = () =>
  new Promise<number>((resolve) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as { port: number };
      probe.close(() => resolve(port));
    });
  });

beforeAll(async () => {
  temp = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'flihub-busy-')));
  projects = path.join(temp, 'projects');
  holding = path.join(temp, 'drive', 'youtube-HOLDING', 'test');
  published = path.join(temp, 'drive', 'youtube-PUBLISHED', 'test');
  for (const dir of [projects, holding, published]) await fs.mkdir(dir, { recursive: true });
  for (const dir of ['home', 'state', 'watch']) await fs.mkdir(path.join(temp, dir));
  // A real take, five minutes of tone: its sound check takes long enough to still be running during a proof.
  execFileSync('ffmpeg', [
    ...['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=duration=300'],
    ...['-c:a', 'pcm_s16le', path.join(temp, 'take.mov')],
  ]);
  await fs.writeFile(
    path.join(temp, 'state', 'config.json'),
    JSON.stringify({
      watchDirectory: path.join(temp, 'watch'),
      imageSourceDirectory: path.join(temp, 'watch'),
      projectsRootDirectory: projects,
      holdingPath: holding,
      publishedPath: published,
    })
  );
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
    cwd: serverDir,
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
  const control = path.join(temp, 'home', 'Library', 'Application Support', 'flihub', 'control.json');
  const until = Date.now() + 30_000;
  while (!(await exists(control))) {
    if (Date.now() > until || child.exitCode !== null) throw new Error(`no server:\n${log}`);
    await pause(100);
  }
  token = JSON.parse(await fs.readFile(control, 'utf8')).token;
}, 40_000);

afterAll(async () => {
  child?.kill('SIGKILL'); // only the process this file started
  await fs.rm(temp, { recursive: true, force: true });
});

async function call(method: string, url: string, body?: unknown) {
  const res = await fetch(`${base}${url}`, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-fli-principal': 'human:ui',
      authorization: `Bearer ${token}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: (await res.json().catch(() => ({}))) as any };
}

/** A held project with real takes nobody has sound-checked: enough of them that checks overlap the proof. */
async function heldProject(code: string) {
  const held = path.join(holding, code, 'recordings');
  await fs.mkdir(held, { recursive: true });
  await fs.mkdir(path.join(projects, code, 'assets'), { recursive: true });
  await fs.writeFile(path.join(projects, code, 'assets', 'a.txt'), 'light');
  for (let i = 1; i <= 8; i++) {
    await fs.copyFile(path.join(temp, 'take.mov'), path.join(held, `01-${i}-take.mov`));
  }
  const res = await call('POST', '/api/config', { activeProject: code });
  expect([res.status, res.body.activeProject ?? res.body.config?.activeProject]).toEqual([200, code]);
}

/** Do `act` over and over until the archive answers, from when `from` first exists. */
async function duringArchive<T>(
  code: string,
  verb: string,
  act: () => Promise<T>,
  from = path.join(published, code)
) {
  let done = false;
  const archive = call('POST', `/api/projects/${code}/${verb}`, {}).finally(() => (done = true));
  const seen: T[] = [];
  while (!done) {
    if (await exists(from)) seen.push(await act());
    else await pause(5);
  }
  return { answer: await archive, seen };
}

describe('while a project is being archived', () => {
  it('the recordings list is polled and Archive from held still passes', async () => {
    const code = 'z11-busy-list';
    await heldProject(code);
    const { answer, seen } = await duringArchive(
      code,
      'held-archive',
      async () => {
        const list = await call('GET', '/api/recordings');
        await pause(10);
        return list.status;
      },
      path.join(projects, code)
    );
    expect([answer.status, answer.body.error]).toEqual([200, undefined]);
    expect(seen.length).toBeGreaterThan(0);
    expect(await exists(path.join(projects, code))).toBe(false);
    expect(await exists(path.join(holding, code))).toBe(false);
    // The list, asked again afterwards, leaves no local folder behind.
    await call('GET', '/api/recordings');
    await pause(500);
    expect(await exists(path.join(projects, code))).toBe(false);
  }, 60_000);

  it.each([
    ['park', '/api/recordings/park', { files: ['01-1-take.mov'] }],
    ['trash', '/api/recordings/trash', { files: ['01-1-take.mov'] }],
  ])('a %s press gets 409, moves nothing, and the archive passes', async (name, url, body) => {
    const code = `z12-busy-${name}`;
    await heldProject(code);
    const { answer, seen } = await duringArchive(code, 'held-archive', async () => {
      const res = await call('POST', url, body);
      await pause(20);
      return [res.status, res.body.error];
    });
    expect([answer.status, answer.body.error]).toEqual([200, undefined]);
    // Every press while it ran was refused in these words; one that lands after it is another matter.
    expect(seen[0]).toEqual([409, BUSY]);
    const there = path.join(published, code, 'recordings', '01-1-take.mov');
    expect((await fs.stat(there)).size).toBe((await fs.stat(path.join(temp, 'take.mov'))).size);
  }, 60_000);

  it('refuses the same press sent through the door', async () => {
    const code = 'z13-busy-door';
    await heldProject(code);
    const { answer, seen } = await duringArchive(code, 'held-archive', async () => {
      const res = await call('POST', '/api/rpc', {
        jsonrpc: '2.0',
        id: 1,
        method: 'recording.park',
        params: { files: ['01-1-take.mov'] },
      });
      await pause(20);
      return JSON.stringify(res.body);
    });
    expect([answer.status, answer.body.error]).toEqual([200, undefined]);
    expect(seen[0]).toContain(BUSY);
  }, 60_000);
});
