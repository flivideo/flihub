/**
 * FliHub's manifest (`api/openrpc.json`), made from the route table: every verb runs on `POST /api/rpc`
 * and at its `x-routes`. Params are the ones a route needs in its address, the ids that may be recorded
 * (`x-log-safe`) and the other inputs its handler reads (`inputs` in the table). The door checks none.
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
  const declared = routes.flatMap((r) => Object.keys(r.inputs));
  // A `when` key picks a route on the door, so it is an input of the verb though no handler reads it.
  const picks = routes.flatMap((r) => r.when ?? []);
  return [...new Set<string>([...ids, ...inPath, ...declared, ...picks])].sort().map((name) => {
    // Needed only when every one of the verb's routes refuses without it.
    const required = routes.every(
      (r) =>
        r.path.split('/').includes(`:${name}`) ||
        r.requiredIds?.includes(name as IdName) ||
        r.inputs[name]?.required === true
    );
    if (ids.has(name as IdName)) {
      const schema = { type: 'string', pattern: ID_PATTERNS[name as IdName] };
      return { name, required, schema, 'x-log-safe': true };
    }
    if (inPath.includes(name)) return { name, required, schema: { type: 'string' } };
    const found = routes.flatMap((r) => r.inputs[name] ?? []);
    if (found.length === 0) {
      const picked = routes.filter((r) => r.when?.includes(name)).map((r) => r.description);
      const description = `Give it to get: ${picked.join(' ')}`;
      return { name, required, description, schema: { type: 'boolean' } };
    }
    const description = [...new Set(found.map((input) => input.description))].join(' ');
    return { name, required, description, schema: found[0]!.schema };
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
        'which hands it to its web route (`x-routes`); inputs the route reads are sent by name. They are all ' +
        'listed, and no input is checked by the door. A caller names itself in ' +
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
