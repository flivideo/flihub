import { describe, it, expect } from 'vitest';
import express from 'express';
import http from 'http';
import request from 'supertest';
import { createBusyTracker, transcriptionBusy, LONG_VERBS } from '../door/busy.js';
import { createDoorRouter } from '../door/router.js';
import { ROUTES, isVerbRoute } from '../events/routeTable.js';

/**
 * system.status says what a restart would break (brief strip-fixes, 7 Dec 2026): FliStudio's auto-update updates
 * FliHub only while the list is empty, and only when `busyKnown` says the list is real.
 */
async function buildApp(queue: {
  active: { videoFilename: string; startedAt?: string } | null;
  queued: number;
}) {
  const app = express();
  app.use(express.json());
  const busy = createBusyTracker(() => new Date('2026-12-07T03:00:00.000Z'));
  app.use(busy.middleware);
  let finish: (() => void) | null = null;
  let started: () => void = () => {};
  const inFlight = new Promise<void>((r) => (started = r));
  // A stand-in for the Incoming → project filing (take.promote): it answers only when the test says so.
  app.post('/api/rename', (_req, res) => {
    finish = () => res.json({ success: true });
    started();
  });
  app.use(
    '/api',
    createDoorRouter({
      events: { record: () => ({ principal: 'cli', ids: { trace: 't' } }), failed: () => {} },
      identity: { gitSha: 'abc1234', startedAt: '2026-11-19T00:00:00.000Z', port: 0 },
      context: async () => null,
      busy: () => [...busy.now(), ...transcriptionBusy(queue.active, queue.queued)],
    })
  );
  const server = http.createServer(app);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  return { server, inFlight, finish: () => finish?.() };
}

const status = async (server: http.Server) =>
  (
    await request(server)
      .post('/api/rpc')
      .send({ jsonrpc: '2.0', id: 1, method: 'system.status', params: {} })
  ).body.result as { busy: Array<{ what: string; since?: string }>; busyKnown?: boolean };

describe('FliHub busy (system.status)', () => {
  it('idle: an empty list, and busyKnown says the list is real', async () => {
    const { server } = await buildApp({ active: null, queued: 0 });
    try {
      expect(await status(server)).toMatchObject({ busy: [], busyKnown: true });
    } finally {
      server.close();
    }
  });

  it('a take being filed is listed while it runs, and gone once it answers', async () => {
    const { server, inFlight, finish } = await buildApp({ active: null, queued: 0 });
    try {
      const filing = request(server).post('/api/rename').send({});
      const done = filing.then((r) => r);
      await inFlight;
      expect((await status(server)).busy).toEqual([
        { what: 'filing a take into the project', since: '2026-12-07T03:00:00.000Z' },
      ]);
      finish();
      expect((await done).status).toBe(200);
      expect((await status(server)).busy).toEqual([]);
    } finally {
      server.close();
    }
  });

  it('a transcription in flight and the queue behind it are busy', async () => {
    const { server } = await buildApp({
      active: { videoFilename: '01-1-intro.mov', startedAt: '2026-12-07T02:59:00.000Z' },
      queued: 2,
    });
    try {
      expect((await status(server)).busy).toEqual([
        { what: 'transcribing 01-1-intro.mov', since: '2026-12-07T02:59:00.000Z' },
        { what: '2 recordings waiting to be transcribed' },
      ]);
    } finally {
      server.close();
    }
  });

  it('every long verb names a real route', () => {
    const verbs = new Set(ROUTES.filter(isVerbRoute).map((r) => r.verb));
    for (const verb of Object.keys(LONG_VERBS)) expect(verbs.has(verb), verb).toBe(true);
  });
});
