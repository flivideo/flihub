// Delete only what is proved to be in the other copy. Real temp folders, the real rsync and the real
// routes; nothing stands in for the copy or the check. Made-up projects only.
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
import {
  deleteProven,
  driveIsThere,
  proveContained,
  proveCopy,
  removeTree,
  whyNot,
} from '../utils/provenCopy.js';
import type { Config } from '../../../shared/types.js';

const CODE = 'z01-made-up';
let temp: string;
let projects: string;
let holding: string;
let published: string;
let local: string;
let held: string;
let archived: string;
let server: Server;

beforeEach(async () => {
  temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'flihub-proven-')));
  projects = path.join(temp, 'projects');
  holding = path.join(temp, 'drive', 'youtube-HOLDING', 'test');
  published = path.join(temp, 'drive', 'youtube-PUBLISHED', 'test');
  for (const dir of [projects, holding, published]) fs.mkdirSync(dir, { recursive: true });
  local = path.join(projects, CODE);
  held = path.join(holding, CODE);
  archived = path.join(published, CODE);
  // Its own port on 127.0.0.1: left to supertest, another program holding the same port there answers.
  server = createServer(routes()).listen(0, '127.0.0.1');
  await once(server, 'listening');
});

afterEach(() => {
  server.close();
  openUp(temp);
  fs.rmSync(temp, { recursive: true, force: true });
});

function openUp(dir: string) {
  const st = fs.lstatSync(dir);
  if (st.isSymbolicLink()) return;
  fs.chmodSync(dir, st.isDirectory() ? 0o755 : 0o644);
  if (st.isDirectory()) for (const name of fs.readdirSync(dir)) openUp(path.join(dir, name));
}

function put(root: string, file: string, body: string) {
  const full = path.join(root, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, body);
}
const text = (root: string, file: string) => fs.readFileSync(path.join(root, file), 'utf8');
const there = (root: string, file = '') => fs.existsSync(path.join(root, file));

/** The same project on this Mac and in holding. */
function both(files: Record<string, string>) {
  for (const [file, body] of Object.entries(files)) {
    put(local, file, body);
    put(held, file, body);
  }
}

const app = () => server;

function routes() {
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
  return web;
}

const DELETES = {
  'delete local': async () => {
    const res = await request(app()).delete(`/p/${CODE}/local`).send({ confirmCode: CODE });
    return { ok: res.body.success === true, error: String(res.body.error), gone: local };
  },
  'delete holding': async () => {
    const res = await request(app()).delete(`/p/${CODE}/holding`).send({ confirmCode: CODE });
    return { ok: res.body.success === true, error: String(res.body.error), gone: held };
  },
  'batch delete local': async () => {
    const res = await request(app())
      .post('/p/batch-delete-local')
      .send({ projects: [CODE] });
    const [first] = res.body.results;
    return { ok: first.ok === true, error: String(first.error), gone: local };
  },
};

describe.each(Object.entries(DELETES))('%s', (_name, press) => {
  it('deletes when every file is the same on both sides', async () => {
    both({ 'recordings/01.mov': 'take one', 'notes.md': 'notes' });
    const res = await press();
    expect(res.ok).toBe(true);
    expect(there(res.gone)).toBe(false);
  });

  it.each([
    ['an older copy, so the count still matches', 'the older and shorter'],
    ['the same size with different contents', 'TAKE ONE'],
  ])('refuses %s', async (_what, other) => {
    both({ 'recordings/01.mov': 'take one' });
    put(held, 'recordings/01.mov', other);
    const res = await press();
    expect(res.ok).toBe(false);
    expect(res.error).toContain('recordings/01.mov');
    expect(res.error).toContain('Nothing was deleted');
    expect(text(local, 'recordings/01.mov')).toBe('take one');
    expect(text(held, 'recordings/01.mov')).toBe(other);
  });

  it.each(['an unreadable file', 'an unreadable folder'])(
    'refuses %s, and names it',
    async (what) => {
      both({ 'recordings/01.mov': 'take one', 'notes.md': 'notes' });
      const locked = what === 'an unreadable file' ? 'recordings/01.mov' : ('recordings' as const);
      fs.chmodSync(path.join(local, locked), 0o000);
      const res = await press();
      openUp(temp);
      expect(res.ok).toBe(false);
      // The status check of the batch button sees the unreadable folder first.
      if (!res.error.startsWith('invalid state')) expect(res.error).toContain(locked);
      expect(there(local, 'recordings/01.mov')).toBe(true);
      expect(there(held, 'recordings/01.mov')).toBe(true);
    }
  );
});

