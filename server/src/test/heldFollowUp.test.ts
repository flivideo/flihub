// Held projects: a copy never writes over a file that differs (the older one is kept under -held-older),
// and Archive leaves one copy. Real temp folders, the real rsync, the real routes. Made-up projects only.
import { once } from 'node:events';
import * as fs from 'node:fs';
import { createServer, type Server } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createHoldRoutes } from '../routes/hold.js';
import { createStorageRoutes } from '../routes/storage.js';
import { holdProject } from '../utils/holdUtils.js';
import type { Config } from '../../../shared/types.js';

const CODE = 'z01-made-up';
const TAKE = 'recordings/01-1-intro.mov';
let temp: string;
let projects: string;
let holding: string;
let local: string;
let held: string;
let archived: string;
let server: Server;

beforeEach(async () => {
  temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'flihub-followup-')));
  projects = path.join(temp, 'projects');
  holding = path.join(temp, 'drive', 'youtube-HOLDING', 'test');
  const published = path.join(temp, 'drive', 'youtube-PUBLISHED', 'test');
  for (const dir of [projects, holding, published]) fs.mkdirSync(dir, { recursive: true });
  local = path.join(projects, CODE);
  held = path.join(holding, CODE);
  archived = path.join(published, CODE);
  const config = {
    projectsRootDirectory: projects,
    holdingPath: holding,
    publishedPath: published,
  } as Config;
  const web = express();
  web.use(express.json());
  web.use(
    '/p',
    createHoldRoutes(() => config)
  );
  web.use(
    '/p',
    createStorageRoutes(
      () => config,
      () => path.join(temp, 'activity.jsonl'),
      async () => null
    )
  );
  server = createServer(web).listen(0, '127.0.0.1');
  await once(server, 'listening');
});

afterEach(() => {
  server.close();
  fs.rmSync(temp, { recursive: true, force: true });
});

function put(root: string, file: string, body: string) {
  const full = path.join(root, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, body);
}
const text = (root: string, file: string) => fs.readFileSync(path.join(root, file), 'utf8');
const there = (root: string, file = '') => fs.existsSync(path.join(root, file));

/** The one dated folder under `-held-older`, as a path from `root`. */
function older(root: string): string {
  const stamps = fs.readdirSync(path.join(root, '-held-older'));
  expect(stamps).toEqual([expect.stringMatching(/^\d{8}-\d{6}$/)]);
  return path.join('-held-older', stamps[0]);
}

const post = (verb: string) => request(server).post(`/p/${CODE}/${verb}`).send({});
const offload = () =>
  request(server)
    .post('/p/batch-offload')
    .send({ projects: [CODE] });
const deleteLocal = () => request(server).delete(`/p/${CODE}/local`).send({ confirmCode: CODE });
const ok = async (req: request.Test) => {
  const res = await req;
  expect([res.status, res.body.error]).toEqual([200, undefined]);
};

