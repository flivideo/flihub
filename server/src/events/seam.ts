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
import express, {
  Router,
  type Express,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import {
  PRINCIPAL_HEADER,
  PrincipalName,
  TRACE_HEADER,
  callHeaders,
  createObserver,
  readCallIds,
  type ToolEvent,
} from '@flivideo/core';
import { isLoopbackOrigin, refuseForeignOrigin } from '../utils/loopback.js';
import { flihubManifest, manifestText } from './manifest.js';
import { ROUTES, isVerbRoute, type Route } from './routeTable.js';

export const UNNAMED = 'agent:anonymous';

/**
 * Who is calling: the name sent in `x-fli-principal` (the screen sends `human:ui`, and
 * `app:flihub-ui` for what it reads on a timer), else anonymous.
 * SELF-DECLARED: any local process can send `human:ui`. Requiring the screen token for `human:*` waits
 * for `control.json`; until then the manifest says so (`x-principal-proof`).
 */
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
  /** Record one call. Returns who made it and its ids. */
  record(verb: string, input: unknown, req: Request): CallContext;
  /** Record a call that is refused before it reaches its handler: never counted as a read. */
  refused(verb: string, input: unknown, req: Request): CallContext;
  /** A recorded call was then refused or threw: it is sent as a change, on its own. */
  failed(call: CallContext): void;
  /** Records the call a request is, then runs the rest of the request under it. */
  middleware: RequestHandler;
  flush(): Promise<boolean>;
}

/**
 * Calls `report` when a REST route answers with a failure: an error status (a thrown handler ends
 * there too), or FliHub's `{ success: false }` under a 200.
 */
function onFailedAnswer(res: Response, report: () => void): void {
  let saidNo = false;
  const json = res.json.bind(res);
  res.json = (body?: unknown) => {
    if ((body as { success?: unknown } | null | undefined)?.success === false) saidNo = true;
    return json(body);
  };
  res.once('finish', () => {
    if (saidNo || res.statusCode >= 400) report();
  });
}

export function createFlihubEvents(
  options: { publish?: (event: ToolEvent) => void; rollUpMs?: number } = {}
): FlihubEvents {
  const observer = createObserver({
    owner: 'flihub',
    manifest: flihubManifest(),
    ...(options.publish ? { publish: options.publish } : {}),
    ...(options.rollUpMs === undefined ? {} : { rollUpMs: options.rollUpMs }),
  });

  const note = (how: 'called' | 'refused') => (verb: string, input: unknown, req: Request) => {
    const principal = decidePrincipal(req.headers);
    const ids = observer[how](verb, input, principal, inboundIds(req.headers));
    return { principal, ids };
  };
  const record = note('called');
  const refused = note('refused');
  const failed = (call: CallContext) => observer.failed(call.ids);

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
        if (!route.door) {
          const input = undecodable.has(req) ? {} : idsOf(route, req);
          // The origin fence or the bad body answers these before the route is reached.
          if (!isLoopbackOrigin(req.headers.origin) || res.locals.bodyError) {
            res.locals.call = refused(route.verb, input, req);
          } else {
            const call = record(route.verb, input, req);
            res.locals.call = call;
            onFailedAnswer(res, () => failed(call));
          }
        } else if (!isLoopbackOrigin(req.headers.origin)) {
          // Refused before the door sees it: record what it asked for here.
          for (const message of [req.body].flat() as { method?: unknown; params?: unknown }[]) {
            if (typeof message?.method === 'string') refused(message.method, message.params, req);
          }
        }
      }
      next('router'); // first match only
    });
  }

  const middleware: RequestHandler = (req, res, next) => {
    // A preflight is not a call, and an Express router would answer it itself, ahead of CORS.
    if (req.method === 'OPTIONS') return next();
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

  return { record, refused, failed, middleware, flush: () => observer.flush() };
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
  app.use((_req, res, next) => next(res.locals.bodyError));
  app.get('/api/openrpc.json', (_req, res) => {
    res.type('application/json').send(manifestText());
  });
}
