// Move takes to another project (take.move / .undo / .list): these are the only copies, so every case here checks the
// files themselves, by name, size and hash. Real temp folders only.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'fs-extra';
import path from 'node:path';
import {
  listMoves,
  markStoppedMoves,
  moveTakes,
  undoMove,
  type MovePoint,
} from '../utils/takeMove.js';
import { applySegmentOp } from '../utils/segmentOps.js';
import { isBusy, whileBusy } from '../utils/storageBusy.js';
import { isMoving } from '../utils/projectLock.js';
import {
  contents,
  deps,
  makeWorld,
  put,
  rec,
  snapshot,
  take,
  trs,
  type World,
} from './helpers.takeMove.js';

let w: World;
beforeEach(() => {
  w = makeWorld();
});
afterEach(() => fs.removeSync(w.dir));

const names = (project: string) =>
  fs
    .readdirSync(rec(project))
    .filter((f) => /\.(mov|mp4)$/.test(f))
    .sort();
const stateOf = (project: string) => fs.readJsonSync(path.join(project, '.flihub-state.json'));
const move = (takes: string[], extra: Record<string, unknown> = {}) => ({
  from: 'p01-source',
  to: 'p02-target',
  takes,
  ...extra,
});

/** A1's sitting: two made-up videos recorded into one project, the last take marked safe. */
function sitting(): string[] {
  for (const base of ['01-1-intro-a', '02-1-body-a', '03-1-intro-b', '04-1-body-b'])
    take(w.p1, base);
  put(
    path.join(w.p1, '.flihub-state.json'),
    JSON.stringify({ version: 1, recordings: { '04-1-body-b.mov': { safe: true } } }, null, 2)
  );
  return ['03-1-intro-b.mov', '04-1-body-b.mov'];
}

async function refusal(input: Parameters<typeof moveTakes>[0], extra = {}) {
  const before = snapshot(w);
  const result = await moveTakes(input, deps(w, extra));
  expect(result.refused, JSON.stringify(result)).toBeDefined();
  expect(snapshot(w)).toEqual(before);
  return result.refused!;
}

describe('names', () => {
  it('after, into an empty project: chapters start at 01 and gaps close up, sequences stay', async () => {
    for (const b of ['03-1-a', '03-2-a', '07-1-b-CTA']) take(w.p1, b);
    const r = await moveTakes(move(['07-1-b-CTA.mov', '03-2-a.mov', '03-1-a.mov']), deps(w));
    expect(r.refused).toBeUndefined();
    expect(names(w.p2)).toEqual(['01-1-a.mov', '01-2-a.mov', '02-1-b-CTA.mov']);
    expect(names(w.p1)).toEqual([]);
  });

  it('after, into a project with takes: the next chapters; an mp4 stays an mp4', async () => {
    take(w.p2, '05-1-there');
    take(w.p1, '02-3-here', 'mp4');
    await moveTakes(move(['02-3-here.mp4']), deps(w));
    expect(names(w.p2)).toEqual(['05-1-there.mov', '06-3-here.mp4']);
  });

  it('into a chapter: the next free sequences, in the takes’ order, and nothing there changes name', async () => {
    take(w.p2, '01-1-intro-b');
    take(w.p1, '05-1-intro-b');
    take(w.p1, '05-2-intro-b2');
    const r = await moveTakes(
      move(['05-2-intro-b2.mov', '05-1-intro-b.mov'], { place: { kind: 'into', chapter: '01' } }),
      deps(w)
    );
    expect(r.refused).toBeUndefined();
    expect(names(w.p2)).toEqual(['01-1-intro-b.mov', '01-2-intro-b.mov', '01-3-intro-b2.mov']);
  });

  it('into refuses takes from two chapters', async () => {
    take(w.p2, '01-1-x');
    take(w.p1, '02-1-a');
    take(w.p1, '03-1-b');
    const r = await refusal(
      move(['02-1-a.mov', '03-1-b.mov'], { place: { kind: 'into', chapter: '01' } })
    );
    expect(r.code).toBe('invalid');
  });

  it('a dry run answers the steps and what stays, and changes nothing', async () => {
    const takes = sitting();
    put(path.join(trs(w.p1), '03-chapter.txt'), 'combined');
    const before = snapshot(w);
    const r = await moveTakes(move(takes, { dryRun: true }), deps(w));
    expect(snapshot(w)).toEqual(before);
    expect(r.moveId).toBeNull();
    expect(r.steps.map((s) => [s.take, s.newName])).toEqual([
      ['03-1-intro-b.mov', '01-1-intro-b.mov'],
      ['04-1-body-b.mov', '02-1-body-b.mov'],
    ]);
    expect(r.steps[0]!.companions).toContain('hub/transcripts/03-1-intro-b.txt');
    expect(r.staysHere).toContain('hub/transcripts/03-chapter.txt');
    expect(fs.existsSync(w.movesDir)).toBe(false);
  });
});

