import type { Express } from 'express';
import { createServer, type Server } from 'http';
import { afterAll } from 'vitest';

/**
 * One listening server per app, bound to 127.0.0.1 and awaited. Handing supertest a bare app makes it
 * bind a wildcard port per request; macOS can pick one another local process already holds on
 * 127.0.0.1, which then answers instead. Over hundreds of requests that shows up as a stray failure.
 */
const open: Server[] = [];
afterAll(() => {
  for (const server of open.splice(0)) server.close();
});

export async function listening(app: Express): Promise<Server> {
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  open.push(server);
  return server;
}
