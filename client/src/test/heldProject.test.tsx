// A held or archived project has no recordings on the Mac. Its Storage tool must still open.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { StorageState } from '../../../shared/types';

vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), info: vi.fn() }),
}));
const recordings = vi.fn();
const config = vi.fn();
vi.mock('../hooks/useApi', () => ({
  useRecordings: () => recordings(),
  useConfig: () => ({ data: config() }),
}));
vi.mock('../hooks/useBrandsApi', () => ({ useBrands: () => ({ data: undefined }) }));
vi.mock('../hooks/useSocket', () => ({ useRecordingsSocket: () => {} }));
const tree = vi.fn();
const { mutation } = vi.hoisted(() => ({
  mutation: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock('../hooks/useStorageApi', () => ({
  useStorageTree: () => ({ data: tree(), isLoading: false, error: null, refetch: vi.fn() }),
  useHoldProject: mutation,
  useRestoreHeld: mutation,
  useArchiveProject: mutation,
  useUnarchiveProject: mutation,
  useHeldArchiveProject: mutation,
  useStorageActivity: () => ({ data: { success: true, entries: [] }, isLoading: false }),
}));

import { ManagePanel } from '../components/ManagePanel';

function storage(state: StorageState, held: number) {
  return {
    state,
    nodes: [],
    sizes: { localTotal: 10, heavyTotal: 5, lightTotal: 5, heldTotal: held, archivedTotal: 20 },
    paths: { local: '/tmp/z01', holding: '/tmp/h/z01', published: '/tmp/p/z01' },
    ssdMounted: true,
  };
}
const show = (initialTool?: string) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ManagePanel initialTool={initialTool} />
    </QueryClientProvider>
  );

beforeEach(() => {
  recordings.mockReturnValue({ data: { recordings: [] }, isLoading: false, error: null });
  config.mockReturnValue({ activeProject: 'z01-made-up' });
  tree.mockReturnValue(storage('held', 30));
});

describe('Manage on a project with no recordings on the Mac', () => {
  it('opens Storage from the tools bar', () => {
    show();
    expect(screen.getByText('No recordings found')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Storage' }));
    expect(screen.getByTestId('action-held-archive')).toBeInTheDocument();
    expect(screen.queryByText('No recordings found')).toBeNull();
  });

  it('opens Storage straight away when the T7 pill or badge sends it there', () => {
    show('storage');
    expect(screen.getByTestId('action-restore')).toBeInTheDocument();
  });

  it('offers Unarchive once archived', () => {
    tree.mockReturnValue(storage('archived', 0));
    show('storage');
    expect(screen.getByTestId('action-unarchive')).toBeInTheDocument();
  });

  it('still opens Storage when the recordings list cannot be read', () => {
    recordings.mockReturnValue({ data: undefined, isLoading: false, error: new Error('gone') });
    show('storage');
    expect(screen.getByTestId('storage-panel')).toBeInTheDocument();
  });

  it('with no project selected, says so and shows no tools', () => {
    config.mockReturnValue({ activeProject: '' });
    show();
    expect(screen.getByText('No project selected')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Storage' })).toBeNull();
  });
});

describe('what the Storage buttons say will happen', () => {
  const KEPT =
    'Any file on HOLDING that differs from this Mac is kept in the archive under -held-older.';
  const confirm = (button: string) => {
    show('storage');
    fireEvent.click(screen.getByTestId(button));
    return screen.getByTestId('confirm-popover').textContent;
  };

  it('Archive, with a held copy: both are deleted and differing files are kept', () => {
    tree.mockReturnValue(storage('active', 30));
    expect(confirm('action-archive')).toContain(
      `every file checked. Then the local folder and the copy on T7 HOLDING are deleted. ${KEPT}`
    );
  });

  it('Archive, with no held copy, says what it said', () => {
    tree.mockReturnValue(storage('active', 0));
    expect(confirm('action-archive')).toContain('Then the local folder is deleted.');
    expect(screen.getByTestId('confirm-popover').textContent).not.toContain('HOLDING');
  });

  it('Archive from held says differing files are kept', () => {
    expect(confirm('action-held-archive')).toContain(KEPT);
  });

  it('Hold says a differing file is never written over', () => {
    tree.mockReturnValue(storage('active', 0));
    show('storage');
    expect(
      screen.getByText(
        'A file on the T7 that differs is kept under -held-older, never written over.'
      )
    ).toBeInTheDocument();
  });
});
