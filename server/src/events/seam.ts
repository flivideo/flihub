/**
 * The one place every FliHub call passes (plan §4 FliHub): it decides who is calling and records the
 * call through fli-core's shared observer, before anything parses, refuses or handles it. It refuses
 * three things, in the door's JSON-RPC shape: a wrong token, a caller name that is not a name or
 * claims a person without the token, and a person-only (★) verb from anyone but a person. A call is
 * recorded when it answers, with how it ended and how long it took; recording is queued and can never
 * slow or fail a call. A call that never answers leaves no event.
 *
 * Also carries the call's trace to the apps FliHub calls while serving it (`forwardHeaders`).
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import type { IncomingHttpHeaders } from 'node:http';
import cors from 'cors';
import express, {
  Router,
  type Express,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import {
  ANONYMOUS_PRINCIPAL,
  TRACE_HEADER,
  bearerMatches,
  callHeaders,
  createObserver,
  decidePrincipal,
  doorRefusal,
  newControlToken,
  principalKind,
  readCallIds,
  type CallOutcome,
  type PrincipalDecision,
  type Refusal,
  type ToolEvent,
} from '@flivideo/core';
import { FAILURE_CODES } from '../door/describe.js';
import { FAILURE_BY_STATUS } from '../door/dispatch.js';
import { isLoopbackOrigin, refuseForeignOrigin } from '../utils/loopback.js';
import { STARRED_VERBS, flihubManifest, manifestText } from './manifest.js';
import { ROUTES, isVerbRoute, type Route } from './routeTable.js';

export const UNNAMED = ANONYMOUS_PRINCIPAL;

/**
 * Who is calling (fli-core's one rule). The proof of a person is FliHub's run token, sent as
 * `Authorization: Bearer`; it is in control.json and given to the screen. A token that does not match
 * is refused whoever sends it.
 */
export function identifyCaller(headers: IncomingHttpHeaders, token: string): PrincipalDecision {
  const sent = headers.authorization;
  if (sent !== undefined && !bearerMatches(sent, token)) {
    return {
      ok: false,
      refusal: {
        failureMode: 'unauthorized',
        message: 'That is not this FliHub run’s token (control.json holds the current one).',
      },
    };
  }
  return decidePrincipal({
    headers,
    proof: { kind: sent === undefined ? 'none' : 'screen-token' },
  });
}

const personOnly = (verb: string, principal: string): Refusal => ({
  failureMode: 'forbidden',
  message: `${verb} is for a person only: "${principal}" may not run it. Use FliHub’s screen.`,
  details: { verb, principal },
});

