/**
 * The fixes from docs/events-review.md, each against the real front door with the handlers stubbed.
 */
import { execFileSync, spawnSync } from 'child_process';
import { EventEmitter } from 'events';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import type { ToolEvent } from '@flivideo/core';
import { createRecorder } from '@flivideo/core/testing';
import { listening } from './helpers.listen.js';
import { createFlihubEvents, installFrontDoor } from '../events/seam.js';
import { flihubManifest } from '../events/manifest.js';
import { flushOnRestart } from '../events/flushOnRestart.js';

const root = (file: string) => fileURLToPath(new URL(`../../../${file}`, import.meta.url));
const EVIL = 'https://evil.example';

async function build(publish: (e: ToolEvent) => void) {
  const app = express();
  installFrontDoor(app, createFlihubEvents({ publish, rollUpMs: 0 }));
  app.use((req, res) => {
    res.json({ parsed: req.body !== undefined });
  });
  app.use(((error, req, res, _next) => {
    res.status(error.status ?? 500).json({ parsed: req.body !== undefined });
  }) as express.ErrorRequestHandler);
  return listening(app);
}

describe('who is calling', () => {
  it('says in the manifest that a person is proven by the screen token', () => {
    const { info } = flihubManifest();
    expect(info['x-principal-proof']).toBe('screen-token');
    expect(info.description).toContain('control.json');
  });
});

describe('an address that cannot be decoded', () => {
  it('records the matched verb with no ids and answers as before', async () => {
    const recorder = createRecorder();
    const app = express();
    installFrontDoor(app, createFlihubEvents({ publish: recorder.publish }));
    app.get('/api/query/projects/:code', (_req, res) => {
      res.json({});
    });
    const server = await listening(app);
    const res = await request(server).get('/api/query/projects/%E0%A4%A').set('Origin', EVIL);
    expect(res.status).toBe(403);
    expect((await request(server).get('/api/query/projects/%E0%A4%A')).status).toBe(400);
    await request(server).delete('/api/projects/%zz');
    expect(recorder.events.map((e) => [e.tool, e.params])).toEqual([
      ['project.get', undefined],
      ['project.get', undefined],
      ['project.delete', undefined],
    ]);
  });

  it('records nothing when no row matches', async () => {
    const recorder = createRecorder();
    await request(await build(recorder.publish)).get('/api/nothing/%zz');
    expect(recorder.events).toEqual([]);
  });
});

describe('a foreign page', () => {
  it('has its body left unparsed, and its call still recorded', async () => {
    const recorder = createRecorder();
    const app = express();
    installFrontDoor(app, createFlihubEvents({ publish: recorder.publish, rollUpMs: 0 }));
    let seen: unknown = 'not reached';
    app.use(((error, req, res, _next) => {
      res.status(error.status ?? 500).end();
    }) as express.ErrorRequestHandler);
    const server = await listening(app);
    server.prependListener('request', (req) => {
      req.on('close', () => (seen = (req as express.Request).body));
    });
    const res = await request(server)
      .post('/api/context')
      .set('Origin', EVIL)
      .send({ brand: 'appydave', project: 'b01-demo' });
    expect(res.status).toBe(403);
    expect(seen).toBeUndefined();
    expect(recorder.events.map((e) => [e.tool, e.params])).toEqual([['context.set', undefined]]);
  });

  it('is read on the door only up to the small limit', async () => {
    const recorder = createRecorder();
    const server = await build(recorder.publish);
    const call = (pad: number) =>
      request(server)
        .post('/api/rpc')
        .set('Origin', EVIL)
        .send({ jsonrpc: '2.0', id: 1, method: 'system.status', params: { p: 'x'.repeat(pad) } });
    expect((await call(10)).status).toBe(403);
    expect((await call(20_000)).status).toBe(403);
    expect(recorder.events.map((e) => e.tool)).toEqual(['system.status']);
  });
});

