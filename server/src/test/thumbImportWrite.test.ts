// thumb.import writes the new pictures first: a write that fails part-way leaves the saved thumbnails as they were.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import os from 'os';
import path from 'path';
import fsExtra from 'fs-extra';
import { promises as fs } from 'fs';
import AdmZip from 'adm-zip';
import { createThumbRoutes } from '../routes/thumbs.js';
import { getProjectPaths } from '../../../shared/paths.js';
import type { Config } from '../../../shared/types.js';

let root: string;
const realHome = process.env.HOME;

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'flihub-thumbs-write-'));
  process.env.HOME = root; // the route reads ~/Downloads
  await fs.mkdir(path.join(root, 'Downloads'));
});
afterEach(async () => {
  vi.restoreAllMocks();
  process.env.HOME = realHome;
  await fs.rm(root, { recursive: true, force: true });
});

describe('POST /api/thumbs/import, a write that fails', () => {
  it('second picture fails to write: saved thumbnails untouched, nothing left behind', async () => {
    const projectDirectory = path.join(root, 't01-throwaway');
    const thumbs = getProjectPaths(projectDirectory).thumbs;
    await fs.mkdir(thumbs, { recursive: true });
    await fs.writeFile(path.join(thumbs, 'thumb-1.png'), 'saved one');
    const zip = new AdmZip();
    zip.addFile('a.png', Buffer.from('new a'));
    zip.addFile('b.png', Buffer.from('new b'));
    zip.writeZip(path.join(root, 'Downloads', 'good.zip'));

    const app = express();
    app.use(express.json());
    app.use(
      '/api/thumbs',
      createThumbRoutes(() => ({ projectDirectory }) as unknown as Config)
    );

    const write = fsExtra.writeFile.bind(fsExtra) as (to: string, data: Buffer) => Promise<void>;
    let writes = 0;
    vi.spyOn(fsExtra, 'writeFile').mockImplementation((async (to: string, data: Buffer) => {
      if (++writes === 2) throw new Error('disk full');
      await write(to, data);
    }) as never);

    const res = await request(app)
      .post('/api/thumbs/import')
      .send({ zipFilename: 'good.zip', selectedImages: ['a.png', 'b.png'] });

    expect(res.status).toBe(500);
    expect(res.body).toMatchObject({ success: false, error: 'disk full' });
    expect(await fs.readdir(thumbs)).toEqual(['thumb-1.png']);
    expect(await fs.readFile(path.join(thumbs, 'thumb-1.png'), 'utf8')).toBe('saved one');
  });
});
