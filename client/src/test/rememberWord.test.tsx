import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAddProjectDictionaryWord } from '../hooks/useProjectDictionary';

describe('"remember for this video"', () => {
  afterEach(() => vi.unstubAllGlobals());

  // Without merge the word replaces the saved entry, and its mishearings go with it.
  it('asks the server to merge with what is saved', async () => {
    const fetched = vi.fn(async (_url: string, _init?: RequestInit) =>
      Response.json({ success: true })
    );
    vi.stubGlobal('fetch', fetched);
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useAddProjectDictionaryWord('t01'), { wrapper });
    result.current.mutate('Foo');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(JSON.parse(fetched.mock.calls[0][1]!.body as string)).toEqual({
      entry: { kind: 'name', term: 'Foo', merge: true },
    });
  });
});
