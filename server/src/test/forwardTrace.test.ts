/** Calls FliHub makes to FliTools and FliStudio carry the trace of the call they serve. */
import fs from 'fs-extra';
import os from 'os';
import path from 'path';
import express from 'express';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import type { Server as SocketServer } from 'socket.io';
import type { Config } from '../../../shared/types.js';
import { createFlihubEvents, forwardHeaders, installFrontDoor, runAsCall } from '../events/seam.js';
import { createTranscriptionRoutes } from '../routes/transcriptions.js';
import { createFlitoolsClient, type FlitoolsClient } from '../utils/flitoolsClient.js';
import { registerBroll } from '../utils/brollRegister.js';
import { listening } from './helpers.listen.js';

const call = { principal: 'human:ui', ids: { trace: 'trace-9' } };
const sent = { 'x-fli-trace': 'trace-9', 'x-fli-on-behalf-of': 'human:ui' };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flihub-trace-'));
afterAll(() => fs.removeSync(dir));

describe('forwarded calls', () => {
  it('sends the trace and original caller to FliTools and FliStudio', async () => {
    const seen: Record<string, string>[] = [];
    const fetchImpl = async (_url: string, init?: RequestInit) => {
      seen.push(init?.headers as Record<string, string>);
      return new Response(JSON.stringify({ ok: true, value: { id: 'j1', status: 'queued' } }));
    };
    const controlPath = path.join(dir, 'control.json');
    fs.writeJsonSync(controlPath, { port: 1, token: 'test' });

    await runAsCall(call, async () => {
      await createFlitoolsClient({ fetchImpl }).job('j1');
      await registerBroll(
        { brand: 'demo', project: 'b01', file: '/x.mov', tags: [], takeId: 't' },
        { controlPath, fetchImpl }
      );
    });
    await createFlitoolsClient({ fetchImpl }).job('j1'); // background work: no caller to name

    // A job status read is FliHub's own poll, made on behalf of whoever queued the job.
    expect(seen[0]).toMatchObject({ ...sent, 'x-fli-principal': 'app:flihub-transcribe' });
    expect(seen[1]).toMatchObject({ ...sent, 'x-fli-principal': 'agent:flihub' });
    expect(seen[2]).not.toHaveProperty('x-fli-trace');
    expect(seen[2]).toMatchObject({ 'x-fli-principal': 'app:flihub-transcribe' });
  });

  it('gives each queued transcription the trace of the call that queued it', async () => {
    const takes = ['01-1-a.mov', '01-2-b.mov'].map((f) => path.join(dir, 'recordings', f));
    for (const take of takes) fs.outputFileSync(take, 'x');
    const traces: [string, string | undefined][] = [];
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const client: FlitoolsClient = {
      baseUrl: 'stub',
      async submit(file) {
        traces.push([path.basename(file), forwardHeaders()['x-fli-trace']]);
        await gate; // the first job is still running when the second is queued
        throw new Error('stop here');
      },
      async job() {
        throw new Error('unused');
      },
    };
    const app = express();
    installFrontDoor(app, createFlihubEvents({ publish: () => {} }));
    const io = { emit: () => true } as unknown as SocketServer;
    const config = { projectDirectory: dir } as Config;
    app.use('/api/transcriptions', createTranscriptionRoutes(() => config, io, client).router);
    const server = await listening(app);

    for (const [i, videoPath] of takes.entries()) {
      await request(server)
        .post('/api/transcriptions/queue')
        .set('x-fli-trace', `trace-${i}`)
        .send({ videoPath });
    }
    release();
    await expect.poll(() => traces.length).toBe(2);
    expect(traces).toEqual([
      ['01-1-a.mov', 'trace-0'],
      ['01-2-b.mov', 'trace-1'],
    ]);
  });
});
