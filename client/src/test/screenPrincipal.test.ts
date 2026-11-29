import { afterEach, describe, expect, it, vi } from 'vitest';
import { installScreenPrincipal } from '../utils/screenPrincipal';

const API = 'http://localhost:5101';
const original = window.fetch;

describe('the screen names itself', () => {
  afterEach(() => {
    window.fetch = original;
  });

  const install = () => {
    const plain = vi.fn(async () => new Response('{}'));
    window.fetch = plain as unknown as typeof fetch;
    installScreenPrincipal(API);
    return () => (plain.mock.calls.at(-1) as unknown as [string, RequestInit | undefined])[1];
  };

  it('adds human:ui to API calls and keeps their other headers', async () => {
    const sent = install();
    await fetch(`${API}/api/recordings`, { headers: { 'content-type': 'application/json' } });
    const headers = new Headers(sent()?.headers);
    expect(headers.get('x-fli-principal')).toBe('human:ui');
    expect(headers.get('content-type')).toBe('application/json');
    await fetch('/api/manage/delete-subfolder', { method: 'DELETE' });
    expect(new Headers(sent()?.headers).get('x-fli-principal')).toBe('human:ui');
  });

  it('keeps a name already given, and leaves other addresses alone', async () => {
    const sent = install();
    await fetch(`${API}/api/config`, { headers: { 'x-fli-principal': 'agent:someone' } });
    expect(new Headers(sent()?.headers).get('x-fli-principal')).toBe('agent:someone');
    await fetch('https://example.com/api/config');
    expect(sent()).toBeUndefined();
  });
});
