/**
 * B584 (David, 2026-09-27): FliTools (:7161) is the suite's only transcriber; FliHub is a caller.
 * Contract: flitools docs/architecture.md → "Callers: FliHub and FliCut".
 *
 * submit (transcribe.run wait:false) → poll transcribe.job every ~2 s → done | failed. FliTools saves
 * <project>/hub/transcripts/X.{json,srt,txt} (.txt last). The queue there is in memory, so
 * job-not-found after a FliTools restart means "submit again" (a finished transcript comes back
 * at once from its cache).
 *
 * Each call goes through fli-core's one FliTools client, `flitoolsCall` (shared-drift move 1, needs fli-core v0.57.0):
 * JSON-RPC at /api/rpc, the same seam as the REST shortcuts FliHub used before. FliHub keeps its failure names and
 * its own poll loop (abort on shutdown, onSubmit, not-saved).
 */
import { flitoolsCall, type FliToolsAnswer } from '@flivideo/core';
import { forwardHeaders } from '../events/seam.js';

/**
 * The name FliHub submits under. FliTools reads the app from it (`force_save` is FliHub's alone, and
 * jobs are listed by app), so it stays `agent:flihub`.
 */
const SUBMITTER = 'agent:flihub';
/** The name of FliHub's own timers asking how a job is going. FliTools must be on core 0.49 to accept it. */
export const JOB_POLLER = 'app:flihub-transcribe';

export interface TranscriptHealth {
  suspect: boolean;
  reasons: string[];
  retried?: boolean;
}

export interface FlitoolsJobView {
  id: string;
  status: 'queued' | 'running' | 'done' | 'failed';
  pct?: number;
  phase?: string;
  health?: TranscriptHealth;
  error?: unknown;
  /** On a fast job: FliTools' background edit-grade pass 2 for the same content. */
  upgrade?: { jobId: string | null; status: 'queued' | 'running' | 'done' | 'failed' | 'none'; provider?: string; why?: string };
  /** On an edit job: why it did not replace the transcript ("the recording changed or is gone…"). */
  note?: string;
  upgraded?: boolean;
  result?: {
    transcript?: {
      engine?: { name?: string; model?: string };
      health?: TranscriptHealth;
      source?: { sha256?: string };
      verbatim?: boolean;
    };
    reused?: null | 'cache' | 'beside';
    files?: { json: string; srt: string; txt: string } | null; // non-null only when all three are on disk
    saveError?: string;
    trashed?: string[]; // force_save: FliHub's old whisper files moved to <project>/-trash/<date>-pre-flitools/
  };
}

export type FlitoolsFailure = 'unavailable' | 'refused' | 'job-not-found' | 'failed' | 'not-saved';

export class FlitoolsError extends Error {
  constructor(
    message: string,
    public readonly failure: FlitoolsFailure,
  ) {
    super(message);
    this.name = 'FlitoolsError';
  }
}

export interface FlitoolsClient {
  baseUrl: string;
  submit(
    path: string,
    opts?: { force?: boolean; forceSave?: boolean; language?: string; tier?: 'fast' | 'edit' | 'both' },
  ): Promise<FlitoolsJobView>;
  job(id: string): Promise<FlitoolsJobView>;
  /**
   * FliTools `transcribe.cancel` (JSON-RPC, POST /api/rpc): only a QUEUED edit-grade job can be cancelled. A running
   * job, or a fast-tier one, is refused with FliTools' own reason (FlitoolsError 'refused'). Optional so test fakes
   * that never cancel need not carry it; the route says so when it is missing.
   */
  cancel?(id: string): Promise<FlitoolsCancelResult>;
}

export interface FlitoolsCancelResult {
  id: string;
  cancelled: boolean;
  status: string;
}

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

const describe = (err: unknown): string => {
  if (!err) return 'unknown error';
  if (typeof err === 'string') return err;
  const e = err as { failureMode?: string; message?: string };
  return [e.failureMode, e.message].filter(Boolean).join(': ') || JSON.stringify(err);
};

