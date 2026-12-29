// A project may be on this Mac and on PUBLISHED at once, and every job that stops can be finished by
// pressing the same button again. Real temp folders, the real rsync, the real routes. Made-up projects only.
import { once } from 'node:events';
import * as fs from 'node:fs';
import { createServer, type Server } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Counts the copies running at once, for the lock test.
const copies = vi.hoisted(() => ({ now: 0, most: 0, then: null as null | (() => void), fail: false }));
vi.mock('child_process', async (original) => {
  const actual = await original<typeof import('child_process')>();
  const spawn = ((cmd: string, args: string[]) => {
    // A copy that does all its work and then reports that it failed.
    const proc =
      cmd === 'rsync' && copies.fail
        ? actual.spawn('sh', ['-c', 'rsync "$@"; exit 23', 'rsync', ...args])
        : actual.spawn(cmd, args);
    if (cmd === 'rsync') {
      copies.most = Math.max(copies.most, ++copies.now);
      proc.on('close', () => {
        copies.now--;
        // Something happens on the drive after the copy and before the checks.
        copies.then?.();
        copies.then = null;
      });
    }
    return proc;
  }) as typeof actual.spawn;
  return { ...actual, spawn };
});

import { createHoldRoutes } from '../routes/hold.js';
import { createStorageRoutes } from '../routes/storage.js';
import { removeTree } from '../utils/provenCopy.js';
import type { Config } from '../../../shared/types.js';

const CODE = 'z01-made-up';
const TAKE = 'recordings/01-1-intro.mov';
const SECOND = 'recordings/02-1-middle.mov';
let temp: string;
let projects: string;
let holding: string;
let local: string;
let held: string;
let archived: string;
let server: Server;

beforeEach(async () => {
  temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'flihub-copies-')));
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
  copies.fail = false;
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
const aside = (root: string, top = '-archive-older') => {
  const stamps = fs.readdirSync(path.join(root, top));
  expect(stamps).toEqual([expect.stringMatching(/^\d{8}-\d{6}$/)]);
  return path.join(top, stamps[0]);
};

const post = (verb: string) => request(server).post(`/p/${CODE}/${verb}`).send({});
const tree = async () => (await request(server).get(`/p/${CODE}/storage-tree`)).body;
const batch = (verb: string) =>
  request(server)
    .post(`/p/${verb}`)
    .send({ projects: [CODE] });
const ok = async (req: request.Test) => {
  const res = await req;
  expect([res.status, res.body.error]).toEqual([200, undefined]);
};
const refused = async (req: request.Test, words: string) => {
  const res = await req;
  expect(res.body.success).toBe(false);
  expect(res.body.error).toContain(words);
};

function project() {
  put(local, TAKE, 'first take');
  put(local, SECOND, 'second take');
  put(local, 'notes.md', 'notes');
}
async function unarchived() {
  project();
  await ok(post('archive'));
  await ok(post('unarchive'));
}
const wholeAt = (root: string) => {
  expect(text(root, TAKE)).toBe('first take');
  expect(text(root, SECOND)).toBe('second take');
  expect(text(root, 'notes.md')).toBe('notes');
};

