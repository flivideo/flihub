/**
 * The route table is the whole list: every route in the code has a row, every row records exactly its
 * verb (non-verbs record nothing), and the committed manifest matches the table.
 */
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { CapabilityName, type ToolEvent } from '@flivideo/core';
import { listening } from './helpers.listen.js';
import { AS_DAVID, TOKEN } from './helpers.caller.js';
import { createFlihubEvents, installFrontDoor } from '../events/seam.js';
import { flihubManifest, manifestText, verbRoutes } from '../events/manifest.js';
import {
  ID_PATTERNS,
  ROUTES,
  isVerbRoute,
  type NotVerb,
  type Route,
} from '../events/routeTable.js';

const src = (file: string) => fileURLToPath(new URL(`../${file}`, import.meta.url));

/** Where each route file's router is mounted (index.ts and routes/query/index.ts). */
const MOUNTS: Record<string, string> = {
  'door/router.ts': '/api',
  'routes/assets.ts': '/api/assets',
  'routes/brands.ts': '/api/brands',
  'routes/brollRegister.ts': '/api/broll-register',
  'routes/chapters.ts': '/api/chapters',
  'routes/context.ts': '/api/context',
  'routes/developer.ts': '/api/developer',
  'routes/edit.ts': '/api/edit',
  'routes/hold.ts': '/api/projects',
  'routes/index.ts': '/api',
  'routes/manage.ts': '/api/manage',
  'routes/miccheck.ts': '/api/miccheck',
  'routes/poem-wui.ts': '/api/poem-wui',
  'routes/projects.ts': '/api/projects',
  'routes/segments.ts': '/api/segments',
  'routes/sets.ts': '/api/sets',
  'routes/state.ts': '/api',
  'routes/storage.ts': '/api/projects',
  'routes/system.ts': '/api/system',
  'routes/thumbs.ts': '/api/thumbs',
  'routes/transcriptions.ts': '/api/transcriptions',
  'routes/video.ts': '/api/video',
  'routes/query/index.ts': '/api/query',
  'routes/query/projects.ts': '/api/query/projects',
  'routes/query/recordings.ts': '/api/query/projects/:code/recordings',
  'routes/query/transcripts.ts': '/api/query/projects/:code/transcripts',
  'routes/query/chapters.ts': '/api/query/projects/:code/chapters',
  'routes/query/images.ts': '/api/query/projects/:code/images',
  'routes/query/export.ts': '/api/query/projects/:code/export',
  'routes/query/inbox.ts': '/api/query/projects/:code/inbox',
  'routes/query/miccheck.ts': '/api/query/miccheck',
};

/** Every `router.<method>('path' | ['a','b'], …)` in the route files. */
function routesInCode(): string[] {
  const files = fs
    .readdirSync(src(''), { recursive: true, encoding: 'utf8' })
    .filter((f) => /^(routes|door)\/.*\.ts$/.test(f));
  return files.flatMap((file) => {
    const found = [
      ...fs
        .readFileSync(src(file), 'utf8')
        .matchAll(/\brouter\.(get|post|put|patch|delete|all)\(\s*(\[[^\]]*\]|'[^']*')/g),
    ];
    if (found.length === 0) return [];
    const mount = MOUNTS[file];
    if (!mount) throw new Error(`${file} has routes and no mount path here`);
    return found.flatMap(([, method, paths]) =>
      [...(paths as string).matchAll(/'([^']*)'/g)].map(
        ([, p]) => `${method!.toUpperCase()} ${p === '/' ? mount : mount + p}`
      )
    );
  });
}

const key = (r: Route | NotVerb) => `${r.method} ${r.path}`;

/** The real front door, with every handler stubbed (no handler touches a disk or opens anything). */
async function stubbed(publish: (e: ToolEvent) => void) {
  const app = express();
  const events = createFlihubEvents({ publish, rollUpMs: 0, token: TOKEN });
  installFrontDoor(app, events);
  app.use('/api', (_req, res) => {
    res.json({ success: true });
  });
  return listening(app);
}

const concrete = (path: string) =>
  path.replace(/:(\w+)/g, (_m, name: string) =>
    name === 'code' ? 'b01-demo' : name === 'id' ? 'mic-1' : 'x'
  );

describe('the route table', () => {
  it('has a row for every route in the code, and no dead rows', () => {
    // These two are answered by the front door itself
    const code = new Set([...routesInCode(), 'GET /api/openrpc.json', 'GET /api/screen-token']);
    const table = ROUTES.map(key);
    expect(new Set(table).size).toBe(table.length);
    expect([...code].filter((r) => !table.includes(r))).toEqual([]);
    expect(table.filter((r) => !code.has(r))).toEqual([]);
  });

  it('is in front of every router in index.ts', () => {
    const index = fs.readFileSync(src('index.ts'), 'utf8');
    const front = index.indexOf('installFrontDoor(app, events)');
    expect(front).toBeGreaterThan(0);
    expect(front).toBeLessThan(index.search(/app\.(use|get|post|put|patch|delete)\(/));
  });

  it('hits every row once: one event naming the row’s verb, none for a non-verb', async () => {
    const seen: ToolEvent[] = [];
    const app = await stubbed((e) => seen.push(e));
    for (const route of ROUTES) {
      if (key(route) === 'POST /api/rpc') continue; // recorded by the door itself (callRecord test)
      const before = seen.length;
      const method = route.method.toLowerCase() as 'get';
      await request(app)[method](concrete(route.path)).set(AS_DAVID);
      const got = seen.slice(before).map((e) => e.tool);
      expect([key(route), got]).toEqual([key(route), isVerbRoute(route) ? [route.verb] : []]);
    }
  });

  it('names verbs in the family shape, in kebab', () => {
    for (const verb of verbRoutes().keys()) {
      expect(CapabilityName.safeParse(verb).success, verb).toBe(true);
      expect(verb).toBe(verb.toLowerCase());
    }
  });

  it('marks the person-only verbs: c3 §4.3, the Hold that deletes, and every route that deletes local or held copies', () => {
    const star = flihubManifest().methods.filter((m) => m['x-human-only']);
    expect(star.map((m) => m.name)).toEqual([
      'poem.ylo.send',
      'project.delete',
      'project.subfolder.delete',
      'storage.archive',
      'storage.archive-held',
      'storage.batch.delete-local',
      'storage.hold',
      'storage.holding.delete',
      'storage.local.delete',
      'transcript.delete-many',
      'trash.empty',
    ]);
  });

  it('marks only ids as recordable', () => {
    const marked = flihubManifest().methods.flatMap((m) =>
      m.params.filter((p) => 'x-log-safe' in p).map((p) => p.name)
    );
    expect(marked.length).toBeGreaterThan(0);
    for (const name of marked) expect(Object.keys(ID_PATTERNS)).toContain(name);
  });

  it('matches api/openrpc.json (npm run api)', () => {
    expect(fs.readFileSync(src('../../api/openrpc.json'), 'utf8')).toBe(manifestText());
  });
});
