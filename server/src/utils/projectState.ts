/**
 * FR-111: Per-Project State File Utilities
 *
 * Manages reading/writing of .flihub-state.json files for per-project state.
 * State includes per-recording flags like 'safe' (hidden from active view).
 *
 * Default behavior:
 * - Missing state file returns empty state: { version: 1, recordings: {} }
 * - Corrupt JSON logs warning and returns empty state
 * - Recording not in state treated as { safe: false } (active by default)
 */

import fs from 'fs-extra';
import type { AspectCheck, ProjectShips, ProjectState, RecordingState, SoundHoleCheck } from '../../../shared/types.js';
import { getProjectPaths } from '../../../shared/paths.js';
import { expandPath } from './pathUtils.js';
import { writingTo } from './storageBusy.js';

/**
 * Create an empty project state object
 */
export function createEmptyState(): ProjectState {
  return {
    version: 1,
    recordings: {},
  };
}

/** Read one state file. Missing, corrupt or wrong-version → empty state. Never throws. */
async function readStateFile(stateFilePath: string): Promise<ProjectState> {
  try {
    const exists = await fs.pathExists(stateFilePath);
    if (!exists) {
      return createEmptyState();
    }

    const content = await fs.readFile(stateFilePath, 'utf-8');
    const state = JSON.parse(content) as ProjectState;

    // Validate version
    if (state.version !== 1) {
      console.warn(`[FR-111] Unknown state file version: ${state.version}, treating as empty`);
      return createEmptyState();
    }

    // Ensure recordings object exists
    if (!state.recordings || typeof state.recordings !== 'object') {
      console.warn('[FR-111] State file missing recordings object, treating as empty');
      return createEmptyState();
    }

    return state;
  } catch (error) {
    if (error instanceof SyntaxError) {
      console.warn(
        `[FR-111] Corrupt state file at ${stateFilePath}, treating as empty:`,
        error.message
      );
    } else {
      console.error(`[FR-111] Error reading state file:`, error);
    }
    return createEmptyState();
  }
}

/** The allowlisted, on-disk form of a state. */
function toDiskState(state: ProjectState): ProjectState {
  return {
    version: 1,
    recordings: state.recordings || {},
    // FR-118: Preserve project dictionary if present
    ...(state.glingDictionary && state.glingDictionary.length > 0
      ? { glingDictionary: state.glingDictionary }
      : {}),
    // FR-126: Preserve edit manifest if present
    ...(state.editManifest ? { editManifest: state.editManifest } : {}),
    // FR-157: Preserve project + chapter titles if present
    ...(state.title ? { title: state.title } : {}),
    ...(state.chapters && Object.keys(state.chapters).length > 0
      ? { chapters: state.chapters }
      : {}),
    // FR-168: render grain, SPARSE — only 'per-chapter' is persisted. 'per-project' is the
    // default and costs zero bytes, so an undeclared project and a project declared as the
    // default stay distinguishable on disk (see resolveShips / shipsDeclared).
    // ⚠️ This object is an ALLOWLIST: a field not listed here is dropped with NO error.
    // That bit FR-157. If you add a field to ProjectState, add it here and add a
    // round-trip test (see test/projectStateShips.test.ts). In a set project, also decide
    // which side it lives on (ProjectLevelField below).
    ...(state.ships === 'per-chapter' ? { ships: state.ships } : {}),
  };
}

async function writeStateFile(stateFilePath: string, state: ProjectState): Promise<void> {
  const tmpPath = stateFilePath + '.tmp';
  await fs.writeFile(tmpPath, JSON.stringify(toDiskState(state), null, 2), 'utf-8');
  await fs.rename(tmpPath, stateFilePath);
}

/**
 * Recording sets: in a set project these fields are the PROJECT's, one shared copy in the
 * project-root `.flihub-state.json`; each set's own file holds only its recording and chapter keys
 * (and the deprecated FR-126 editManifest, which is keyed by take). Without sets nothing changes.
 */
type ProjectLevelField = 'title' | 'ships' | 'glingDictionary';

function projectLevelOf(state: ProjectState): Pick<ProjectState, ProjectLevelField> {
  const d = toDiskState(state);
  return {
    ...(d.title ? { title: d.title } : {}),
    ...(d.ships ? { ships: d.ships } : {}),
    ...(d.glingDictionary ? { glingDictionary: d.glingDictionary } : {}),
  };
}

/**
 * Read project state from disk
 * Returns empty state if file doesn't exist or is corrupt
 */