describe('everything that belongs to a take', () => {
  it('moves transcripts, engine copies, images and the state entry, keeping the files themselves', async () => {
    const takes = sitting();
    put(path.join(w.p1, 'assets', 'images', '04-1-1-diagram.png'), 'png');
    const video = path.join(rec(w.p1), '04-1-body-b.mov');
    const transcript = path.join(trs(w.p1), '04-1-body-b.txt');
    const ino = fs.statSync(video).ino;
    const mtime = fs.statSync(transcript).mtimeMs;
    const all = contents(w).length;

    const r = await moveTakes(move(takes), deps(w));

    expect(r.refused).toBeUndefined();
    expect(fs.statSync(path.join(rec(w.p2), '02-1-body-b.mov')).ino).toBe(ino);
    expect(fs.statSync(path.join(trs(w.p2), '02-1-body-b.txt')).mtimeMs).toBe(mtime);
    expect(fs.existsSync(path.join(trs(w.p2), 'engines', '02-1-body-b.groq.txt'))).toBe(true);
    expect(fs.existsSync(path.join(w.p2, 'assets', 'images', '02-1-1-diagram.png'))).toBe(true);
    expect(stateOf(w.p2).recordings).toEqual({ '02-1-body-b.mov': { safe: true } });
    expect(stateOf(w.p1).recordings).toEqual({});
    expect(contents(w).length).toBe(all + 1); // the target's new state file
    const [entry] = await listMoves(undefined, w.movesDir);
    expect(entry).toMatchObject({
      by: 'agent:test',
      state: 'done',
      from: 'p01-source',
      to: 'p02-target',
    });
  });

  it('an image shared with a take that stays, stays', async () => {
    take(w.p1, '02-1-a');
    take(w.p1, '02-1-b');
    put(path.join(w.p1, 'assets', 'images', '02-1-1-shot.png'), 'png');
    const r = await moveTakes(move(['02-1-a.mov']), deps(w));
    expect(r.staysHere).toContain('assets/images/02-1-1-shot.png');
    expect(fs.existsSync(path.join(w.p1, 'assets', 'images', '02-1-1-shot.png'))).toBe(true);
  });

  it('a chapter override moves, renumbered, only when the whole chapter moves', async () => {
    take(w.p1, '03-1-a');
    take(w.p1, '03-2-a');
    const file = path.join(w.p1, '.chapter-overrides.json');
    const override = {
      chapter: 3,
      name: 'a',
      action: 'skip',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    put(file, JSON.stringify([override], null, 2));

    await moveTakes(move(['03-1-a.mov']), deps(w));
    expect(fs.readJsonSync(file)).toEqual([override]);
    expect(fs.existsSync(path.join(w.p2, '.chapter-overrides.json'))).toBe(false);

    await undoMove(undefined, deps(w));
    await moveTakes(move(['03-1-a.mov', '03-2-a.mov']), deps(w));
    expect(fs.readJsonSync(file)).toEqual([]);
    expect(fs.readJsonSync(path.join(w.p2, '.chapter-overrides.json'))).toEqual([
      { ...override, chapter: 1 },
    ]);
    await undoMove(undefined, deps(w));
    expect(fs.readJsonSync(file)).toEqual([override]);
  });

  it('refreshes a combined transcript that already exists, and makes none', async () => {
    take(w.p1, '03-1-a');
    take(w.p1, '03-2-a');
    take(w.p2, '01-1-z');
    put(path.join(trs(w.p1), '03-chapter.txt'), '03-1-a txt\n\n03-2-a txt');
    await moveTakes(move(['03-2-a.mov']), deps(w));
    expect(fs.readFileSync(path.join(trs(w.p1), '03-chapter.txt'), 'utf8')).toBe('03-1-a txt');
    expect(fs.existsSync(path.join(trs(w.p2), '02-chapter.txt'))).toBe(false);
  });
});

describe('refusals leave both projects byte for byte', () => {
  it.each([
    ['fli.cut.tour.json', { medias: [{ filePath: 'hub/recordings/03-1-intro-b.mov' }] }],
    ['fli.edit.tour.json', { sources: [{ uri: 'project:hub/recordings/03-1-intro-b.mov' }] }],
    ['.cache/flistudio/cut-draft.json', { clips: ['03-1-intro-b.mov'] }],
    ['fli.studio.cut-draft.json', { clips: ['03-1-intro-b.mov'] }],
  ])('in-a-cut: %s', async (file, body) => {
    const takes = sitting();
    put(path.join(w.p1, file), JSON.stringify(body));
    const r = await refusal(move(takes));
    expect(r.code).toBe('in-a-cut');
    expect(r.line).toContain(path.basename(file));
  });

  it('in-a-cut: the edit manifest, and a cut that cannot be read', async () => {
    const takes = sitting();
    const file = { filename: '03-1-intro-b.mov', sourceHash: 'h', copiedAt: 'x', sourceSize: 1 };
    put(
      path.join(w.p1, '.flihub-state.json'),
      JSON.stringify({
        version: 1,
        recordings: {},
        editManifest: { 'edit-1st': { lastCopied: null, files: [file] } },
      })
    );
    expect((await refusal(move(takes))).code).toBe('in-a-cut');
    fs.removeSync(path.join(w.p1, '.flihub-state.json'));
    put(path.join(w.p1, 'fli.edit.x.json'), '{');
    expect((await refusal(move(takes))).code).toBe('in-a-cut');
  });

  it('a segment change refuses a take in a fli.edit too (the one guard)', async () => {
    take(w.p1, '06-1-a');
    put(
      path.join(w.p1, 'fli.edit.tour.json'),
      JSON.stringify({ sources: [{ uri: 'project:hub/recordings/06-1-a.mov' }] })
    );
    const before = snapshot(w);
    await expect(
      applySegmentOp(
        w.p1,
        { mode: 'delete', chapter: '06', segment: 1 },
        { activeJob: null, queue: [] }
      )
    ).rejects.toThrow('fli.edit.tour.json');
    expect(snapshot(w)).toEqual(before);
  });

  it.each([
    ['a held copy of the target', 'drive/holding/p02-target/hub/recordings/x.mov'],
    ['an unfinished unarchive of the source', 'v-made-up/p01-source/.flihub-unarchiving'],
    ['a half-removed Mac copy', 'v-made-up/p01-source/.flihub-removing'],
    ['an unfinished archive copy', 'drive/published/p02-target/.flihub-archiving'],
  ])('not-on-mac: %s', async (_what, file) => {
    const takes = sitting();
    put(path.join(w.dir, file), 'x');
    expect((await refusal(move(takes))).code).toBe('not-on-mac');
  });

  it('a complete project that kept its archive copy (after Unarchive) still moves', async () => {
    const takes = sitting();
    put(path.join(w.dir, 'drive', 'published', 'p01-source', 'hub', 'recordings', 'x.mov'), 'kept');
    const r = await moveTakes(move(takes), deps(w));
    expect(r.refused).toBeUndefined();
  });

  it('busy: a storage job on either project', async () => {
    const takes = sitting();
    await whileBusy(w.p2, async () => {
      expect((await refusal(move(takes))).code).toBe('busy');
    });
    expect(isBusy(w.p2)).toBe(false);
  });

  it('a storage job cannot start on a project whose takes are moving', async () => {
    const takes = sitting();
    let ran = false;
    const attempts: Promise<unknown>[] = [];
    await moveTakes(
      move(takes),
      deps(w, {
        hook: (point, i) => {
          if (point !== 'start' || i !== 0) return;
          for (const project of [w.p1, w.p2]) {
            const attempt = whileBusy(project, async () => void (ran = true));
            attempts.push(
              attempt.then(
                () => 'ran',
                (e: Error) => e.message
              )
            );
          }
        },
      })
    );
    expect(await Promise.all(attempts)).toEqual([
      expect.stringContaining('moving'),
      expect.stringContaining('moving'),
    ]);
    expect(ran).toBe(false);
    await whileBusy(w.p1, async () => void (ran = true));
    expect(ran).toBe(true);
  });

  it('still-recording: the take grows between the two reads', async () => {
    const takes = sitting();
    const file = path.join(rec(w.p1), takes[0]!);
    const r = await moveTakes(
      move(takes),
      deps(w, { hook: (p) => void (p === 'settling' && fs.appendFileSync(file, 'more')) })
    );
    expect(r.refused?.code).toBe('still-recording');
    expect(names(w.p2)).toEqual([]);
    expect(names(w.p1)).toHaveLength(4);
  });

  it('transcribing: queued or running, matched by the full path', async () => {
    const takes = sitting();
    const job = (videoPath: string) => ({
      jobId: 'j',
      videoPath,
      videoFilename: path.basename(videoPath),
      status: 'queued' as const,
    });
    const mine = job(path.join(rec(w.p1), takes[0]!));
    expect((await refusal(move(takes), { queue: [mine] })).code).toBe('transcribing');
    expect((await refusal(move(takes), { activeJob: mine })).code).toBe('transcribing');
    const elsewhere = job(path.join(rec(w.p2), takes[0]!));
    const r = await moveTakes(move(takes, { dryRun: true }), deps(w, { queue: [elsewhere] }));
    expect(r.refused).toBeUndefined();
  });

  it('other-brand, no-target, same-project, not-a-take, state-unreadable', async () => {
    const takes = sitting();
    const other = path.join(w.dir, 'v-other');
    fs.ensureDirSync(path.join(other, 'q01-elsewhere'));
    expect(
      (await refusal(move(takes, { to: 'q01-elsewhere' }), { otherRoots: [other] })).code
    ).toBe('other-brand');
    expect((await refusal(move(takes, { to: '../v-other/q01-elsewhere' }))).code).toBe('no-target');
    const missing = await refusal(move(takes, { to: 'p09-nothing' }));
    expect(missing.code).toBe('no-target');
    expect(missing.line).toContain('project.create');
    expect((await refusal(move(takes, { to: 'p01-source' }))).code).toBe('same-project');
    expect((await refusal(move(['09-1-none.mov']))).code).toBe('not-a-take');
    expect((await refusal(move(['../../x.mov']))).code).toBe('not-a-take');
    put(path.join(w.p2, '.flihub-state.json'), '{ broken');
    expect((await refusal(move(takes))).code).toBe('state-unreadable');
  });

  it('other-drive: never a copy', async () => {
    const takes = sitting();
    const r = await refusal(move(takes), {
      devOf: (p: string) => (p.includes('p02-target') ? 2 : 1),
    });
    expect(r.code).toBe('other-drive');
  });

  it.each([
    ['a transcript', 'hub/transcripts/01-1-intro-b.srt'],
    ['an engine copy', 'hub/transcripts/engines/01-1-intro-b.groq.txt'],
    ['the trash', '-trash/01-1-intro-b.mov'],
    ['a trashed transcript', '-trash/01-1-intro-b.txt'],
  ])('clash with %s in the target, named', async (_what, where) => {
    const takes = sitting();
    put(path.join(w.p2, where), 'already there');
    const r = await refusal(move(takes));
    expect(r.code).toBe('clash');
    expect(r.line).toContain('01-1-intro-b');
  });
});

describe('two at once, and things arriving mid-move', () => {
  it('two presses: one moves, the other is told busy', async () => {
    const takes = sitting();
    const [a, b] = await Promise.all([
      moveTakes(move(takes), deps(w)),
      moveTakes(move(takes), deps(w)),
    ]);
    expect([a.refused?.code, b.refused?.code].sort()).toEqual(['busy', undefined]);
    expect(names(w.p2)).toHaveLength(2);
    expect(isMoving(w.p1) || isMoving(w.p2)).toBe(false);
  });

  it('a segment change waits for the move', async () => {
    const takes = sitting();
    const order: string[] = [];
    const moving = moveTakes(move(takes), deps(w, { settleMs: 30 })).then(() => order.push('move'));
    const op = applySegmentOp(
      w.p1,
      { mode: 'delete', chapter: '01', segment: 1 },
      { activeJob: null, queue: [] }
    ).then(() => order.push('segment'));
    await Promise.all([moving, op]);
    expect(order).toEqual(['move', 'segment']);
  });

  it('a file arriving in the target with a needed name: nothing is overwritten and everything goes back', async () => {
    const takes = sitting();
    const before = snapshot(w);
    const arrived = path.join(rec(w.p2), '02-1-body-b.mov');
    const r = await moveTakes(
      move(takes),
      deps(w, {
        hook: (point, i) => {
          if (point === 'start' && i === 0) put(arrived, 'somebody else');
        },
      })
    );
    expect(r.refused?.code).toBe('clash');
    expect(fs.readFileSync(arrived, 'utf8')).toBe('somebody else');
    fs.removeSync(arrived);
    expect(snapshot(w)).toEqual(before);
    expect((await listMoves(undefined, w.movesDir))[0]!.state).toBe('undone');
  });
});

describe('undo', () => {
  it('puts everything back, from the journal alone', async () => {
    const takes = sitting();
    const before = snapshot(w);
    const r = await moveTakes(move(takes), deps(w));
    const back = await undoMove(r.moveId!, deps(w));
    expect(back.refused).toBeUndefined();
    const after = snapshot(w);
    // the target's state file, now holding nothing, is the one new file: undo never deletes
    expect(after['p02-target/.flihub-state.json']).toBeDefined();
    delete after['p02-target/.flihub-state.json'];
    expect(after).toEqual(before);
    expect((await undoMove(undefined, deps(w))).refused?.code).toBe('nothing-to-undo');
  });

  it('refuses a take renamed in the target, and moves nothing', async () => {
    await moveTakes(move(sitting()), deps(w));
    fs.renameSync(
      path.join(rec(w.p2), '01-1-intro-b.mov'),
      path.join(rec(w.p2), '01-1-better.mov')
    );
    const before = snapshot(w);
    const r = await undoMove(undefined, deps(w));
    expect(r.refused?.code).toBe('changed');
    expect(r.refused?.line).toContain('01-1-intro-b.mov');
    expect(snapshot(w)).toEqual(before);
  });

  it('refuses when the source has a new take of the name, and moves nothing', async () => {
    await moveTakes(move(sitting()), deps(w));
    take(w.p1, '03-1-intro-b');
    const before = snapshot(w);
    const r = await undoMove(undefined, deps(w));
    expect(r.refused?.code).toBe('in-the-way');
    expect(r.refused?.line).toContain('03-1-intro-b');
    expect(snapshot(w)).toEqual(before);
  });

  it('moves a newer transcript back as it is, lists a missing one and what was made since', async () => {
    await moveTakes(move(sitting()), deps(w));
    fs.writeFileSync(path.join(trs(w.p2), '01-1-intro-b.txt.new'), 'better words');
    fs.renameSync(
      path.join(trs(w.p2), '01-1-intro-b.txt.new'),
      path.join(trs(w.p2), '01-1-intro-b.txt')
    );
    fs.removeSync(path.join(trs(w.p2), '01-1-intro-b.srt'));
    put(path.join(trs(w.p2), 'engines', '01-1-intro-b.later.txt'), 'made after');
    const r = await undoMove(undefined, deps(w));
    expect(r.refused).toBeUndefined();
    expect(fs.readFileSync(path.join(trs(w.p1), '03-1-intro-b.txt'), 'utf8')).toBe('better words');
    expect(r.missing).toEqual(['hub/transcripts/01-1-intro-b.srt']);
    expect(r.leftInTarget).toEqual(['hub/transcripts/engines/01-1-intro-b.later.txt']);
  });

  it('refuses a take now used in a cut in the target', async () => {
    await moveTakes(move(sitting()), deps(w));
    put(
      path.join(w.p2, 'fli.cut.new.json'),
      JSON.stringify({ medias: [{ filePath: 'hub/recordings/01-1-intro-b.mov' }] })
    );
    const before = snapshot(w);
    expect((await undoMove(undefined, deps(w))).refused?.code).toBe('in-a-cut');
    expect(snapshot(w)).toEqual(before);
  });
});

const child = fileURLToPath(new URL('./helpers.takeMoveKill.ts', import.meta.url));
const tsx = fileURLToPath(new URL('../../../node_modules/.bin/tsx', import.meta.url));

/** One move or undo in a process of its own that SIGKILLs itself where the job says. */
function killedChild(job: Record<string, unknown>): void {
  let signal: string | null = null;
  try {
    // under a time limit: a child that hangs must not hang the run
    execFileSync(
      'perl',
      ['-e', 'alarm 60; exec @ARGV', tsx, child, JSON.stringify({ world: w, ...job })],
      {
        stdio: 'pipe',
      }
    );
  } catch (error) {
    const e = error as { signal: string | null; status: number | null; stderr?: Buffer };
    // 137 is how a shell or a wrapper reports a child that died of SIGKILL
    signal = e.signal ?? (e.status === 137 ? 'SIGKILL' : `exit ${e.status}: ${String(e.stderr)}`);
  }
  expect(signal).toBe('SIGKILL');
}

describe('a killed move', () => {
  const killed = killedChild;

  const cases: Array<[MovePoint, number]> = [
    ['linked', 0],
    ['unlinked', 0],
    ['done', 1],
    ['unlinked', 6],
    ['state', 0],
  ];

  it.each(cases)(
    'at %s of step %i: nothing is lost and undo puts every file at its source name',
    async (point, step) => {
      const takes = sitting();
      const before = snapshot(w);
      killed({ input: move(takes), point, step });

      await markStoppedMoves(w.movesDir);
      expect((await listMoves(undefined, w.movesDir))[0]!.state).toBe('stopped');
      const blocked = await moveTakes(move(['01-1-intro-a.mov']), deps(w));
      expect(blocked.refused?.code).toBe('stopped-move');
      expect(blocked.refused?.line).toContain('Undo it first');

      const r = await undoMove(undefined, deps(w));
      expect(r.refused).toBeUndefined();
      const after = snapshot(w);
      delete after['p02-target/.flihub-state.json'];
      expect(after).toEqual(before);
    }
  );

  it('a killed undo is finished by pressing Undo again', async () => {
    const takes = sitting();
    const before = snapshot(w);
    await moveTakes(move(takes), deps(w));
    killed({ undo: true, point: 'linked', step: 3 });
    const r = await undoMove(undefined, deps(w));
    expect(r.refused).toBeUndefined();
    const after = snapshot(w);
    delete after['p02-target/.flihub-state.json'];
    expect(after).toEqual(before);
  });
});

// ── Round 2 ──────────────────────────────────────────────────────────────────────────────────────

const titles = (project: string) => {
  const file = path.join(project, '.flihub-state.json');
  return fs.existsSync(file) ? (stateOf(project).chapters ?? {}) : {};
};
const writeState = (project: string, chapters: Record<string, { title: string }>) =>
  put(
    path.join(project, '.flihub-state.json'),
    JSON.stringify({ version: 1, recordings: {}, chapters }, null, 2)
  );

describe('the two guards on the only copy', () => {
  it('a file swapped in under the source name between the two names is not removed', async () => {
    take(w.p1, '01-1-a');
    const src = path.join(rec(w.p1), '01-1-a.mov');
    const dst = path.join(rec(w.p2), '01-1-a.mov');
    const original = fs.readFileSync(src, 'utf8');
    let swapped = false;
    const r = await moveTakes(
      move(['01-1-a.mov']),
      deps(w, {
        hook: (point) => {
          if (point !== 'linked' || swapped || !fs.existsSync(dst)) return;
          swapped = true;
          fs.unlinkSync(src);
          fs.writeFileSync(src, 'somebody else');
        },
      })
    );
    expect(swapped).toBe(true);
    expect(fs.readFileSync(src, 'utf8')).toBe('somebody else');
    expect(fs.readFileSync(dst, 'utf8')).toBe(original);
    // both are there, so it must not say everything was put back
    expect(r.refused?.line).toContain('stopped partway');
    expect((await listMoves(undefined, w.movesDir))[0]!.state).toBe('stopped');
  });

  it.each([
    [
      'replaced by another file',
      (file: string) => {
        const size = fs.statSync(file).size;
        fs.writeFileSync(`${file}.new`, 'y'.repeat(size));
        fs.renameSync(`${file}.new`, file);
      },
    ],
    ['grown in place', (file: string) => fs.appendFileSync(file, 'more')],
  ])('undo refuses a target take %s under the same name', async (_what, change) => {
    await moveTakes(move(sitting()), deps(w));
    change(path.join(rec(w.p2), '01-1-intro-b.mov'));
    const before = snapshot(w);
    const r = await undoMove(undefined, deps(w));
    expect(r.refused?.code).toBe('changed');
    expect(snapshot(w)).toEqual(before);
  });
});

describe('chapter titles', () => {
  it('a whole chapter takes its title, renumbered; a stale title at the new number is not inherited', async () => {
    take(w.p1, '03-1-a');
    take(w.p1, '04-1-b');
    writeState(w.p1, { '03': { title: 'Three' }, '05': { title: 'Five' } });
    writeState(w.p2, { '01': { title: 'stale one' }, '02': { title: 'stale two' } });
    const before = snapshot(w);
    const r = await moveTakes(move(['03-1-a.mov', '04-1-b.mov']), deps(w));
    expect(r.refused).toBeUndefined();
    expect(r.titlesStay).toEqual([]);
    expect(titles(w.p2)).toEqual({ '01': { title: 'Three' } });
    expect(titles(w.p1)).toEqual({ '05': { title: 'Five' } });
    await undoMove(undefined, deps(w));
    expect(snapshot(w)).toEqual(before);
  });

  it('a part chapter leaves its title, and the dry run says so', async () => {
    take(w.p1, '03-1-a');
    take(w.p1, '03-2-a');
    writeState(w.p1, { '03': { title: 'Three' } });
    const dry = await moveTakes(move(['03-1-a.mov'], { dryRun: true }), deps(w));
    expect(dry.titlesStay).toEqual([{ chapter: '03', title: 'Three' }]);
    await moveTakes(move(['03-1-a.mov']), deps(w));
    expect(titles(w.p1)).toEqual({ '03': { title: 'Three' } });
    expect(titles(w.p2)).toEqual({});
  });

  it('into a chapter that has a title, the target keeps its own and the source title is said to stay', async () => {
    take(w.p2, '01-1-x');
    take(w.p1, '03-1-a');
    writeState(w.p1, { '03': { title: 'Three' } });
    writeState(w.p2, { '01': { title: 'Theirs' } });
    const r = await moveTakes(
      move(['03-1-a.mov'], { place: { kind: 'into', chapter: '01' } }),
      deps(w)
    );
    expect(r.titlesStay).toEqual([{ chapter: '03', title: 'Three' }]);
    expect(titles(w.p2)).toEqual({ '01': { title: 'Theirs' } });
    expect(titles(w.p1)).toEqual({ '03': { title: 'Three' } });
  });

  it('a title edited in the target after the move goes back with the takes', async () => {
    take(w.p1, '03-1-a');
    writeState(w.p1, { '03': { title: 'Three' } });
    await moveTakes(move(['03-1-a.mov']), deps(w));
    const state = stateOf(w.p2);
    state.chapters['01'].title = 'Better';
    put(path.join(w.p2, '.flihub-state.json'), JSON.stringify(state));
    await undoMove(undefined, deps(w));
    expect(titles(w.p1)).toEqual({ '03': { title: 'Better' } });
    expect(titles(w.p2)).toEqual({});
  });

  it.each([
    ['linked', 0],
    ['state', 0],
    ['done', 1],
  ] as Array<[MovePoint, number]>)(
    'killed at %s of step %i, undo restores both projects’ titles',
    async (point, step) => {
      const takes = sitting();
      writeState(w.p1, { '03': { title: 'Three' }, '01': { title: 'One' } });
      writeState(w.p2, { '01': { title: 'stale' } });
      const before = snapshot(w);
      killedChild({ input: move(takes), point, step });
      const r = await undoMove(undefined, deps(w));
      expect(r.refused).toBeUndefined();
      expect(snapshot(w)).toEqual(before);
    }
  );
});

describe('small ones', () => {
  it('undo after a kill counts only the takes that had moved', async () => {
    const takes = sitting();
    // five files a take: stop after the first take's files
    killedChild({ input: move(takes), point: 'done', step: 4 });
    const r = await undoMove(undefined, deps(w));
    expect(r.takes).toEqual(['03-1-intro-b.mov']);
  });

  it('a refused undo says its sentence once and that nothing was put back', async () => {
    await moveTakes(move(sitting()), deps(w));
    take(w.p1, '03-1-intro-b');
    const r = await undoMove(undefined, deps(w));
    expect(r.refused!.line.match(/has a new/g)).toHaveLength(1);
    expect(r.refused!.line).toContain('Nothing was put back.');
    fs.removeSync(path.join(w.p1, 'hub'));
    fs.ensureDirSync(rec(w.p1));
    put(
      path.join(w.p2, 'fli.cut.new.json'),
      JSON.stringify({ medias: [{ filePath: 'hub/recordings/01-1-intro-b.mov' }] })
    );
    const cut = await undoMove(undefined, deps(w));
    expect(cut.refused!.line).toContain('Nothing was put back.');
  });

  const folds = fs.existsSync(fileURLToPath(new URL('./TAKEMOVE.TEST.TS', import.meta.url)));
  it.skipIf(!folds)('a target named in the wrong case still locks the real folder', async () => {
    let locked = false;
    await moveTakes(
      { ...move(sitting()), to: 'P02-Target' },
      deps(w, {
        hook: (point, i) => void (point === 'start' && i === 0 && (locked = isMoving(w.p2))),
      })
    );
    expect(locked).toBe(true);
    expect((await listMoves(undefined, w.movesDir))[0]!.to).toBe('p02-target');
  });
});

// ── Round 3 ──────────────────────────────────────────────────────────────────────────────────────

describe('undo never calls a take put back while another file holds its name', () => {
  it('a companion gone from the target, its source name since taken', async () => {
    await moveTakes(move(sitting()), deps(w));
    // written before the other goes, so it cannot be given the freed inode number (Linux does that)
    put(path.join(trs(w.p1), '03-1-intro-b.srt'), 'somebody else');
    fs.removeSync(path.join(trs(w.p2), '01-1-intro-b.srt'));
    const before = snapshot(w);
    const r = await undoMove(undefined, deps(w));
    expect(r.refused?.code).toBe('in-the-way');
    expect(snapshot(w)).toEqual(before);
  });
});

describe('undo keeps a chapter title typed since the move', () => {
  async function movedThenRetitled(typed: string | null) {
    take(w.p1, '02-1-ttl');
    writeState(w.p1, { '02': { title: 'TTL old two' } });
    await moveTakes(move(['02-1-ttl.mov']), deps(w));
    if (typed === null) return;
    take(w.p1, '02-5-new');
    const state = stateOf(w.p1);
    state.chapters = { '02': { title: typed } };
    put(path.join(w.p1, '.flihub-state.json'), JSON.stringify(state));
  }

  it('keeps it, puts the takes back and names the older title', async () => {
    await movedThenRetitled('TTL typed since');
    const r = await undoMove(undefined, deps(w));
    expect(r.refused).toBeUndefined();
    expect(names(w.p1)).toEqual(['02-1-ttl.mov', '02-5-new.mov']);
    expect(titles(w.p1)).toEqual({ '02': { title: 'TTL typed since' } });
    expect(titles(w.p2)).toEqual({});
    expect(r.titlesNotRestored).toEqual([{ chapter: '02', title: 'TTL old two' }]);
  });

  it('with none typed, the old title comes back and nothing is named', async () => {
    await movedThenRetitled(null);
    const r = await undoMove(undefined, deps(w));
    expect(titles(w.p1)).toEqual({ '02': { title: 'TTL old two' } });
    expect(r.titlesNotRestored).toEqual([]);
  });
});