describe('F1: on this Mac and on PUBLISHED is a normal state', () => {
  it('after Unarchive the copy is kept and nothing is Degraded', async () => {
    await unarchived();
    wholeAt(local);
    wholeAt(archived);
    expect(await tree()).toMatchObject({ state: 'active', archiveCopy: 'kept' });
    expect((await tree()).degraded).toBeUndefined();
    expect(there(local, '.flihub-unarchiving')).toBe(false);
  });

  it('Archive again moves what was edited or removed aside and frees the Mac', async () => {
    await unarchived();
    put(local, TAKE, 'edited since');
    fs.rmSync(path.join(local, SECOND));
    put(local, 'recordings/03-1-new.mov', 'new take');
    await ok(post('archive'));
    expect(there(local)).toBe(false);
    expect(text(archived, TAKE)).toBe('edited since');
    expect(text(archived, 'recordings/03-1-new.mov')).toBe('new take');
    expect(there(archived, SECOND)).toBe(false);
    expect(text(archived, path.join(aside(archived), TAKE))).toBe('first take');
    expect(text(archived, path.join(aside(archived), SECOND))).toBe('second take');
    expect(there(archived, '.flihub-archiving')).toBe(false);
  });

  it('a third round keeps the earlier moved files where they are', async () => {
    await unarchived();
    put(local, TAKE, 'edited once');
    await ok(post('archive'));
    const first = path.join(aside(archived), TAKE);
    await ok(post('unarchive'));
    fs.rmSync(path.join(local, '-archive-older'), { recursive: true });
    await new Promise((done) => setTimeout(done, 1100));
    await ok(post('archive'));
    expect(text(archived, first)).toBe('first take');
  });

  it('refuses, and deletes nothing, when a file the archive copy had is gone after the copy', async () => {
    await unarchived();
    put(archived, '-archive-older/20200101-000000/old.mov', 'an old take');
    copies.then = () => fs.rmSync(path.join(archived, '-archive-older/20200101-000000/old.mov'));
    await refused(post('archive'), 'no longer has -archive-older/20200101-000000/old.mov');
    wholeAt(local);
  });

  it('never merges into an -archive-older that is already there', async () => {
    await unarchived();
    for (let s = -2; s < 30; s++) {
      const d = new Date(Date.now() + s * 1000);
      const two = (n: number) => String(n).padStart(2, '0');
      const stamp =
        `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-` +
        `${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
      put(archived, path.join('-archive-older', stamp, TAKE), 'already here');
    }
    await refused(post('archive'), '-archive-older');
    wholeAt(local);
  });

  it('a Mac folder with no files never empties the archive copy', async () => {
    project();
    await ok(post('archive'));
    fs.mkdirSync(path.join(local, 'recordings'), { recursive: true });
    await ok(post('archive'));
    expect(there(local)).toBe(false);
    wholeAt(archived);
    expect(there(archived, '-archive-older')).toBe(false);
  });
});

describe('F2: an unfinished copy says so and the same button finishes it', () => {
  it('a refused Archive leaves the mark, the sentence, and Unarchive refuses', async () => {
    project();
    fs.chmodSync(path.join(local, 'notes.md'), 0o000);
    await refused(
      post('archive'),
      'Nothing was deleted. The archive copy on T7 is marked incomplete; Archive again to finish it.'
    );
    expect(await tree()).toMatchObject({ state: 'active', archiveCopy: 'incomplete' });
    expect((await tree()).degraded).toBeUndefined();
    await refused(post('unarchive'), 'The archive copy is incomplete; Archive again first.');
    fs.chmodSync(path.join(local, 'notes.md'), 0o644);
    await ok(post('archive'));
    wholeAt(archived);
  });

  it('an incomplete copy and no Mac folder is Degraded', async () => {
    put(archived, TAKE, 'first take');
    put(archived, '.flihub-archiving', 'x');
    expect(await tree()).toMatchObject({
      degraded: true,
      error: expect.stringContaining('incomplete and this Mac has no copy'),
    });
  });

  it('an unfinished Unarchive offers only Unarchive, which finishes it', async () => {
    project();
    await ok(post('archive'));
    put(local, '.flihub-unarchiving', 'x');
    put(local, TAKE, 'first take');
    expect(await tree()).toMatchObject({ state: 'archived', unarchiveIncomplete: true });
    for (const verb of ['archive', 'held-archive', 'hold']) {
      await refused(post(verb), "This Mac's copy is incomplete. Unarchive again to finish it.");
    }
    expect((await batch('batch-offload')).body.results[0].error).toContain('Unarchive again');
    await ok(post('unarchive'));
    wholeAt(local);
  });
});

describe('F3: a held copy left after an archive', () => {
  async function left() {
    project();
    await ok(post('archive'));
    put(held, TAKE, 'first take');
  }

  it('is finished by Archive', async () => {
    await left();
    expect(await tree()).toMatchObject({ state: 'archived', heldLeftover: true });
    expect((await tree()).degraded).toBeUndefined();
    await refused(post('unarchive'), 'A held copy is still on T7 HOLDING');
    await ok(post('archive'));
    expect(there(held)).toBe(false);
    wholeAt(archived);
  });

  it('is kept, and named, when the archive does not have one of its files', async () => {
    await left();
    put(held, 'recordings/only-held.mov', 'only there');
    expect((await tree()).degraded).toBe(true);
    await refused(post('archive'), 'Resolve via Finder');
    expect(text(held, 'recordings/only-held.mov')).toBe('only there');
  });

  it('is kept, and named, when one differs with the same size', async () => {
    await left();
    put(held, TAKE, 'FIRST TAKE');
    await refused(post('archive'), TAKE);
    expect(text(held, TAKE)).toBe('FIRST TAKE');
  });
});

describe('Archive again, with edits and removals in many folders', () => {
  const same = ['-trash/gone.mov', 'final/film.mp4', 'recordings/02-1-middle.mov'];
  const edited = ['assets/thumb.png', 'fli.project.json', 's3-staging/cut.mp4'];
  // rsync races itself on this layout about one time in seven when it removes while it copies.
  it('works every time, 60 times over', async () => {
    for (let i = 0; i < 60; i++) {
      fs.rmSync(archived, { recursive: true, force: true });
      for (const file of [...same, ...edited, TAKE]) put(archived, file, 'old');
      for (const file of same) put(local, file, 'old');
      for (const file of [...edited, 'recordings/09-1-added.mov']) put(local, file, 'edited since');
      await ok(post('archive'));
    }
  }, 60_000);
});

describe('a copy that fails', () => {
  it('deletes nothing here, even when every file got across', async () => {
    project();
    copies.fail = true;
    await refused(post('archive'), 'the copy failed');
    wholeAt(archived);
    wholeAt(local);
  });
});

describe('an empty project folder', () => {
  it('is refused before anything is written to the drive', async () => {
    fs.mkdirSync(local);
    await refused(post('archive'), 'there are no files in it');
    expect(there(archived)).toBe(false);
  });
});

describe('F4: Hold and batch offload refuse what is not theirs to copy', () => {
  it('a project that is not on this Mac says so, from both batch jobs', async () => {
    project();
    await ok(post('archive'));
    const gone = `${CODE} is not on this Mac any more (archived or moved). Nothing was copied.`;
    expect((await batch('batch-offload')).body.results[0].error).toBe(gone);
    expect((await batch('batch-delete-local')).body.results[0].error).toBe(gone);
  });

  it('queued behind an Archive: the sentence, and no HOLDING folder', async () => {
    project();
    put(local, 'big.bin', 'x'.repeat(50 * 1024 * 1024));
    let done = false;
    const archiving = post('archive').then((res) => ((done = true), res));
    while (!done && !there(archived, '.flihub-archiving')) await new Promise((r) => setImmediate(r));
    const offload = await batch('batch-offload');
    expect((await archiving).status).toBe(200);
    expect(offload.body.results[0].error).toBe(
      `${CODE} is not on this Mac any more (archived or moved). Nothing was copied.`
    );
    expect(there(held)).toBe(false);
  });

  it('a project with an archive copy, by every way in', async () => {
    await unarchived();
    const sentence = `${CODE} has an archive copy on T7 PUBLISHED; Archive it again instead.`;
    await refused(post('hold'), sentence);
    expect((await batch('batch-offload')).body.results[0].error).toBe(sentence);
    expect((await batch('batch-delete-local')).body.results[0].error).toBe(sentence);
    expect(there(held)).toBe(false);
    wholeAt(local);
  });
});

describe('F6: a stopped delete of the Mac copy is finished by Archive', () => {
  /** As a killed Archive leaves it: proved, noted, and part of the Mac folder already gone. */
  async function half() {
    project();
    await ok(post('archive'));
    put(local, TAKE, 'first take');
    put(local, '.flihub-removing', 'x');
  }

  it('says so, refuses Unarchive and Hold, and moves nothing aside', async () => {
    await half();
    expect(await tree()).toMatchObject({ state: 'active', macCopy: 'partial' });
    expect((await tree()).degraded).toBeUndefined();
    expect((await tree()).archiveCopy).toBeUndefined();
    await refused(
      post('unarchive'),
      `${CODE}'s Mac copy is half removed. Press Archive to finish first, then Unarchive.`
    );
    await refused(post('hold'), 'has an archive copy');
    await ok(post('archive'));
    expect(there(local)).toBe(false);
    wholeAt(archived);
    expect(there(archived, '-archive-older')).toBe(false);
  });

  it('takes a new take and an edit with it, even with the archiving note left', async () => {
    await half();
    put(archived, '.flihub-archiving', 'x');
    put(local, TAKE, 'edited after the stop');
    put(local, 'recordings/03-1-new.mov', 'new take');
    await ok(post('archive'));
    expect(text(archived, TAKE)).toBe('edited after the stop');
    expect(text(archived, path.join(aside(archived), TAKE))).toBe('first take');
    expect(text(archived, 'recordings/03-1-new.mov')).toBe('new take');
    expect(text(archived, SECOND)).toBe('second take');
    expect(there(archived, '.flihub-archiving')).toBe(false);
  });

  it.each(['', '.flihub-removing'])('empty folders left (%s) are removed', async (note) => {
    project();
    await ok(post('archive'));
    fs.mkdirSync(path.join(local, 'recordings'), { recursive: true });
    if (note) put(local, note, 'x');
    await ok(post('archive'));
    expect(there(local)).toBe(false);
    wholeAt(archived);
  });

  it('empty folders beside an incomplete archive copy are refused', async () => {
    project();
    await ok(post('archive'));
    fs.mkdirSync(local);
    put(local, '.flihub-removing', 'x');
    put(archived, '.flihub-archiving', 'x');
    await refused(post('archive'), 'archive copy is incomplete');
    expect(there(local)).toBe(true);
  });

  it('a held copy is proved and removed too, and its older file never lands on the newer', async () => {
    await half();
    put(held, TAKE, 'first take');
    put(held, SECOND, 'an older second');
    put(archived, '-held-older/20200101-000000/' + SECOND, 'an older second');
    expect((await tree()).degraded).toBeUndefined();
    await ok(post('archive'));
    expect(there(held)).toBe(false);
    expect(text(archived, SECOND)).toBe('second take');
  });
});

