/**
 * FliHub's manifest (`api/openrpc.json`), made from the route table: every verb runs on `POST /api/rpc`
 * and at its `x-routes`. Params are the ones a route needs in its address, plus the ids that may be
 * recorded (`x-log-safe`); other inputs are the route's own and are neither listed nor checked.
 */
import { openRpcText } from '@flivideo/core';
import { CAPABILITIES, FAILURE_CODES, flihubVersion } from '../door/describe.js';
import {
  ID_PATTERNS,
  ROUTES,
  isVerbRoute,
  type Effect,
  type IdName,
  type Route,
} from './routeTable.js';

const STRENGTH: readonly Effect[] = [
  'read-only',
  'reversible-write',
  'external-side-effect',
  'destructive',
];

export function verbRoutes(): Map<string, Route[]> {
  const verbs = new Map<string, Route[]>();
  for (const route of ROUTES.filter(isVerbRoute)) {
    if (route.door) continue; // the door's verbs are in CAPABILITIES
    verbs.set(route.verb, [...(verbs.get(route.verb) ?? []), route]);
  }
  for (const name of Object.keys(CAPABILITIES)) if (!verbs.has(name)) verbs.set(name, []);
  return verbs;
}

/** Person-only: any of the verb's routes is starred. */
export const STARRED_VERBS: ReadonlySet<string> = new Set(
  ROUTES.filter(isVerbRoute)
    .filter((r) => r.star)
    .map((r) => r.verb)
);

function paramsOf(routes: readonly Route[]) {
  const ids = new Set(routes.flatMap((r) => Object.keys(r.ids ?? {}) as IdName[]));
  const inPath = routes.flatMap((r) => [...r.path.matchAll(/:(\w+)/g)].map((m) => m[1]!));
  return [...new Set<string>([...ids, ...inPath])].sort().map((name) => {
    // Needed only when every one of the verb's routes has it in its address.
    const required = routes.every((r) => r.path.split('/').includes(`:${name}`));
    return ids.has(name as IdName)
      ? {
          name,
          required,
          schema: { type: 'string', pattern: ID_PATTERNS[name as IdName] },
          'x-log-safe': true,
        }
      : { name, required, schema: { type: 'string' } };
  });
}

export function flihubManifest() {
  const methods = [...verbRoutes()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, routes]) => {
      const star = STARRED_VERBS.has(name);
      const effect = STRENGTH[Math.max(0, ...routes.map((r) => STRENGTH.indexOf(r.effect)))];
      return {
        name,
        summary:
          routes[0]?.description ?? CAPABILITIES[name as keyof typeof CAPABILITIES].description,
        paramStructure: 'by-name',
        params: paramsOf(routes),
        result: { name: 'result', schema: {}, 'x-shape': 'value' },
        'x-side-effects': effect,
        'x-human-only': star,
        'x-permission': star ? 'human' : 'agent',
        'x-routes': routes.map((r) => `${r.method} ${r.path}`),
      };
    });
  return {
    openrpc: '1.3.2',
    info: {
      title: 'FliHub',
      version: flihubVersion(),
      'x-principal-proof': 'screen-token',
      description:
        'Every FliHub web route named as a verb, made from the route table. Every verb runs on POST /api/rpc, ' +
        'which hands it to its web route (`x-routes`); inputs the route reads are sent by name. Only address ' +
        'parameters and ids are listed, and no input is checked by the door. A caller names itself in ' +
        '`x-fli-principal`; `human:*` is taken only with the bearer token in FliHub’s control.json. ' +
        '`x-human-only` verbs are refused to everyone else.',
    },
    servers: [{ name: 'flihub', url: 'http://127.0.0.1:5101/api/rpc' }],
    methods,
    'x-failure-codes': FAILURE_CODES,
  };
}

export const manifestText = (): string =>
  openRpcText(flihubManifest() as unknown as Parameters<typeof openRpcText>[0]);
