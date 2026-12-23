// Assets page: Update Prompt and Delete Prompt act on the prompt being edited, never on another file.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { buildImageFilename, parsePromptFilename } from '../../../shared/naming';

vi.mock('../hooks/useSocket', () => ({ useAssetsSocket: () => {} }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock('sonner', () => ({ toast }));

import { AssetsPage } from '../components/AssetsPage';

// A small stand-in for the server's prompt files, with the server's own naming rules
let files: Record<string, string>;
let holdLoad: string | null; // this prompt never finishes loading

const json = (body: unknown, status = 200) => Response.json(body, { status });
async function serve(url: string, init?: RequestInit): Promise<Response> {
  const { pathname } = new URL(url, 'http://x');
  const method = init?.method ?? 'GET';
  const one = /^\/api\/assets\/prompt\/(.+)$/.exec(pathname);
  if (one) {
    const filename = decodeURIComponent(one[1]);
    if (method === 'DELETE') {
      const deleted = filename in files;
      delete files[filename];
      return json({ success: true, filename, deleted });
    }
    if (filename === holdLoad) return new Promise(() => {});
    if (!(filename in files)) return json({ error: 'Prompt file not found' }, 404);
    return json({ filename, content: files[filename], ...parsePromptFilename(filename) });
  }
  if (pathname === '/api/assets/prompt') {
    const b = JSON.parse(init!.body as string);
    const filename = buildImageFilename(b.chapter, b.sequence, b.imageOrder, b.variant, b.label, '.txt');
    const exists = filename in files;
    if (!b.content) {
      delete files[filename];
      return json({ success: true, filename, created: false, deleted: exists });
    }
    files[filename] = b.content;
    return json({ success: true, filename, created: !exists });
  }
  if (pathname === '/api/assets/images')
    return json({
      images: [],
      prompts: Object.entries(files).map(([filename, content]) => ({
        filename,
        content,
        contentPreview: content,
        ...parsePromptFilename(filename),
      })),
    });
  if (pathname === '/api/assets/next-image-order') {
    const orders = Object.keys(files).map((f) => Number(parsePromptFilename(f)!.imageOrder));
    return json({ nextImageOrder: String(Math.max(0, ...orders) + 1) });
  }
  if (pathname === '/api/assets/incoming') return json({ images: [], duplicates: [] });
  if (pathname === '/api/recordings') return json({ recordings: [] });
  if (pathname.includes('suggested')) return json({ chapter: '01', sequence: '2' });
  return json({});
}

const box = () => screen.getByPlaceholderText<HTMLTextAreaElement>(/Describe the image/);
const type = (text: string) => fireEvent.change(box(), { target: { value: text } });
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
async function open(filename: string) {
  fireEvent.click(await screen.findByText(filename));
  await screen.findByText(`(editing: ${filename})`);
}
async function openLoaded(filename: string) {
  await open(filename);
  await waitFor(() => expect(box().value).toBe(files[filename]));
  await new Promise((r) => setTimeout(r, 30)); // the image number is asked for again
}
const settled = () => waitFor(() => expect(toast.success).toHaveBeenCalledWith(expect.stringMatching(/^(Prompt|Updated|Saved)/)));

beforeEach(() => {
  holdLoad = null;
  localStorage.clear();
  vi.clearAllMocks();
  vi.stubGlobal('fetch', vi.fn(serve));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const show = (saved: Record<string, string>) => {
  files = { ...saved };
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AssetsPage />
    </QueryClientProvider>
  );
};

const PLAIN = { '01-1-1-demo.txt': 'one', '01-1-2-demo.txt': 'two' };
const LETTERED = { '01-1-1a-demo.txt': 'one a', '01-1-2a-demo.txt': 'two a' };

describe.each([
  ['no variant', PLAIN, '01-1-1-demo.txt'],
  ['a variant', LETTERED, '01-1-1a-demo.txt'],
])('editing the first of two prompts, %s', (_n, saved, first) => {
  it('Update changes that file and no other', async () => {
    show(saved);
    await openLoaded(first);
    type('new words');
    fireEvent.click(button('Update Prompt'));
    await settled();
    expect(files).toEqual({ ...saved, [first]: 'new words' });
    expect(toast.success).toHaveBeenLastCalledWith(`Updated prompt as ${first}`);
  });

  it('Delete Prompt removes that file and no other', async () => {
    show(saved);
    await openLoaded(first);
    type('');
    fireEvent.click(button('Delete Prompt'));
    await settled();
    const { [first as keyof typeof saved]: _gone, ...rest } = saved;
    expect(files).toEqual(rest);
    expect(toast.success).toHaveBeenLastCalledWith('Prompt deleted');
  });
});

describe('while a prompt is being edited', () => {
  it('nothing can be saved over a prompt that has not loaded yet', async () => {
    show(PLAIN);
    await openLoaded('01-1-1-demo.txt');
    holdLoad = '01-1-2-demo.txt';
    await open('01-1-2-demo.txt');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /^(Update|Delete) Prompt$/ }).disabled).toBe(true);
  });

  it('opening it again after an update shows the new words, not the old', async () => {
    show(PLAIN);
    await openLoaded('01-1-1-demo.txt');
    files['01-1-1-demo.txt'] = 'saved since'; // what a correct update leaves on disk
    fireEvent.click(screen.getByText('Cancel edit'));
    await open('01-1-1-demo.txt');
    await waitFor(() => expect(box().value).toBe('saved since'));
  });
});

