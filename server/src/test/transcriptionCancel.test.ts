// Cancel a queued transcription (David 2026-12-06: a stuck CrisperWhisper job, ~10 min, no way to stop it).
// POST /api/transcriptions/cancel {jobId}: a FliHub queue entry goes at once (FliTools never had it); the active job
// and a watched pass 2 go through FliTools' transcribe.cancel, which cancels only a QUEUED edit-grade job. Every
// refusal comes back with its reason — never a silent success (FR-159 rule).
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createTranscriptionRoutes } from '../routes/transcriptions.js';
import { getProjectPaths } from '../../../shared/paths.js';
import { FlitoolsError, type FlitoolsClient, type FlitoolsJobView } from '../utils/flitoolsClient.js';
import type { Config, TranscriptionsResponse } from '../../../shared/types.js';

let tmp: string;
let project: string;
let config: Config;
let paths: ReturnType<typeof getProjectPaths>;
const stops: Array<() => void> = [];

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cancel-'));
  project = path.join(tmp, 'e01-test');
  fs.mkdirSync(path.join(project, 'recordings'), { recursive: true });
  config = { projectDirectory: project, projectsRootDirectory: tmp } as unknown as Config;
  paths = getProjectPaths(project);
});
afterEach(() => {
  stops.splice(0).forEach((s) => s());
  fs.rmSync(tmp, { recursive: true, force: true });
});

function take(name: string): string {
  const p = path.join(paths.recordings, name);
  fs.writeFileSync(p, 'take');
  return p;
}

/** A FliTools the test drives. `first` is what each submit answers; cancel follows the real rule. */
function drivenFlitools(first: (id: string) => FlitoolsJobView) {
  const views = new Map<string, FlitoolsJobView>();
  const cancels: string[] = [];
  let n = 0;
  let down = false;
  const client: FlitoolsClient = {
    baseUrl: 'http://fake-flitools',
    async submit() {
      const id = `j${++n}`;
      const v = first(id);
      views.set(id, v);
      if (v.upgrade?.jobId) views.set(v.upgrade.jobId, { id: v.upgrade.jobId, status: v.upgrade.status as 'queued' });
      return v;
    },
    async job(id) {
      const v = views.get(id);
      if (!v) throw new FlitoolsError(`no job ${id}`, 'job-not-found');
      return v;
    },
    async cancel(id) {
      cancels.push(id);
      if (down) throw new FlitoolsError('FliTools is not reachable at http://fake-flitools (ECONNREFUSED)', 'unavailable');
      const v = views.get(id);
      if (!v) throw new FlitoolsError(`FliTools has no job ${id}`, 'job-not-found');
      if (v.status !== 'queued') {
        throw new FlitoolsError(`Job ${id} is ${v.status}, not queued: a job that is running (CrisperWhisper, or handed to the pass-2 server) is not interrupted.`, 'refused');
      }
      views.set(id, { id, status: 'failed', phase: 'cancelled', error: 'cancelled' });
      return { id, cancelled: true, status: 'failed' };
    },
  };
  return { client, views, cancels, setDown: (d: boolean) => (down = d) };
}

function appWith(client: FlitoolsClient) {
  const app = express();
  app.use(express.json());
  const io = { emit: () => undefined } as never;
  const r = createTranscriptionRoutes(
    () => config,
    io,
    client,
    { pollMs: 1, sleep: () => new Promise((res) => setTimeout(res, 2)) },
    { stateFile: null, pass2PollMs: 0 }
  );
  stops.push(r.killActiveProcess);
  app.use('/api/transcriptions', r.router);
  return { app, routes: r };
}

async function state(app: express.Express): Promise<TranscriptionsResponse> {
  return (await request(app).get('/api/transcriptions')).body;
}
async function until(app: express.Express, ok: (s: TranscriptionsResponse) => boolean): Promise<TranscriptionsResponse> {
  let s = await state(app);
  for (let i = 0; i < 200 && !ok(s); i++) {
    await new Promise((r) => setTimeout(r, 5));
    s = await state(app);
  }
  return s;
}

