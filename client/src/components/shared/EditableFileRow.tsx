/**
 * B047: EditableFileRow — single recording row with inline editing
 *
 * Renders a recording as a row with:
 * - Checkbox for batch selection
 * - Play button
 * - Clickable filename segments (chapter, name) that turn into inline inputs
 * - Tags as purple badges with remove button
 * - Action buttons (Safe, Park, Restore, Unpark, Delete)
 * - Transcription badge
 * - Visual states: selected (blue ring), safe (gray), parked (pink)
 */

import { useState, useRef, useEffect, type ReactNode } from 'react';
import type { RecordingFile } from '../../../../shared/types';
import { tagPillClass } from '../../utils/tagPills';
import { validateChapter, validateLabel, extractTagsFromName } from '../../../../shared/naming';

export interface EditableFileRowProps {
  recording: RecordingFile;
  isSelected: boolean;
  /** `range`: the box was shift-clicked, so every take since the last one ticked is meant. */
  onToggleSelect: (filename: string, range?: boolean) => void;
  /** Move this take to another project of the brand. */
  onMove?: (filename: string) => void;
  onInlineRename: (filename: string, field: 'chapter' | 'name', newValue: string) => void;
  onTagRemove: (filename: string, tag: string) => void;
  /** Add a tag after recording (2026-10-12, David: "visually edit tags"). Options: suggested first. */
  onTagAdd?: (filename: string, tag: string) => void;
  tagOptions?: string[];
  onPlay: (recording: RecordingFile) => void;
  onSplitHere: (filename: string) => void;
  onPark: (filename: string) => void;
  onSafe: (filename: string) => void;
  onRestore: (filename: string) => void;
  onUnpark: (filename: string) => void;
  /** FR-156: Trash the recording and its sibling artifacts (shows a confirmation first) */
  onDelete: (filename: string) => void;
  /** Rendered in the right-hand action area, typically a TranscriptionBadge component */
  transcriptionBadge?: ReactNode;
  pendingChange?: { oldFilename: string; newFilename: string };
  disabled?: boolean;
  formatDuration: (duration?: number) => string;
  formatFileSize: (size: number) => string;
  formatTimestamp: (timestamp: string) => string;
}

