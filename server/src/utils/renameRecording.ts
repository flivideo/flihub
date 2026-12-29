// B047: Smart rename — renames derivative files in-place instead of delete+regenerate
import fs from 'fs-extra';
import path from 'path';
import type { ProjectPaths } from '../../../shared/paths.js';
import type { ProjectState, TranscriptionJob } from '../../../shared/types.js';
import { readProjectState, writeProjectState } from './projectState.js';
import { ENGINE_COPIES_DIR, engineCopiesFor } from './transcriptFiles.js';
import { recordTakeRename } from './transcriptFollow.js';
import { serialized } from './projectLock.js';

/**
 * Check if a recording is currently being transcribed
 * Prevents rename conflicts with active transcription jobs
 */
export function checkTranscriptionQueue(
  filename: string,
  activeJob: TranscriptionJob | null,
  queue: TranscriptionJob[]
): boolean {
  const baseName = path.basename(filename, path.extname(filename));

  // Check if this file is the active job
  if (activeJob) {
    const activeBaseName = path.basename(
      activeJob.videoFilename,
      path.extname(activeJob.videoFilename)
    );
    if (activeBaseName === baseName) {
      return true;
    }
  }

  // Check if this file is in the queue
  for (const job of queue) {
    const jobBaseName = path.basename(job.videoFilename, path.extname(job.videoFilename));
    if (jobBaseName === baseName) {
      return true;
    }
  }

  return false;
}

/**
 * Rename a file, silently ignoring ENOENT (file doesn't exist)
 */
