// Move takes to another project, and undo (server: routes/takeMove.ts). The screen calls only take.move,
// take.move.undo and take.move.list.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { API_URL } from '../config';

export type MovePlace = { kind: 'after' } | { kind: 'into'; chapter: string };

export interface MoveRequest {
  from: string;
  to: string;
  takes: string[];
  place?: MovePlace;
  dryRun?: boolean;
}

export interface MoveAnswer {
  success: boolean;
  error?: string;
  moveId?: string | null;
  steps?: Array<{ take: string; newName: string; companions: string[] }>;
  staysHere?: string[];
  targetChapters?: string[];
  missing?: string[];
  leftInTarget?: string[];
  takes?: string[];
  from?: string;
  to?: string;
  titlesStay?: Array<{ chapter: string; title: string }>;
  titlesNotRestored?: Array<{ chapter: string; title: string }>;
  /** FliHub gave no answer at all. */
  noAnswer?: boolean;
}

export interface Move {
  moveId: string;
  from: string;
  to: string;
  state: 'running' | 'done' | 'undone' | 'stopped';
  takes: Array<{ take: string; newName: string }>;
}

export const MOVES_KEY = ['take-moves'] as const;
const PREVIEW_KEY = 'take-move-preview';

/** `b12` for `b12-sourdough`: how a project is named in a sentence. */
export const shortCode = (project: string) => project.split('-')[0] || project;

/** No answer to a move or an undo: nobody knows how far it got. */
export const NO_ANSWER = "FliHub didn't answer. Some takes may have moved. Reload to see.";

/** A refusal (409) is an answer, not an exception: it carries the line the screen must show. */
async function post(endpoint: string, body: unknown): Promise<MoveAnswer> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    const dryRun = (body as { dryRun?: boolean }).dryRun === true;
    // A dry run that got no answer says nothing about what an earlier move did.
    return { success: false, noAnswer: true, error: dryRun ? "FliHub didn't answer." : NO_ANSWER };
  }
  const result = (await response.json().catch(() => null)) as MoveAnswer | null;
  return (
    result ?? { success: false, error: `The server answered ${response.status} with no detail.` }
  );
}

/** What a move would do, or why not. Changes nothing. */
export function useMovePreview(request: MoveRequest | null) {
  return useQuery({
    queryKey: [PREVIEW_KEY, request],
    queryFn: () => post('/api/takes/move', { ...request, dryRun: true }),
    enabled: request !== null,
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
}

function useMoveMutation<T>(endpoint: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: T) => post(endpoint, body),
    // Takes, their transcripts and both projects' counts may all have changed. Not waited for, so the dialog
    // closes on the answer; and the preview is never asked again, its takes having just left.
    onSettled: () => {
      void queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== PREVIEW_KEY });
    },
  });
}

export const useMoveTakes = () => useMoveMutation<MoveRequest>('/api/takes/move');
export const useUndoMove = () => useMoveMutation<{ moveId?: string }>('/api/takes/move/undo');

export function useMoves(code: string | null) {
  return useQuery({
    queryKey: [...MOVES_KEY, code],
    enabled: code !== null,
    queryFn: async () => {
      const response = await fetch(
        `${API_URL}/api/takes/move/list?code=${encodeURIComponent(code!)}`
      );
      return (await response.json()) as { success: boolean; moves?: Move[] };
    },
  });
}