export function EditableFileRow({
  recording,
  isSelected,
  onToggleSelect,
  onInlineRename,
  onTagRemove,
  onTagAdd,
  tagOptions = [],
  onPlay,
  onSplitHere,
  onPark,
  onSafe,
  onRestore,
  onUnpark,
  onDelete,
  onMove,
  transcriptionBadge,
  pendingChange,
  disabled,
  formatDuration: fmtDuration,
  formatFileSize: fmtFileSize,
  formatTimestamp: fmtTimestamp,
}: EditableFileRowProps) {
  const [editingField, setEditingField] = useState<'chapter' | 'name' | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [tagMenuOpen, setTagMenuOpen] = useState(false);
  const [customTag, setCustomTag] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const isDisabled = !!disabled;

  // Focus input when editing starts
  useEffect(() => {
    if (editingField && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingField]);

  const startEditing = (field: 'chapter' | 'name') => {
    if (isDisabled) return;
    setEditingField(field);
    setEditValue(field === 'chapter' ? recording.chapter : recording.name);
    setEditError(null);
  };

  const cancelEditing = () => {
    setEditingField(null);
    setEditValue('');
    setEditError(null);
  };

  const confirmEditing = () => {
    if (!editingField) return;

    const trimmed = editValue.trim();
    if (!trimmed) {
      setEditError('Value cannot be empty');
      return;
    }

    if (editingField === 'chapter') {
      const err = validateChapter(trimmed);
      if (err) {
        setEditError(err);
        return;
      }
    } else {
      // Tags ride on the end in UPPERCASE ("outro-RECAP"), same as at ingest; only the name part
      // has to be kebab-case.
      const err = validateLabel(extractTagsFromName(trimmed).name);
      if (err) {
        setEditError(err);
        return;
      }
    }

    // Check if value actually changed
    const currentValue = editingField === 'chapter' ? recording.chapter : recording.name;
    if (trimmed === currentValue) {
      cancelEditing();
      return;
    }

    onInlineRename(recording.filename, editingField, trimmed);
    cancelEditing();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      confirmEditing();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEditing();
    }
  };

  // Extract extension from filename
  const ext = recording.filename.match(/\.[^.]+$/)?.[0] || '.mov';

  // Row styling
  let rowClasses: string;
  if (recording.isSafe) {
    rowClasses = 'bg-surface-muted border-warm';
  } else if (recording.isParked) {
    rowClasses = 'bg-pink-50 border-pink-200';
  } else if (isSelected) {
    rowClasses = 'bg-blue-100 border-blue-300 ring-1 ring-blue-400';
  } else if (pendingChange) {
    rowClasses = 'bg-green-50 border-green-200';
  } else {
    rowClasses = 'bg-surface border-warm';
  }

  return (
    <div
      className={`group flex items-center justify-between px-4 py-2 rounded-lg border ${rowClasses} transition-colors`}
    >
      <div className="flex items-center gap-3">
        {/* Checkbox — faint until row hover or checked */}
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) =>
            onToggleSelect(recording.filename, (e.nativeEvent as MouseEvent).shiftKey === true)
          }
          className={`w-3.5 h-3.5 rounded border-warm-strong focus:ring-blue-500 cursor-pointer transition-opacity ${
            isSelected ? 'opacity-100 text-blue-600' : 'opacity-15 group-hover:opacity-60'
          }`}
        />

        {/* Play button */}
        <button
          onClick={() => onPlay(recording)}
          className="text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
          title="Preview recording"
        >
          ▶
        </button>

        {/* Filename segments */}
        <div className="flex items-center font-mono text-sm">
          {/* Chapter segment */}
          {editingField === 'chapter' ? (
            <span className="inline-flex items-center gap-1">
              <input
                ref={inputRef}
                type="text"
                value={editValue}
                onChange={(e) => {
                  setEditValue(e.target.value);
                  setEditError(null);
                }}
                onKeyDown={handleKeyDown}
                onBlur={cancelEditing}
                className={`w-10 px-1 py-0 text-sm font-mono border rounded focus:outline-none focus:ring-1 ${
                  editError
                    ? 'border-red-300 focus:ring-red-400'
                    : 'border-blue-300 focus:ring-blue-400'
                }`}
                maxLength={2}
              />
              <span className="text-xs text-warm-muted whitespace-nowrap">
                Enter &#x2713; Esc &#x2717;
              </span>
            </span>
          ) : (
            <span
              onClick={() => startEditing('chapter')}
              className={`text-warm-muted ${
                !isDisabled
                  ? 'cursor-pointer hover:bg-surface-hover hover:text-warm-primary px-0.5 rounded'
                  : ''
              }`}
              title={isDisabled ? undefined : 'Click to edit chapter'}
            >
              {recording.chapter}
            </span>
          )}

          <span className="text-warm-faint">-</span>

          {/* Sequence segment (not editable) */}
          <span className="text-warm-muted">{recording.sequence}</span>

          <span className="text-warm-faint">-</span>

          {/* Name segment */}
          {editingField === 'name' ? (
            <span className="inline-flex items-center gap-1">
              <input
                ref={inputRef}
                type="text"
                value={editValue}
                onChange={(e) => {
                  setEditValue(e.target.value);
                  setEditError(null);
                }}
                onKeyDown={handleKeyDown}
                onBlur={cancelEditing}
                className={`w-40 px-1 py-0 text-sm font-mono border rounded focus:outline-none focus:ring-1 ${
                  editError
                    ? 'border-red-300 focus:ring-red-400'
                    : 'border-blue-300 focus:ring-blue-400'
                }`}
                maxLength={50}
              />
              <span className="text-xs text-warm-muted whitespace-nowrap">
                Enter &#x2713; Esc &#x2717;
              </span>
            </span>
          ) : (
            <span
              onClick={() => startEditing('name')}
              className={`text-warm-secondary ${
                !isDisabled
                  ? 'cursor-pointer hover:bg-surface-hover hover:text-warm-primary px-0.5 rounded'
                  : ''
              }`}
              title={isDisabled ? undefined : 'Click to edit name'}
            >
              {recording.name}
            </span>
          )}

          {/* Tags as coloured pills (2026-09-25) */}
          {recording.tags.length > 0 && (
            <span className="flex items-center gap-1 ml-1">
              {recording.tags.map((tag) => (
                <span
                  key={tag}
                  className={tagPillClass(tag)}
                >
                  {tag}
                  {!isDisabled && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onTagRemove(recording.filename, tag);
                      }}
                      className="opacity-50 hover:opacity-100 ml-0.5"
                      title={`Remove tag ${tag}`}
                    >
                      &#215;
                    </button>
                  )}
                </span>
              ))}
            </span>
          )}

          {/* + tag: pick a suggested tag or type one (2026-10-12) */}
          {onTagAdd && !isDisabled && (
            <span className="relative ml-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setTagMenuOpen((o) => !o);
                }}
                className="text-xs px-1.5 rounded-full border border-dashed border-warm text-warm-muted hover:text-warm-secondary hover:border-warm-secondary"
                title="Add a tag"
              >
                + tag
              </button>
              {tagMenuOpen && (
                <span
                  className="absolute left-0 top-full mt-1 z-20 flex flex-wrap items-center gap-1 p-2 w-64 bg-surface border border-warm rounded shadow-lg"
                  onClick={(e) => e.stopPropagation()}
                >
                  {tagOptions
                    .filter((t) => !recording.tags.includes(t))
                    .map((t) => (
                      <button
                        key={t}
                        onClick={() => {
                          onTagAdd(recording.filename, t);
                          setTagMenuOpen(false);
                        }}
                        className={`${tagPillClass(t)} hover:opacity-80`}
                      >
                        + {t}
                      </button>
                    ))}
                  <input
                    value={customTag}
                    onChange={(e) => setCustomTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && /[A-Z]/.test(customTag)) {
                        onTagAdd(recording.filename, customTag);
                        setCustomTag('');
                        setTagMenuOpen(false);
                      } else if (e.key === 'Escape') {
                        setTagMenuOpen(false);
                      }
                    }}
                    placeholder="NEW TAG ↵"
                    className="text-xs w-24 px-1 py-0.5 border border-warm rounded bg-surface font-mono"
                  />
                </span>
              )}
            </span>
          )}

          {/* Extension */}
          <span className="text-warm-muted ml-0">{ext}</span>
        </div>

        {/* Pending change indicator */}
        {pendingChange && (
          <span className="text-xs text-green-600 ml-2">
            &#8594; {pendingChange.newFilename}
          </span>
        )}

        {/* Edit error tooltip */}
        {editError && (
          <span className="text-xs text-red-500 ml-2">{editError}</span>
        )}
      </div>

      <div className="flex items-center gap-4 text-sm text-warm-muted">
        {/* Row actions on hover */}
        {!isDisabled && !recording.isSafe && !recording.isParked && (
          <span className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
            <button
              onClick={() => onSplitHere(recording.filename)}
              className="text-xs text-amber-500 hover:text-amber-700 px-1 py-0.5 hover:bg-amber-50 rounded transition-colors"
              title="Split chapter here"
            >
              &#9986;
            </button>
          </span>
        )}

        <span className="font-mono">{fmtDuration(recording.duration)}</span>

        <span>{fmtFileSize(recording.size)}</span>

        <span>{fmtTimestamp(recording.timestamp)}</span>

        {/* Transcription badge — rendered as a slot from parent */}
        {/* Every take can move, safe and parked ones included */}
        {onMove && (
          <button
            onClick={() => onMove(recording.filename)}
            title="Move to project…"
            aria-label="Move to project…"
            className="whitespace-nowrap text-xs text-warm-muted hover:text-blue-600 px-2 py-0.5 hover:bg-blue-100 rounded transition-colors"
          >
            Move…
          </button>
        )}
        {transcriptionBadge}

        {/* Action buttons */}
        {recording.isSafe ? (
          <button
            onClick={() => onRestore(recording.filename)}
            className="text-xs text-green-600 hover:text-green-700 px-2 py-0.5 hover:bg-green-100 rounded transition-colors"
          >
            &#8592; Restore
          </button>
        ) : recording.isParked ? (
          <button
            onClick={() => onUnpark(recording.filename)}
            className="text-xs text-pink-600 hover:text-pink-700 px-2 py-0.5 hover:bg-pink-100 rounded transition-colors"
          >
            &#8592; Unpark
          </button>
        ) : (
          <div className="flex gap-1">
            <button
              onClick={() => onSafe(recording.filename)}
              className="text-xs text-warm-muted hover:text-green-600 px-2 py-0.5 hover:bg-green-100 rounded transition-colors"
            >
              &#8594; Safe
            </button>
            <button
              onClick={() => onPark(recording.filename)}
              className="text-xs text-warm-muted hover:text-pink-600 px-2 py-0.5 hover:bg-pink-100 rounded transition-colors"
            >
              &#8594; Park
            </button>
            {/* FR-156: Trash — confirms first, moves to -trash/ (recoverable) */}
            <button
              onClick={() => onDelete(recording.filename)}
              className="text-xs text-warm-muted hover:text-red-600 px-2 py-0.5 hover:bg-red-100 rounded transition-colors"
              title="Move this recording and its transcripts to -trash"
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