describe('the losses of 28 Dec, through the real routes', () => {
  const DROPPED = ['s3-staging/cut.mp4', '-trash/old.mov', 'recordings/-trash/deep.mov'];

  it('archive takes s3-staging/ and -trash/ with it, at any depth', async () => {
    put(local, 'recordings/01.mov', 'take one');
    for (const file of DROPPED) put(local, file, `only copy of ${file}`);
    const res = await request(app()).post(`/p/${CODE}/archive`).send({});
    expect(res.status).toBe(200);
    expect(there(local)).toBe(false);
    for (const file of DROPPED) expect(text(archived, file)).toBe(`only copy of ${file}`);
  });

  it('offload, delete local, archive from held: the transcript and project file survive', async () => {
    put(local, 'recordings/01.mov', 'take one');
    put(local, 'recording-transcripts/01.srt', 'words');
    put(local, 'fli.project.json', '{"made":"up"}');
    const offload = await request(app())
      .post('/p/batch-offload')
      .send({ projects: [CODE] });
    expect([offload.status, offload.body.results]).toEqual([
      200,
      [{ projectCode: CODE, ok: true }],
    ]);
    const gone = await request(app()).delete(`/p/${CODE}/local`).send({ confirmCode: CODE });
    expect([gone.status, gone.body.error]).toEqual([200, undefined]);
    expect(there(local)).toBe(false);
    const res = await request(app()).post(`/p/${CODE}/held-archive`).send({});
    expect([res.status, res.body.error]).toEqual([200, undefined]);
    expect(text(archived, 'recording-transcripts/01.srt')).toBe('words');
    expect(text(archived, 'fli.project.json')).toBe('{"made":"up"}');
    expect(there(held)).toBe(false);
  });

  it('restore-held brings back everything, and never overwrites a file that is here', async () => {
    put(local, 'notes.md', 'newer notes');
    put(held, 'notes.md', 'old');
    put(held, 'recordings/01.mov', 'take one');
    put(held, 'recording-transcripts/01.srt', 'words');
    put(held, 'fli.project.json', '{}');
    const res = await request(app()).post(`/p/${CODE}/restore-held`).send({});
    expect(res.status).toBe(200);
    expect(text(local, 'notes.md')).toBe('newer notes');
    expect(text(local, 'recording-transcripts/01.srt')).toBe('words');
    expect(text(local, 'fli.project.json')).toBe('{}');
    expect(text(local, 'recordings/01.mov')).toBe('take one');
    expect(text(held, 'notes.md')).toBe('old');
  });

  it('archive refuses an unreadable file and names it', async () => {
    put(local, 'recordings/01.mov', 'take one');
    put(local, 'notes.md', 'notes');
    fs.chmodSync(path.join(local, 'notes.md'), 0o000);
    const res = await request(app()).post(`/p/${CODE}/archive`).send({});
    openUp(temp);
    expect(res.status).toBe(500);
    expect(res.body.error).toMatch(/^Not archived: .*couldn't be read \(notes\.md\)/);
    expect(res.body.error).toContain('Nothing was deleted');
    expect(text(local, 'notes.md')).toBe('notes');
    expect(text(local, 'recordings/01.mov')).toBe('take one');
  });

  it('a copy that fails halfway deletes nothing', async () => {
    put(local, 'recordings/01.mov', 'take one');
    put(local, 'notes.md', 'notes');
    // A folder where a file has to go: rsync copies the rest and fails on this one.
    fs.mkdirSync(path.join(archived, 'notes.md', 'in-the-way'), { recursive: true });
    const res = await request(app()).post(`/p/${CODE}/archive`).send({});
    openUp(temp);
    expect(res.status).toBe(500);
    expect(res.body.error).toContain('1 file is not on the T7 (notes.md)');
    expect(res.body.error).toContain('partial copy is left');
    expect(there(archived, 'recordings/01.mov')).toBe(true);
    expect(text(local, 'recordings/01.mov')).toBe('take one');
    expect(text(local, 'notes.md')).toBe('notes');
  });

  it('hold leaves an empty heavy folder where it is and still holds the rest', async () => {
    put(local, 'recordings/01.mov', 'take one');
    fs.mkdirSync(path.join(local, 'final'));
    const res = await request(app()).post(`/p/${CODE}/hold`).send({});
    expect([res.status, res.body.error]).toEqual([200, undefined]);
    expect(there(local, 'recordings')).toBe(false);
    expect(there(local, 'final')).toBe(true);
    expect(text(held, 'recordings/01.mov')).toBe('take one');
  });
});

describe('the macOS files', () => {
  it('on one side only, they still pass', async () => {
    both({ 'recordings/01.mov': 'take one' });
    put(local, '.DS_Store', 'junk');
    put(held, 'recordings/._01.mov', 'junk');
    expect((await proveCopy(local, held)).ok).toBe(true);
  });

  it('a FOLDER with such a name is copied and checked', async () => {
    put(local, 'recordings/01.mov', 'take one');
    put(local, '._x/kept.txt', 'kept');
    put(local, '.DS_Store', 'junk');
    const res = await request(app()).post(`/p/${CODE}/archive`).send({});
    expect([res.status, res.body.error]).toEqual([200, undefined]);
    expect(text(archived, '._x/kept.txt')).toBe('kept');
    expect(there(archived, '.DS_Store')).toBe(false);
  });
});

describe('what counts as proof', () => {
  it('a file extra on either side refuses, unless only containment is asked', async () => {
    both({ 'a.mov': 'a' });
    put(held, 'b.mov', 'b');
    expect((await proveCopy(local, held)).extra).toEqual(['b.mov']);
    expect((await proveCopy(held, local)).missing).toEqual(['b.mov']);
    expect((await proveContained(local, held)).ok).toBe(true);
    expect((await proveContained(held, local)).ok).toBe(false);
  });

  it('compares links as links, and never follows them', async () => {
    both({ 'a.mov': 'a' });
    fs.symlinkSync('a.mov', path.join(local, 'link'));
    fs.symlinkSync('a.mov', path.join(held, 'link'));
    expect((await proveCopy(local, held)).ok).toBe(true);
    fs.rmSync(path.join(held, 'link'));
    fs.symlinkSync('b.mov', path.join(held, 'link'));
    expect((await proveCopy(local, held)).different).toEqual(['link']);
    fs.rmSync(path.join(held, 'link'));
    put(held, 'link', 'a');
    expect((await proveCopy(local, held)).different).toEqual(['link']);
  });

  it('needs at least one file', async () => {
    fs.mkdirSync(local);
    fs.mkdirSync(held);
    const proof = await proveCopy(local, held);
    expect([proof.ok, proof.problem]).toEqual([false, 'there are no files in it']);
  });

  it('never proves a folder against itself, by a link or one inside the other', async () => {
    put(local, 'a.mov', 'a');
    expect((await proveCopy(local, local)).ok).toBe(false);
    put(local, 'inner/a.mov', 'a');
    expect((await proveContained(path.join(local, 'inner'), local)).ok).toBe(false);
    fs.symlinkSync(local, held);
    expect((await proveCopy(local, held)).ok).toBe(false);
    fs.rmSync(held);
    fs.symlinkSync(projects, path.join(temp, 'alias'));
    expect((await proveCopy(local, path.join(temp, 'alias', CODE))).problem).toContain(
      'same folder'
    );
  });

  // The T7 is exFAT, and macOS hands its names back spelled the other way: é as e plus an accent.
  it('matches a name spelled composed on one side and decomposed on the other', async () => {
    const name = 'recordings/01 caf\u00e9.mov';
    put(local, name.normalize('NFC'), 'take one');
    put(held, name.normalize('NFD'), 'take one');
    expect((await proveCopy(local, held)).ok).toBe(true);
    put(held, name.normalize('NFD'), 'TAKE ONE');
    expect((await proveCopy(local, held)).different).toHaveLength(1);
  });

  // Only a disk that keeps both spellings can hold such a pair: CI's can, a Mac's cannot.
  it.runIf(process.platform === 'linux')(
    'refuses two names that differ only in spelling',
    async () => {
      for (const root of [local, held]) {
        put(root, 'caf\u00e9.mov'.normalize('NFC'), 'one');
        put(root, 'caf\u00e9.mov'.normalize('NFD'), 'two');
      }
      expect((await proveCopy(local, held)).ok).toBe(false);
    }
  );

  it('refuses a copy that is only a link to a folder somewhere else', async () => {
    put(local, 'a.mov', 'a');
    put(path.join(temp, 'elsewhere'), 'a.mov', 'a');
    fs.symlinkSync(path.join(temp, 'elsewhere'), held);
    expect((await proveCopy(local, held)).problem).toBe('the copy is not a real folder');
  });

  it('a folder that cannot be listed on either side refuses, and is named', async () => {
    both({ 'a.mov': 'a', 'locked/b.mov': 'b' });
    fs.chmodSync(path.join(local, 'locked'), 0o000);
    fs.chmodSync(path.join(held, 'locked'), 0o000);
    const proof = await proveCopy(local, held);
    expect([proof.ok, proof.unreadable]).toEqual([false, ['locked']]);
  });

  it('names up to five files', async () => {
    for (let i = 1; i <= 7; i++) put(local, `${i}.mov`, 'a');
    fs.mkdirSync(held);
    const why = whyNot(await proveCopy(local, held), 'this Mac', 'the T7');
    expect(why).toMatch(/^7 files are not on the T7 \((\d\.mov, ){5}\.\.\.\)$/);
    expect(why.match(/\.mov/g)).toHaveLength(5);
  });
});

describe('between the fingerprint and the delete', () => {
  const proven = async () => {
    both({ 'recordings/01.mov': 'take one', 'notes.md': 'notes' });
    const proof = await proveCopy(local, held);
    expect(proof.ok).toBe(true);
    return proof;
  };

  it.each([
    ['a file changed here', () => put(local, 'notes.md', 'NOTES')],
    ['a file added here', () => put(local, 'new.mov', 'new take')],
    ['a file removed here', () => fs.rmSync(path.join(local, 'notes.md'))],
    ['a file changed in the other copy', () => put(held, 'notes.md', 'NOTES')],
    ['a file removed from the other copy', () => fs.rmSync(path.join(held, 'notes.md'))],
  ])('%s: refuses', async (_what, harm) => {
    const proof = await proven();
    await new Promise((r) => setTimeout(r, 20));
    harm();
    const result = await deleteProven(proof, projects);
    // Seen before the removal starts, so not one file goes: the last look alone would stop partway.
    expect(result).toMatchObject({
      ok: false,
      reason: expect.stringContaining('changed'),
      after: 'Nothing was deleted.',
    });
    expect(there(local, 'recordings/01.mov')).toBe(true);
  });

  it('the drive goes away: refuses', async () => {
    const proof = await proven();
    fs.renameSync(path.join(temp, 'drive'), path.join(temp, 'unplugged'));
    expect(await deleteProven(proof, projects)).toEqual({
      ok: false,
      reason: 'the drive is not there any more',
      after: 'Nothing was deleted.',
    });
    expect(there(local, 'recordings/01.mov')).toBe(true);
  });

  it('a proof that failed removes nothing', async () => {
    const proof = await proven();
    expect(await deleteProven({ ...proof, ok: false }, projects)).toMatchObject({ ok: false });
    expect(there(local)).toBe(true);
  });

  it('a folder that is not inside the root, with links followed, stays', async () => {
    put(path.join(temp, 'elsewhere', CODE), 'a.mov', 'a');
    fs.symlinkSync(path.join(temp, 'elsewhere'), path.join(projects, 'way-out'));
    put(held, 'a.mov', 'a');
    const proof = await proveCopy(path.join(projects, 'way-out', CODE), held);
    expect(proof.ok).toBe(true);
    expect(await deleteProven(proof, projects)).toMatchObject({
      ok: false,
      reason: expect.stringContaining('not inside'),
    });
    expect(there(path.join(temp, 'elsewhere', CODE), 'a.mov')).toBe(true);
  });
});

describe('while a copy is being removed', () => {
  const MANY = 300;
  /** Both copies, with `z/last.mov` the last file to go. */
  function many() {
    both(Object.fromEntries(Array.from({ length: MANY }, (_, i) => [`a/${i}.txt`, `a ${i}`])));
    both({ 'z/last.mov': 'last take' });
  }
  /** Do `act` once the first files have gone. */
  async function partway(act: () => void) {
    while (there(local, 'a/0.txt') && there(local, `a/${MANY - 1}.txt`)) {
      await new Promise((resolve) => setImmediate(resolve));
    }
    act();
  }

  it.each([
    ['a new file arrives here', () => put(local, 'z/new.mov', 'new take'), 'z/new.mov', 'new take'],
    [
      'a file here is written to',
      () => put(local, 'z/last.mov', 'edited!!!'),
      'z/last.mov',
      'edited!!!',
    ],
    ['the other copy goes', () => fs.rmSync(held, { recursive: true }), 'z/last.mov', 'last take'],
  ])('%s: it stops, and that file stays', async (_what, act, file, body) => {
    many();
    const proof = await proveCopy(local, held);
    const [result] = await Promise.all([deleteProven(proof, projects), partway(act)]);
    expect(result).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/only partly removed \(.* changed after being checked\)/),
      after: 'Every file that was removed had first been checked against the other copy.',
    });
    expect(text(local, file)).toBe(body);
  });

  it('both copies deleted at the same moment: one goes, the other stays whole', async () => {
    both({ 'recordings/01.mov': 'take one', 'notes.md': 'notes' });
    const proofs = await Promise.all([proveCopy(local, held), proveCopy(held, local)]);
    const results = await Promise.all([
      deleteProven(proofs[0], projects),
      deleteProven(proofs[1], holding),
    ]);
    expect(results.map((r) => r.ok)).toEqual([true, false]);
    expect(text(held, 'recordings/01.mov')).toBe('take one');
    expect(text(held, 'notes.md')).toBe('notes');
  });

  it('two names of one file are both removed', async () => {
    both({ 'a.mov': 'take one' });
    fs.linkSync(path.join(local, 'a.mov'), path.join(local, 'b.mov'));
    put(held, 'b.mov', 'take one');
    expect(await deleteProven(await proveCopy(local, held), projects)).toEqual({ ok: true });
  });
});