describe('F3: Archive on a restored project leaves one copy', () => {
  async function holdAndRestore() {
    put(local, TAKE, 'first take');
    put(local, 'notes.md', 'notes');
    await ok(post('hold'));
    await ok(post('restore-held'));
  }

  it('keeps the edited file, the held one under -held-older, and Unarchive works', async () => {
    await holdAndRestore();
    put(local, TAKE, 'edited since');
    await ok(post('archive'));
    expect(there(local)).toBe(false);
    expect(there(held)).toBe(false);
    expect(text(archived, TAKE)).toBe('edited since');
    expect(text(archived, path.join(older(archived), TAKE))).toBe('first take');
    await ok(post('unarchive'));
    expect(text(local, TAKE)).toBe('edited since');
  });

  it('makes no -held-older when the contents are the same, whatever the dates say', async () => {
    await holdAndRestore();
    fs.utimesSync(path.join(local, TAKE), 1e9, 1e9);
    await ok(post('archive'));
    expect(there(held)).toBe(false);
    expect(there(archived, '-held-older')).toBe(false);
  });

  it('brings back a file that is only on the drive, and archives it', async () => {
    await holdAndRestore();
    put(held, 'recordings/only-on-drive.mov', 'only there');
    await ok(post('archive'));
    expect(there(held)).toBe(false);
    expect(text(archived, 'recordings/only-on-drive.mov')).toBe('only there');
  });

  it('keeps a held file that has the same size and date and other contents', async () => {
    await holdAndRestore();
    const { atime, mtime } = fs.statSync(path.join(held, TAKE));
    put(local, TAKE, 'FIRST TAKE');
    fs.utimesSync(path.join(local, TAKE), atime, mtime);
    await ok(post('archive'));
    expect(text(archived, path.join(older(archived), TAKE))).toBe('first take');
    expect(text(archived, TAKE)).toBe('FIRST TAKE');
  });

  it('Archive from held keeps a held file that differs from the one here', async () => {
    put(local, 'notes.md', 'newer notes');
    put(held, 'notes.md', 'older notes');
    put(held, TAKE, 'footage');
    await ok(post('held-archive'));
    expect(there(local)).toBe(false);
    expect(there(held)).toBe(false);
    expect(text(archived, 'notes.md')).toBe('newer notes');
    expect(text(archived, path.join(older(archived), 'notes.md'))).toBe('older notes');
  });

  it('never merges into a -held-older that is already there, and deletes nothing', async () => {
    await holdAndRestore();
    put(local, TAKE, 'edited since');
    // Every stamp this run could use.
    for (let s = -2; s < 30; s++) {
      const d = new Date(Date.now() + s * 1000);
      const two = (n: number) => String(n).padStart(2, '0');
      const stamp =
        `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-` +
        `${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
      put(local, path.join('-held-older', stamp, TAKE), 'already here');
    }
    const res = await post('archive');
    expect(res.status).toBe(409);
    expect(res.body.error).toContain('-held-older');
    expect(text(local, TAKE)).toBe('edited since');
    expect(text(held, TAKE)).toBe('first take');
    expect(there(archived)).toBe(false);
  });
});

describe('F4: Hold and batch offload never write over a held file', () => {
  const offloadDirect = () => holdProject(local, holding);

  it.each([
    ['Hold', () => ok(post('hold'))],
    [
      'the copy batch offload makes',
      async () => expect((await offloadDirect()).success).toBe(true),
    ],
  ])('%s keeps the newer held file under -held-older', async (_name, press) => {
    put(local, TAKE, 'older here');
    put(held, TAKE, 'NEWER on the drive');
    await press();
    expect(text(held, TAKE)).toBe('older here');
    expect(text(held, path.join(older(held), TAKE))).toBe('NEWER on the drive');
  });

  it('batch offload itself refuses a project that already has a held copy, and changes nothing', async () => {
    put(local, TAKE, 'older here');
    put(held, TAKE, 'NEWER on the drive');
    expect((await offload()).body.results[0].error).toBe('invalid state: held-local');
    expect(text(held, TAKE)).toBe('NEWER on the drive');
  });

  it('keeps one with the same size and date and other contents', async () => {
    put(local, TAKE, 'take AAAA');
    put(held, TAKE, 'take BBBB');
    fs.utimesSync(path.join(local, TAKE), 1e9, 1e9);
    fs.utimesSync(path.join(held, TAKE), 1e9, 1e9);
    await ok(post('hold'));
    expect(text(held, path.join(older(held), TAKE))).toBe('take BBBB');
    expect(text(held, TAKE)).toBe('take AAAA');
  });

  async function offloadedOverADifferentCopy() {
    put(local, TAKE, 'older here');
    put(local, 'notes.md', 'notes');
    put(held, TAKE, 'NEWER on the drive');
    expect((await offloadDirect()).success).toBe(true);
  }

  it('Delete local still passes, and the older file stays on the drive', async () => {
    await offloadedOverADifferentCopy();
    await ok(deleteLocal());
    expect(there(local)).toBe(false);
    expect(text(held, path.join(older(held), TAKE))).toBe('NEWER on the drive');
  });

  it('so does batch delete local', async () => {
    await offloadedOverADifferentCopy();
    const res = await request(server)
      .post('/p/batch-delete-local')
      .send({ projects: [CODE] });
    expect(res.body.results).toEqual([{ projectCode: CODE, ok: true }]);
  });

  it('a stray file anywhere else on the drive still refuses', async () => {
    await offloadedOverADifferentCopy();
    put(held, 'recordings/stray.mov', 'only there');
    const res = await deleteLocal();
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('recordings/stray.mov');
    expect(there(local, TAKE)).toBe(true);
  });

  it('Delete holding refuses: the older file is only there', async () => {
    await offloadedOverADifferentCopy();
    const res = await request(server).delete(`/p/${CODE}/holding`).send({ confirmCode: CODE });
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('-held-older');
    expect(there(held, TAKE)).toBe(true);
  });
});

describe('a file arriving on the drive mid-archive', () => {
  it('is not in the archive, so nothing is deleted and it is named', async () => {
    // Large enough that the copy to PUBLISHED is still running when the file lands.
    put(local, TAKE, 'x'.repeat(200 * 1024 * 1024));
    put(held, 'notes.md', 'held notes');
    let done = false;
    const pressed = post('archive').then((res) => ((done = true), res));
    while (!done && !there(archived)) await new Promise((r) => setImmediate(r));
    put(held, 'recordings/late.mov', 'arrived late');
    const res = await pressed;
    expect(res.status).toBe(500);
    expect(res.body.error).toContain('recordings/late.mov');
    expect(res.body.error).toContain('Nothing was deleted');
    expect(text(held, 'recordings/late.mov')).toBe('arrived late');
    expect(text(held, 'notes.md')).toBe('held notes');
    expect(there(local, TAKE)).toBe(true);
  }, 60_000);
});

describe('two buttons at once', () => {
  const contents = (dir: string, out: string[] = []): string[] => {
    if (!fs.existsSync(dir)) return out;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) contents(full, out);
      else out.push(fs.readFileSync(full, 'utf8'));
    }
    return out;
  };

  it.each([
    ['archive', 'archive'],
    ['hold', 'hold'],
    ['hold', 'archive'],
    ['archive', 'restore-held'],
    ['archive', 'unarchive'],
  ])('%s with %s loses nothing', async (a, b) => {
    for (let i = 0; i < 30; i++) put(local, `recordings/${i}.mov`, `here ${i}`);
    put(held, 'recordings/0.mov', 'held, different');
    const answers = await Promise.all([post(a), post(b)]);
    const left = new Set(contents(temp));
    for (let i = 0; i < 30; i++) expect(left).toContain(`here ${i}`);
    expect(left).toContain('held, different');
    // One of them did its job.
    expect(answers.map((r) => r.status)).toContain(200);
  });
});
