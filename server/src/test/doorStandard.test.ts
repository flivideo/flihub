/**
 * The door standard at FliHub's one seam: a person proves it with the run's token, ★ is a person's only,
 * refusals before the routes are JSON-RPC shaped and recorded as nobody's, and every verb in the table
 * runs on POST /api/rpc. Handlers are stubbed: the stub says which request reached it.
 */
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { ToolEvent } from '@flivideo/core';
import { createDoorRouter } from '../door/router.js';
import { createFlihubEvents, installFrontDoor } from '../events/seam.js';
import { STARRED_VERBS, flihubManifest, manifestText, verbRoutes } from '../events/manifest.js';
import { ROUTES, isVerbRoute } from '../events/routeTable.js';
import { listening } from './helpers.listen.js';
import { AS_DAVID, TOKEN } from './helpers.caller.js';

async function build() {
  const seen: ToolEvent[] = [];
  const reached: string[] = [];
  const app = express();
  const events = createFlihubEvents({ publish: (e) => seen.push(e), rollUpMs: 0, token: TOKEN });
  installFrontDoor(app, events);
  app.use(
    '/api',
    createDoorRouter({
      events,
      identity: { gitSha: null, startedAt: '2026-12-01T00:00:00.000Z', port: 0 },
      context: async () => null,
    })
  );
  app.use((req, res) => {
    reached.push(`${req.method} ${req.path}`);
    if (req.query.fail)
      return void res.status(404).json({ success: false, error: 'No such thing' });
    res.json({ success: true, url: req.originalUrl, body: req.body ?? null });
  });
  return { server: await listening(app), seen, reached };
}

type Server = Awaited<ReturnType<typeof build>>['server'];
const rpc = (
  server: Server,
  method: string,
  params: object = {},
  headers: Record<string, string> = AS_DAVID
) => request(server).post('/api/rpc').set(headers).send({ jsonrpc: '2.0', id: 7, method, params });

const starred = ROUTES.filter(isVerbRoute).filter((r) => r.star);
const fill = (path: string) => path.replace(/:\w+/g, 'b01');
const NOT_A_PERSON: Record<string, string>[] = [
  {},
  { 'x-fli-principal': 'agent:chat' },
  { 'x-fli-principal': 'app:flihub-ui' },
  { 'x-fli-principal': 'cli' },
  { 'x-fli-principal': 'agent:chat', authorization: `Bearer ${TOKEN}` },
];

describe('★: a person only', () => {
  it('is the seven declared verbs and the Hold that deletes', () => {
    expect(STARRED_VERBS.size).toBe(11);
    // Every route that deletes local or held copies is person-only (Hold rule, 1 Dec).
    for (const v of ['storage.local.delete', 'storage.holding.delete', 'storage.batch.delete-local']) expect(STARRED_VERBS.has(v)).toBe(true);
    expect(STARRED_VERBS.has('storage.hold')).toBe(true);
  });

  it.each(starred.map((r) => [r.method, r.path] as const))(
    'refuses %s %s to everyone but a proven person, however the address is spelled',
    async (method, path) => {
      const { server, reached } = await build();
      const m = method.toLowerCase() as 'post' | 'delete';
      const spellings = [fill(path), `${fill(path)}/`, fill(path).toUpperCase()];
      for (const url of spellings) {
        for (const headers of NOT_A_PERSON) {
          const res = await request(server)[m](url).set(headers);
          expect([url, headers, res.status]).toEqual([url, headers, 403]);
          expect(res.body.error.data.failureMode).toBe('forbidden');
          expect(res.body.jsonrpc).toBe('2.0');
        }
      }
      if (path.includes(':')) {
        const res = await request(server)[m](path.replace(/:\w+/g, '%E0%A4%A'));
        expect(res.status).toBe(403);
      }
      expect(reached).toEqual([]);
      const ok = await request(server)[m](fill(path)).set(AS_DAVID);
      expect(ok.status).toBe(200);
      expect(reached).toHaveLength(1);
    }
  );

  it('records the refused attempt as the caller’s, a change', async () => {
    const { server, seen } = await build();
    await request(server).delete('/api/projects/b01/trash').set('x-fli-principal', 'agent:chat');
    expect(seen.map((e) => [e.tool, e.principal, e.kind, e.params])).toEqual([
      ['trash.empty', 'agent:chat', 'change', { code: 'b01' }],
    ]);
  });

  it('holds on the door too', async () => {
    const { server, reached, seen } = await build();
    for (const verb of STARRED_VERBS) {
      const res = await rpc(server, verb, { code: 'b01' }, { 'x-fli-principal': 'agent:chat' });
      expect([verb, res.body.error?.data?.failureMode]).toEqual([verb, 'forbidden']);
    }
    expect(reached).toEqual([]);
    expect(seen).toHaveLength(STARRED_VERBS.size);
  });
});

