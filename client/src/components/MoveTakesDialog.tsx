// Move takes to another project: pick the project, say where the takes go, read what would happen, press once.
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useProjects } from '../hooks/useProjectsApi';
import {
  NO_ANSWER,
  shortCode,
  useMovePreview,
  useMoveTakes,
  useUndoMove,
  type MoveAnswer,
  type MovePlace,
} from '../hooks/useTakeMoveApi';

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function withWhat(companions: string[]): string {
  const images = companions.filter((c) => c.startsWith('assets/')).length;
  const transcripts = companions.length - images;
  const parts = [
    ...(transcripts ? [count(transcripts, 'transcript file')] : []),
    ...(images ? [count(images, 'image')] : []),
  ];
  return parts.length ? `, with ${parts.join(' and ')}` : '';
}

/** What Undo says, wherever it is pressed. */
export function reportUndo(result: MoveAnswer) {
  if (!result.success) {
    toast.error(result.error || 'Undo failed', { duration: 10000 });
    return;
  }
  const notes = [
    ...(result.missing?.length ? [`Not there to put back: ${result.missing.join(', ')}`] : []),
    ...(result.leftInTarget?.length
      ? [`Left in ${shortCode(result.to!)}: ${result.leftInTarget.join(', ')}`]
      : []),
    ...(result.titlesNotRestored?.length
      ? [
          `Title typed since kept; not put back: ${result.titlesNotRestored
            .map((t) => `${t.chapter} “${t.title}”`)
            .join(', ')}.`,
        ]
      : []),
  ];
  toast.success(`Put ${count(result.takes?.length ?? 0, 'take')} back.`, {
    description: notes.join('\n') || undefined,
  });
}

