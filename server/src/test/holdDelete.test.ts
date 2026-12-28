/**
 * Hold, through the whole real server (`index.ts`, every router in its mount order), run on its own
 * port with its own home and state folders: temp projects only, nothing of David's is read or written.
 */
import { spawn, type ChildProcess } from 'child_process';
import { promises as fs } from 'fs';
import { createServer } from 'net';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HOLD_OPT_IN_FILE, holdDeleteRefusal } from '../utils/holdDeleteGuard.js';

const serverDir = fileURLToPath(new URL('../..', import.meta.url));
const THROWAWAY = 'z99-throwaway-hold';
const UNMARKED = 'z98-throwaway-unmarked';
const REAL = 'b01-real-video';

let temp: string;
let projects: string;
let holding: string;
let child: ChildProcess;
let base: string;
let token: string;
let log = '';

const exists = (file: string) =>
  fs.access(file).then(
    () => true,
    () => false
  );
const take = (root: string, code: string) => path.join(root, code, 'recordings', '01-1-intro.mov');

async function makeProject(code: string, optIn: boolean) {
  await fs.mkdir(path.join(projects, code, 'recordings'), { recursive: true });
  await fs.writeFile(take(projects, code), 'footage');
  await fs.writeFile(path.join(projects, code, 'notes.md'), 'notes');
  if (optIn) await fs.writeFile(path.join(projects, code, HOLD_OPT_IN_FILE), '');
}

const freePort = () =>
  new Promise<number>((resolve) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as { port: number };
      probe.close(() => resolve(port));
    });
  });

const controlFile = () =>
  path.join(temp, 'home', 'Library', 'Application Support', 'flihub', 'control.json');

