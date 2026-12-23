// Four saves replace what is saved. Each refuses a left-out input and leaves the file byte-identical;
// sent empty on purpose still clears. Real routers, real files in a temp dir.
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import os from 'os';
import path from 'path';
import { promises as fs } from 'fs';

const managed = vi.hoisted(() => ({ file: null as string | null }));
vi.mock('../utils/managedBrandConfig.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../utils/managedBrandConfig.js')>()),
  managedBrandConfigFile: vi.fn(async () => managed.file),
}));

import { createAssetRoutes } from '../routes/assets.js';
import { createStateRoutes } from '../routes/state.js';
import { createProjectRoutes } from '../routes/projects.js';
import { createPoemWuiRoutes } from '../routes/poem-wui.js';
import { getProjectPaths } from '../../../shared/paths.js';
import type { Config } from '../../../shared/types.js';

const CODE = 't01-throwaway';
let root: string;
let projectDir: string;
let config: Config;
let app: express.Express;

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'flihub-missing-input-'));
  projectDir = path.join(root, CODE);
  await fs.mkdir(path.join(projectDir, 'recordings'), { recursive: true });
  managed.file = null;
  config = {
    projectsRootDirectory: root,
    projectDirectory: projectDir,
    brandConfigPath: path.join(root, 'brand.json'),
  } as unknown as Config;
  app = express();
  app.use(express.json());
  app.use(
    '/api/assets',
    createAssetRoutes(() => config)
  );
  app.use(
    '/api',
    createStateRoutes(() => config, { emit: () => {} } as never)
  );
  app.use(
    '/api/projects',
    createProjectRoutes(
      () => config,
      () => {}
    )
  );
  app.use(
    '/api/poem-wui',
    createPoemWuiRoutes(() => config)
  );
});
afterEach(() => fs.rm(root, { recursive: true, force: true }));

const bytes = (file: string) => fs.readFile(file, 'utf8');
const json = async (file: string) => JSON.parse(await bytes(file));

describe('asset.prompt.save', () => {
  const image = { chapter: '01', sequence: '1', imageOrder: '1', label: 'x', variant: null };
  const save = (extra: object) =>
    request(app)
      .post('/api/assets/prompt')
      .send({ ...image, ...extra });
  const file = async () =>
    path.join(
      getProjectPaths(projectDir).images,
      (await save({ content: 'kept words' })).body.filename
    );

  it.each([
    ['left out', {}],
    ['null', { content: null }],
    ['not text', { content: 5 }],
  ])('refuses content %s and keeps the file', async (_name, extra) => {
    const saved = await file();
    const res = await save(extra);
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('content');
    expect(await bytes(saved)).toBe('kept words');
  });

  it.each(['', '   '])('still deletes on content %j', async (content) => {
    const saved = await file();
    const res = await save({ content });
    expect(res.body).toMatchObject({ success: true, deleted: true });
    await expect(fs.access(saved)).rejects.toThrow();
  });

  it('saves and updates', async () => {
    const saved = await file();
    expect((await save({ content: 'new words' })).body).toMatchObject({
      success: true,
      created: false,
    });
    expect(await bytes(saved)).toBe('new words');
  });
});

describe('words.add, a name', () => {
  const file = () => path.join(projectDir, 'fli.words.json');
  const add = (entry: object) =>
    request(app)
      .post(`/api/projects/${CODE}/words`)
      .send({ entry: { kind: 'name', ...entry } });
  const names = async () => (await json(file())).names;

  beforeEach(async () => {
    expect((await add({ term: 'Foo Bar', heardAs: ['fu', 'phoo'] })).status).toBe(200);
  });

  it.each(['Foo Bar', '  foo   BAR '])('refuses %j without heardAs or merge', async (term) => {
    const before = await bytes(file());
    const res = await add({ term });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/heardAs.*merge: true.*heardAs: \[\]/);
    expect(await bytes(file())).toBe(before);
  });

  it('keeps the mishearings on merge', async () => {
    expect((await add({ term: 'foo bar', merge: true })).status).toBe(200);
    expect(await names()).toMatchObject([{ term: 'Foo Bar', heardAs: ['fu', 'phoo'] }]);
  });

  it('still clears them on heardAs []', async () => {
    expect((await add({ term: 'Foo Bar', heardAs: [] })).status).toBe(200);
    expect((await names())[0]).not.toHaveProperty('heardAs');
  });

  it('adds a new word, and re-adds one with none saved', async () => {
    expect((await add({ term: 'Baz' })).status).toBe(200);
    expect((await add({ term: 'Baz' })).status).toBe(200);
    expect((await names()).map((n: { term: string }) => n.term)).toEqual(['Foo Bar', 'Baz']);
  });
});