export async function readProjectState(
  projectDir: string,
  /** Recording sets: whose state. `undefined` = the active set; `null` = no set. Same as getProjectPaths. */
  set?: string | null
): Promise<ProjectState> {
  const expandedDir = expandPath(projectDir);
  const paths = getProjectPaths(expandedDir, undefined, set);
  if (paths.set === null) return readStateFile(paths.stateFile);

  // A set project: the set's recordings + chapters, with the project's shared fields on top.
  const own = await readStateFile(paths.stateFile);
  const shared = await readStateFile(getProjectPaths(expandedDir, undefined, null).stateFile);
  const { title: _t, ships: _s, glingDictionary: _g, ...setOnly } = own;
  void _t;
  void _s;
  void _g;
  return { ...setOnly, ...projectLevelOf(shared) };
}

/**
 * Write project state to disk
 * Creates parent directories if needed. Refused (`ProjectBusyError`) while the project is being copied.
 */
export async function writeProjectState(
  projectDir: string,
  state: ProjectState,
  /** Recording sets: whose state. `undefined` = the active set; `null` = no set. Same as getProjectPaths. */
  set?: string | null
): Promise<void> {
  return writingTo(expandPath(projectDir), () => writeState(projectDir, state, set));
}

async function writeState(
  projectDir: string,
  state: ProjectState,
  set?: string | null
): Promise<void> {
  const expandedDir = expandPath(projectDir);
  const paths = getProjectPaths(expandedDir, undefined, set);
  if (paths.set === null) {
    await writeStateFile(paths.stateFile, state);
    return;
  }

  // A set project: the set file gets everything but the project-level fields…
  const { title: _t, ships: _s, glingDictionary: _g, ...setOnly } = state;
  void _t;
  void _s;
  void _g;
  await writeStateFile(paths.stateFile, { ...setOnly, version: 1 });

  // …and the shared project file is written only when those fields actually changed, so a take
  // action in one set never rewrites (or creates) the project file.
  const sharedFile = getProjectPaths(expandedDir, undefined, null).stateFile;
  const shared = await readStateFile(sharedFile);
  const next = projectLevelOf(state);
  if (JSON.stringify(projectLevelOf(shared)) === JSON.stringify(next)) return;
  const { title: _t2, ships: _s2, glingDictionary: _g2, ...sharedRest } = shared;
  void _t2;
  void _s2;
  void _g2;
  await writeStateFile(sharedFile, { ...sharedRest, ...next, version: 1 });
}

/**
 * Check if a recording is marked as safe (hidden from active view)
 */
export function isRecordingSafe(state: ProjectState, filename: string): boolean {
  const recordingState = state.recordings[filename];
  return recordingState?.safe === true;
}

/**
 * True when an entry carries nothing worth keeping, so a setter may delete it. One list for every setter: a
 * RecordingState field missing here is deleted with the entry when another flag clears (aspectWarning, 2026-09-23).
 */
export function isEmptyRecordingState(recordingState: RecordingState): boolean {
  return (
    !recordingState.safe &&
    !recordingState.parked &&
    !recordingState.stage &&
    !recordingState.annotation &&
    !recordingState.aspectWarning && // keep an aspect warning (dismissed or not) — it is history
    !recordingState.soundHoles && // keep the sound-hole check — dropping it would re-decode the take
    !recordingState.placeholder // CT-0107 R7: a segment marked to re-record
  );
}

/**
 * CT-0107 R7: mark a segment as a placeholder to re-record (state only — the filename never changes). It clears on
 * its own when the segment is replaced, because the replaced take's entry goes with it to the trash.
 */
export function setRecordingPlaceholder(
  state: ProjectState,
  filename: string,
  placeholder: boolean
): ProjectState {
  const newState: ProjectState = {
    ...state,
    recordings: {
      ...state.recordings,
      [filename]: { ...state.recordings[filename], placeholder: placeholder || undefined },
    },
  };
  if (isEmptyRecordingState(newState.recordings[filename])) {
    delete newState.recordings[filename];
  }
  return newState;
}

/**
 * Set the safe flag for a recording
 * Returns the updated state (does not persist to disk)
 */
export function setRecordingSafe(
  state: ProjectState,
  filename: string,
  safe: boolean
): ProjectState {
  const newState: ProjectState = {
    ...state,
    recordings: {
      ...state.recordings,
      [filename]: {
        ...state.recordings[filename],
        safe,
      },
    },
  };

  // Remove entry if all flags are default/false and no annotation
  if (isEmptyRecordingState(newState.recordings[filename])) {
    delete newState.recordings[filename];
  }

  return newState;
}

