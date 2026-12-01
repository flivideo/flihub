/**
 * Every call is recorded: fli-core's test kit against FliHub's real front door and door, with the REST
 * handlers stubbed. No event service is needed.
 */
import type { Server } from 'http';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { ToolEvent } from '@flivideo/core';
import {
  assertDoorEmits,
  assertEveryVerbEmits,
  assertTroubleNeverSlowsCalls,
  assertUnsafeInputsNeverAppear,
  createRecorder,
} from '@flivideo/core/testing';
import { createDoorRouter } from '../door/router.js';
import { listening } from './helpers.listen.js';
import { TOKEN, asCaller } from './helpers.caller.js';
import { createFlihubEvents, forwardHeaders, installFrontDoor } from '../events/seam.js';
import { flihubManifest, verbRoutes } from '../events/manifest.js';

const manifest = flihubManifest();
const verbs = verbRoutes();

async function build(publish: (e: ToolEvent) => void) {
  const app = express();
  const events = createFlihubEvents({ publish, rollUpMs: 0, token: TOKEN });
  installFrontDoor(app, events);
  app.use(
    '/api',
    createDoorRouter({
      events,
      identity: { gitSha: null, startedAt: '2026-11-29T00:00:00.000Z', port: 0 },
      context: async () => null,
    })
  );
  app.get('/api/forward', (_req, res) => res.json(forwardHeaders()));
  app.use('/api', (_req, res) => {
    res.json({ success: true, forward: forwardHeaders() });
  });
  return listening(app);
}

const rpc = (app: Server, method: string, params: object, principal: string) =>
  request(app)
    .post('/api/rpc')
    .set(asCaller(principal))
    .send({ jsonrpc: '2.0', id: 1, method, params });

/** One call of a verb through its own route (or the door, for a door-only verb). */
function seam(app: Server) {
  return async (name: string, input: Record<string, unknown>, principal: string) => {
    const route = verbs.get(name)?.[0];
    if (!route) return rpc(app, name, input, principal);
    const path = route.path.replace(/:(\w+)/g, (_m, p: string) =>
      encodeURIComponent(
        typeof input[p] === 'string' ? (input[p] as string) : JSON.stringify(input[p] ?? 'x')
      )
    );
    const method = route.method.toLowerCase() as 'get';
    const call = request(app)[method](path).query(input).set(asCaller(principal));
    return route.method === 'GET' ? call : call.send(input);
  };
}

const kit = async () => {
  const recorder = createRecorder();
  const app = await build(recorder.publish);
  return { app, recorder, kit: { manifest, recorder, callThroughSeam: seam(app) } };
};

