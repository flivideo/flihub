// The busy mark itself: what waits for what, and what is refused. Temp folders, made-up names.
import { once } from 'node:events';
import * as fs from 'node:fs';
import { createServer, type Server } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createRoutes } from '../routes/index.js';
import { createStateRoutes } from '../routes/state.js';
import { BUSY_MESSAGE, isBusy, whileBusy, writingTo } from '../utils/storageBusy.js';
import type { Config } from '../../../shared/types.js';

let temp: string;
let project: string;
let server: Server;
let checked: string[];

/** A promise and the switch that settles it. */
function gate() {
  let open!: () => void;
  const shut = new Promise<void>((resolve) => (open = resolve));
  return { shut, open };
}
const soon = () => new Promise((resolve) => setTimeout(resolve, 20));

beforeEach(async () => {
  temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'flihub-mark-')));
  project = path.join(temp, 'z01-made-up');
  fs.mkdirSync(path.join(project, 'recordings'), { recursive: true });
  fs.writeFileSync(path.join(project, 'recordings', '01-1-intro.mov'), 'take');
  checked = [];
  const config = {
    projectsRootDirectory: temp,
    projectDirectory: project,
    activeProject: 'z01-made-up',
    fileExtensions: ['.mov'],
    availableTags: [],
    commonNames: [],
  } as unknown as Config;
  const web = express();
  web.use(express.json());
  web.use(
    '/api',
    createRoutes(
      new Map(),
      config,
      () => config,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      async (take) => {
        checked.push(take);
        return { status: 'ok', checkedAt: new Date().toISOString(), holes: [] } as never;
      }
    )
  );
  web.use(
    '/api',
    createStateRoutes(() => config, { emit: () => {} } as never)
  );
  server = createServer(web).listen(0, '127.0.0.1');
  await once(server, 'listening');
});

afterEach(() => {
  server.close();
  fs.rmSync(temp, { recursive: true, force: true });
});

describe('the busy mark', () => {
  it('jobs on one project take turns, and it stays busy until the last is done', async () => {
    const first = gate();
    const ran: string[] = [];
    const a = whileBusy(project, async () => {
      ran.push('first starts');
      await first.shut;
      ran.push('first ends');
    });
    const b = whileBusy(project, async () => void ran.push('second'));
    await soon();
    expect(ran).toEqual(['first starts']);
    expect(isBusy(project)).toBe(true);
    first.open();
    await Promise.all([a, b]);
    expect(ran).toEqual(['first starts', 'first ends', 'second']);
    expect(isBusy(project)).toBe(false);
  });

  it('a job that fails does not leave the project busy, or hold up the next', async () => {
    const a = whileBusy(project, async () => {
      throw new Error('no');
    });
    const b = whileBusy(project, async () => 'ran');
    await expect(a).rejects.toThrow('no');
    await expect(b).resolves.toBe('ran');
    expect(isBusy(project)).toBe(false);
  });

  it('waits for a write already under way before the job starts', async () => {
    const write = gate();
    const ran: string[] = [];
    const writing = writingTo(project, async () => {
      await write.shut;
      ran.push('written');
    });
    const job = whileBusy(project, async () => void ran.push('job'));
    await soon();
    expect(ran).toEqual([]);
    write.open();
    await Promise.all([writing, job]);
    expect(ran).toEqual(['written', 'job']);
  });

  it('refuses a write while busy, by any spelling of the folder', async () => {
    fs.symlinkSync(project, path.join(temp, 'alias'));
    await whileBusy(project, async () => {
      for (const dir of [project, `${project}/`, path.join(temp, 'alias')]) {
        await expect(writingTo(dir, async () => {})).rejects.toThrow(BUSY_MESSAGE);
      }
    });
  });

  it('a state route answers 409 with the sentence, and writes nothing', async () => {
    await whileBusy(project, async () => {
      const res = await request(server)
        .put('/api/projects/z01-made-up/title')
        .send({ title: 'A made-up title' });
      expect([res.status, res.body.error]).toEqual([409, BUSY_MESSAGE]);
    });
    expect(fs.existsSync(path.join(project, '.flihub-state.json'))).toBe(false);
  });

  it('the list starts no sound check for a busy project, and does once it is free', async () => {
    await whileBusy(project, async () => {
      expect((await request(server).get('/api/recordings')).body.recordings).toHaveLength(1);
      await soon();
    });
    expect(checked).toEqual([]);
    await request(server).get('/api/recordings');
    await soon();
    expect(checked).toHaveLength(1);
  });
});
