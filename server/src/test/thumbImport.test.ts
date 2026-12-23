// thumb.import looks in the zip before it clears: a refused import leaves the saved thumbnails as they were.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import os from 'os';
import path from 'path';
import { promises as fs } from 'fs';
import AdmZip from 'adm-zip';
import { createThumbRoutes } from '../routes/thumbs.js';
import { getProjectPaths } from '../../../shared/paths.js';
import type { Config } from '../../../shared/types.js';

let root: string;
let thumbs: string;
let app: express.Express;
const realHome = process.env.HOME;

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'flihub-thumbs-'));
  process.env.HOME = root; // the route reads ~/Downloads
  await fs.mkdir(path.join(root, 'Downloads'));
  const projectDirectory = path.join(root, 't01-throwaway');
  thumbs = getProjectPaths(projectDirectory).thumbs;
  await fs.mkdir(thumbs, { recursive: true });
  await fs.writeFile(path.join(thumbs, 'thumb-1.png'), 'saved one');
  await fs.writeFile(path.join(thumbs, 'thumb-2.jpg'), 'saved two');
  const zip = new AdmZip();
  zip.addFile('art/a.png', Buffer.from('new a'));
  zip.addFile('art/b.png', Buffer.from('new b'));
  zip.addFile('notes.txt', Buffer.from('not a picture'));
  zip.writeZip(path.join(root, 'Downloads', 'good.zip'));
  await fs.writeFile(path.join(root, 'Downloads', 'broken.zip'), 'this is not a zip');
  // One picture whose bytes no longer match the zip's checksum
  const bad = new AdmZip();
  const body = Buffer.from('picture-bytes-stored-plain');
  bad.addFile('a.png', body);
  bad.getEntries()[0].header.method = 0;
  const raw = bad.toBuffer();
  const at = raw.indexOf(body);
  if (at < 0) throw new Error('fixture: picture not stored plain');
  raw[at] ^= 0xff;
  await fs.writeFile(path.join(root, 'Downloads', 'damaged.zip'), raw);
  app = express();
  app.use(express.json());
  app.use('/api/thumbs', createThumbRoutes(() => ({ projectDirectory }) as unknown as Config));
});
afterEach(async () => {
  process.env.HOME = realHome;
  await fs.rm(root, { recursive: true, force: true });
});

const onDisk = async () =>
  Object.fromEntries(
    await Promise.all(
      (await fs.readdir(thumbs)).sort().map(async (f) => [f, await fs.readFile(path.join(thumbs, f), 'utf8')])
    )
  );
const SAVED = { 'thumb-1.png': 'saved one', 'thumb-2.jpg': 'saved two' };
const send = (zipFilename: string, selectedImages: unknown[]) =>
  request(app).post('/api/thumbs/import').send({ zipFilename, selectedImages });

describe('POST /api/thumbs/import', () => {
  it.each([
    ['no name is in the zip', 'good.zip', ['nope.png'], 400, 'nope.png'],
    ['one of two names is not in the zip', 'good.zip', ['a.png', 'nope.png'], 400, 'nope.png'],
    ['a name is in the zip but is no picture', 'good.zip', ['notes.txt'], 400, 'notes.txt'],
    ['the zip cannot be opened', 'broken.zip', ['a.png'], 400, 'broken.zip'],
    ['a picture in the zip is damaged', 'damaged.zip', ['a.png'], 400, 'a.png'],
  ])('%s: refused, saved thumbnails untouched', async (_n, zip, names, status, says) => {
    const res = await send(zip, names);
    expect(await onDisk()).toEqual(SAVED);
    expect(res.status).toBe(status);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain(says);
  });

  it('control: a good import replaces them, in the order asked', async () => {
    const res = await send('good.zip', ['b.png', 'a.png']);
    expect(res.body).toMatchObject({ success: true, count: 2 });
    expect(await onDisk()).toEqual({ 'thumb-1.png': 'new b', 'thumb-2.png': 'new a' });
  });
});