/**
 * Get the state for a specific recording
 * Returns empty state if recording is not in state file
 */
export function getRecordingState(state: ProjectState, filename: string): RecordingState {
  return state.recordings[filename] || {};
}

/**
 * Merge new recording states into existing state
 * Only updates specified recordings, preserves others
 * FR-123: Deep merge each recording to preserve all fields
 */
export function mergeRecordingStates(
  state: ProjectState,
  updates: Record<string, RecordingState>
): ProjectState {
  const mergedRecordings = { ...state.recordings };

  // Deep merge each recording state
  for (const [filename, update] of Object.entries(updates)) {
    mergedRecordings[filename] = {
      ...mergedRecordings[filename], // Preserve existing fields
      ...update, // Apply updates
    };
  }

  return {
    ...state,
    recordings: mergedRecordings,
  };
}

/**
 * Get list of safe recordings from state
 */
export function getSafeRecordings(state: ProjectState): string[] {
  return (Object.entries(state.recordings) as [string, RecordingState][])
    .filter(([_, recordingState]) => recordingState.safe === true)
    .map(([filename]) => filename);
}

/**
 * Get list of active (non-safe) recordings
 * Note: This only filters recordings that ARE in the state file
 * Recordings not in the state file are considered active by default
 */
export function getActiveRecordingsFromState(state: ProjectState): string[] {
  return (Object.entries(state.recordings) as [string, RecordingState][])
    .filter(([_, recordingState]) => recordingState.safe !== true)
    .map(([filename]) => filename);
}

/**
 * FR-120: Check if a recording is marked as parked (excluded from this edit)
 */
export function isRecordingParked(state: ProjectState, filename: string): boolean {
  const recordingState = state.recordings[filename];
  return recordingState?.parked === true;
}

/**
 * FR-120: Set the parked flag for a recording
 * Returns the updated state (does not persist to disk)
 */
export function setRecordingParked(
  state: ProjectState,
  filename: string,
  parked: boolean
): ProjectState {
  const newState: ProjectState = {
    ...state,
    recordings: {
      ...state.recordings,
      [filename]: {
        ...state.recordings[filename],
        parked,
      },
    },
  };

  // Remove entry if all flags are default/false and no annotation
  if (isEmptyRecordingState(newState.recordings[filename])) {
    delete newState.recordings[filename];
  }

  return newState;
}

/**
 * FR-120: Get list of parked recordings from state
 */
export function getParkedRecordings(state: ProjectState): string[] {
  return (Object.entries(state.recordings) as [string, RecordingState][])
    .filter(([_, recordingState]) => recordingState.parked === true)
    .map(([filename]) => filename);
}

/**
 * FR-123: Get annotation for a recording (if any)
 */
export function getRecordingAnnotation(state: ProjectState, filename: string): string | undefined {
  const recordingState = state.recordings[filename];
  return recordingState?.annotation;
}

/**
 * FR-118: Update project dictionary
 * Returns the updated state (does not persist to disk)
 */
export function setProjectDictionary(state: ProjectState, words: string[]): ProjectState {
  return {
    ...state,
    glingDictionary: words.length > 0 ? words : undefined,
  };
}

/**
 * FR-126: Get edit manifest for a specific folder
 * Returns undefined if no manifest exists
 */
export function getEditManifest(
  state: ProjectState,
  folder: 'edit-1st' | 'edit-2nd' | 'edit-final'
): import('../../../shared/types.js').EditFolderManifest | undefined {
  return state.editManifest?.[folder];
}

/**
 * FR-126: Set/update edit manifest for a specific folder
 * Returns the updated state (does not persist to disk)
 */
export function setEditManifest(
  state: ProjectState,
  folder: 'edit-1st' | 'edit-2nd' | 'edit-final',
  manifest: import('../../../shared/types.js').EditFolderManifest
): ProjectState {
  return {
    ...state,
    editManifest: {
      'edit-1st': { lastCopied: null, files: [] },
      'edit-2nd': { lastCopied: null, files: [] },
      'edit-final': { lastCopied: null, files: [] },
      ...state.editManifest,
      [folder]: manifest,
    },
  };
}

// ============================================
// FR-157: Project + chapter titles
// ============================================

/** Normalise a chapter key to 2 digits ("3" -> "03"). Returns null if not a number. */
export function normaliseChapterKey(chapter: string | number): string | null {
  const n = typeof chapter === 'number' ? chapter : parseInt(chapter, 10);
  if (!Number.isInteger(n) || n < 1 || n > 99) return null;
  return String(n).padStart(2, '0');
}

