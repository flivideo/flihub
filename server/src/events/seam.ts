/**
 * The one place every FliHub call passes (plan §4 FliHub): it decides who is calling and records the
 * call through fli-core's shared observer, before anything parses, refuses or handles it. It changes
 * no answer. Recording is queued and can never slow or fail a call.
 *
 * Also carries the call's trace to the apps FliHub calls while serving it (`forwardHeaders`).
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import type { IncomingHttpHeaders } from 'node:http';
import cors from 'cors';
import express, { Router, type Express, type Request, type RequestHandler } from 'express';
import {
  PRINCIPAL_HEADER,
  PrincipalName,
  callHeaders,
  createObserver,
  readCallIds,
  type ToolEvent,
} from '@flivideo/core';
import { isLoopbackOrigin, refuseForeignOrigin } from '../utils/loopback.js';
import { flihubManifest, manifestText } from './manifest.js';
import { ROUTES, isVerbRoute, type Route } from './routeTable.js';

export const UNNAMED = 'agent:anonymous';

/** Who is calling: the name sent in `x-fli-principal` (the screen sends `human:ui`), else anonymous. */
export function decidePrincipal(headers: IncomingHttpHeaders): string {
  const claim = headers[PRINCIPAL_HEADER];
  return typeof claim === 'string' && claim.length <= 200 && PrincipalName.safeParse(claim).success
    ? claim
    : UNNAMED;
}

export interface CallContext {
  principal: string;
  ids: ReturnType<typeof readCallIds>;
}

const calls = new AsyncLocalStorage<CallContext>();

/** The call being served, if any. Work that outlives its request keeps this to run under it later. */
export const currentCall = (): CallContext | undefined => calls.getStore();
export const runAsCall = <T>(context: CallContext | undefined, fn: () => T): T =>
  context ? calls.run(context, fn) : calls.exit(fn);

/** The trace and original-caller headers for a call to another Fli app; none outside a served call. */
export function forwardHeaders(): Record<string, string> {
  const call = calls.getStore();
  return call ? callHeaders(call.ids, call.principal) : {};
}

type Input = Record<string, unknown>;

/** Only the route's declared ids are ever handed to the observer. */
function idsOf(route: Route, req: Request): Input {
  const input: Input = {};
  for (const [name, source] of Object.entries(route.ids ?? {})) {
    const [from, key] = source.split('.') as ['params' | 'body' | 'query', string];
    const value = (req[from] as Input | undefined)?.[key];
    if (value !== undefined) input[name] = value;
  }
  return input;
}

/** Literal segments before `:params`, so `/projects/resolve` is not read as `/projects/:code`. */
const specificity = (path: string): string =>
  path
    .split('/')
    .map((part) => (part.startsWith(':') ? '1' : '0'))
    .join('');

export interface FlihubEvents {
  /** Record one call. Returns who made it and its ids. */
  record(verb: string, input: unknown, req: Request): CallContext;
  /** Records the call a request is, then runs the rest of the request under it. */
  middleware: RequestHandler;
  flush(): Promise<boolean>;
}

export function createFlihubEvents(
  options: { publish?: (event: ToolEvent) => void } = {}
): FlihubEvents {
  const observer = createObserver({
    owner: 'flihub',
    manifest: flihubManifest(),
    ...(options.publish ? { publish: options.publish } : {}),
  });

  const record = (verb: string, input: unknown, req: Request): CallContext => {
    const principal = decidePrincipal(req.headers);
    const ids = observer.called(verb, input, principal, readCallIds(req.headers));
    return { principal, ids };
  };

  // Express does the matching, so the table reads paths exactly as the handlers do.
  const table = Router();
  const ordered = [...ROUTES].sort((a, b) =>
    specificity(a.path).localeCompare(specificity(b.path))
  );
  for (const route of ordered) {
    const method = route.method.toLowerCase() as 'get' | 'post' | 'put' | 'patch' | 'delete';
    table[method](route.path, (req, res, next) => {
      if (isVerbRoute(route)) {
        if (!route.door) res.locals.call = record(route.verb, idsOf(route, req), req);
        else if (!isLoopbackOrigin(req.headers.origin)) {
          // Refused before the door sees it: record what it asked for here.
          for (const message of [req.body].flat() as { method?: unknown; params?: unknown }[]) {
            if (typeof message?.method === 'string') record(message.method, message.params, req);
          }
        }
      }
      next('router'); // first match only
    });
  }

  const middleware: RequestHandler = (req, res, next) => {
    // A preflight is not a call, and an Express router would answer it itself, ahead of CORS.
    if (req.method === 'OPTIONS') return next();
    // A path Express cannot decode matches nothing here; the real route answers it.
    table(req, res, () => runAsCall(res.locals.call as CallContext | undefined, next));
  };

  return { record, middleware, flush: () => observer.flush() };
}

/**
 * Everything in front of the routes, in order. The body is read first so a call's ids can be seen, and
 * the call is recorded before the origin fence or a bad body can refuse it; a body error is then raised
 * where it was before, after the fence and CORS.
 */
export function installFrontDoor(app: Express, events: FlihubEvents): void {
  const json = express.json({ limit: '10mb' }); // FR-42: base64 clipboard images
  app.use((req, res, next) => {
    json(req, res, (error?: unknown) => {
      res.locals.bodyError = error;
      events.middleware(req, res, next);
    });
  });
  app.use(refuseForeignOrigin);
  app.use(cors({ origin: (origin, cb) => cb(null, isLoopbackOrigin(origin)) }));
  app.use((_req, res, next) => next(res.locals.bodyError));
  app.get('/api/openrpc.json', (_req, res) => {
    res.type('application/json').send(manifestText());
  });
}