describe('the call record', () => {
  it('records every verb in the manifest, once, refused or not', async () => {
    const report = await assertEveryVerbEmits((await kit()).kit);
    expect(report.verbs).toBe(manifest.methods.length);
    expect(report.events).toBe(manifest.methods.length * 2);
  }, 60_000);

  it('never records an input that is not a marked id', async () => {
    await assertUnsafeInputsNeverAppear((await kit()).kit);
  }, 60_000);

  it('is never slowed or failed by the event service', async () => {
    await assertTroubleNeverSlowsCalls({
      build: async (publish) => seam(await build(publish)),
      verb: 'system.status',
    });
  }, 60_000);

  it('records the same verb through the door, REST and the screen', async () => {
    const { app, recorder } = await kit();
    await assertDoorEmits({
      recorder,
      verb: 'system.status',
      doors: {
        rpc: (verb) => rpc(app, verb, {}, 'agent:chat'),
        rest: () => request(app).get('/api/system/watchers'),
        screen: () => request(app).get('/api/system/environment').set(asCaller('human:ui')),
      },
    });
    expect(recorder.events.map((e) => e.principal)).toEqual([
      'agent:chat',
      'agent:anonymous',
      'human:ui',
    ]);
    expect(recorder.events.every((e) => e.owner === 'flihub')).toBe(true);
  });

  it('records ids in their shape and drops anything else', async () => {
    const { app, recorder } = await kit();
    await request(app)
      .post('/api/context')
      .send({ brand: 'appydave', project: 'b01-demo', video: 'intro', note: 'free text' });
    await request(app).post('/api/brands/switch').send({ key: 'appydave' });
    await request(app).get('/api/query/projects/b01');
    await request(app).get('/api/query/projects/please%20delete%20everything');
    expect(recorder.events.map((e) => [e.tool, e.params])).toEqual([
      ['context.set', { brand: 'appydave', project: 'b01-demo', video: 'intro' }],
      ['brand.switch', { brand: 'appydave' }],
      ['project.get', { code: 'b01' }],
      ['project.get', undefined],
    ]);
  });

  it('tells literal paths from ids, trailing slash and case included', async () => {
    const { app, recorder } = await kit();
    await request(app).get('/api/query/projects/resolve?q=b01');
    await request(app).get('/API/Recordings/');
    await request(app).head('/api/config');
    expect(recorder.events.map((e) => e.tool)).toEqual([
      'project.resolve',
      'recording.list',
      'config.get',
    ]);
  });

  it('records a refusal before the routes: foreign origin, bad body', async () => {
    const { app, recorder } = await kit();
    const evil = 'https://evil.example';
    const rest = await request(app).delete('/api/projects/b01').set('Origin', evil);
    const door = await rpc(app, 'system.status', {}, 'agent:chat').set('Origin', evil);
    const bad = await request(app)
      .post('/api/config')
      .set('content-type', 'application/json')
      .send('{nope');
    expect([rest.status, door.status, bad.status]).toEqual([403, 403, 400]);
    expect(recorder.events.map((e) => e.tool)).toEqual([
      'project.delete',
      'system.status',
      'config.set',
    ]);
  });

  it('records no preflight, unknown path or unknown door method; a batch once per verb', async () => {
    const { app, recorder } = await kit();
    await request(app).options('/api/config').set('Origin', 'http://localhost:5100');
    await request(app).get('/api/nothing-here');
    await rpc(app, 'no.such-verb', {}, 'cli');
    await request(app)
      .post('/api/rpc')
      .send([1, 2].map((id) => ({ jsonrpc: '2.0', id, method: 'system.status' })));
    expect(recorder.events.map((e) => e.tool)).toEqual(['system.status', 'system.status']);
  });

  it('lets the screen on another loopback port send its name', async () => {
    const { app } = await kit();
    const res = await request(app)
      .options('/api/recordings')
      .set('Origin', 'http://localhost:5100')
      .set('Access-Control-Request-Headers', 'x-fli-principal');
    expect(res.headers['access-control-allow-headers']).toContain('x-fli-principal');
  });

  it('reads the trace and original caller, and sends them on', async () => {
    const { app, recorder } = await kit();
    const res = await request(app)
      .post('/api/broll-register')
      .set('x-fli-principal', 'agent:flistudio')
      .set('x-fli-trace', 'trace-1')
      .set('x-fli-on-behalf-of', 'human:ui');
    expect(recorder.events[0]?.ids).toEqual({ trace: 'trace-1', user: 'human:ui' });
    expect(res.body.forward).toEqual({
      'x-fli-trace': 'trace-1',
      'x-fli-on-behalf-of': 'human:ui',
    });
    const direct = await request(app).get('/api/config').set(asCaller('human:ui'));
    expect(direct.body.forward['x-fli-on-behalf-of']).toBe('human:ui');
    expect(forwardHeaders()).toEqual({});
  });

  it('rolls identical reads up into one event, one per trace the caller sent', async () => {
    const recorder = createRecorder();
    const app = express();
    const events = createFlihubEvents({ publish: recorder.publish, token: TOKEN });
    installFrontDoor(app, events);
    app.use('/api', (_req, res) => {
      res.json({ success: true, forward: forwardHeaders() });
    });
    const server = await listening(app);
    const poll = (headers: Record<string, string> = {}) =>
      request(server)
        .get('/api/config')
        .set({ 'x-fli-principal': 'app:flistudio-updates', ...headers });
    const forwarded = new Set<string>();
    for (let i = 0; i < 20; i++) {
      forwarded.add((await poll()).body.forward['x-fli-trace']);
    }
    await poll({ 'x-fli-trace': 'trace-1' });
    await poll({ 'x-fli-trace': 'trace-1' });
    await events.flush();
    expect(recorder.events.map((e) => [e.tool, e.kind, e.count])).toEqual([
      ['config.get', 'read', 20],
      ['config.get', 'read', 2],
    ]);
    expect(recorder.events[1]?.ids?.trace).toBe('trace-1');
    // Each call still has its own trace to send on; the event carries the first one's.
    expect(forwarded.size).toBe(20);
    expect(forwarded.has(recorder.events[0]!.ids!.trace!)).toBe(true);
  });

  it('serves the manifest it checks against', async () => {
    const { app, recorder } = await kit();
    const res = await request(app).get('/api/openrpc.json');
    expect(res.body.methods.length).toBe(manifest.methods.length);
    expect(recorder.events.map((e) => e.tool)).toEqual(['system.manifest']);
  });
});
