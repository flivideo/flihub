/**
 * FliHub's own calls are never anonymous, and a call that is refused or fails is recorded as a change.
 */
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { PrincipalName, flushEvents, principalFor, type ToolEvent } from '@flivideo/core';
import { assertFailureIsChange, createRecorder } from '@flivideo/core/testing';
import { createDoorRouter } from '../door/router.js';
import { createFlihubEvents, installFrontDoor } from '../events/seam.js';
import { flihubManifest } from '../events/manifest.js';
import { createFlitoolsClient } from '../utils/flitoolsClient.js';
import { listening } from './helpers.listen.js';
import { TOKEN, asCaller } from './helpers.caller.js';

const manifest = flihubManifest();

async function build(publish: (e: ToolEvent) => void) {
  const app = express();
  const events = createFlihubEvents({ publish, token: TOKEN });
  installFrontDoor(app, events);
  app.use(
    '/api',
    createDoorRouter({
      events,
      identity: { gitSha: null, startedAt: '2026-11-29T00:00:00.000Z', port: 0 },
      context: async () => {
        throw new Error('no context');
      },
    })
  );
  app.get('/api/config', () => {
    throw new Error('broken');
  });
  app.get('/api/context', (_req, res) => {
    res.json({ success: false, error: 'No project selected' });
  });
  app.get('/api/recordings', (_req, res) => {
    res.json({ recordings: [] });
  });
  app.use(((_error, _req, res, _next) => {
    res.status(500).end();
  }) as express.ErrorRequestHandler);
  return listening(app);
}

type Server = Awaited<ReturnType<typeof build>>;
const rpc = (server: Server, method: string, principal: string) =>
  request(server).post('/api/rpc').set(asCaller(principal)).send({ jsonrpc: '2.0', id: 1, method });

describe('a failed call', () => {
  const cases: [string, string, (s: Server, who: string) => PromiseLike<unknown>][] = [
    [
      'a handler that throws',
      'config.get',
      (s, who) => request(s).get('/api/config').set(asCaller(who)),
    ],
    [
      'a { success: false } answer',
      'context.get',
      (s, who) => request(s).get('/api/context').set(asCaller(who)),
    ],
    ['a door verb that throws', 'system.status', (s, who) => rpc(s, 'system.status', who)],
    ['a door verb its route refuses', 'context.get', (s, who) => rpc(s, 'context.get', who)],
  ];

  it.each(cases)('is a change: %s', async (_name, verb, call) => {
    const recorder = createRecorder();
    const server = await build(recorder.publish);
    await assertFailureIsChange({
      manifest,
      recorder,
      verb,
      callThroughSeam: async (_n, _i, who) => call(server, who),
    });
  });

  it('leaves a read that worked a read', async () => {
    const recorder = createRecorder();
    const server = await build(recorder.publish);
    await request(server).get('/api/recordings').set(asCaller('human:ui'));
    await flushEvents();
    expect(recorder.events.map((e) => [e.tool, e.kind])).toEqual([['recording.list', 'read']]);
  });

  it('includes a read refused at the origin fence', async () => {
    const recorder = createRecorder();
    const server = await build(recorder.publish);
    await request(server).get('/api/recordings').set('Origin', 'https://evil.example');
    await rpc(server, 'system.status', 'human:ui').set('Origin', 'https://evil.example');
    expect(recorder.events.map((e) => e.kind)).toEqual(['change', 'change']);
  });
});

describe('FliHub names itself', () => {
  it('keeps the screen’s name on its calls', async () => {
    const recorder = createRecorder();
    const server = await build(recorder.publish);
    await request(server)
      .get('/api/recordings')
      .set(asCaller(principalFor('ui')));
    await flushEvents();
    expect(recorder.events.map((e) => e.principal)).toEqual(['human:ui']);
  });

  it('takes the screen’s timer name on a read, and it stays a read', async () => {
    const recorder = createRecorder();
    const server = await build(recorder.publish);
    await request(server)
      .get('/api/recordings')
      .set('x-fli-principal', principalFor('poller', 'flihub'));
    await flushEvents();
    expect(recorder.events.map((e) => [e.principal, e.kind])).toEqual([['app:flihub-ui', 'read']]);
  });

  it.each([
    '/api/transcriptions',
    '/api/transcriptions/status/a.mov',
    '/api/query/projects/b01/transcripts',
    '/api/recordings/recent-renames',
    '/api/projects/ssd-status',
    '/api/projects/b01/trash',
    '/api/projects/b01/storage-tree',
  ])('records the polled %s as a read by app:flihub-ui', async (path) => {
    const recorder = createRecorder();
    const app = express();
    installFrontDoor(app, createFlihubEvents({ publish: recorder.publish, token: TOKEN }));
    app.get(/.*/, (_req, res) => {
      res.json({});
    });
    await request(await listening(app))
      .get(path)
      .set('x-fli-principal', 'app:flihub-ui');
    await flushEvents();
    expect(recorder.events.map((e) => [e.principal, e.kind])).toEqual([['app:flihub-ui', 'read']]);
  });

  it('names both what it submits and what it polls FliTools for', async () => {
    const sent: [string, string][] = [];
    const client = createFlitoolsClient({
      fetchImpl: async (_url, init) => {
        const headers = init?.headers as Record<string, string>;
        sent.push([(JSON.parse(String(init?.body)) as { method: string }).method, headers['x-fli-principal']!]);
        return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { id: 'j1', status: 'queued' } }));
      },
    });
    await client.submit('/tmp/demo.mov');
    await client.job('j1');
    expect(sent).toEqual([
      ['transcribe.run', 'agent:flihub'],
      ['transcribe.job', 'app:flihub-transcribe'],
    ]);
    for (const [, name] of sent) expect(PrincipalName.safeParse(name).success).toBe(true);
  });
});