/** Set (or clear with '') the project-level title. Returns a new state. */
export function setProjectTitle(state: ProjectState, title: string): ProjectState {
  const trimmed = title.trim();
  const next: ProjectState = { ...state };
  if (trimmed) next.title = trimmed;
  else delete next.title;
  return next;
}

/** Set (or clear with '') a chapter title. Returns a new state. */
export function setChapterTitle(
  state: ProjectState,
  chapterKey: string,
  title: string
): ProjectState {
  const trimmed = title.trim();
  const chapters = { ...(state.chapters || {}) };
  if (trimmed) {
    chapters[chapterKey] = { ...(chapters[chapterKey] || {}), title: trimmed };
  } else if (chapters[chapterKey]) {
    const { title: _drop, ...rest } = chapters[chapterKey];
    if (Object.keys(rest).length > 0) chapters[chapterKey] = rest;
    else delete chapters[chapterKey];
  }
  const next: ProjectState = { ...state };
  if (Object.keys(chapters).length > 0) next.chapters = chapters;
  else delete next.chapters;
  return next;
}

/** All chapter titles as { "03": "…" } (FR-157). */
export function getChapterTitles(state: ProjectState): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, ch] of Object.entries(state.chapters || {})) {
    if (ch.title) out[key] = ch.title;
  }
  return out;
}

/** Get a chapter title, or undefined. */
export function getChapterTitle(state: ProjectState, chapterKey: string): string | undefined {
  return state.chapters?.[chapterKey]?.title;
}

/**
 * FR-168: resolve the render grain for reading. NEVER returns absent — every project ships
 * some way; none of them ships "unknown". A project with no state file at all (the common
 * case — most projects have never been written to) resolves to the default without creating
 * one, and reading must never create a file.
 *
 * `declared` is the honest half: false means nobody ever said, and a consumer that cares
 * should ask rather than trust the default.
 *
 * A hand-edited or corrupt value falls back to the default rather than propagating — disk is
 * not trusted.
 */
export function resolveShips(state: ProjectState): { ships: ProjectShips; declared: boolean } {
  const declared = state.ships === 'per-chapter' || state.ships === 'per-project';
  return { ships: declared ? (state.ships as ProjectShips) : 'per-project', declared };
}

/**
 * FR-168: set the render grain. Returns updated state (does not persist).
 * Setting the default CLEARS the key rather than storing it, keeping the sparse invariant:
 * what is on disk is only ever the override.
 */
export function setProjectShips(state: ProjectState, ships: ProjectShips): ProjectState {
  const next: ProjectState = { ...state };
  if (ships === 'per-chapter') next.ships = 'per-chapter';
  else delete next.ships;
  return next;
}

// ============================================
// Aspect warning (David, 2026-09-23): a take that did not match the project's declared aspect
// keeps its warning on the recording until David dismisses it. Dismissing keeps the record
// (dismissedAt) so the history of what was wrong is not lost.
// ============================================

export function setAspectWarning(state: ProjectState, filename: string, check: AspectCheck): ProjectState {
  return {
    ...state,
    recordings: {
      ...state.recordings,
      [filename]: { ...state.recordings[filename], aspectWarning: { ...check } },
    },
  };
}

export function dismissAspectWarning(state: ProjectState, filename: string, now: Date = new Date()): ProjectState {
  const entry = state.recordings[filename];
  if (!entry?.aspectWarning || entry.aspectWarning.dismissedAt) return state;
  return {
    ...state,
    recordings: {
      ...state.recordings,
      [filename]: { ...entry, aspectWarning: { ...entry.aspectWarning, dismissedAt: now.toISOString() } },
    },
  };
}

/** The warning to show on the row: present and not yet dismissed. */
export function getActiveAspectWarning(state: ProjectState, filename: string): AspectCheck | undefined {
  const warning = state.recordings[filename]?.aspectWarning;
  if (!warning || warning.dismissedAt) return undefined;
  const active: AspectCheck & { dismissedAt?: string } = { ...warning };
  delete active.dismissedAt;
  return active;
}

// ============================================
// Sound holes (D01 editing pass, item 5): the take's sound-hole check, kept on the recording so the
// row shows it before editing and the take is decoded once, not on every listing.
// ============================================

export function setSoundHoleCheck(state: ProjectState, filename: string, check: SoundHoleCheck): ProjectState {
  return {
    ...state,
    recordings: {
      ...state.recordings,
      [filename]: { ...state.recordings[filename], soundHoles: { ...check } },
    },
  };
}