describe('the removal itself', () => {
  /** The folder's listing with the note first, the worst order for it. */
  const noteFirst = {
    ...fs.promises,
    readdir: (async (dir: string, options: { withFileTypes: true }) =>
      (await fs.promises.readdir(dir, options)).sort((a) =>
        a.name === '.flihub-removing' ? -1 : 1
      )) as unknown as typeof fs.promises.readdir,
  };

  it('keeps the note when it stops part way', async () => {
    project();
    put(local, '.flihub-removing', 'x');
    const stop = removeTree(local, noteFirst, async () => {
      throw new Error('stopped');
    });
    await expect(stop).rejects.toThrow('stopped');
    expect(there(local, '.flihub-removing')).toBe(true);
  });

  it('keeps the note, and the file, when one arrives mid-delete', async () => {
    project();
    put(local, '.flihub-removing', 'x');
    let arrived = false;
    const removal = removeTree(local, noteFirst, async () => {
      if (!arrived) put(local, 'late.mov', 'arrived mid-delete');
      arrived = true;
    });
    await expect(removal).rejects.toThrow();
    expect(there(local, '.flihub-removing')).toBe(true);
    expect(text(local, 'late.mov')).toBe('arrived mid-delete');
  });
});

describe('locks', () => {
  it('Archive and batch offload of one project never copy at once, 20 times', async () => {
    for (let i = 0; i < 20; i++) {
      put(local, TAKE, `take ${i}`);
      put(local, 'big.bin', 'x'.repeat(5 * 1024 * 1024));
      copies.most = 0;
      const [archive] = await Promise.all([post('archive'), batch('batch-offload')]);
      expect(archive.status).toBe(200);
      expect(copies.most).toBe(1);
      for (const dir of [archived, held, local]) fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});

// A Delete local or Delete holding that stopped halfway, then every button.
describe.each(['local', 'holding'] as const)('Delete %s stopped halfway', (side) => {
  const del = (what: 'local' | 'holding') =>
    request(server).delete(`/p/${CODE}/${what}`).send({ confirmCode: CODE });
  const presses: Record<string, () => request.Test> = {
    'delete local': () => del('local'),
    'delete holding': () => del('holding'),
    hold: () => post('hold'),
    'restore-held': () => post('restore-held'),
    'hold/restore': () =>
      request(server).post(`/p/${CODE}/hold/restore`).send({ confirmCode: CODE }),
    archive: () => post('archive'),
    'held-archive': () => post('held-archive'),
    unarchive: () => post('unarchive'),
    'batch-offload': () => batch('batch-offload'),
    'batch-delete-local': () => batch('batch-delete-local'),
  };

  async function halfway() {
    project();
    await ok(batch('batch-offload'));
    wholeAt(local);
    wholeAt(held);
    fs.rmSync(path.join(side === 'local' ? local : held, TAKE));
  }
  /** Every file at its own path, with its own words, in at least one copy. */
  const nothingLost = () => {
    for (const [file, body] of [
      [TAKE, 'first take'],
      [SECOND, 'second take'],
      ['notes.md', 'notes'],
    ]) {
      const kept = [local, held, archived].some((r) => there(r, file) && text(r, file) === body);
      expect([file, kept]).toEqual([file, true]);
    }
  };

  it.each(Object.keys(presses))('then %s: nothing is lost, never Degraded', async (name) => {
    await halfway();
    await presses[name]();
    nothingLost();
    expect((await tree()).degraded).toBeUndefined();
  });

  it.each(Object.keys(presses))('then %s twice, then Archive: one whole copy', async (name) => {
    await halfway();
    await presses[name]();
    await presses[name]();
    // The Archive button the screen shows: a held project has its own.
    await post((await tree()).state === 'held' ? 'held-archive' : 'archive');
    nothingLost();
    expect((await tree()).degraded).toBeUndefined();
    wholeAt(archived);
    expect(there(local)).toBe(false);
    expect(there(held)).toBe(false);
  });
});
