// B584: FliHub calls FliTools (:7161) instead of spawning mlx_whisper. The client speaks the
// flitools caller contract (transcribe.run wait:false → poll transcribe.job) against a fake server. Since
// shared-drift move 1 each call goes through fli-core's flitoolsCall: JSON-RPC at /api/rpc.
import { describe, it, expect } from 'vitest';
import { createFlitoolsClient, runFlitoolsJob, FlitoolsError, type FlitoolsJobView } from '../utils/flitoolsClient.js';

const FILES = { json: '/p/hub/transcripts/x.json', srt: '/p/hub/transcripts/x.srt', txt: '/p/hub/transcripts/x.txt' };
const ok = (value: unknown) =>
  new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: value }), { status: 200, headers: { 'content-type': 'application/json' } });
const bad = (failureMode: string) =>
  new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, error: { code: -32000, message: failureMode, data: { failureMode } } }), { status: 200 });
/** The verb and params of a JSON-RPC call the fake saw. */
const rpcOf = (c: { init?: RequestInit }) => JSON.parse(String(c.init?.body)) as { method: string; params: Record<string, unknown> };

function fakeFlitools(script: Array<(url: string, init?: RequestInit) => Response>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchImpl = async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const step = script.shift();
    if (!step) throw new Error(`unexpected call ${url}`);
    return step(url, init);
  };
  return { client: createFlitoolsClient({ baseUrl: 'http://ft', fetchImpl }), calls };
}
const noSleep = async () => undefined;

describe('runFlitoolsJob', () => {
  it('submits as agent:flihub with JSON + wait:false, polls to done, returns health', async () => {
    const done: FlitoolsJobView = {
      id: 'j1', status: 'done', pct: 100, phase: 'done',
      health: { suspect: false, reasons: [] },
      result: { reused: null, files: FILES, transcript: { engine: { name: 'groq', model: 'whisper-large-v3' } } },
    };
    const { client, calls } = fakeFlitools([
      () => ok({ id: 'j1', status: 'queued', pct: 0, phase: 'queued' }),
      () => ok({ id: 'j1', status: 'running', pct: 40, phase: 'transcribing' }),
      () => ok(done),
    ]);
    const progress: number[] = [];
    const view = await runFlitoolsJob(client, '/p/hub/recordings/x.mov', {
      sleep: noSleep,
      onProgress: (v) => progress.push(v.pct ?? -1),
    });
    expect(view.health).toEqual({ suspect: false, reasons: [] });
    expect(progress).toEqual([40, 100]);

    const submit = calls[0];
    expect(submit.url).toBe('http://ft/api/rpc');
    expect(submit.init?.method).toBe('POST');
    const headers = submit.init?.headers as Record<string, string>;
    expect(headers['content-type']).toBe('application/json');
    expect(headers['x-fli-principal']).toBe('agent:flihub');
    expect(rpcOf(submit)).toMatchObject({ method: 'transcribe.run', params: { path: '/p/hub/recordings/x.mov', wait: false, language: 'en' } });
    expect(rpcOf(calls[1])).toMatchObject({ method: 'transcribe.job', params: { id: 'j1' } });
  });

  it('passes force + force_save only when asked', async () => {
    const { client, calls } = fakeFlitools([
      () => ok({ id: 'j', status: 'done', result: { files: FILES } }),
    ]);
    await runFlitoolsJob(client, '/v.mov', { force: true, forceSave: true, language: 'th', sleep: noSleep });
    expect(rpcOf(calls[0]).params).toEqual({ path: '/v.mov', wait: false, language: 'th', force: true, force_save: true });
  });

  it('suspect comes through (FliTools already retried once — FliHub must surface it)', async () => {
    const { client } = fakeFlitools([
      () => ok({ id: 'j', status: 'queued' }),
      () => ok({ id: 'j', status: 'done', health: { suspect: true, reasons: ['repeated line x12'], retried: true }, result: { files: FILES } }),
    ]);
    const view = await runFlitoolsJob(client, '/v.mov', { sleep: noSleep });
    expect(view.health).toEqual({ suspect: true, reasons: ['repeated line x12'], retried: true });
  });

  it('FliTools down → unavailable, loudly', async () => {
    const client = createFlitoolsClient({
      baseUrl: 'http://ft',
      fetchImpl: async () => { throw new TypeError('fetch failed'); },
    });
    await expect(runFlitoolsJob(client, '/v.mov', { sleep: noSleep })).rejects.toMatchObject({ failure: 'unavailable' });
  });

  it('job-not-found (FliTools restarted) → submits again once, then finishes', async () => {
    const { client, calls } = fakeFlitools([
      () => ok({ id: 'j1', status: 'queued' }),
      () => bad('job-not-found'),
      () => ok({ id: 'j2', status: 'done', result: { reused: 'cache', files: FILES } }),
    ]);
    const view = await runFlitoolsJob(client, '/v.mov', { sleep: noSleep });
    expect(view.id).toBe('j2');
    expect(calls.map((c) => rpcOf(c).method)).toEqual(['transcribe.run', 'transcribe.job', 'transcribe.run']);
  });

  it('failed job → failed with the reason', async () => {
    const { client } = fakeFlitools([
      () => ok({ id: 'j', status: 'queued' }),
      () => ok({ id: 'j', status: 'failed', error: { failureMode: 'engine-error', message: 'mlx crashed' } }),
    ]);
    await expect(runFlitoolsJob(client, '/v.mov', { sleep: noSleep })).rejects.toThrow(/engine-error: mlx crashed/);
  });

  it('done but saveError (overwrite guard) → not-saved, never a silent success', async () => {
    const { client } = fakeFlitools([
      () => ok({ id: 'j', status: 'done', result: { files: null, saveError: 'owned by another app: /p/x.json' } }),
    ]);
    const err = await runFlitoolsJob(client, '/v.mov', { sleep: noSleep }).catch((e) => e);
    expect(err).toBeInstanceOf(FlitoolsError);
    expect(err.failure).toBe('not-saved');
    expect(err.message).toContain('owned by another app');
  });

  it('refusal on submit (415 / bad path) → refused', async () => {
    const { client } = fakeFlitools([() => bad('unsupported-media-type')]);
    await expect(runFlitoolsJob(client, '/v.mov', { sleep: noSleep })).rejects.toMatchObject({ failure: 'refused' });
  });
});