describe('written through to the drive', () => {
  it('every file of the other copy, and its folders, before anything is removed', async () => {
    both({ 'recordings/01.mov': 'take one', 'notes.md': 'notes' });
    const proof = await proveCopy(local, held);
    const probe = await fs.promises.open(path.join(held, 'notes.md'), 'r');
    const handles = Object.getPrototypeOf(probe) as { sync(): Promise<void>; fd: number };
    await probe.close();
    const real = handles.sync;
    const synced: number[] = [];
    handles.sync = async function (this: { fd: number }) {
      expect(there(local, 'recordings/01.mov') && there(local, 'notes.md')).toBe(true);
      synced.push(fs.fstatSync(this.fd).ino);
      return real.call(this);
    };
    try {
      expect(await deleteProven(proof, projects)).toEqual({ ok: true });
    } finally {
      handles.sync = real;
    }
    const wanted = ['notes.md', 'recordings/01.mov', 'recordings', ''].map(
      (name) => fs.statSync(path.join(held, name)).ino
    );
    expect(synced).toEqual(expect.arrayContaining(wanted));
  });

  it('a drive that cannot do it: nothing is removed', async () => {
    both({ 'notes.md': 'notes' });
    const proof = await proveCopy(local, held);
    const probe = await fs.promises.open(path.join(held, 'notes.md'), 'r');
    const handles = Object.getPrototypeOf(probe) as { sync(): Promise<void> };
    await probe.close();
    const real = handles.sync;
    handles.sync = () => Promise.reject(new Error('EIO'));
    try {
      expect(await deleteProven(proof, projects)).toMatchObject({
        ok: false,
        reason: expect.stringContaining('could not be written through'),
        after: 'Nothing was deleted.',
      });
    } finally {
      handles.sync = real;
    }
    expect(text(local, 'notes.md')).toBe('notes');
  });
});

