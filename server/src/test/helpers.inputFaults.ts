/** What is wrong between what the rows declare and what their handlers read, each fault by name. */
import type { Route } from '../events/routeTable.js';
import type { Bag, HandlerReads } from './helpers.routeInputs.js';

export function inputFaults(
  routes: readonly Route[],
  reads: ReadonlyMap<string, HandlerReads>,
  types: ReadonlyMap<string, string[]>
): string[] {
  const faults: string[] = [];
  for (const route of routes) {
    const fault = (what: string) =>
      faults.push(`${route.verb} (${route.method} ${route.path}): ${what}`);
    const handler = reads.get(`${route.method} ${route.path}`);
    if (!handler) {
      fault('no handler found');
      continue;
    }
    handler.unfollowed.forEach((why) => fault(`cannot follow: ${why}`));
    if (!route.bodyType) {
      handler.opaqueBody.forEach((why) => fault(`cannot follow, and no bodyType: ${why}`));
    } else if (handler.opaqueBody.length === 0) {
      fault(`names bodyType ${route.bodyType}, but the handler can be read without it`);
    }

    const ids = Object.entries(route.ids ?? {}).map(([name, source]) => {
      const [from, key] = source.split('.') as [Bag | 'params', string];
      return { name, from, key };
    });
    const inPath = [...route.path.matchAll(/:(\w+)/g)].map((m) => m[1]!);
    const declared = Object.keys(route.inputs ?? {});
    for (const name of declared) {
      if (inPath.includes(name) || ids.some((id) => id.name === name)) {
        fault(`input "${name}" repeats an address part or id`);
      }
    }

    // Where the door puts an input (`door/dispatch.ts`): a GET's in the query, the rest in the body.
    const bag: Bag = route.method === 'GET' ? 'query' : 'body';
    const read: Record<Bag, Set<string>> = {
      body: new Set(handler.body),
      query: new Set(handler.query),
    };
    for (const name of types.get(route.bodyType ?? '') ?? []) read.body.add(name);

    for (const from of ['body', 'query'] as const) {
      for (const key of read[from]) {
        if (ids.some((id) => id.from === from && id.key === key)) continue;
        if (!declared.includes(key)) fault(`reads ${from}.${key}, which is not declared`);
        else if (from !== bag) fault(`reads ${from}.${key}, but the door sends it in the ${bag}`);
      }
    }
    for (const name of declared) {
      if (!read.body.has(name) && !read.query.has(name)) {
        fault(`declares "${name}", which the handler never reads`);
      }
    }
    for (const id of ids) {
      if (id.from !== 'params' && !read[id.from].has(id.key)) {
        fault(`lists id "${id.name}" from ${id.from}.${id.key}, which the handler never reads`);
      }
    }
  }
  return faults;
}
