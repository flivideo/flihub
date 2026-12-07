// AUD-01 (codebase audit, 6 Dec 2026): a rename onto a taken name used to move the transcripts
// first, then find the recording target taken and refuse, so one take's transcript landed on
// another take. Every target is now checked before anything moves. Real disk, temp folder.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs-extra';
import os from 'os';
import path from 'path';
import { getProjectPaths } from '../../../shared/paths.js';
import { renameRecording, renameClashes } from '../utils/renameRecording.js';

let project: string;
let paths: ReturnType<typeof getProjectPaths>;

const put = (dir: string, name: string, text: string) => {
  fs.ensureDirSync(dir);
  fs.writeFileSync(path.join(dir, name), text);
};
const read = (dir: string, name: string) => fs.readFileSync(path.join(dir, name), 'utf8');
const engines = () => path.join(paths.transcripts, 'engines');

beforeEach(() => {
  project = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rename-clash-')), 'd01-test');
  fs.ensureDirSync(path.join(project, 'recordings'));
  paths = getProjectPaths(project);
  put(paths.recordings, '01-1-intro.mov', 'video A');
  put(paths.recordings, '01-2-intro.mov', 'video B');
  for (const ext of ['txt', 'srt', 'json']) {
    put(paths.transcripts, `01-1-intro.${ext}`, `A ${ext}`);
    put(paths.transcripts, `01-2-intro.${ext}`, `B ${ext}`);
  }
  put(engines(), '01-1-intro.groq.txt', 'A groq');
  put(engines(), '01-2-intro.groq.txt', 'B groq');
});

afterEach(() => fs.removeSync(path.dirname(project)));

describe('AUD-01 rename onto a taken name', () => {
  it('refuses and moves nothing: both takes keep their own words', async () => {
    const result = await renameRecording('01-1-intro.mov', '01-2-intro.mov', paths, null, []);

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/01-2-intro\.mov/);
    expect(read(paths.recordings, '01-1-intro.mov')).toBe('video A');
    expect(read(paths.recordings, '01-2-intro.mov')).toBe('video B');
    for (const ext of ['txt', 'srt', 'json']) {
      expect(read(paths.transcripts, `01-1-intro.${ext}`)).toBe(`A ${ext}`);
      expect(read(paths.transcripts, `01-2-intro.${ext}`)).toBe(`B ${ext}`);
    }
    expect(read(engines(), '01-1-intro.groq.txt')).toBe('A groq');
    expect(read(engines(), '01-2-intro.groq.txt')).toBe('B groq');
  });

  it('refuses when only a transcript target is taken (an orphan the take would overwrite)', async () => {
    fs.removeSync(path.join(paths.recordings, '01-2-intro.mov'));
    const result = await renameRecording('01-1-intro.mov', '01-2-intro.mov', paths, null, []);

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/01-2-intro\.txt/);
    expect(fs.existsSync(path.join(paths.recordings, '01-1-intro.mov'))).toBe(true);
    expect(read(paths.transcripts, '01-1-intro.txt')).toBe('A txt');
    expect(read(paths.transcripts, '01-2-intro.txt')).toBe('B txt');
  });

  it('refuses when only an engine copy target is taken', async () => {
    fs.removeSync(path.join(paths.recordings, '01-2-intro.mov'));
    for (const ext of ['txt', 'srt', 'json']) fs.removeSync(path.join(paths.transcripts, `01-2-intro.${ext}`));
    const result = await renameRecording('01-1-intro.mov', '01-2-intro.mov', paths, null, []);

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/01-2-intro\.groq\.txt/);
    expect(read(engines(), '01-1-intro.groq.txt')).toBe('A groq');
    expect(read(engines(), '01-2-intro.groq.txt')).toBe('B groq');
  });

  it('a free name still renames everything', async () => {
    const result = await renameRecording('01-1-intro.mov', '01-3-intro.mov', paths, null, []);

    expect(result.success).toBe(true);
    expect(read(paths.recordings, '01-3-intro.mov')).toBe('video A');
    expect(read(paths.transcripts, '01-3-intro.txt')).toBe('A txt');
    expect(read(engines(), '01-3-intro.groq.txt')).toBe('A groq');
    expect(read(paths.transcripts, '01-2-intro.txt')).toBe('B txt');
  });

  it('renameClashes lists every taken target', async () => {
    const clashes = await renameClashes('01-1-intro.mov', '01-2-intro.mov', paths);
    expect(clashes.map((c) => path.basename(c)).sort()).toEqual(
      ['01-2-intro.groq.txt', '01-2-intro.json', '01-2-intro.mov', '01-2-intro.srt', '01-2-intro.txt'].sort()
    );
  });
});