describe('an archive that is already there', () => {
  it('one folder in it that cannot be read is enough to refuse', async () => {
    put(archived, 'final/film.mp4', 'film');
    fs.chmodSync(path.join(archived, 'final'), 0o000);
    put(local, 'recordings/01.mov', 'take one');
    expect((await request(app()).post(`/p/${CODE}/archive`).send({})).status).toBe(409);
    expect(there(archived, 'recordings')).toBe(false);
  });

  it.each(['archive', 'held-archive'])('%s never writes over one it cannot read', async (verb) => {
    put(archived, 'notes.md', 'archived notes');
    put(archived, 'final/film.mp4', 'film');
    fs.chmodSync(path.join(archived, 'final'), 0o000);
    put(verb === 'archive' ? local : held, 'recordings/01.mov', 'take one');
    put(local, 'notes.md', 'newer notes');
    const res = await request(app()).post(`/p/${CODE}/${verb}`).send({});
    expect(res.status).toBe(409);
    expect(text(archived, 'notes.md')).toBe('archived notes');
  });
});

it('the older Restore never writes over a file that is here', async () => {
  put(held, 'notes.md', 'held notes');
  fs.utimesSync(path.join(held, 'notes.md'), 1e9, 1e9);
  put(held, 'recordings/01.mov', 'take one');
  put(local, 'notes.md', 'newer notes');
  expect((await request(app()).post(`/p/${CODE}/hold/restore`).send({})).status).toBe(200);
  expect(text(local, 'notes.md')).toBe('newer notes');
  expect(text(local, 'recordings/01.mov')).toBe('take one');
});