async function safeRename(oldPath: string, newPath: string): Promise<void> {
  try {
    await fs.rename(oldPath, newPath);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (err: any) {
    if (err.code !== 'ENOENT') throw err;
  }
}

/**
 * Delete chapter video for a given chapter number
 * Chapter videos are named like: 01-intro.mov (chapter-label.mov)
 */
export async function deleteChapterVideo(
  chapter: string,
  paths: ProjectPaths
): Promise<void> {
  const chapterVideosDir = path.join(paths.recordings, '-chapters');
  if (await fs.pathExists(chapterVideosDir)) {
    const chapterFiles = await fs.readdir(chapterVideosDir);
    const chapterVideoPattern = new RegExp(`^${chapter}-.*\\.(mov|mp4)$`);

    for (const file of chapterFiles) {
      if (chapterVideoPattern.test(file)) {
        await fs.unlink(path.join(chapterVideosDir, file)).catch(() => {});
        // Also delete the matching .srt if it exists
        const srtFile = file.replace(/\.(mov|mp4)$/, '.srt');
        await fs.unlink(path.join(chapterVideosDir, srtFile)).catch(() => {});
      }
    }
  }
}

const TRANSCRIPT_EXTS = ['.txt', '.srt', '.json', '.vtt', '.tsv'];

/**
 * AUD-01: every target a rename would land on that is already taken, as absolute paths.
 * The recording target counts whenever it exists; a transcript or engine-copy target counts when
 * the source has that file (fs.rename would overwrite it). Empty means the rename may go ahead.
 * renameRecording checks this BEFORE moving anything: it used to move the transcripts first and
 * only then find the recording target taken, so one take's words landed on another take.
 */
export async function renameClashes(
  oldFilename: string,
  newFilename: string,
  paths: ProjectPaths
): Promise<string[]> {
  const oldBase = oldFilename.replace(/\.(mov|mp4)$/i, '');
  const newBase = newFilename.replace(/\.(mov|mp4)$/i, '');
  const clashes: string[] = [];

  const recordingTarget = path.join(paths.recordings, newFilename);
  if (await fs.pathExists(recordingTarget)) clashes.push(recordingTarget);

  for (const ext of TRANSCRIPT_EXTS) {
    const from = path.join(paths.transcripts, `${oldBase}${ext}`);
    const to = path.join(paths.transcripts, `${newBase}${ext}`);
    if ((await fs.pathExists(from)) && (await fs.pathExists(to))) clashes.push(to);
  }

  const enginesDir = path.join(paths.transcripts, ENGINE_COPIES_DIR);
  for (const f of await engineCopiesFor(paths.transcripts, oldBase)) {
    const to = path.join(enginesDir, newBase + f.slice(oldBase.length));
    if (await fs.pathExists(to)) clashes.push(to);
  }
  return clashes;
}

/**
 * Rename derivative files (transcripts) in-place via fs.rename
 * If chapter number changed, delete the old chapter video (it's now stale)
 */
export async function renameDerivableFiles(
  oldFilename: string,
  newFilename: string,
  paths: ProjectPaths
): Promise<void> {
  const oldBase = oldFilename.replace(/\.(mov|mp4)$/i, '');
  const newBase = newFilename.replace(/\.(mov|mp4)$/i, '');

  console.log(`[B047] Renaming derivative files: ${oldBase} → ${newBase}`);

  // Rename transcript files (all 5 extensions)
  await Promise.all(
    TRANSCRIPT_EXTS.map((ext) =>
      safeRename(
        path.join(paths.transcripts, `${oldBase}${ext}`),
        path.join(paths.transcripts, `${newBase}${ext}`)
      )
    )
  );

  // FliTools' per-engine copies: engines/<old>.<engine>.<ext> → engines/<new>.<engine>.<ext>
  const enginesDir = path.join(paths.transcripts, ENGINE_COPIES_DIR);
  const copies = await engineCopiesFor(paths.transcripts, oldBase);
  await Promise.all(
    copies.map((f) =>
      safeRename(path.join(enginesDir, f), path.join(enginesDir, newBase + f.slice(oldBase.length)))
    )
  );

  // If chapter number changed, delete old chapter video (it's now stale)
  const oldChapter = oldFilename.match(/^(\d{2})-/)?.[1];
  const newChapter = newFilename.match(/^(\d{2})-/)?.[1];
  if (oldChapter && newChapter && oldChapter !== newChapter) {
    await deleteChapterVideo(oldChapter, paths);
  }
}

/**
 * Delete derivable files that can be regenerated
 * - Transcript files (.txt and .srt)
 * - Chapter videos (if exists)
 *
 * NOTE: Still exported for use by Regen endpoints in manage.ts
 */
export async function deleteDerivableFiles(
  oldFilename: string,
  paths: ProjectPaths
): Promise<void> {
  console.log(`[FR-130] Deleting derivable files for: ${oldFilename}`);
  const baseName = oldFilename.replace(/\.(mov|mp4)$/i, '');

  // Delete transcript files (Whisper creates .txt, .srt, .json, .vtt, .tsv)
  const transcriptPaths = [
    path.join(paths.transcripts, `${baseName}.txt`),
    path.join(paths.transcripts, `${baseName}.srt`),
    path.join(paths.transcripts, `${baseName}.json`),
    path.join(paths.transcripts, `${baseName}.vtt`),
    path.join(paths.transcripts, `${baseName}.tsv`),
  ];

  // Delete all (log errors but don't fail the rename)
  await Promise.all(
    transcriptPaths.map(async (p) => {
      try {
        await fs.unlink(p);
        console.log(`[FR-130] Deleted: ${path.basename(p)}`);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (err: any) {
        // Only ignore ENOENT (file doesn't exist) - log other errors
        if (err.code !== 'ENOENT') {
          console.error(`[FR-130] Failed to delete ${p}:`, err.message);
        }
      }
    })
  );

  // Delete chapter video (if exists)
  const chapterMatch = oldFilename.match(/^(\d{2})-/);
  if (chapterMatch) {
    await deleteChapterVideo(chapterMatch[1], paths);
  }
}

/**
 * Migrate recording key in state file to preserve user data
 * Preserves: parked, annotation, safe flag, stage
 */
export function migrateRecordingKey(
  state: ProjectState,
  oldFilename: string,
  newFilename: string
): ProjectState {
  const oldEntry = state.recordings?.[oldFilename];

  // If no entry exists, nothing to migrate
  if (!oldEntry) return state;

  // Create new recordings object with migrated key
  const newRecordings = { ...state.recordings };
  delete newRecordings[oldFilename];
  newRecordings[newFilename] = oldEntry;

  return {
    ...state,
    recordings: newRecordings,
  };
}

/**
 * Update manifest filename references (FR-126 integration)
 * If file was exported to edit folder, manifest must be updated
 */
export function updateManifestFilename(
  state: ProjectState,
  oldFilename: string,
  newFilename: string
): ProjectState {
  if (!state.editManifest) return state;

  const updatedManifest = { ...state.editManifest };

  // Update filename in all folder manifests
  for (const folder of ['edit-1st', 'edit-2nd', 'edit-final'] as const) {
    const manifest = updatedManifest[folder];
    if (!manifest) continue;

    const updatedFiles = manifest.files.map((file) =>
      file.filename === oldFilename ? { ...file, filename: newFilename } : file
    );

    updatedManifest[folder] = {
      ...manifest,
      files: updatedFiles,
    };
  }

  return {
    ...state,
    editManifest: updatedManifest,
  };
}

/**
 * Rename core files (recording + state migration)
 * This is the only part that actually renames files - everything else is delete+regenerate
 */
export async function renameCoreFiles(
  oldFilename: string,
  newFilename: string,
  paths: ProjectPaths
): Promise<void> {
  // FR-111: All recordings stay in main recordings/ folder (safe is just a state flag)
  const oldPath = path.join(paths.recordings, oldFilename);
  const newPath = path.join(paths.recordings, newFilename);

  // Guard: prevent silent overwrite of existing files (POSIX fs.rename overwrites without error)
  if (await fs.pathExists(newPath)) {
    throw new Error(`Target file already exists: ${newFilename}`);
  }

  // Rename the recording file
  await fs.rename(oldPath, newPath);

  // Read state for migration
  const state = await readProjectState(paths.project, paths.set); // recording sets: the set paths is for

  // Migrate state key (preserve parked, annotation, safe, stage)
  let updatedState = migrateRecordingKey(state, oldFilename, newFilename);

  // Update manifest if file was exported
  updatedState = updateManifestFilename(updatedState, oldFilename, newFilename);

  // Write updated state
  await writeProjectState(paths.project, updatedState, paths.set);
}

/**
 * Regenerate derivable files using existing systems
 * - Transcripts: queued for async processing
 *
 * NOTE: Still exported for use by Regen endpoints in manage.ts
 */
export async function regenerateDerivableFiles(
  newFilename: string,
  paths: ProjectPaths,
  queueTranscription?: (videoPath: string) => void
): Promise<void> {
  console.log(`[FR-130] Regenerating derivable files for: ${newFilename}`);

  // FR-111: All files stay in main folders (safe is just a state flag, not a physical location)
  const videoPath = path.join(paths.recordings, newFilename);

  // Queue transcription (async, non-blocking)
  if (queueTranscription) {
    queueTranscription(videoPath);
  }
}

/**
 * Rename recording using smart-rename pattern (B047)
 * Phase 1: Rename derivative files in-place (transcripts)
 * Phase 2: Rename core files (recording + state migration)
 * Phase 3: Record the rename, so a transcription still in flight (queued, running, or FliTools'
 *          pass 2) follows the take to its new name instead of landing under the old one
 *          (2026-10-12, utils/transcriptFollow.ts). A take being transcribed is no longer blocked.
 */
export function renameRecording(
  oldFilename: string,
  newFilename: string,
  paths: ProjectPaths,
  activeJob: TranscriptionJob | null,
  queue: TranscriptionJob[]
): Promise<{ success: boolean; error?: string }> {
  // waits its turn behind a move or a segment change on this project
  return serialized(paths.project, () =>
    renameNow(oldFilename, newFilename, paths, activeJob, queue)
  );
}

async function renameNow(
  oldFilename: string,
  newFilename: string,
  paths: ProjectPaths,
  activeJob: TranscriptionJob | null,
  queue: TranscriptionJob[]
): Promise<{ success: boolean; error?: string }> {
  console.log(`[B047] Starting rename: ${oldFilename} → ${newFilename}`);

  try {
    if (checkTranscriptionQueue(oldFilename, activeJob, queue)) {
      console.log(`[B047] ${oldFilename} is being transcribed — the job follows the rename`);
    }

    // AUD-01: refuse before moving anything if any target is taken
    const clashes = await renameClashes(oldFilename, newFilename, paths);
    if (clashes.length > 0) {
      const names = clashes.map((c) => path.basename(c)).join(', ');
      console.log(`[B047] Refused: target already exists (${names}); nothing moved`);
      return {
        success: false,
        error: `Target file already exists: ${names}. Nothing was renamed.`,
      };
    }

    // Phase 1: Rename derivative files in-place
    console.log(`[B047] Phase 1: Rename derivative files`);
    await renameDerivableFiles(oldFilename, newFilename, paths);

    // Phase 2: Rename core files (recording + state migration)
    console.log(`[B047] Phase 2: Rename core files`);
    await renameCoreFiles(oldFilename, newFilename, paths);

    recordTakeRename(
      path.join(paths.recordings, oldFilename),
      path.join(paths.recordings, newFilename)
    );

    console.log(`[B047] Rename complete: ${newFilename}`);
    return { success: true };
  } catch (error) {
    console.error(`[B047] Rename failed:`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to rename recording',
    };
  }
}