export function createFlitoolsClient(
  opts: { baseUrl?: string; fetchImpl?: FetchLike } = {},
): FlitoolsClient {
  const baseUrl = opts.baseUrl ?? process.env.FLITOOLS_URL ?? 'http://127.0.0.1:7161';

  /** One verb, as `principal`. Read per call so the call scope's trace headers are the current call's. */
  function call(verb: string, params: Record<string, unknown>, principal: string): Promise<FliToolsAnswer<unknown>> {
    return flitoolsCall(verb, params, {
      app: 'flihub',
      url: baseUrl,
      principal,
      headers: forwardHeaders(),
      // FliHub never put a time limit on a call; fli-core's 10 s default would be a new one. Keep it out of the way.
      requestTimeoutMs: 45 * 60_000,
      ...(opts.fetchImpl ? { fetch: opts.fetchImpl as typeof fetch } : {}),
    });
  }

  /** A fli-core answer that is not `ok`, in FliHub's words. */
  function failure(a: Exclude<FliToolsAnswer<unknown>, { kind: 'ok' }>, refused: (why: string) => string, id?: string): FlitoolsError {
    if (a.kind === 'unavailable' && a.cause !== 'not-json' && a.cause !== 'no-door') {
      return new FlitoolsError(`FliTools is not reachable at ${baseUrl} (${a.detail ?? a.reason})`, 'unavailable');
    }
    if (a.kind === 'refused' && a.failureMode === 'job-not-found' && id !== undefined) {
      return new FlitoolsError(`FliTools has no job ${id}`, 'job-not-found');
    }
    return new FlitoolsError(refused(a.kind === 'refused' ? describe(a) : a.reason), 'refused');
  }

  return {
    baseUrl,
    async submit(path, o = {}) {
      // language always explicit (FliTools treats omitted as 'en'); the caller picks it from the
      // project (transcriptionLanguageFor) — 'auto' only when the project declares several
      const body: Record<string, unknown> = { path, wait: false, language: o.language ?? 'en' };
      if (o.force) body.force = true;
      if (o.forceSave) body.force_save = true;
      if (o.tier) body.tier = o.tier;
      const a = await call('transcribe.run', body, SUBMITTER);
      if (a.kind === 'ok') return a.value as FlitoolsJobView;
      throw failure(a, (why) => `FliTools refused the job: ${why}`);
    },
    async job(id) {
      const a = await call('transcribe.job', { id }, JOB_POLLER);
      if (a.kind === 'ok') return a.value as FlitoolsJobView;
      throw failure(a, (why) => `FliTools job ${id} unreadable: ${why}`, id);
    },
    async cancel(id) {
      const a = await call('transcribe.cancel', { id }, SUBMITTER);
      if (a.kind === 'ok') {
        const r = a.value as FlitoolsCancelResult | undefined;
        if (r && typeof r.cancelled === 'boolean') return r;
        throw new FlitoolsError('no answer', 'refused');
      }
      // FliTools' own reason, as it gave it
      throw failure(a, () => (a.kind === 'refused' ? a.message : a.reason), id);
    },
  };
}

export interface RunOptions {
  force?: boolean;
  forceSave?: boolean;
  language?: string;
  pollMs?: number;
  onProgress?: (view: FlitoolsJobView) => void;
  /** Each submit's answer (the first, and a resubmit after FliTools forgot the job): which FliTools job this is. */
  onSubmit?: (view: FlitoolsJobView) => void;
  isAborted?: () => boolean;
  sleep?: (ms: number) => Promise<void>;
}

/**
 * Submit and poll until the job is done. Resolves with the finished view (health included).
 * Rejects with a FlitoolsError: unavailable / refused / failed / not-saved (a transcript FliHub
 * can't see on disk is a failure for FliHub, never a silent success — FR-159).
 */
export async function runFlitoolsJob(
  client: FlitoolsClient,
  videoPath: string,
  o: RunOptions = {},
): Promise<FlitoolsJobView> {
  const sleep = o.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const pollMs = o.pollMs ?? 2000;
  let view = await client.submit(videoPath, { force: o.force, forceSave: o.forceSave, language: o.language });
  o.onSubmit?.(view);
  let resubmitted = false;
  // A reused answer comes back done at once, as the job WITHOUT its result (wait:false answers the
  // job view): read the job for the result, or a good transcript reads as "did not save" (D08).
  if (view.status === 'done' && !view.result) view = await client.job(view.id);

  while (view.status !== 'done') {
    if (view.status === 'failed') {
      throw new FlitoolsError(`FliTools failed: ${describe(view.error)}`, 'failed');
    }
    if (o.isAborted?.()) throw new FlitoolsError('aborted (FliHub shutting down)', 'failed');
    await sleep(pollMs);
    try {
      view = await client.job(view.id);
    } catch (err) {
      if (err instanceof FlitoolsError && err.failure === 'job-not-found' && !resubmitted) {
        resubmitted = true; // FliTools restarted and forgot its queue — submit again
        view = await client.submit(videoPath, { force: o.force, forceSave: o.forceSave, language: o.language });
        o.onSubmit?.(view);
        continue;
      }
      throw err;
    }
    o.onProgress?.(view);
  }

  if (view.result?.saveError || !view.result?.files) {
    throw new FlitoolsError(
      `FliTools transcribed but did not save the files: ${view.result?.saveError ?? 'no files returned'}`,
      'not-saved',
    );
  }
  return view;
}