describe('removing', () => {
  // exFAT, seen on a disk image: a name is listed decomposed and removed only as it was made.
  it('removes a file the drive lists in another spelling than it will remove', async () => {
    put(local, 'recordings/01 caf\u00e9.mov'.normalize('NFC'), 'x');
    const stubborn = {
      readdir: (async (dir: string) =>
        fs.readdirSync(dir, { withFileTypes: true }).map((entry) => ({
          name: entry.name.normalize('NFD'),
          isDirectory: () => entry.isDirectory(),
        }))) as never,
      unlink: async (file: fs.PathLike) => {
        const made = String(file) === String(file).normalize('NFC');
        if (!made) throw Object.assign(new Error('gone'), { code: 'ENOENT' });
        await fs.promises.unlink(file);
      },
      rmdir: fs.promises.rmdir,
    };
    await removeTree(local, stubborn);
    expect(there(local)).toBe(false);
  });

  it('removes a link and never what it points at', async () => {
    put(path.join(temp, 'elsewhere'), 'a.mov', 'a');
    put(local, 'b.mov', 'b');
    fs.symlinkSync(path.join(temp, 'elsewhere'), path.join(local, 'way'));
    await removeTree(local);
    expect(there(local)).toBe(false);
    expect(there(path.join(temp, 'elsewhere'), 'a.mov')).toBe(true);
  });

  it('says so when a removal stops partway, and never that nothing was deleted', async () => {
    put(local, 'recordings/01.mov', 'take one');
    put(local, 'notes.md', 'notes');
    fs.chmodSync(path.join(local, 'recordings'), 0o500);
    const res = await request(app()).post(`/p/${CODE}/archive`).send({});
    openUp(temp);
    expect(res.status).toBe(500);
    expect(res.body.error).toContain('only partly removed');
    expect(res.body.error).not.toContain('Nothing was deleted');
    expect(text(archived, 'recordings/01.mov')).toBe('take one');
    expect(text(archived, 'notes.md')).toBe('notes');
  });
});