describe('controls: a new prompt', () => {
  it('without a variant takes the next number', async () => {
    show(PLAIN);
    await screen.findByText('01-1-1-demo.txt');
    fireEvent.change(screen.getByPlaceholderText(/workflow-diagram/), { target: { value: 'demo' } });
    await waitFor(() => screen.getByText('01-1-3-demo.png'));
    type('three');
    fireEvent.click(button('Save Prompt'));
    await settled();
    expect(files).toEqual({ ...PLAIN, '01-1-3-demo.txt': 'three' });
  });
});

describe('beyond the first seven', () => {
  it('after an update, opening it again never shows the old words first', async () => {
    show(PLAIN);
    await openLoaded('01-1-1-demo.txt');
    type('new words');
    fireEvent.click(button('Update Prompt'));
    await settled();
    holdLoad = '01-1-1-demo.txt';
    await open('01-1-1-demo.txt');
    expect(box().value).toBe('');
    expect(button('Delete Prompt').disabled).toBe(true);
  });

  it('a changed or emptied label does not move or block the edit', async () => {
    show(PLAIN);
    await openLoaded('01-1-1-demo.txt');
    const label = screen.getByPlaceholderText(/workflow-diagram/);
    fireEvent.change(label, { target: { value: 'other' } });
    type('new words');
    fireEvent.click(button('Update Prompt'));
    await settled();
    expect(files).toEqual({ ...PLAIN, '01-1-1-demo.txt': 'new words' });

    await openLoaded('01-1-1-demo.txt');
    fireEvent.change(label, { target: { value: '' } });
    type('');
    fireEvent.click(button('Delete Prompt'));
    await waitFor(() => expect(toast.success).toHaveBeenLastCalledWith('Prompt deleted'));
    expect(files).toEqual({ '01-1-2-demo.txt': 'two' });
  });

  it('says so when the file to delete is already gone', async () => {
    show(PLAIN);
    await openLoaded('01-1-1-demo.txt');
    delete files['01-1-1-demo.txt'];
    type('');
    fireEvent.click(button('Delete Prompt'));
    await waitFor(() => expect(toast.info).toHaveBeenCalledWith('Prompt not found'));
    expect(files).toEqual({ '01-1-2-demo.txt': 'two' });
  });
});
