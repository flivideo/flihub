/**
 * FliHub's manifest (`api/openrpc.json`), made from the route table. It names what exists and what may
 * be recorded. It does not say the door can run these verbs: only `x-door` ones answer on /api/rpc.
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

export function flihubManifest() {
  const methods = [...verbRoutes()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, routes]) => {
      const onDoor = Object.hasOwn(CAPABILITIES, name);
      const ids = [...new Set(routes.flatMap((r) => Object.keys(r.ids ?? {}) as IdName[]))].sort();
      const star = routes.some((r) => r.star === true);
      const effect = STRENGTH[Math.max(0, ...routes.map((r) => STRENGTH.indexOf(r.effect)))];
      return {
        name,
        summary:
          routes[0]?.description ?? CAPABILITIES[name as keyof typeof CAPABILITIES].description,
        paramStructure: 'by-name',
        params: ids.map((id) => ({
          name: id,
          required: false,
          schema: { type: 'string', pattern: ID_PATTERNS[id] },
          'x-log-safe': true,
        })),
        result: { name: 'result', schema: {} },
        'x-side-effects': effect,
        'x-human-only': star,
        'x-permission': star ? 'human' : 'agent',
        'x-door': onDoor,
        'x-routes': routes.map((r) => `${r.method} ${r.path}`),
      };
    });
  return {
    openrpc: '1.3.2',
    info: {
      title: 'FliHub',
      version: flihubVersion(),
      // D7 wants proof for `human:*`. FliHub has no screen token yet, so every caller name is a claim.
      'x-principal-proof': 'self-declared',
      description:
        'Every FliHub web route named as a verb, made from the route table. Only `x-door` verbs answer on ' +
        'POST /api/rpc; the rest are reached at `x-routes`. Inputs other than ids are not listed or checked. ' +
        '`x-human-only` is declared and NOT yet enforced. The caller name in `x-fli-principal`, `human:*` ' +
        'included, is self-declared: nothing proves it (`x-principal-proof`).',
    },
    servers: [{ name: 'flihub', url: 'http://127.0.0.1:5101/api/rpc' }],
    methods,
    'x-failure-codes': FAILURE_CODES,
  };
}

export const manifestText = (): string =>
  openRpcText(flihubManifest() as unknown as Parameters<typeof openRpcText>[0]);
