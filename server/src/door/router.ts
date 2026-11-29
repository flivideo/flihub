import { Router, type Request } from 'express';
import { answerJsonRpc, type CallAnswer } from '@flivideo/core';
import type { FlihubEvents } from '../events/seam.js';
import { FAILURE_CODES, flihubDescribe, flihubStatus, type DoorIdentity } from './describe.js';

export interface DoorDeps {
  /** The call recorder: each verb asked for on /api/rpc is recorded here, the door's seam. */
  events: Pick<FlihubEvents, 'record' | 'failed'>;
  identity: DoorIdentity;
  /** The brand + project FliHub is pointed at, or null. */
  context: () => Promise<{ brand: string; project: string } | null>;
}

/** `GET /api/describe` and `POST /api/rpc` (JSON-RPC 2.0, by-name params). Read-only; loopback like the rest of FliHub. */
export function createDoorRouter(deps: DoorDeps): Router {
  const router = Router();

  router.get('/describe', (_req, res) => {
    res.json(flihubDescribe(deps.identity));
  });

  const answerVerb = async (method: string): Promise<CallAnswer> => {
    if (method === 'system.describe') return { ok: true, value: flihubDescribe(deps.identity) };
    if (method === 'system.status') {
      return { ok: true, value: flihubStatus(deps.identity, await deps.context()) };
    }
    return {
      ok: false,
      error: { failureMode: 'unknown-capability', message: `FliHub's door has no "${method}" yet.` },
    };
  };

  const call = async (method: string, params: unknown, req: Request): Promise<CallAnswer> => {
    const recorded = deps.events.record(method, params, req);
    try {
      const answer = await answerVerb(method);
      if (!answer.ok) deps.events.failed(recorded);
      return answer;
    } catch (error) {
      deps.events.failed(recorded);
      throw error;
    }
  };

  router.post('/rpc', async (req, res) => {
    const answer = await answerJsonRpc(req.body, (m, p) => call(m, p, req), { codes: FAILURE_CODES });
    if (answer === null) {
      res.status(204).end();
      return;
    }
    res.json(answer);
  });

  return router;
}
