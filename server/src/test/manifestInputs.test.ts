/**
 * Every verb declares the inputs its route reads (`inputs` in the route table), and nothing it does
 * not. The names are taken from the handlers themselves, so a new read fails here until it is declared.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { flihubManifest, verbRoutes } from '../events/manifest.js';
import { ROUTES, isVerbRoute, type Route } from '../events/routeTable.js';
import { inputFaults } from './helpers.inputFaults.js';
import { handlerReads, typeNames } from './helpers.routeInputs.js';

const routes = [...verbRoutes().values()].flat();

describe('the inputs a verb declares', () => {
  it('are exactly what its handlers read from req.body and req.query', () => {
    const refs = routes.flatMap((r) => (r.bodyType ? [r.bodyType] : []));
    expect(inputFaults(routes, handlerReads(), typeNames(refs))).toEqual([]);
    // It compiles the files that hold the named types: seconds alone, far more beside the whole suite.
  }, 60_000);

  it('give one name one schema across a verb’s routes', () => {
    const clashes: string[] = [];
    for (const [verb, own] of verbRoutes()) {
      const schemas = new Map<string, Set<string>>();
      for (const route of own) {
        for (const [name, input] of Object.entries(route.inputs)) {
          schemas.set(name, (schemas.get(name) ?? new Set()).add(JSON.stringify(input.schema)));
        }
      }
      for (const param of flihubManifest().methods.find((m) => m.name === verb)!.params) {
        schemas.get(param.name)?.add(JSON.stringify(param.schema));
      }
      for (const [name, found] of schemas) {
        if (found.size > 1) clashes.push(`${verb}: "${name}" has ${[...found].join(' and ')}`);
      }
    }
    expect(clashes).toEqual([]);
  });

  it('are all listed in the manifest, and none is recordable', () => {
    for (const method of flihubManifest().methods) {
      const own = verbRoutes().get(method.name)!;
      for (const name of new Set(own.flatMap((r) => Object.keys(r.inputs)))) {
        const param = method.params.find((p) => p.name === name);
        expect(param, `${method.name} ${name}`).toBeDefined();
        expect(param, `${method.name} ${name}`).not.toHaveProperty('x-log-safe');
      }
    }
  });

  it('are required only when every route of the verb refuses without them', () => {
    for (const method of flihubManifest().methods) {
      const own = verbRoutes().get(method.name)!;
      for (const param of method.params) {
        if (own.some((r) => r.inputs[param.name])) {
          const everyOne = own.every((r) => r.inputs[param.name]?.required);
          expect(param.required, `${method.name} ${param.name}`).toBe(everyOne);
        }
      }
    }
  });

  it('include every input the door picks a route by', () => {
    for (const method of flihubManifest().methods) {
      for (const key of verbRoutes()
        .get(method.name)!
        .flatMap((r) => r.when ?? [])) {
        expect(
          method.params.map((p) => p.name),
          method.name
        ).toContain(key);
      }
    }
  });

  it('say what each is for', () => {
    for (const route of ROUTES.filter(isVerbRoute)) {
      for (const [name, input] of Object.entries(route.inputs)) {
        expect(input.description.trim(), `${route.verb} ${name}`).not.toBe('');
      }
    }
  });
});

/** The guard itself: a handler with one planted fault each, and the fault it must name. */
describe('the guard fails by name', () => {
  const faultsOf = (handler: string, extra: Partial<Route> = {}) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flihub-inputs-'));
    const file = path.join(dir, 'planted.ts');
    fs.writeFileSync(
      file,
      `import { elsewhere } from './other.js';\nrouter.post('/x', (req, res) => { ${handler} });\n`
    );
    const reads = handlerReads({ 'planted.ts': '/api' }, () => file);
    fs.rmSync(dir, { recursive: true });
    const route: Route = {
      method: 'POST',
      path: '/api/x',
      verb: 'planted.verb',
      effect: 'reversible-write',
      description: 'planted',
      inputs: {},
      ...extra,
    };
    return inputFaults([route], reads, new Map()).join('\n');
  };
  const extraInput: Route['inputs'] = {
    extra: { schema: { type: 'string' }, required: false, description: 'planted' },
  };

  it.each([
    ['a direct read', 'res.json(req.body.extra);', 'reads body.extra'],
    ['an element read', "res.json(req.body['extra']);", 'reads body.extra'],
    ['destructuring', 'const { extra } = req.body; res.json(extra);', 'reads body.extra'],
    ['a local variable', 'const b = req.body ?? {}; res.json(b.extra);', 'reads body.extra'],
    [
      'a function in the same file',
      'const f = (r) => r.body.extra; res.json(f(req));',
      'reads body.extra',
    ],
    ['a whole-body hand-off', 'res.json(elsewhere(req.body));', 'cannot follow, and no bodyType'],
    ['a spread of the body', 'res.json({ ...req.body });', 'cannot follow, and no bodyType'],
    ['a rest element', 'const { ...rest } = req.body; res.json(rest);', 'cannot follow'],
    ['a request passed away', 'res.json(elsewhere(req));', 'cannot follow'],
    ['a query read on a POST', 'res.json(req.query.extra);', 'reads query.extra'],
  ])('%s', (_name, handler, expected) => {
    expect(faultsOf(handler)).toContain(`planted.verb (POST /api/x): `);
    expect(faultsOf(handler)).toContain(expected);
  });

  it('a declared input nobody reads', () => {
    expect(faultsOf('res.json(1);', { inputs: extraInput })).toContain(
      'declares "extra", which the handler never reads'
    );
  });
});
