/**
 * An event says how its call ended (`ok`, `ms`): it is written when the call answers (fli-core `observer.timed`).
 * The real front door and door, with stub handlers: no project, recording or event service is touched.
 */
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import express, { type Express } from 'express';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import type { ToolEvent } from '@flivideo/core';
import { createRecorder } from '@flivideo/core/testing';
import { createDoorRouter } from '../door/router.js';
import { createFlihubEvents, installFrontDoor } from '../events/seam.js';
import { listening } from './helpers.listen.js';
import { TOKEN, asCaller } from './helpers.caller.js';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const servers: http.Server[] = [];
afterAll(() => servers.forEach((s) => (s.closeAllConnections(), s.close())));

async function build(
  stubs: (app: Express) => void = () => {},
  o: { rollUpMs?: number; context?: () => Promise<null> } = {}
) {
  const recorder = createRecorder();
  const app = express();
  const events = createFlihubEvents({
    publish: recorder.publish,
    rollUpMs: o.rollUpMs ?? 0,
    token: TOKEN,
  });
  installFrontDoor(app, events);
  app.use(
    '/api',
    createDoorRouter({
      events,
      identity: { gitSha: null, startedAt: '2026-01-01T00:00:00.000Z', port: 0 },
      context: o.context ?? (async () => null),
    })
  );
  stubs(app);
  app.use('/api', (_req, res) => {
    res.json({ success: true });
  });
  const server = await listening(app);
  servers.push(server);
  return { server, events, recorder };
}

const rpc = (server: http.Server, method: string, params: object = {}, headers: object = {}) =>
  request(server)
    .post('/api/rpc')
    .set({ ...asCaller('agent:t'), ...headers })
    .send({ jsonrpc: '2.0', id: 1, method, params });

const published = async (events: { flush(): Promise<boolean> }, all: ToolEvent[]) => {
  await events.flush();
  return all;
};

describe('a call that answers with a job id', () => {
  it('is ok with the ms to that answer, not the job’s length', async () => {
    let finished = false;
    const { server, recorder } = await build((app) => {
      app.post('/api/transcriptions/queue', async (_req, res) => {
        void wait(600).then(() => (finished = true));
        await wait(30);
        res.json({ success: true, jobId: 'job-1' });
      });
    });
    await request(server)
      .post('/api/transcriptions/queue')
      .set(asCaller('agent:t'))
      .send({ videoPath: '/x.mov' });
    expect(finished).toBe(false);
    expect(recorder.events).toMatchObject([{ tool: 'transcript.queue', ok: true }]);
    expect(recorder.events[0]!.ms).toBeGreaterThanOrEqual(25);
    expect(recorder.events[0]!.ms).toBeLessThan(500);
  });
});

describe('one call, one event', () => {
  const failing = (status: number, body: object) => (app: Express) => {
    app.get('/api/config', (_req, res) => {
      res.status(status).json(body);
    });
  };
  const throwing = (app: Express) => {
    app.get('/api/config', () => {
      throw new Error('a private message');
    });
  };

  it.each([
    ['answers 404', failing(404, { success: false, error: 'a private message' }), 'not-found'],
    ['answers success: false under 200', failing(200, { success: false }), 'refused'],
    ['answers 500', failing(500, {}), 'internal'],
    ['throws', throwing, 'internal'],
  ])('a route that %s is one event with ok false', async (_why, stubs, error) => {
    const { server, events, recorder } = await build(stubs, { rollUpMs: 60_000 });
    await request(server).get('/api/config').set(asCaller('agent:t'));
    expect(await published(events, recorder.events)).toMatchObject([
      { tool: 'config.get', kind: 'change', ok: false, error, ms: expect.any(Number) },
    ]);
    expect(recorder.events).toHaveLength(1);
    expect(JSON.stringify(recorder.events)).not.toContain('private');
  });

  it('a verb through the door that is refused by its route is one event', async () => {
    const { server, events, recorder } = await build(failing(404, { success: false }), {
      rollUpMs: 60_000,
    });
    await rpc(server, 'config.get');
    expect(await published(events, recorder.events)).toMatchObject([
      { ok: false, error: 'not-found' },
    ]);
    expect(recorder.events).toHaveLength(1);
  });

  it('a door-only verb that fails inside, or lacks an input, is one event', async () => {
    const { server, events, recorder } = await build(undefined, {
      rollUpMs: 60_000,
      context: async () => {
        throw new Error('a private message');
      },
    });
    await rpc(server, 'system.status');
    await rpc(server, 'project.get');
    expect(
      (await published(events, recorder.events)).map((e) => [e.tool, e.ok, e.error, typeof e.ms])
    ).toEqual([
      ['system.status', false, 'internal', 'number'],
      ['project.get', false, 'invalid-input', 'number'],
    ]);
  });

  it('a refusal before the routes is one event through refused, with no ms', async () => {
    const { server, events, recorder } = await build();
    await request(server).delete('/api/projects/b01').set('Origin', 'https://evil.example');
    expect(await published(events, recorder.events)).toMatchObject([
      { tool: 'project.delete', ok: false, error: 'forbidden' },
    ]);
    expect(recorder.events).toHaveLength(1);
    expect(recorder.events[0]!.ms).toBeUndefined();
  });
});

