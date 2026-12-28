// Archiving a project that has files on the holding drive: nothing that is only there may be lost.
// Real temp folders, real rsync, through the real routes. Made-up projects only.
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createStorageRoutes } from '../routes/storage.js';
import type { Config } from '../../../shared/types.js';

const CANT_TELL =
  "Can't check the holding drive, so nothing was archived. Plug it in and try again. Nothing was changed.";
const CODE = 'z01-made-up';

let temp: string;
let projects: string;
let holding: string;
let published: string;
let locked: string[] = [];

beforeEach(() => {
  temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'flihub-refuse-')));
  projects = path.join(temp, 'projects');
  holding = path.join(temp, 'drive', 'youtube-HOLDING', 'test');
  published = path.join(temp, 'drive', 'youtube-PUBLISHED', 'test');
  for (const dir of [projects, holding, published]) fs.mkdirSync(dir, { recursive: true });
});

afterEach(() => {
  for (const dir of locked) fs.chmodSync(dir, 0o755);
  locked = [];
  fs.rmSync(temp, { recursive: true, force: true });
});

function put(root: string, file: string, body: string) {
  const full = path.join(root, CODE, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, body);
}

/** Every file and folder under the temp estate, each file by its bytes. */
function everything(dir = temp): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    const name = path.relative(temp, full);
    if (e.isDirectory()) Object.assign(out, { [`${name}/`]: 'folder' }, everything(full));
    else out[name] = createHash('sha256').update(fs.readFileSync(full)).digest('hex');
  }
  return out;
}

function app(overrides: Partial<Config> = {}) {
  const config = {
    projectsRootDirectory: projects,
    holdingPath: holding,
    publishedPath: published,
    ...overrides,
  } as Config;
  const server = express();
  server.use(express.json());
  server.use(
    '/api/projects',
    createStorageRoutes(
      () => config,
      () => path.join(temp, 'activity.jsonl'),
      async () => null
    )
  );
  return server;
}

const post = (verb: 'archive' | 'held-archive', overrides: Partial<Config> = {}) =>
  request(app(overrides)).post(`/api/projects/${CODE}/${verb}`).send({});

/** The contents of every file, wherever it is now. */
const contents = () => new Set(Object.values(everything()).filter((v) => v !== 'folder'));

/** Nothing that was here before is gone. */
function nothingLost(before: Set<string>) {
  expect([...before].filter((hash) => !contents().has(hash))).toEqual([]);
}

async function refused(
  verb: 'archive' | 'held-archive',
  message: string,
  overrides: Partial<Config> = {}
) {
  const before = everything();
  const res = await post(verb, overrides);
  expect({ status: res.status, body: res.body }).toEqual({
    status: 409,
    body: { success: false, error: message },
  });
  for (const dir of locked) fs.chmodSync(dir, 0o755);
  expect(everything()).toEqual(before);
}

describe('held-archive keeps what is only on the drive', () => {
  it('keeps a transcript and a project file that are only on the drive', async () => {
    put(projects, 'assets/img.png', 'picture');
    put(holding, 'recordings/01-1-intro.mov', 'footage');
    put(holding, 'hub/transcripts/01-1-intro.txt', 'words');
    put(holding, 'project.json', '{}');
    const before = contents();
    const res = await post('held-archive');
    expect([res.status, res.body]).toEqual([200, { success: true, newState: 'archived' }]);
    nothingLost(before);
    for (const file of ['hub/transcripts/01-1-intro.txt', 'project.json', 'assets/img.png']) {
      expect(fs.existsSync(path.join(published, CODE, file))).toBe(true);
    }
    expect(fs.existsSync(path.join(projects, CODE))).toBe(false);
    expect(fs.existsSync(path.join(holding, CODE))).toBe(false);
  });

  it('refuses when a held file differs from the one here, and keeps both', async () => {
    put(projects, 'notes.md', 'newer notes');
    put(holding, 'notes.md', 'older notes');
    put(holding, 'recordings/01-1-intro.mov', 'footage');
    const res = await post('held-archive');
    expect(res.status).toBe(500);
    expect(res.body.error).toBe(
      `Not archived: 1 file on the archive differs from the held copy (notes.md). Nothing was deleted. A partial copy is left at ${path.join(published, CODE)}.`
    );
    expect(fs.readFileSync(path.join(projects, CODE, 'notes.md'), 'utf8')).toBe('newer notes');
    expect(fs.readFileSync(path.join(holding, CODE, 'notes.md'), 'utf8')).toBe('older notes');
    expect(fs.existsSync(path.join(holding, CODE, 'recordings', '01-1-intro.mov'))).toBe(true);
  });
});

describe('archive with files of the project on the holding drive', () => {
  beforeEach(() => {
    put(projects, 'recordings/01-1-intro.mov', 'footage');
    put(projects, 'notes.md', 'notes');
  });

  /** Archive goes ahead on the proof of its own copy, and does not touch the holding drive. */
  async function archivedLeavingHolding() {
    const before = contents();
    const held = everything(path.join(holding, CODE));
    const res = await post('archive');
    expect(res.status).toBe(200);
    expect(everything(path.join(holding, CODE))).toEqual(held);
    nothingLost(before);
    expect(fs.existsSync(path.join(published, CODE, 'recordings', '01-1-intro.mov'))).toBe(true);
    expect(fs.existsSync(path.join(projects, CODE))).toBe(false);
  }

  it('files in holding', async () => {
    put(holding, 'transcripts/01-1-intro.txt', 'words');
    await archivedLeavingHolding();
  });

  it.each(['-trash/old.mov', 's3-staging/cut.mov', 'recordings/-trash/old.mov'])(
    'only %s in holding',
    async (file) => {
      put(holding, file, 'only here');
      await archivedLeavingHolding();
    }
  );

  it('the holding folder cannot be read', async () => {
    put(holding, 'transcripts/01-1-intro.txt', 'words');
    const dir = path.join(holding, CODE);
    const before = everything();
    fs.chmodSync(dir, 0o000);
    locked.push(dir);
    const res = await post('archive');
    expect([res.status, res.body.error]).toEqual([409, CANT_TELL]);
    fs.chmodSync(dir, 0o755);
    expect(everything()).toEqual(before);
  });

  it('the drive is not there', async () => {
    await refused('archive', CANT_TELL, {
      holdingPath: path.join(temp, 'no-drive', 'youtube-HOLDING', 'test'),
    });
  });

  it.each(['one-deep', 'youtube-HOLDING/test'])(
    'the named drive is not plugged in (brand folder %s)',
    async (folder) => {
      await refused('archive', CANT_TELL, {
        holdingPath: `/Volumes/flihub-test-no-such-drive/${folder}`,
      });
    }
  );

  it.each([
    ['no folder in holding', () => {}],
    ['an empty folder in holding', () => fs.mkdirSync(path.join(holding, CODE))],
  ])('%s: archive still works', async (_name, arrange) => {
    arrange();
    const res = await post('archive');
    expect(res.status).toBe(200);
    expect(fs.existsSync(path.join(projects, CODE))).toBe(false);
    expect(fs.readFileSync(path.join(published, CODE, 'notes.md'), 'utf8')).toBe('notes');
  });

  it('no holding path set: archive works as before', async () => {
    const res = await post('archive', { holdingPath: undefined });
    expect(res.status).toBe(200);
    expect(fs.existsSync(path.join(published, CODE, 'recordings', '01-1-intro.mov'))).toBe(true);
  });
});