describe('what may be recorded', () => {
  const patterns = flihubManifest().methods.flatMap((m) =>
    m.params
      .filter((p) => 'x-log-safe' in p)
      .map((p) => ({
        name: p.name,
        pattern: new RegExp((p.schema as { pattern: string }).pattern),
      }))
  );
  const sentence = 'please-delete-every-recording-before-the-client-sees-it-tomorrow';

  it('gives every safe input a pattern that free text does not fit', () => {
    expect(patterns.length).toBeGreaterThan(0);
    for (const { name, pattern } of patterns) {
      expect(pattern.source.startsWith('^') && pattern.source.endsWith('$'), name).toBe(true);
      expect(pattern.test('please delete everything'), name).toBe(false);
    }
  });

  it('takes a video name, not a slug-shaped sentence', async () => {
    const recorder = createRecorder();
    const server = await build(recorder.publish);
    for (const video of ['signatures-are-not-proof', sentence, 'a-b-c-d-e-f-g', 'x'.repeat(49)]) {
      await request(server).post('/api/context').send({ video });
    }
    expect(recorder.events.map((e) => e.params)).toEqual([
      { video: 'signatures-are-not-proof' },
      undefined,
      undefined,
      undefined,
    ]);
  });

  it('takes a mic session id only as a UUID', async () => {
    const recorder = createRecorder();
    const server = await build(recorder.publish);
    const uuid = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
    await request(server).get(`/api/query/miccheck/sessions/${uuid}`);
    await request(server).get(`/api/query/miccheck/sessions/${sentence}`);
    expect(recorder.events.map((e) => e.params)).toEqual([{ id: uuid }, undefined]);
  });
});

describe('a nodemon restart (SIGUSR2)', () => {
  const fake = () => {
    const kills: unknown[][] = [];
    const proc = Object.assign(new EventEmitter(), {
      pid: 4242,
      kill: (...args: unknown[]) => (kills.push(args), true),
    });
    return { kills, proc: proc as unknown as NodeJS.Process };
  };

  it.each([
    ['flushed', () => Promise.resolve(true)],
    ['failed', () => Promise.reject(new Error('down'))],
  ])('sends the signal on only after the flush has %s, once', async (_name, outcome) => {
    const { kills, proc } = fake();
    let flushes = 0;
    flushOnRestart({ flush: () => (flushes++, outcome()) }, proc);
    proc.emit('SIGUSR2');
    expect(kills).toEqual([]);
    await new Promise((resolve) => setImmediate(resolve));
    expect(kills).toEqual([[4242, 'SIGUSR2']]);
    expect(proc.listenerCount('SIGUSR2')).toBe(0);
    expect(flushes).toBe(1);
  });

  it('is wired in index.ts', () => {
    expect(fs.readFileSync(root('server/src/index.ts'), 'utf8')).toContain(
      'flushOnRestart(events)'
    );
  });
});

describe('the pre-push hook', () => {
  const made: string[] = [];
  afterAll(() => made.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
  // A hook or CI may set GIT_DIR and friends; the throwaway repo must not inherit them.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_'))
  );

  /** A real `git push` between throwaway repos, with our hook and stand-in `api:check` and `typecheck` scripts. */
  function push(exit: number, typecheckExit = 0) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flihub-prepush-'));
    made.push(dir);
    const work = path.join(dir, 'work');
    const git = (...args: string[]) => execFileSync('git', args, { cwd: work, env, stdio: 'pipe' });
    fs.mkdirSync(path.join(work, '.githooks'), { recursive: true });
    execFileSync('git', ['init', '--bare', '-q', path.join(dir, 'remote.git')], { env });
    git('init', '-q');
    fs.copyFileSync(root('.githooks/pre-push'), path.join(work, '.githooks/pre-push'));
    fs.chmodSync(
      path.join(work, '.githooks/pre-push'),
      fs.statSync(root('.githooks/pre-push')).mode
    );
    fs.writeFileSync(
      path.join(work, 'package.json'),
      JSON.stringify({
        scripts: { 'api:check': `exit ${exit}`, typecheck: `exit ${typecheckExit}` },
      })
    );
    git('config', 'core.hooksPath', '.githooks');
    git('add', '.');
    git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'x');
    return spawnSync('git', ['push', '-q', '../remote.git', 'HEAD:refs/heads/x'], {
      cwd: work,
      env,
      encoding: 'utf8',
    });
  }

  it('lets a push through when api:check passes and refuses it when it fails', () => {
    expect(push(0).status).toBe(0);
    const refused = push(1);
    expect(refused.status).not.toBe(0);
    expect(refused.stderr).toContain('api:check failed');
  }, 30_000);

  // AS-02b: the hook runs the fast checks only (manifest + typecheck); the full suite is CI's job.
  it('refuses a push when the typecheck fails', () => {
    const refused = push(0, 1);
    expect(refused.status).not.toBe(0);
    expect(refused.stderr).toContain('typecheck failed');
  }, 30_000);

  it('runs no test suite itself', () => {
    const hook = fs.readFileSync(root('.githooks/pre-push'), 'utf8');
    expect(hook).not.toMatch(/npm (run --silent )?test|vitest/);
  });

  it('is switched on by npm install', () => {
    const { scripts } = JSON.parse(fs.readFileSync(root('package.json'), 'utf8'));
    expect(scripts.prepare).toContain('core.hooksPath .githooks');
  });
});