describe('POST /api/transcriptions/cancel', () => {
  it("a job still in FliHub's queue is removed and never reaches FliTools", async () => {
    const ft = drivenFlitools((id) => ({ id, status: 'running', phase: 'transcribing' }));
    const { app } = appWith(ft.client);
    take('01-1-intro.mov');
    take('01-2-setup.mov');
    await request(app).post('/api/transcriptions/queue').send({ videoPath: path.join(paths.recordings, '01-1-intro.mov') });
    await request(app).post('/api/transcriptions/queue').send({ videoPath: path.join(paths.recordings, '01-2-setup.mov') });
    const before = await until(app, (s) => !!s.active?.flitools);
    const waiting = before.queue[0]!;
    expect(waiting.videoFilename).toBe('01-2-setup.mov');

    const res = await request(app).post('/api/transcriptions/cancel').send({ jobId: waiting.jobId });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, cancelled: true, where: 'flihub-queue' });
    expect(ft.cancels).toEqual([]); // FliTools never had it

    const after = await state(app);
    expect(after.queue).toEqual([]);
    expect(after.recent[0]).toMatchObject({ videoFilename: '01-2-setup.mov', status: 'error', cancelled: true });
  });

  it('the active job, queued in FliTools: FliTools cancels it and the job ends as cancelled, not an engine failure', async () => {
    const ft = drivenFlitools((id) => ({ id, status: 'queued', phase: 'waiting for memory: 13.0 GiB available, needs 14' }));
    const { app } = appWith(ft.client);
    take('01-1-intro.mov');
    take('02-1-payroll.mov');
    await request(app).post('/api/transcriptions/queue').send({ videoPath: path.join(paths.recordings, '01-1-intro.mov') });
    await request(app).post('/api/transcriptions/queue').send({ videoPath: path.join(paths.recordings, '02-1-payroll.mov') });
    const s = await until(app, (x) => x.active?.flitools?.status === 'queued');
    expect(s.active!.flitools!.phase).toContain('waiting for memory');

    const res = await request(app).post('/api/transcriptions/cancel').send({ jobId: s.active!.jobId });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, cancelled: true, where: 'flitools' });
    expect(ft.cancels).toEqual(['j1']);

    // The queue behind it moves on (David's 02-1 waited behind 01-1)
    const after = await until(app, (x) => x.recent.some((j) => j.videoFilename === '01-1-intro.mov'));
    const done = after.recent.find((j) => j.videoFilename === '01-1-intro.mov')!;
    expect(done).toMatchObject({ status: 'error', cancelled: true });
    expect(done.error).toBe('Cancelled while queued in FliTools (no transcript made)');
    expect(after.active?.videoFilename).toBe('02-1-payroll.mov');
  });

  it('a running job is refused with FliTools’ reason, and the job carries on', async () => {
    const ft = drivenFlitools((id) => ({ id, status: 'running', phase: 'crisperwhisper' }));
    const { app } = appWith(ft.client);
    take('01-1-intro.mov');
    await request(app).post('/api/transcriptions/queue').send({ videoPath: path.join(paths.recordings, '01-1-intro.mov') });
    const s = await until(app, (x) => x.active?.flitools?.status === 'running');

    const res = await request(app).post('/api/transcriptions/cancel').send({ jobId: s.active!.jobId });
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ success: false, cancelled: false });
    expect(res.body.reason).toContain('not interrupted');
    const after = await state(app);
    expect(after.active).toMatchObject({ videoFilename: '01-1-intro.mov', cancelled: false });
  });

  it('a watched pass 2 is listed, and cancelling it stops the watch (the pass-1 transcript stays)', async () => {
    const files = { json: path.join(paths.transcripts, '01-1-intro.json'), srt: path.join(paths.transcripts, '01-1-intro.srt'), txt: path.join(paths.transcripts, '01-1-intro.txt') };
    const ft = drivenFlitools((id) => ({
      id,
      status: 'done',
      result: { reused: null, files, transcript: { engine: { name: 'groq' } } },
      upgrade: { jobId: 'p2-90b39786', status: 'queued', provider: 'crisperwhisper' },
    }));
    const { app, routes } = appWith(ft.client);
    take('01-1-intro.mov');
    await request(app).post('/api/transcriptions/queue').send({ videoPath: path.join(paths.recordings, '01-1-intro.mov') });
    const s = await until(app, (x) => (x.pass2 ?? []).length > 0);
    expect(s.pass2).toEqual([{ jobId: 'p2-90b39786', videoFilename: '01-1-intro.mov', status: 'queued' }]);

    const res = await request(app).post('/api/transcriptions/cancel').send({ jobId: 'p2-90b39786' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, cancelled: true, where: 'flitools' });
    expect(res.body.message).toContain('pass-1 transcript stays');
    expect(routes.getPass2Watches()).toEqual([]);
    expect((await state(app)).pass2).toEqual([]);
  });

  it('a running pass 2 is refused and still watched', async () => {
    const files = { json: '/x.json', srt: '/x.srt', txt: '/x.txt' };
    const ft = drivenFlitools((id) => ({
      id, status: 'done', result: { reused: null, files }, upgrade: { jobId: 'p2', status: 'queued' },
    }));
    const { app, routes } = appWith(ft.client);
    take('01-1-intro.mov');
    await request(app).post('/api/transcriptions/queue').send({ videoPath: path.join(paths.recordings, '01-1-intro.mov') });
    await until(app, (x) => (x.pass2 ?? []).length > 0);
    ft.views.set('p2', { id: 'p2', status: 'running', phase: 'crisperwhisper' });
    await routes.checkPass2();
    expect((await state(app)).pass2).toEqual([{ jobId: 'p2', videoFilename: '01-1-intro.mov', status: 'running', phase: 'crisperwhisper' }]);

    const res = await request(app).post('/api/transcriptions/cancel').send({ jobId: 'p2' });
    expect(res.status).toBe(409);
    expect(res.body.reason).toContain('running');
    expect(routes.getPass2Watches()).toHaveLength(1);
  });

  it('FliTools down → 503 with the reason; an unknown id → 404; no jobId → 400', async () => {
    const files = { json: '/x.json', srt: '/x.srt', txt: '/x.txt' };
    const ft = drivenFlitools((id) => ({
      id, status: 'done', result: { reused: null, files }, upgrade: { jobId: 'p2', status: 'queued' },
    }));
    const { app } = appWith(ft.client);
    take('01-1-intro.mov');
    await request(app).post('/api/transcriptions/queue').send({ videoPath: path.join(paths.recordings, '01-1-intro.mov') });
    await until(app, (x) => (x.pass2 ?? []).length > 0);
    ft.setDown(true);
    const down = await request(app).post('/api/transcriptions/cancel').send({ jobId: 'p2' });
    expect(down.status).toBe(503);
    expect(down.body).toMatchObject({ success: false, cancelled: false });
    expect(down.body.reason).toContain('not reachable');

    const none = await request(app).post('/api/transcriptions/cancel').send({ jobId: 'nope' });
    expect(none.status).toBe(404);
    expect(none.body.reason).toContain('No queued or watched transcription nope');

    expect((await request(app).post('/api/transcriptions/cancel').send({})).status).toBe(400);
  });
});
