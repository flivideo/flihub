/**
 * Send to YLO is gone (28 Dec 2026). The whole real server (`index.ts`) is started with its two old
 * settings still in the environment, on its own port with its own home and state folders.
 */
import { spawn, type ChildProcess } from 'child_process';
import { promises as fs } from 'fs';
import { createServer } from 'net';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const serverDir = fileURLToPath(new URL('../..', import.meta.url));

let temp: string;
let child: ChildProcess;
let base: string;
let token: string;
let log = '';

const freePort = () =>
  new Promise<number>((resolve) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as { port: number };
      probe.close(() => resolve(port));
    });
  });

beforeAll(async () => {
  temp = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'flihub-ylo-')));
  for (const dir of ['home', 'state', 'watch', 'projects/z99-made-up']) {
    await fs.mkdir(path.join(temp, dir), { recursive: true });
  }
  await fs.writeFile(
    path.join(temp, 'state', 'config.json'),
    JSON.stringify({
      watchDirectory: path.join(temp, 'watch'),
      imageSourceDirectory: path.join(temp, 'watch'),
      projectsRootDirectory: path.join(temp, 'projects'),
      activeProject: 'z99-made-up',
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
      // Made up, and not a URL: nothing may read or check either one.
      YLO_BEARER_TOKEN: 'made-up-value',
      YLO_INBOX_URL: 'made-up-not-a-url',
    },
  });
  child.stdout!.on('data', (d) => (log += d));
  child.stderr!.on('data', (d) => (log += d));
  const control = path.join(
    temp,
    'home',
    'Library',
    'Application Support',
    'flihub',
    'control.json'
  );
  const until = Date.now() + 30_000;
  while (
    !(await fs.access(control).then(
      () => true,
      () => false
    ))
  ) {
    if (Date.now() > until || child.exitCode !== null) throw new Error(`no server:\n${log}`);
    await new Promise((r) => setTimeout(r, 100));
  }
  token = JSON.parse(await fs.readFile(control, 'utf8')).token;
}, 40_000);

afterAll(async () => {
  child?.kill('SIGKILL'); // only the process this file started
  await fs.rm(temp, { recursive: true, force: true });
});

const post = (route: string) =>
  fetch(`${base}/api/poem-wui/${route}`, {
    method: 'POST',
    headers: { 'x-fli-principal': 'human:ui', authorization: `Bearer ${token}` },
  });

describe('Send to YLO removed', () => {
  it('POST /api/poem-wui/send-ylo answers 404', async () => {
    expect((await post('send-ylo')).status).toBe(404);
  });

  it('leaves status, send and resume answering', async () => {
    const status = await fetch(`${base}/api/poem-wui/status`);
    expect(await status.json()).toMatchObject({ success: true, transcriptFound: false });
    expect(await (await post('send')).json()).toEqual({
      ok: false,
      error: 'No SRT file found to use as transcript',
    });
    expect(await (await post('resume')).json()).toEqual({
      ok: false,
      error: '.awb.json not found in project directory',
    });
  });
});
