import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePolledQuery } from '../hooks/usePolledQuery';
import { installScreenPrincipal } from '../utils/screenPrincipal';

const API = 'http://localhost:5101';
const original = window.fetch;

describe('a screen’s timer is not a click', () => {
  let names: (string | null)[];
  let fail: number;

  beforeEach(() => {
    vi.useFakeTimers();
    focusManager.setFocused(true);
    names = [];
    fail = 0;
    window.fetch = (async (url: unknown, init?: RequestInit) => {
      if (String(url).endsWith('/api/screen-token')) return Response.json({ token: 't' });
      names.push(new Headers(init?.headers).get('x-fli-principal'));
      if (fail-- > 0) throw new Error('down');
      return new Response('{"busy":true}');
    }) as typeof fetch;
    installScreenPrincipal(API);
  });

  afterEach(() => {
    window.fetch = original;
    focusManager.setFocused(undefined);
    vi.useRealTimers();
  });

  const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  const mount = (extra: { enabled?: boolean; pollMs?: () => false } = {}) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: 1, retryDelay: 10 } } });
    return renderHook(
      () =>
        usePolledQuery<{ busy: boolean }>({
          queryKey: ['polled'],
          queryFn: async (init) => (await fetch(`${API}/api/recordings`, init)).json(),
          pollMs: 1000,
          ...extra,
        }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        ),
      }
    );
  };

  it('names ticks app:flihub-ui, and opening or asking again human:ui', async () => {
    const { result } = mount();
    await pass(0);
    await pass(1000);
    await act(async () => void (await result.current.refetch()));
    await pass(1000);
    expect(names).toEqual(['human:ui', 'app:flihub-ui', 'human:ui', 'app:flihub-ui']);
  });

  it('keeps the timer’s name on a tick’s retry', async () => {
    mount();
    await pass(0);
    fail = 1;
    await pass(1000);
    await pass(20);
    expect(names).toEqual(['human:ui', 'app:flihub-ui', 'app:flihub-ui']);
  });

  it('does not tick when disabled, stopped, or hidden', async () => {
    mount({ enabled: false });
    await pass(3000);
    expect(names).toEqual([]);
    mount({ pollMs: () => false });
    await pass(3000);
    expect(names).toEqual(['human:ui']);
    focusManager.setFocused(false);
    mount();
    await pass(3000);
    expect(names).not.toContain('app:flihub-ui');
  });

  it('is the only way the client polls', () => {
    const src = join(process.cwd(), 'src');
    const offenders = (readdirSync(src, { recursive: true }) as string[])
      .filter((file) => /\.tsx?$/.test(file) && !file.startsWith('test'))
      .filter((file) => !file.endsWith('usePolledQuery.ts'))
      .filter((file) => /refetchInterval\s*:/.test(readFileSync(join(src, file), 'utf8')));
    expect(offenders).toEqual([]);
  });
});
