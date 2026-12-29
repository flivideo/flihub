// Move takes dialog: after a press that worked, the window that pressed closes and never flashes a refusal.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('../config', () => ({ API_URL: 'http://flihub.test' }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../hooks/useProjectsApi', () => ({
  useProjects: () => ({ data: { projects: [{ code: 'p01-source' }, { code: 'p02-target' }] } }),
}));

import { MoveTakesDialog, reportUndo } from '../components/MoveTakesDialog';
import { LastMove } from '../components/shared/LastMove';
import { toast } from 'sonner';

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
        <MoveTakesDialog
          from="p01-source"
          takes={['01-1-intro.mov']}
          onClose={onClose}
          onMoved={() => {}}
        />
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

const open = () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MoveTakesDialog
        from="p01-source"
        takes={['01-1-intro.mov']}
        onClose={() => {}}
        onMoved={() => {}}
      />
    </QueryClientProvider>
  );
  fireEvent.click(screen.getByRole('button', { name: 'p02-target' }));
};
const ready = {
  success: true,
  steps: [{ take: '01-1-intro.mov', newName: '01-1-intro.mov', companions: [] }],
};
const answering = (answer: () => unknown) =>
  vi.stubGlobal('fetch', async () => ({ status: 200, json: async () => answer() }));
const moveButton = () => screen.findByRole('button', { name: 'Move 1 take to p02' });

describe('when FliHub does not answer', () => {
  it('Move says so, and that some takes may have moved', async () => {
    vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
      if (!(JSON.parse(init.body) as { dryRun?: boolean }).dryRun)
        throw new TypeError('Failed to fetch');
      return { status: 200, json: async () => ready };
    });
    open();
    const press = await moveButton();
    await waitFor(() => expect(press).not.toBeDisabled());
    fireEvent.click(press);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain("FliHub didn't answer");
    expect(alert.textContent).toContain('may have moved');
    expect(alert.textContent).toContain('Reload');
  });

  it('the Undo on the recordings screen says so', async () => {
    const move = {
      moveId: 'm1',
      from: 'p01-source',
      to: 'p02-target',
      state: 'done',
      takes: [{ take: 'a' }],
    };
    vi.stubGlobal('fetch', async (url: string) => {
      if (!url.includes('/list')) throw new TypeError('Failed to fetch');
      return { status: 200, json: async () => ({ success: true, moves: [move] }) };
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LastMove project="p01-source" />
      </QueryClientProvider>
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining("FliHub didn't answer"),
        expect.anything()
      )
    );
  });
});

describe('a refusal can be cleared without closing the dialog', () => {
  it.each(['Check again', 'p02-target'])('by pressing %s once its cause is fixed', async (name) => {
    let fixed = false;
    answering(() =>
      fixed ? ready : { success: false, error: '01-1-intro.mov is still being written.' }
    );
    open();
    await screen.findByRole('alert');
    fixed = true;
    fireEvent.click(screen.getByRole('button', { name }));
    await waitFor(async () => expect(await moveButton()).not.toBeDisabled());
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('a chapter title that stays behind', () => {
  it('is named in the dialog', async () => {
    answering(() => ({ ...ready, titlesStay: [{ chapter: '01', title: 'Opening' }] }));
    open();
    expect(await screen.findByText('Chapter title stays here: 01 “Opening”.')).toBeTruthy();
  });
});

describe('a move that got no answer', () => {
  it('keeps saying some takes may have moved until FliHub answers', async () => {
    let down = false;
    let asked = 0;
    vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
      if (!(JSON.parse(init.body) as { dryRun?: boolean }).dryRun) down = true;
      if (down) throw new TypeError('Failed to fetch');
      asked++;
      return { status: 200, json: async () => ready };
    });
    open();
    const press = await moveButton();
    await waitFor(() => expect(press).not.toBeDisabled());
    fireEvent.click(press);
    await screen.findByRole('alert');

    fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain("didn't answer."));
    await waitFor(() => expect(screen.queryByText(/Checking that/)).toBeNull());
    const still = screen.getByRole('alert').textContent!;
    expect(still).toContain('may have moved');
    expect(still).not.toContain('Nothing was moved');

    down = false;
    const before = asked;
    fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
    await waitFor(() => expect(asked).toBeGreaterThan(before));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(await moveButton()).not.toBeDisabled();
  });

  it('a question with no answer says only that', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('Failed to fetch');
    });
    open();
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe("FliHub didn't answer. Check again");
  });
});

describe('an undo that left a newer title', () => {
  it('names the older one that was not put back', () => {
    reportUndo({ success: true, takes: ['a'], titlesNotRestored: [{ chapter: '02', title: 'Old two' }] });
    expect(toast.success).toHaveBeenCalledWith('Put 1 take back.', {
      description: 'Title typed since kept; not put back: 02 “Old two”.',
    });
  });
});
