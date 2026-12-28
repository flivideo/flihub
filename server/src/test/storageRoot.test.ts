import { afterEach, describe, expect, it } from 'vitest';
import fs from 'fs-extra';
import os from 'os';
import path from 'path';
import { brandStoragePaths } from '../utils/brands.js';

// FLIHUB_STORAGE_ROOT stands in for the archive drive, so a fenced copy (demo/) never derives a path on /Volumes/T7.
describe('derived storage paths', () => {
  const before = process.env.FLIHUB_STORAGE_ROOT;
  afterEach(() => {
    if (before === undefined) delete process.env.FLIHUB_STORAGE_ROOT;
    else process.env.FLIHUB_STORAGE_ROOT = before;
  });
  const registry = async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flihub-storage-'));
    const file = path.join(dir, 'brands.json');
    await fs.writeJson(file, { brands: { made: { name: 'Made Up' } } });
    return { dir, file };
  };

  it('is the archive drive by default', async () => {
    delete process.env.FLIHUB_STORAGE_ROOT;
    const { dir, file } = await registry();
    expect(await brandStoragePaths('made', file)).toEqual({
      publishedPath: '/Volumes/T7/youtube-PUBLISHED/made',
      holdingPath: '/Volumes/T7/youtube-HOLDING/made',
    });
    await fs.remove(dir);
  });

  it('follows FLIHUB_STORAGE_ROOT', async () => {
    const { dir, file } = await registry();
    process.env.FLIHUB_STORAGE_ROOT = path.join(dir, 'drive');
    expect(await brandStoragePaths('made', file)).toEqual({
      publishedPath: path.join(dir, 'drive', 'youtube-PUBLISHED', 'made'),
      holdingPath: path.join(dir, 'drive', 'youtube-HOLDING', 'made'),
    });
    await fs.remove(dir);
  });
});
