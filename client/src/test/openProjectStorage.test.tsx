// The T7 badge and the pinned menu must open the project that was clicked, never the one
// that happened to be open. Storage has Archive on it, so the name on the panel matters.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('sonner', () => ({
  Toaster: () => null,
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  }),
}));
vi.mock('socket.io-client', () => ({
  io: () => ({ on: vi.fn(), off: vi.fn(), emit: vi.fn(), io: { on: vi.fn(), off: vi.fn() } }),
}));

import { toast } from 'sonner';
import App from '../App';

const OPEN = 'y80-made-up';
const ASKED = 'y81-made-up';
const THIRD = 'y82-made-up';
const CODES = [OPEN, ASKED, THIRD];
const ROOT = '/tmp/made-up';

// A stand-in server. Like the real one, it changes project on `activeProject` only:
// `projectDirectory` in the body is ignored.
let server: {
  active: string;
  posts: number;
  post: 'ok' | 'refused' | 'ignored';
  hold: Array<() => void> | null;
  configReads: 'ok' | 'stuck';
};

const config = () => ({
  activeProject: server.active,
  projectsRootDirectory: ROOT,
  projectDirectory: `${ROOT}/${server.active}`,
  watchDirectory: `${ROOT}/incoming`,
  imageSourceDirectory: `${ROOT}/images`,
  availableTags: [],
  commonNames: [],
});

const stats = (code: string) => ({
  code,
  path: `${ROOT}/${code}`,
  priority: 'pinned',
  stage: 'recording',
  totalFiles: 0,
  chapterCount: 0,
  transcriptCount: 0,
  transcriptPercent: 0,
  transcriptSync: { matched: 0, missingCount: 0, orphanedCount: 0 },
  createdAt: null,
  lastModified: null,
  totalDuration: null,
  imageCount: 0,
  thumbCount: 0,
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

async function answer(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const path = new URL(String(input), 'http://localhost').pathname;
  if (path === '/api/config') {
    if (init?.method !== 'POST') {
      if (server.configReads === 'stuck' && server.posts > 0) return new Promise(() => {});
      return json(config());
    }
    server.posts += 1;
    const asked = JSON.parse(String(init.body)).activeProject;
    if (server.hold) await new Promise<void>((go) => server.hold!.push(go));
    if (server.post === 'refused') return json({ success: false, error: 'Config not saved' }, 409);
    if (server.post === 'ok' && asked) server.active = asked;
    return json(config());
  }
  if (path === '/api/projects/stats') return json({ projects: CODES.map(stats) });
  if (path.endsWith('/hold/status'))
    return json({ success: true, data: { location: 'holding-only' } });
  if (path.endsWith('/storage-tree')) {
    return json({
      state: 'held',
      nodes: [],
      sizes: { localTotal: 0, heavyTotal: 0, lightTotal: 0, heldTotal: 30, archivedTotal: 0 },
      paths: { local: `${ROOT}/x`, holding: `${ROOT}/h/x`, published: `${ROOT}/p/x` },
      ssdMounted: true,
    });
  }
  // Everything else on the screen is beside the point here.
  return json({ success: false, error: 'not in this test' }, 404);
}

beforeEach(() => {
  server = { active: OPEN, posts: 0, post: 'ok', hold: null, configReads: 'ok' };
  vi.stubGlobal('fetch', vi.fn(answer));
  window.location.hash = 'projects';
  vi.mocked(toast.error).mockClear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function start() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App />
    </QueryClientProvider>
  );
  // The header names the open project once the config has arrived.
  await screen.findByTitle(`${ROOT}/${OPEN}`);
}
const badge = (code: string) => screen.findByTestId(`hold-badge-${code}`);
const panelTitle = async () =>
  (await screen.findByRole('heading', { name: /^Storage —/ })).textContent;
const settle = () => new Promise((done) => setTimeout(done, 100));

describe('the T7 badge in the project list, with another project open', () => {
  it('opens Storage on the project clicked', async () => {
    await start();
    fireEvent.click(await badge(ASKED));
    expect(await panelTitle()).toBe(`Storage — ${ASKED}`);
    expect(server.active).toBe(ASKED);
  });

  it('never shows the other project while the screen catches up', async () => {
    await start();
    server.configReads = 'stuck';
    fireEvent.click(await badge(ASKED));
    expect(await panelTitle()).toBe(`Storage — ${ASKED}`);
  });

  it.each(['refused', 'ignored'] as const)(
    'stays on the list and says so when the switch is %s',
    async (outcome) => {
      await start();
      server.post = outcome;
      fireEvent.click(await badge(ASKED));
      await vi.waitFor(() => expect(toast.error).toHaveBeenCalledWith('Could not switch project'));
      await settle();
      expect(screen.queryByTestId('storage-panel')).toBeNull();
      expect(window.location.hash).toBe('#projects');
    }
  );

  it('opens the project clicked when another window has switched the server since', async () => {
    await start();
    server.active = THIRD; // the other window; this one has not looked again
    fireEvent.click(await badge(OPEN));
    expect(await panelTitle()).toBe(`Storage — ${OPEN}`);
    expect(server.active).toBe(OPEN);
  });

  it('goes to the last badge clicked when the first switch is still going', async () => {
    await start();
    server.hold = [];
    fireEvent.click(await badge(ASKED));
    fireEvent.click(await badge(THIRD));
    await vi.waitFor(() => expect(server.hold).toHaveLength(1));
    server.hold[0]();
    // The first switch has landed and the second has not: nothing opens yet.
    await vi.waitFor(() => expect(server.hold).toHaveLength(2));
    await settle();
    expect(screen.queryByTestId('storage-panel')).toBeNull();
    server.hold[1]();
    expect(await panelTitle()).toBe(`Storage — ${THIRD}`);
    expect(server.active).toBe(THIRD);
  });
});

describe('the pinned menu', () => {
  it('really switches to the project picked', async () => {
    await start();
    await badge(ASKED); // the list, and so the pinned projects, has loaded
    fireEvent.click(screen.getByTitle(`${ROOT}/${OPEN}`));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`⭐\\s*${ASKED}`) }));
    await screen.findByTitle(`${ROOT}/${ASKED}`);
    expect(server.active).toBe(ASKED);
  });
});
