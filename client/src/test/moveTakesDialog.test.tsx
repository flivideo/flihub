// Move takes dialog: after a press that worked, the window that pressed closes and never flashes a refusal.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('../config', () => ({ API_URL: 'http://flihub.test' }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../hooks/useProjectsApi', () => ({
  useProjects: () => ({ data: { projects: [{ code: 'p01-source' }, { code: 'p02-target' }] } }),
}));

import { MoveTakesDialog } from '../components/MoveTakesDialog';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('MoveTakesDialog', () => {
  it('does not ask again about takes it has just moved', async () => {
    let moved = false;
    const sent: boolean[] = []; // one per call: was it a dry run
    vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
      const { dryRun } = JSON.parse(init.body) as { dryRun?: boolean };
      sent.push(Boolean(dryRun));
      // Once moved, the server answers a second question with a refusal, as the real one does.
      const answer = moved
        ? { success: false, error: '01-1-intro.mov is not a take in p01-source.' }
        : {
            success: true,
            moveId: dryRun ? null : 'm1',
            steps: [{ take: '01-1-intro.mov', newName: '01-1-intro.mov', companions: [] }],
          };
      if (!dryRun) moved = true;
      return { status: 200, json: async () => answer };
    });
    const onClose = vi.fn();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MoveTakesDialog from="p01-source" takes={['01-1-intro.mov']} onClose={onClose} onMoved={() => {}} />
      </QueryClientProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'p02-target' }));
    const press = await screen.findByRole('button', { name: 'Move 1 take to p02' });
    await waitFor(() => expect(press).not.toBeDisabled());
    fireEvent.click(press);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toEqual([true, false]);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