beforeAll(async () => {
  temp = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'flihub-hold-')));
  projects = path.join(temp, 'projects');
  holding = path.join(temp, 'drive', 'youtube-HOLDING', 'test');
  for (const dir of ['home', 'state', 'watch', 'drive']) await fs.mkdir(path.join(temp, dir));
  await makeProject(THROWAWAY, true);
  await makeProject(UNMARKED, false);
  await makeProject(REAL, true);
  await fs.writeFile(
    path.join(temp, 'state', 'config.json'),
    JSON.stringify({
      watchDirectory: path.join(temp, 'watch'),
      imageSourceDirectory: path.join(temp, 'watch'),
      projectsRootDirectory: projects,
      activeProject: THROWAWAY,
      holdingPath: holding,
      publishedPath: path.join(temp, 'drive', 'youtube-PUBLISHED', 'test'),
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
  const until = Date.now() + 30_000;
  while (!(await exists(controlFile()))) {
    if (Date.now() > until || child.exitCode !== null) throw new Error(`no server:\n${log}`);
    await new Promise((r) => setTimeout(r, 100));
  }
  token = JSON.parse(await fs.readFile(controlFile(), 'utf8')).token;
}, 40_000);

afterAll(async () => {
  child?.kill('SIGKILL'); // only the process this file started
  await fs.rm(temp, { recursive: true, force: true });
});

interface Answer {
  /** A route's refusal is words; the front door's carries them in `data`. */
  error: string & { data: { failureMode: string } };
}

const david = () => ({ 'x-fli-principal': 'human:ui', authorization: `Bearer ${token}` });
async function hold(code: string, headers: Record<string, string> = david(), body = {}) {
  const res = await fetch(`${base}/api/projects/${code}/hold`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: (await res.json()) as Answer };
}

describe('Hold on the whole server', () => {
  it('writes control.json with its port and a token, readable by this user only', async () => {
    const control = JSON.parse(await fs.readFile(controlFile(), 'utf8'));
    expect(control).toMatchObject({ port: Number(new URL(base).port), pid: child.pid });
    expect((await fs.stat(controlFile())).mode & 0o777).toBe(0o600);
  });

  it('refuses anyone but a person, and leaves the files', async () => {
    const res = await hold(THROWAWAY, {});
    expect(res.status).toBe(403);
    expect(res.body.error.data.failureMode).toBe('forbidden');
    expect(await exists(take(projects, THROWAWAY))).toBe(true);
  });

  it.each([
    ['a real project, opted in or not', REAL],
    ['a throwaway name without the opt-in file', UNMARKED],
  ])('refuses %s: nothing is copied or deleted', async (_n, code) => {
    const res = await hold(code);
    expect(res.status).toBe(403);
    expect(res.body.error).toContain('switched off for real projects');
    expect(await exists(take(projects, code))).toBe(true);
    expect(await exists(path.join(holding, code))).toBe(false);
  });

  it('refuses a dry run rather than deleting', async () => {
    const res = await hold(THROWAWAY, david(), { dryRun: true });
    expect(res.status).toBe(400);
    expect(await exists(take(projects, THROWAWAY))).toBe(true);
  });

  it('on a throwaway project, through the door: copies, checks, then deletes the heavy files', async () => {
    const res = await fetch(`${base}/api/rpc`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...david() },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'storage.hold',
        params: { code: THROWAWAY },
      }),
    });
    expect(await res.json()).toMatchObject({ result: { success: true, newState: 'held' } });
    expect(await exists(take(projects, THROWAWAY))).toBe(false);
    expect(await fs.readFile(take(holding, THROWAWAY), 'utf8')).toBe('footage');
    expect(await exists(path.join(projects, THROWAWAY, 'notes.md'))).toBe(true);
  }, 30_000);

  it('deletes local only when holding has every file, with the same contents', async () => {
    const code = 'z96-throwaway-delete';
    await makeProject(code, false);
    await fs.cp(path.join(projects, code), path.join(holding, code), { recursive: true });
    await fs.writeFile(take(holding, code), 'FOOTAGE');
    const remove = async () => {
      const res = await fetch(`${base}/api/projects/${code}/local`, {
        method: 'DELETE',
        headers: { 'content-type': 'application/json', ...david() },
        body: JSON.stringify({ confirmCode: code }),
      });
      return (await res.json()) as { success: boolean; error?: string };
    };
    expect(await remove()).toMatchObject({
      success: false,
      error: expect.stringContaining('recordings/01-1-intro.mov'),
    });
    expect(await exists(take(projects, code))).toBe(true);
    await fs.writeFile(take(holding, code), 'footage');
    expect(await remove()).toMatchObject({ success: true });
    expect(await exists(path.join(projects, code))).toBe(false);
  }, 30_000);

  it('archives: every file is on the drive before the local folder goes', async () => {
    const code = 'z95-throwaway-archive';
    await makeProject(code, false);
    const res = await fetch(`${base}/api/projects/${code}/archive`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...david() },
      body: '{}',
    });
    expect(await res.json()).toMatchObject({ success: true, newState: 'archived' });
    const there = path.join(temp, 'drive', 'youtube-PUBLISHED', 'test');
    expect(await fs.readFile(take(there, code), 'utf8')).toBe('footage');
    expect(await exists(path.join(projects, code))).toBe(false);
  }, 30_000);

  it('removes control.json when it stops', async () => {
    const gone = new Promise((r) => child.once('exit', r));
    child.kill('SIGTERM');
    await gone;
    expect(await exists(controlFile())).toBe(false);
  }, 15_000);
});

describe('the Hold guard against links', () => {
  it('refuses a throwaway name that is a link to another project', async () => {
    const link = 'z97-throwaway-link';
    await fs.symlink(path.join(projects, REAL), path.join(projects, link));
    expect(await holdDeleteRefusal(projects, link)).toContain('switched off');
  });

  it('refuses "." and a name that only contains the letters', async () => {
    for (const code of ['.', 'b02-throwawayish']) {
      expect(await holdDeleteRefusal(projects, code)).toContain('switched off');
    }
  });
});
