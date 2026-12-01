import { afterEach, describe, expect, it, vi } from 'vitest';
import { installScreenPrincipal } from '../utils/screenPrincipal';

const API = 'http://localhost:5101';
const original = window.fetch;

describe('the screen names itself', () => {
  afterEach(() => {
    window.fetch = original;
  });

  /** A server that hands out `token` and refuses any other bearer. */
  const install = (server = { token: 'run-one' }) => {
    const plain = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/api/screen-token')) return Response.json({ token: server.token });
      const sent = new Headers(init?.headers).get('authorization');
      const refused = sent !== null && sent !== `Bearer ${server.token}`;
      return new Response('{}', { status: refused ? 401 : 200 });
    });
    window.fetch = plain as unknown as typeof fetch;
    installScreenPrincipal(API);
    const calls = () => plain.mock.calls as [string, RequestInit | undefined][];
    return Object.assign(() => calls().at(-1)![1], { calls });
  };
  const header = (init: RequestInit | undefined, name: string) =>
    new Headers(init?.headers).get(name);

  it('adds human:ui and the token to API calls and keeps their other headers', async () => {
    const sent = install();
    await fetch(`${API}/api/recordings`, { headers: { 'content-type': 'application/json' } });
    expect(header(sent(), 'x-fli-principal')).toBe('human:ui');
    expect(header(sent(), 'authorization')).toBe('Bearer run-one');
    expect(header(sent(), 'content-type')).toBe('application/json');
    await fetch(`${API}/api/trash`, { method: 'POST' });
    expect(sent.calls().filter(([url]) => url.endsWith('/api/screen-token'))).toHaveLength(1);
  });

  it('takes the new token when the server has restarted, and sends the call again', async () => {
    const server = { token: 'run-one' };
    const sent = install(server);
    await fetch(`${API}/api/recordings`);
    server.token = 'run-two';
    const answer = await fetch(`${API}/api/projects/b01/trash`, { method: 'DELETE' });
    expect(answer.status).toBe(200);
    expect(header(sent(), 'authorization')).toBe('Bearer run-two');
  });

  it('sends no token for a name that is not a person, nor to its own page’s address', async () => {
    const sent = install();
    await fetch(`${API}/api/recordings`, { headers: { 'x-fli-principal': 'app:flihub-ui' } });
    expect(header(sent(), 'authorization')).toBeNull();
    await fetch('/api/recordings');
    expect(header(sent(), 'authorization')).toBeNull();
    expect(header(sent(), 'x-fli-principal')).toBe('human:ui');
  });

  it('keeps a name already given, and leaves other addresses alone', async () => {
    const sent = install();
    await fetch(`${API}/api/config`, { headers: { 'x-fli-principal': 'agent:someone' } });
    expect(header(sent(), 'x-fli-principal')).toBe('agent:someone');
    await fetch('https://example.com/api/config');
    expect(sent()).toBeUndefined();
  });
});