export interface CallContext {
  principal: string;
  ids: ReturnType<typeof readCallIds>;
  /** Writes the call's event: how it ended. Only the first call counts; a refusal has none. */
  done?: (outcome: CallOutcome) => void;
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

/**
 * The ids the caller sent. `readCallIds` makes a trace when none arrived; handed to the observer it
 * would look like the caller's own and keep identical reads from rolling up, so it is left out.
 */
function inboundIds(headers: IncomingHttpHeaders) {
  const { trace, ...caller } = readCallIds(headers);
  return trace === headers[TRACE_HEADER] ? { trace, ...caller } : caller;
}

/** Literal segments before `:params`, so `/projects/resolve` is not read as `/projects/:code`. */
const specificity = (path: string): string =>
  path
    .split('/')
    .map((part) => (part.startsWith(':') ? '1' : '0'))
    .join('');

export interface FlihubEvents {
  /** This run's token: a caller that sends it may claim to be a person. */
  token: string;
  /** Start one call: `done` on what it returns writes the event, timed from here. */
  record(verb: string, input: unknown, req: Request): CallContext;
  /** Record a call that is refused before it reaches its handler: never counted as a read. */
  refused(verb: string, input: unknown, req: Request): CallContext;
  /** Starts the call a request is, then runs the rest of the request under it. */
  middleware: RequestHandler;
  flush(): Promise<boolean>;
}

/** How an answer ended: an error status, or FliHub's `{ success: false }` under a 200. */
function outcomeOf(status: number, saidNo: boolean): CallOutcome {
  if (status >= 400) {
    return {
      ok: false,
      error: FAILURE_BY_STATUS[status] ?? (status >= 500 ? 'internal' : 'refused'),
    };
  }
  return saidNo ? { ok: false, error: 'refused' } : { ok: true };
}

/**
 * Calls `report` once the route has answered (a thrown handler ends there too). A caller that leaves
 * first does not end the call: the event waits for the handler, unless the answer had already begun.
 */
function onAnswer(res: Response, report: (outcome: CallOutcome) => void): void {
  let saidNo = false;
  const json = res.json.bind(res);
  res.json = (body?: unknown) => {
    if ((body as { success?: unknown } | null | undefined)?.success === false) saidNo = true;
    return json(body);
  };
  const answered = () => report(outcomeOf(res.statusCode, saidNo));
  const end = res.end.bind(res) as (...args: unknown[]) => Response;
  res.end = ((...args: unknown[]) => {
    answered();
    return end(...args);
  }) as Response['end'];
  res.once('close', () => {
    if (res.headersSent) answered();
  });
}

export function createFlihubEvents(
  options: { publish?: (event: ToolEvent) => void; rollUpMs?: number; token?: string } = {}
): FlihubEvents {
  const token = options.token ?? newControlToken();
  const observer = createObserver({
    owner: 'flihub',
    manifest: flihubManifest(),
    ...(options.publish ? { publish: options.publish } : {}),
    ...(options.rollUpMs === undefined ? {} : { rollUpMs: options.rollUpMs }),
  });

  const callerOf = (req: Request): string => {
    const caller = identifyCaller(req.headers, token);
    return caller.ok ? caller.principal : UNNAMED;
  };
  const record = (verb: string, input: unknown, req: Request): CallContext => {
    const call: CallContext = { principal: callerOf(req), ids: { trace: '' } };
    // `run` is entered at once, so `ids` and `done` are set before this returns.
    void observer
      .timed(
        verb,
        input,
        call.principal,
        inboundIds(req.headers),
        (ids) => {
          call.ids = ids;
          return new Promise<CallOutcome>((resolve) => (call.done = resolve));
        },
        (outcome) => outcome
      )
      .catch(() => {});
    return call;
  };
  const refused = (verb: string, input: unknown, req: Request): CallContext => {
    const principal = callerOf(req);
    return { principal, ids: observer.refused(verb, input, principal, inboundIds(req.headers)) };
  };

  // Express does the matching, so the table reads paths exactly as the handlers do.
  const table = Router();
  /** Set for the second pass over an address that cannot be decoded: its ids are unreadable. */
  const undecodable = new WeakSet<Request>();
  const ordered = [...ROUTES].sort((a, b) =>
    specificity(a.path).localeCompare(specificity(b.path))
  );
  for (const route of ordered) {
    const method = route.method.toLowerCase() as 'get' | 'post' | 'put' | 'patch' | 'delete';
    table[method](route.path, (req, res, next) => {
      if (isVerbRoute(route)) {
        const local = isLoopbackOrigin(req.headers.origin);
        const caller = identifyCaller(req.headers, token);
        if (!route.door) {
          const input = undecodable.has(req) ? {} : idsOf(route, req);
          // The origin fence or the bad body answers these before the route is reached.
          if (!local || res.locals.bodyError) {
            res.locals.call = refused(route.verb, input, req);
          } else if (!caller.ok) {
            // A wrong token or name: recorded as nobody's, with none of its inputs or ids.
            observer.refused(route.verb, {}, UNNAMED);
          } else if (STARRED_VERBS.has(route.verb) && principalKind(caller.principal) !== 'human') {
            res.locals.refusal = personOnly(route.verb, caller.principal);
            res.locals.call = refused(route.verb, input, req);
          } else {
            const call = record(route.verb, input, req);
            res.locals.call = call;
            onAnswer(res, (outcome) => call.done?.(outcome));
          }
        } else if (!local || !caller.ok) {
          // Refused before the door sees it: record what it asked for here.
          for (const message of [req.body].flat() as { method?: unknown; params?: unknown }[]) {
            if (typeof message?.method !== 'string') continue;
            if (!local) refused(message.method, message.params, req);
            else observer.refused(message.method, {}, UNNAMED);
          }
        }
      }
      next('router'); // first match only
    });
  }

  const middleware: RequestHandler = (req, res, next) => {
    // A preflight is not a call, and an Express router would answer it itself, ahead of CORS.
    if (req.method === 'OPTIONS') return next();
    const caller = identifyCaller(req.headers, token);
    if (!caller.ok) res.locals.refusal = caller.refusal;
    const onward = () => runAsCall(res.locals.call as CallContext | undefined, next);
    table(req, res, (error?: unknown) => {
      if (!error) return onward();
      // A `:param` that cannot be decoded stops the match before the row's handler. Match again with
      // the `%`s blanked to find the row and record it with no ids. The real route then answers as before
      // (the error is not passed on from here: that would skip the origin fence and CORS).
      const url = req.url;
      req.url = url.replaceAll('%', '_');
      undecodable.add(req);
      table(req, res, () => {
        req.url = url;
        onward();
      });
    });
  };

  return { token, record, refused, middleware, flush: () => observer.flush() };
}

/** Where FliHub's screen is served from (Vite, loopback). */
export function screenOrigins(): ReadonlySet<string> {
  const port = process.env.FLIHUB_CLIENT_PORT || '5100';
  return new Set(['localhost', '127.0.0.1', '[::1]'].map((host) => `http://${host}:${port}`));
}

/** `/api/rpc` as Express matches it. */
const DOOR_PATH = /^\/api\/rpc\/?$/i;
/** The most of a foreign page's door call that is read, only to name the verb it is refused. */
export const FOREIGN_DOOR_LIMIT = '16kb';

/**
 * Everything in front of the routes, in order. The body is read first so a call's ids can be seen, and
 * the call is recorded before the origin fence or a bad body can refuse it; a body error is then raised
 * where it was before, after the fence and CORS. A foreign page's body is not parsed, except a small one
 * on the door, where the verb is in the body.
 */
export function installFrontDoor(app: Express, events: FlihubEvents): void {
  const json = express.json({ limit: '10mb' }); // FR-42: base64 clipboard images
  const foreignDoor = express.json({ limit: FOREIGN_DOOR_LIMIT });
  app.use((req, res, next) => {
    const read = (error?: unknown) => {
      res.locals.bodyError = error;
      events.middleware(req, res, next);
    };
    if (isLoopbackOrigin(req.headers.origin)) return json(req, res, read);
    if (DOOR_PATH.test(req.path)) return foreignDoor(req, res, read);
    read();
  });
  app.use(refuseForeignOrigin);
  app.use(cors({ origin: (origin, cb) => cb(null, isLoopbackOrigin(origin)) }));
  // After CORS, so the screen can read why it was refused.
  app.use((req, res, next) => {
    const refusal = res.locals.refusal as Refusal | undefined;
    if (!refusal) return next();
    const id = (req.body as { id?: unknown } | undefined)?.id;
    const answer = doorRefusal(refusal, {
      codes: FAILURE_CODES,
      id: typeof id === 'string' || typeof id === 'number' ? id : null,
      // The old web shape beside the new, for a caller that reads `success`.
      keep: { body: { success: false } },
    });
    res.status(answer.status).json(answer.body);
  });
  app.use((_req, res, next) => next(res.locals.bodyError));
  app.get('/api/openrpc.json', (_req, res) => {
    res.type('application/json').send(manifestText());
  });
  // The screen's proof. A browser cannot lie about `Origin`, so no other page gets it; a program on this
  // Mac can, but it can as well read control.json.
  app.get('/api/screen-token', (req, res) => {
    if (!screenOrigins().has(req.headers.origin ?? '')) {
      const answer = doorRefusal({
        failureMode: 'forbidden',
        message: 'Only FliHub’s own screen is given its token.',
      });
      res.status(answer.status).json(answer.body);
      return;
    }
    res.set('Cache-Control', 'no-store').json({ token: events.token });
  });
}
