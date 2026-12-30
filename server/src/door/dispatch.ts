/**
 * `/api/rpc` runs a verb by handing it to its web route, inside this process: the request goes down an
 * in-memory pipe into the same Express app (no port, no network). So the front door (`events/seam.ts`)
 * decides the caller, enforces ★ and records the call exactly as for a direct web request, and the
 * handler is unchanged. Inputs are not checked here; the route checks what it always checked.
 */
import http, { type IncomingHttpHeaders } from 'node:http';
import { duplexPair } from 'node:stream';
import type { Express } from 'express';
import { ON_BEHALF_HEADER, PRINCIPAL_HEADER, TRACE_HEADER, type CallAnswer } from '@flivideo/core';
import type { Route } from '../events/routeTable.js';

type Params = Record<string, unknown>;

export interface RouteRequest {
  method: Route['method'];
  path: string;
  body: Params | null;
}

/** The headers a door call carries on to the route: who is calling, their proof, and the call's ids. */
const CARRIED = [
  'authorization',
  'origin',
  PRINCIPAL_HEADER,
  TRACE_HEADER,
  ON_BEHALF_HEADER,
] as const;

const pathNames = (path: string): string[] => [...path.matchAll(/:(\w+)/g)].map((m) => m[1]!);
const given = (value: unknown): boolean => value !== undefined && value !== null && value !== '';

/** Inputs under the names the route reads: a manifest id (`brand`) may be `body.key` on the route. */
function asRouteReads(route: Route, params: Params): Params {
  const input = { ...params };
  for (const [name, source] of Object.entries(route.ids ?? {})) {
    const key = source.slice(source.indexOf('.') + 1);
    if (key !== name && input[name] !== undefined && input[key] === undefined) {
      input[key] = input[name];
      delete input[name];
    }
  }
  return input;
}

const missing = (route: Route, params: Params): string[] => {
  const input = asRouteReads(route, params);
  return pathNames(route.path).filter((name) => !given(input[name]));
};

/**
 * The web request a verb call means, or the inputs it lacks. Of a verb's routes: one whose `when`
 * input is given, else a default one, taking the route that uses most of the given inputs.
 */
export function requestFor(
  routes: readonly Route[],
  params: Params
): RouteRequest | { missing: string[] } {
  const asked = routes.filter((r) => r.when?.some((key) => given(params[key])));
  const candidates = asked.length > 0 ? asked : routes.filter((r) => !r.when);
  const ready = candidates
    .filter((r) => missing(r, params).length === 0)
    .sort((a, b) => pathNames(b.path).length - pathNames(a.path).length);
  const route = ready[0];
  if (!route) return { missing: missing(candidates[0]!, params) };

  const input = asRouteReads(route, params);
  const path = route.path.replace(/:(\w+)/g, (_m, name: string) => {
    const value = encodeURIComponent(String(input[name]));
    delete input[name];
    return value;
  });
  const inQuery = new Set(
    Object.values(route.ids ?? {})
      .filter((source) => source.startsWith('query.'))
      .map((source) => source.slice('query.'.length))
  );
  const query = new URLSearchParams();
  const body: Params = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    if (route.method === 'GET' || inQuery.has(key)) {
      for (const one of [value].flat()) query.append(key, String(one));
    } else {
      body[key] = value;
    }
  }
  const search = query.toString();
  return {
    method: route.method,
    path: search ? `${path}?${search}` : path,
    body: route.method === 'GET' ? null : body,
  };
}

const servers = new WeakMap<Express, http.Server>();

interface Answer {
  status: number;
  type: string;
  text: string;
}

function send(app: Express, request: RouteRequest, from: IncomingHttpHeaders): Promise<Answer> {
  let server = servers.get(app);
  if (!server) servers.set(app, (server = http.createServer(app)));
  const [client, served] = duplexPair();
  server.emit('connection', served);

  const headers: Record<string, string> = { host: '127.0.0.1', connection: 'close' };
  for (const name of CARRIED) {
    const value = from[name];
    if (typeof value === 'string') headers[name] = value;
  }
  const body = request.body === null ? null : JSON.stringify(request.body);
  if (body !== null) {
    headers['content-type'] = 'application/json';
    headers['content-length'] = String(Buffer.byteLength(body));
  }

  return new Promise((resolve, reject) => {
    const call = http.request(
      { createConnection: () => client, method: request.method, path: request.path, headers },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('error', reject);
        res.on('end', () => {
          resolve({
            status: res.statusCode ?? 500,
            type: res.headers['content-type'] ?? '',
            text: Buffer.concat(chunks).toString('utf8'),
          });
          client.destroy();
          served.destroy();
        });
      }
    );
    call.on('error', reject);
    call.end(body ?? undefined);
  });
}

interface RestBody {
  success?: unknown;
  error?: unknown;
  message?: unknown;
}

export const FAILURE_BY_STATUS: Record<number, string> = {
  400: 'invalid-input',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not-found',
};

/** The route's answer as the door's: its body on success, else a named failure that carries it. */
function asCallAnswer({ status, type, text }: Answer): CallAnswer {
  let value: unknown = text === '' ? null : text;
  if (type.includes('json') && text !== '') {
    try {
      value = JSON.parse(text);
    } catch {
      /* sent as text */
    }
  }
  const body = (typeof value === 'object' && value !== null ? value : {}) as RestBody;
  if (status < 400 && body.success !== false) return { ok: true, value };

  // Already the door's own shape (a refusal from the front door).
  const refusal = body.error as { message?: string; data?: { failureMode?: string } } | undefined;
  if (refusal?.data?.failureMode) {
    return {
      ok: false,
      error: { failureMode: refusal.data.failureMode, message: refusal.message ?? 'Refused.' },
    };
  }
  const said = [body.error, body.message].find((m) => typeof m === 'string') as string | undefined;
  return {
    ok: false,
    error: {
      failureMode: FAILURE_BY_STATUS[status] ?? (status >= 500 ? 'internal' : 'refused'),
      message: said ?? `The route answered ${status}.`,
      details: { status, body: value },
    },
  };
}

export async function runRoute(
  app: Express,
  request: RouteRequest,
  headers: IncomingHttpHeaders
): Promise<CallAnswer> {
  return asCallAnswer(await send(app, request, headers));
}