describe('is the drive there', () => {
  const volumes = () => path.join(temp, 'Volumes');
  const deep = (name: string, ...rest: string[]) => path.join(volumes(), name, ...rest);
  beforeEach(() => fs.mkdirSync(volumes()));

  it.each([
    ['one folder deep', ['voz']],
    ['two folders deep', ['youtube-HOLDING', 'voz']],
  ])('a brand %s', async (_what, rest) => {
    // Missing.
    expect(await driveIsThere(deep('T7', ...rest), volumes())).toBe(false);
    // A plain folder left behind with the drive's name, on the same device.
    fs.mkdirSync(deep('T7', ...rest), { recursive: true });
    expect(await driveIsThere(deep('T7', ...rest), volumes())).toBe(false);
    // A link.
    fs.symlinkSync(deep('T7'), deep('Alias'));
    expect(await driveIsThere(deep('Alias', ...rest), volumes())).toBe(false);
    // A folder on its own device is a drive: only the device number is made up here.
    const plugged = {
      lstat: (async (p: string) => ({
        ...fs.lstatSync(p),
        isDirectory: () => true,
        dev: -1,
      })) as never,
      stat: fs.promises.stat,
    };
    expect(await driveIsThere(deep('T7', ...rest), volumes(), plugged)).toBe(true);
  });

  it('a named drive under the real /Volumes that is not plugged in', async () => {
    expect(await driveIsThere('/Volumes/flihub-test-no-such-drive/voz')).toBe(false);
  });
});