describe('who a caller is', () => {
  const cases: [string, Record<string, string>, number, string][] = [
    ['a person claimed with no token', { 'x-fli-principal': 'human:ui' }, 403, 'forbidden'],
    // fli-core v0.51.2: "a person needs proof" is checked before the name's length, so with no token this is forbidden.
    ['an over-long person', { 'x-fli-principal': `human:${'x'.repeat(300)}` }, 403, 'forbidden'],
    [
      'an over-long person with the token',
      { 'x-fli-principal': `human:${'x'.repeat(300)}`, authorization: `Bearer ${TOKEN}` },
      400,
      'invalid-input',
    ],
    ['a name that is not one', { 'x-fli-principal': 'david' }, 400, 'invalid-input'],
    ['a wrong token', { authorization: 'Bearer nope' }, 401, 'unauthorized'],
    ['something that is not a token', { authorization: 'Basic abc' }, 401, 'unauthorized'],
  ];

  it.each(cases)(
    'refuses %s, on any route, without running it',
    async (_n, headers, status, mode) => {
      const { server, reached, seen } = await build();
      const rest = await request(server)
        .post('/api/context')
        .set(headers)
        .set('x-fli-trace', 'trace-1')
        .send({ brand: 'appydave' });
      expect(rest.status).toBe(status);
      expect(rest.body).toMatchObject({ success: false, jsonrpc: '2.0' });
      expect(rest.body.error.data.failureMode).toBe(mode);
      const door = await rpc(server, 'context.set', { brand: 'appydave' }, headers);
      expect([door.status, door.body.id]).toEqual([status, 7]);
      const noRow = await request(server).get('/api/developer/config').set(headers);
      expect(noRow.status).toBe(status);
      expect(reached).toEqual([]);
      // Recorded as nobody's, with no inputs and none of the caller's ids.
      expect(seen.map((e) => [e.tool, e.principal, e.params, e.ids?.trace === 'trace-1'])).toEqual([
        ['context.set', 'agent:anonymous', undefined, false],
        ['context.set', 'agent:anonymous', undefined, false],
      ]);
    }
  );

  it('still answers a bare caller, as agent:anonymous', async () => {
    const { server, seen } = await build();
    const rest = await request(server).post('/api/context').send({ brand: 'appydave' });
    const door = await rpc(server, 'context.get', {}, {});
    expect([rest.status, door.body.result.success]).toEqual([200, true]);
    expect(seen.map((e) => e.principal)).toEqual(['agent:anonymous', 'agent:anonymous']);
  });

  it('takes the token with no name as the screen’s own', async () => {
    const { server, seen } = await build();
    await request(server)
      .get('/api/config')
      .set({ authorization: `Bearer ${TOKEN}` });
    expect(seen.map((e) => e.principal)).toEqual(['human:ui']);
  });

  it('gives the token to its own screen and to no other page or program that does not claim to be it', async () => {
    const { server } = await build();
    for (const origin of ['http://localhost:5100', 'http://127.0.0.1:5100']) {
      const res = await request(server).get('/api/screen-token').set('Origin', origin);
      expect(res.body).toEqual({ token: TOKEN });
      expect(res.headers['access-control-allow-origin']).toBe(origin);
    }
    for (const origin of [undefined, 'http://localhost:7101', 'https://evil.example']) {
      const call = request(server).get('/api/screen-token');
      const res = await (origin ? call.set('Origin', origin) : call);
      expect(res.status).toBe(403);
      expect(res.text).not.toContain(TOKEN);
    }
  });
});

interface Fragment {
  type?: string | string[];
  enum?: unknown[];
  items?: Fragment;
  properties?: Record<string, Fragment>;
  required?: string[];
}