export function MoveTakesDialog({
  from,
  takes,
  onClose,
  onMoved,
}: {
  from: string;
  takes: string[];
  onClose: () => void;
  onMoved: () => void;
}) {
  const { data } = useProjects();
  const [search, setSearch] = useState('');
  const [to, setTo] = useState<string | null>(null);
  const [place, setPlace] = useState<MovePlace>({ kind: 'after' });
  // A move got no answer: said until FliHub answers again, whatever is asked in between.
  const [unsure, setUnsure] = useState(false);
  const move = useMoveTakes();
  const undo = useUndoMove();

  const chapters = useMemo(() => [...new Set(takes.map((t) => t.slice(0, 2)))], [takes]);
  // Newest first: project codes only go up.
  const projects = (data?.projects ?? [])
    .map((p) => p.code)
    .filter((code) => code !== from && code.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => b.localeCompare(a));

  const preview = useMovePreview(to ? { from, to, takes, place } : null);
  // The target's chapters come with any answer that is not a refusal; "as new chapters" is asked first.
  const [targetChapters, setTargetChapters] = useState<string[]>([]);
  useEffect(() => {
    if (preview.data?.success) setTargetChapters(preview.data.targetChapters ?? []);
  }, [preview.data]);

  useEffect(() => {
    if (preview.data && !preview.data.noAnswer) setUnsure(false);
  }, [preview.data, preview.dataUpdatedAt]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const last = targetChapters[targetChapters.length - 1];
  const refusal =
    move.data && !move.data.success
      ? move.data.error
      : preview.data?.success === false
        ? preview.data.error
        : null;
  const steps = preview.data?.success ? (preview.data.steps ?? []) : [];

  /** Ask again: what was refused may have been put right since. */
  const checkAgain = () => {
    move.reset();
    void preview.refetch();
  };

  const pick = (code: string) => {
    if (code === to) return checkAgain();
    setTo(code);
    setPlace({ kind: 'after' });
    setTargetChapters([]);
    move.reset();
  };

  const run = async () => {
    if (!to) return;
    const result = await move.mutateAsync({ from, to, takes, place });
    if (result.noAnswer) setUnsure(true);
    if (!result.success) return;
    onMoved();
    onClose();
    toast.success(`Moved ${count(takes.length, 'take')} to ${shortCode(to)}.`, {
      duration: 10000,
      action: {
        label: 'Undo',
        onClick: () => void undo.mutateAsync({ moveId: result.moveId! }).then(reportUndo),
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Move to project"
        className="flex w-full max-w-xl max-h-[90vh] flex-col rounded-lg bg-surface p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-warm-primary">
            Move {count(takes.length, 'take')} to project
          </h2>
          <button onClick={onClose} className="text-xs text-warm-muted hover:text-warm-primary">
            Cancel
          </button>
        </div>

        <input
          autoFocus
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects"
          className="w-full rounded border border-warm-strong bg-surface px-2 py-1 text-sm"
        />
        <div className="mt-1 max-h-40 shrink-0 overflow-auto rounded border border-warm-strong">
          {projects.map((code) => (
            <button
              key={code}
              onClick={() => pick(code)}
              aria-pressed={to === code}
              className={`block w-full px-2 py-1 text-left text-sm font-mono ${
                to === code ? 'bg-blue-600 text-white' : 'hover:bg-surface-hover text-warm-primary'
              }`}
            >
              {code}
            </button>
          ))}
          {projects.length === 0 && (
            <div className="px-2 py-1 text-xs text-warm-muted">No other project.</div>
          )}
        </div>

        {to && chapters.length === 1 && last && (
          <fieldset className="mt-3 text-xs text-warm-secondary">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={place.kind === 'after'}
                onChange={() => {
                  setPlace({ kind: 'after' });
                  move.reset();
                }}
              />
              As new chapters after {last}
            </label>
            <label className="flex items-center gap-2 mt-1">
              <input
                type="radio"
                checked={place.kind === 'into'}
                onChange={() => {
                  setPlace({ kind: 'into', chapter: last });
                  move.reset();
                }}
              />
              Into chapter
              <select
                value={place.kind === 'into' ? place.chapter : last}
                onChange={(e) => {
                  setPlace({ kind: 'into', chapter: e.target.value });
                  move.reset();
                }}
                className="rounded border border-warm-strong bg-surface px-1"
              >
                {targetChapters.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              as the next take
            </label>
          </fieldset>
        )}

        {to && preview.isFetching && (
          <div className="mt-3 text-xs text-warm-muted">
            Checking that the takes have finished writing…
          </div>
        )}
        {to && !preview.isFetching && steps.length > 0 && (
          <div className="mt-3 min-h-16 overflow-auto text-xs font-mono text-warm-primary space-y-0.5">
            {steps.map((s) => (
              <div key={s.take}>
                {s.take} → {shortCode(to)} as {s.newName}
                {withWhat(s.companions)}
              </div>
            ))}
            {preview.data?.staysHere?.map((file) => (
              <div key={file} className="text-warm-muted">
                Stays here: {file}
              </div>
            ))}
          </div>
        )}

        {to && !preview.isFetching && !refusal && !!preview.data?.titlesStay?.length && (
          <div className="mt-2 shrink-0 text-xs text-amber-800">
            {`Chapter title${preview.data.titlesStay.length === 1 ? ' stays' : 's stay'} here: ${preview.data.titlesStay
              .map((t) => `${t.chapter} “${t.title}”`)
              .join(', ')}.`}
          </div>
        )}

        <div className="mt-4 shrink-0">
          {to && (unsure || (!preview.isFetching && refusal)) ? (
            <div role="alert" className="rounded bg-amber-100 px-3 py-2 text-sm text-amber-900">
              {unsure ? NO_ANSWER : refusal}{' '}
              <button type="button" onClick={checkAgain} className="font-semibold underline">
                Check again
              </button>
            </div>
          ) : (
            <button
              onClick={() => void run()}
              disabled={!to || preview.isFetching || !preview.data?.success || move.isPending}
              className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {move.isPending
                ? 'Moving…'
                : `Move ${count(takes.length, 'take')}${to ? ` to ${shortCode(to)}` : ''}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
