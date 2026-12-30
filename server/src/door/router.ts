import { Router, type Express, type Request } from 'express';
import { answerJsonRpc, discoverHandlers, type CallAnswer } from '@flivideo/core';
import type { FlihubEvents } from '../events/seam.js';
import { flihubManifest, verbRoutes } from '../events/manifest.js';
import { requestFor, runRoute } from './dispatch.js';
import { FAILURE_CODES, flihubDescribe, flihubStatus, type DoorIdentity } from './describe.js';

export interface DoorDeps {
  /** The call recorder, for the calls the door answers itself. A verb run through its route is recorded there. */
  events: Pick<FlihubEvents, 'record'>;
  identity: DoorIdentity;
  /** The brand + project FliHub is pointed at, or null. */
  context: () => Promise<{ brand: string; project: string } | null>;
  /** The work a restart would break (`door/busy.ts`); none when not given. */
  busy?: () => Array<{ what: string; since?: string }>;
}

/**
 * `GET /api/describe` and `POST /api/rpc` (JSON-RPC 2.0, by-name params). Every verb in the route table
 * runs here; loopback, caller names, the screen token and ★ are the front door's (`events/seam.ts`).
 */
export function createDoorRouter(deps: DoorDeps): Router {
  const router = Router();
  const verbs = verbRoutes();
  const discover = discoverHandlers(flihubManifest)['rpc.discover'];

  router.get('/describe', (_req, res) => {
    res.json(flihubDescribe(deps.identity));
  });

  /** The verbs with no route of their own to run. */
  const own: Record<string, () => Promise<unknown>> = {
    'system.describe': async () => flihubDescribe(deps.identity),
    'system.status': async () =>
      flihubStatus(deps.identity, await deps.context(), deps.busy?.() ?? []),
    'rpc.discover': async () => discover(),
  };

  const call = async (
    method: string,
    params: Record<string, unknown>,
    req: Request
  ): Promise<CallAnswer> => {
    const answers = Object.hasOwn(own, method) ? own[method] : undefined;
    const routes = verbs.get(method) ?? [];
    if (!answers && routes.length > 0) {
      const request = requestFor(routes, params);
      if (!('missing' in request)) {
        return runRoute(req.app as Express, request, req.headers);
      }
      deps.events.record(method, params, req).done?.({ ok: false, error: 'invalid-input' });
      return {
        ok: false,
        error: {
          failureMode: 'invalid-input',
          message: `${method} needs: ${request.missing.join(', ')}.`,
          details: { missing: request.missing },
        },
      };
    }
    const recorded = deps.events.record(method, params, req);
    try {
      if (!answers) {
        recorded.done?.({ ok: false, error: 'unknown-capability' });
        return {
          ok: false,
          error: {
            failureMode: 'unknown-capability',
            message: `FliHub has no verb "${method}".`,
          },
        };
      }
      const value = await answers();
      recorded.done?.({ ok: true });
      return { ok: true, value };
    } catch (error) {
      recorded.done?.({ ok: false, error: 'internal' });
      throw error;
    }
  };

  router.post('/rpc', async (req, res) => {
    const answer = await answerJsonRpc(req.body, (m, p) => call(m, p, req), {
      codes: FAILURE_CODES,
    });
    if (answer === null) {
      res.status(204).end();
      return;
    }
    res.json(answer);
  });

  return router;
}
