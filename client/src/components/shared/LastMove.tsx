// The last move into or out of the open project, until it is undone or a newer one happens.
import { useMoves, useUndoMove, shortCode } from '../../hooks/useTakeMoveApi';
import { reportUndo } from '../MoveTakesDialog';

export function LastMove({ project }: { project: string | null }) {
  const { data } = useMoves(project);
  const undo = useUndoMove();
  const moves = data?.moves ?? [];
  const stopped = moves.find((m) => m.state === 'stopped');
  const move = stopped ?? (moves[0]?.state === 'done' ? moves[0] : undefined);
  if (!move || !project) return null;

  const n = `${move.takes.length} take${move.takes.length === 1 ? '' : 's'}`;
  const words = stopped
    ? `A move of ${shortCode(move.from)} to ${shortCode(move.to)} stopped partway.`
    : move.from === project
      ? `Last move: ${n} to ${shortCode(move.to)}`
      : `Last move: ${n} from ${shortCode(move.from)}`;

  return (
    <div
      data-testid="last-move"
      className={`mb-2 text-xs ${stopped ? 'rounded bg-amber-100 px-2 py-1 font-semibold text-amber-900' : 'text-warm-muted'}`}
    >
      {words} ·{' '}
      <button
        type="button"
        disabled={undo.isPending}
        onClick={() => void undo.mutateAsync({ moveId: move.moveId }).then(reportUndo)}
        className="text-blue-600 underline hover:text-blue-700 disabled:opacity-50"
      >
        {undo.isPending ? 'Undoing…' : 'Undo'}
      </button>
    </div>
  );
}