/** A value that fits a listed input's schema, so a list or a number is tried as one. */
function fitting(schema: Fragment): unknown {
  if (schema.enum) return schema.enum[0];
  switch (Array.isArray(schema.type) ? schema.type[0] : schema.type) {
    case 'integer':
      return 1;
    case 'number':
      return 1.5;
    case 'boolean':
      return true;
    case 'array':
      return [fitting(schema.items!)];
    case 'object':
      return Object.fromEntries(
        (schema.required ?? []).map((k) => [k, fitting(schema.properties![k]!)])
      );
    default:
      return 'b01';
  }
}

describe('every verb on POST /api/rpc', () => {
  const manifest = flihubManifest();

  it('runs every verb in the table, by handing it to one of its routes', async () => {
    const { server, reached, seen } = await build();
    const own = ['system.describe', 'system.status', 'rpc.discover'];
    expect(manifest.methods.length).toBe(verbRoutes().size);
    for (const method of manifest.methods) {
      const params = Object.fromEntries(method.params.map((p) => [p.name, fitting(p.schema)]));
      const before = { reached: reached.length, seen: seen.length };
      const res = await rpc(server, method.name, params);
      expect([method.name, res.body.error]).toEqual([method.name, undefined]);
      const events = seen.slice(before.seen).map((e) => e.tool);
      expect([method.name, events]).toEqual([method.name, [method.name]]);
      // Its own answer, or the front door's, or exactly one of its routes.
      if (own.includes(method.name) || method.name === 'system.manifest') continue;
      expect(reached.length - before.reached, method.name).toBe(1);
      const got = reached.at(-1)!;
      const matches = method['x-routes'].some((route) =>
        new RegExp(`^${route.replace(/:\w+/g, '[^/]+')}$`).test(got)
      );
      expect([method.name, got, matches]).toEqual([method.name, got, true]);
    }
  });

  it('sends each input where the route reads it', async () => {
    const { server } = await build();
    const url = async (method: string, params: object) =>
      (await rpc(server, method, params)).body.result;
    expect((await url('brand.switch', { brand: 'appydave' })).body).toEqual({ key: 'appydave' });
    expect((await url('system.folder.open', { code: 'b01', folder: 'x' })).body).toEqual({
      projectCode: 'b01',
      folder: 'x',
    });
    const deleted = await url('transcript.delete', { filename: 'a b/c.mov', project: 'b01' });
    expect(deleted.url).toBe('/api/transcriptions/transcript/a%20b%2Fc.mov?project=b01');
    expect((await url('recording.list', {})).url).toBe('/api/recordings');
    expect((await url('recording.list', { code: 'b01', chapter: 2 })).url).toBe(
      '/api/query/projects/b01/recordings?chapter=2'
    );
    expect((await url('edit.folder.create', { folder: 'edit-1st' })).url).toBe(
      '/api/edit/create-folder'
    );
    expect((await url('edit.folder.create', {})).url).toBe('/api/edit/create-folders');
    expect((await url('transcript.queue-all', { scope: 'project' })).url).toBe(
      '/api/transcriptions/queue-all'
    );
  });

  it('names the missing input, the route’s refusal and an unknown verb', async () => {
    const { server, reached, seen } = await build();
    const missing = await rpc(server, 'project.get');
    expect(missing.body.error.data).toMatchObject({
      failureMode: 'invalid-input',
      details: { missing: ['code'] },
    });
    expect(reached).toEqual([]);
    const failed = await rpc(server, 'config.get', { fail: 1 });
    expect(failed.body.error).toMatchObject({
      message: 'No such thing',
      data: { failureMode: 'not-found', details: { status: 404 } },
    });
    const unknown = await rpc(server, 'nothing.here');
    expect(unknown.body.error.data.failureMode).toBe('unknown-capability');
    expect(seen.map((e) => [e.tool, e.kind])).toContainEqual(['project.get', 'change']);
  });

  it('answers rpc.discover and system.manifest with the committed manifest', async () => {
    const { server } = await build();
    const committed = JSON.parse(manifestText());
    expect((await rpc(server, 'rpc.discover', {}, {})).body.result).toEqual(committed);
    expect((await rpc(server, 'system.manifest', {}, {})).body.result).toEqual(committed);
  });
});