describe('polls with no trace sent', () => {
  it.each([
    ['REST', (s: http.Server) => request(s).get('/api/config').set(asCaller('agent:t'))],
    ['the door, on a routed verb', (s: http.Server) => rpc(s, 'config.get')],
    ['the door, on its own verb', (s: http.Server) => rpc(s, 'system.status')],
  ])('three identical ones over %s are one event with ok and ms', async (_door, poll) => {
    const { server, events, recorder } = await build(undefined, { rollUpMs: 60_000 });
    for (let i = 0; i < 3; i++) await poll(server);
    expect(await published(events, recorder.events)).toMatchObject([
      { count: 3, ok: true, ms: expect.any(Number) },
    ]);
    expect(recorder.events).toHaveLength(1);
  });
});

describe('the caller’s ids', () => {
  it('a sent trace reaches the event unchanged, on REST and the door', async () => {
    const { server, recorder } = await build();
    await request(server)
      .post('/api/transcriptions/cancel')
      .set(asCaller('agent:t'))
      .set('x-fli-trace', 'trace-a')
      .send({ jobId: 'job-1' });
    await rpc(server, 'system.status', {}, { 'x-fli-trace': 'trace-b' });
    expect(recorder.events).toMatchObject([
      { ok: true, ids: { trace: 'trace-a' } },
      { ok: true, ids: { trace: 'trace-b' } },
    ]);
  });
});

describe('a caller that leaves early', () => {
  const open = (server: http.Server, path: string) => {
    const req = http.request({
      port: (server.address() as AddressInfo).port,
      host: '127.0.0.1',
      method: 'POST',
      path,
      headers: asCaller('agent:t'),
    });
    req.on('error', () => {});
    req.end();
    return req;
  };

  it('a change that is still running is recorded when its handler answers', async () => {
    let release = () => {};
    let running = false;
    const { server, recorder } = await build((app) => {
      app.post('/api/transcriptions/queue-all', async (_req, res) => {
        running = true;
        await new Promise<void>((r) => (release = r));
        res.json({ success: true });
      });
    });
    const req = open(server, '/api/transcriptions/queue-all');
    await expect.poll(() => running).toBe(true);
    req.destroy();
    await wait(30);
    expect(recorder.events).toEqual([]);
    release();
    await expect.poll(() => recorder.events.length).toBe(1);
    expect(recorder.events[0]).toMatchObject({
      tool: 'transcript.queue-all',
      ok: true,
      ms: expect.any(Number),
    });
  });

  it('an answer cut off while it streams is recorded', async () => {
    const { server, recorder } = await build((app) => {
      app.post('/api/transcriptions/queue-all', (_req, res) => {
        res.write('first bytes');
      });
    });
    const req = open(server, '/api/transcriptions/queue-all');
    req.on('response', () => req.destroy());
    await expect.poll(() => recorder.events.length).toBe(1);
    expect(recorder.events[0]).toMatchObject({ ok: true, ms: expect.any(Number) });
  });

  it('a call that never answers leaves no event', async () => {
    let running = false;
    const { server, events, recorder } = await build((app) => {
      app.post('/api/transcriptions/queue-all', () => {
        running = true;
      });
    });
    const req = open(server, '/api/transcriptions/queue-all');
    await expect.poll(() => running).toBe(true);
    req.destroy();
    await wait(30);
    expect(await published(events, recorder.events)).toEqual([]);
  });
});