describe('cancel (transcribe.cancel over JSON-RPC)', () => {
  const rpc = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

  it('POSTs transcribe.cancel to /api/rpc as agent:flihub and returns the result', async () => {
    const { client, calls } = fakeFlitools([() => rpc({ jsonrpc: '2.0', id: 1, result: { id: 'e1', cancelled: true, status: 'failed' } })]);
    expect(await client.cancel!('e1')).toEqual({ id: 'e1', cancelled: true, status: 'failed' });
    expect(calls[0]!.url).toBe('http://ft/api/rpc');
    expect(JSON.parse(String(calls[0]!.init!.body))).toEqual({ jsonrpc: '2.0', id: 1, method: 'transcribe.cancel', params: { id: 'e1' } });
    expect((calls[0]!.init!.headers as Record<string, string>)['x-fli-principal']).toBe('agent:flihub');
  });

  it("a running job: refused with FliTools' own reason", async () => {
    const why = 'Job e1 is claimed, not queued: a job that is running (CrisperWhisper, or handed to the pass-2 server) is not interrupted.';
    const { client } = fakeFlitools([() => rpc({ jsonrpc: '2.0', id: 1, error: { code: -32602, message: why, data: { failureMode: 'invalid-input' } } })]);
    await expect(client.cancel!('e1')).rejects.toMatchObject({ failure: 'refused', message: why });
  });

  it('job-not-found and FliTools down are named', async () => {
    const { client } = fakeFlitools([() => rpc({ jsonrpc: '2.0', id: 1, error: { code: -32004, message: 'No job e9.', data: { failureMode: 'job-not-found' } } })]);
    await expect(client.cancel!('e9')).rejects.toMatchObject({ failure: 'job-not-found' });
    const down = createFlitoolsClient({ baseUrl: 'http://ft', fetchImpl: async () => { throw new Error('ECONNREFUSED'); } });
    await expect(down.cancel!('e1')).rejects.toBeInstanceOf(FlitoolsError);
    await expect(down.cancel!('e1')).rejects.toMatchObject({ failure: 'unavailable' });
  });
});