describe('chapter.override.set', () => {
  const file = () => getProjectPaths(projectDir).chapterOverrides;
  const set = (extra: object) =>
    request(app)
      .post(`/api/projects/${CODE}/chapters/override`)
      .send({ chapter: 1, name: 'intro', action: 'skip', ...extra });
  const saved = async () => (await json(file()))[0];

  beforeEach(async () => {
    await fs.mkdir(path.dirname(file()), { recursive: true });
    expect((await set({ reason: 'because I said' })).status).toBe(200);
  });

  it.each([
    ['left out', {}],
    ['null', { reason: null }],
  ])('refuses a reason %s and keeps the note', async (_name, extra) => {
    const before = await bytes(file());
    const res = await set(extra);
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('reason');
    expect(await bytes(file())).toBe(before);
  });

  it("still clears it on reason ''", async () => {
    expect((await set({ reason: '' })).status).toBe(200);
    expect((await saved()).reason).toBe('');
    // With no note saved, leaving it out loses nothing.
    expect((await set({})).status).toBe(200);
  });

  it('saves a new note', async () => {
    expect((await set({ reason: 'second thoughts' })).status).toBe(200);
    expect((await saved()).reason).toBe('second thoughts');
  });
});

const SAVED = { brand: { name: 'A' }, descriptionTemplate: 'my words', playlists: { a: 'b' } };
const post = (body: object) => request(app).post('/api/poem-wui/brand-config').send(body);

describe("poem.brand.set, FliHub's own config file", () => {
  const file = () => config.brandConfigPath!;
  beforeEach(() => fs.writeFile(file(), JSON.stringify(SAVED)));

  it.each([
    ['one block', { brand: { name: 'B' } }, ['descriptionTemplate', 'playlists']],
    ['every block', {}, ['brand', 'descriptionTemplate', 'playlists']],
    ['a null block', { ...SAVED, playlists: null }, ['playlists']],
  ])('refuses a body missing %s', async (_name, body, blocks) => {
    const before = await bytes(file());
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toContain(`Missing input: ${blocks.join(', ')}.`);
    expect(await bytes(file())).toBe(before);
  });

  it('writes a block sent empty as empty', async () => {
    expect((await post({ ...SAVED, descriptionTemplate: '', playlists: {} })).status).toBe(200);
    expect(await json(file())).toEqual({
      brand: { name: 'A' },
      descriptionTemplate: '',
      playlists: {},
    });
  });

  it('saves every block, and a new one', async () => {
    const next = { ...SAVED, brand: { name: 'B' }, ctas: {} };
    expect((await post(next)).status).toBe(200);
    expect(await json(file())).toEqual(next);
  });

  it('writes the first file', async () => {
    await fs.rm(file());
    expect((await post(SAVED)).status).toBe(200);
    expect(await json(file())).toEqual(SAVED);
  });

  it('never writes over a file it cannot read', async () => {
    await fs.writeFile(file(), '{ nope');
    expect((await post(SAVED)).status).toBe(500);
    expect(await bytes(file())).toBe('{ nope');
  });
});

describe('poem.brand.set, the managed brand file', () => {
  const PUBLISH = { ctas: { primaryCta: { label: 'Join', url: 'https://j' } }, affiliates: [] };
  beforeEach(async () => {
    config.brandConfigPath = undefined;
    managed.file = path.join(root, 'fli.brand.json');
    await fs.writeFile(
      managed.file,
      JSON.stringify({ schema: 1, brand: 'appydave', colour: '#ffde59', publish: PUBLISH })
    );
  });
  const version = async () => (await request(app).get('/api/poem-wui/brand-config')).body.version;
  const send = async (body: object, v: string) => post(body).set('x-brand-config-version', v);

  it('refuses a missing block and keeps the file', async () => {
    const before = await bytes(managed.file!);
    const res = await send({ ctas: {} }, await version());
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Missing input: affiliates.');
    expect(await bytes(managed.file!)).toBe(before);
  });

  it('answers 428 and 409 before it looks at the blocks', async () => {
    const before = await bytes(managed.file!);
    expect((await post({})).status).toBe(428);
    expect((await send({}, 'stale')).status).toBe(409);
    expect(await bytes(managed.file!)).toBe(before);
  });

  it('writes a block sent empty as empty, keeping other fields', async () => {
    const res = await send({ ctas: {}, affiliates: [] }, await version());
    expect(res.status).toBe(200);
    expect(await json(managed.file!)).toMatchObject({
      brand: 'appydave',
      publish: { ctas: {}, affiliates: [] },
    });
  });
});
