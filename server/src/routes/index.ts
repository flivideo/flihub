import { Router, Request, Response } from 'express';
import fs from 'fs-extra';
import path from 'path';
import type {
  FileInfo,
  Config,
  RenameRequest,
  RenameResponse,
  SuggestedNaming,
  RecordingFile,
  TranscriptionJob,
  AspectCheck,
  SoundHoleCheck,
} from '../../../shared/types.js';
import { expandPath, queryString } from '../utils/pathUtils.js';
import { getProjectPaths, pathsForRecording } from '../../../shared/paths.js';
import { getVideoDuration } from '../utils/videoDuration.js';
import { checkTakeAspect, enqueueAspectCheck } from '../utils/aspectCheck.js';
import { checkTakeSoundHoles, enqueueSoundCheck } from '../utils/soundHoles.js';
import { ProjectBusyError, isBusy } from '../utils/storageBusy.js';
import { computeNextCode, parseSeriesCode, compareSeriesCodes, codeToString } from '../utils/nextProjectCode.js';
import {
  readProjectState,
  writeProjectState,
  createEmptyState,
  resolveShips,
  setProjectShips,
  setRecordingSafe,
  isRecordingSafe,
  setRecordingParked,
  isRecordingParked,
  getRecordingAnnotation,
  getChapterTitles,
  setAspectWarning,
  dismissAspectWarning,
  getActiveAspectWarning,
  setSoundHoleCheck,
} from '../utils/projectState.js';
import { renameRecording } from '../utils/renameRecording.js'; // FR-130: Simplified rename logic
import { trashTranscriptsFor } from '../utils/transcriptFiles.js';
import {
  findRecordingArtifacts,
  moveArtifactToTrash,
  type RecordingArtifact,
} from '../utils/recordingArtifacts.js'; // FR-156
import {
  NAMING_RULES,
  parseRecordingFilename,
  extractTagsFromName,
  buildRecordingFilename,
  isRecordingFile,
  recordingExtension,
  stripRecordingExtension,
  calculateSuggestedNaming as calculateSuggested,
  parseChapterNum,
  parseSequenceNum,
} from '../../../shared/naming.js';

// FR-50: Track recent renames for undo functionality
interface RecentRename {
  id: string;
  originalPath: string;
  originalName: string;
  newPath: string;
  newName: string;
  timestamp: number;
  /** An existing take renamed in place (not an ingest promote): undo renames it back, transcripts and all. */
  takeRename?: boolean;
}

// FR-50: Store recent renames in memory (auto-expires after 10 minutes)
const recentRenames: RecentRename[] = [];
const RENAME_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const MAX_RECENT_RENAMES = 5;

// FR-50: Generate unique ID for rename tracking
function generateRenameId(): string {
  return `rename-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// FR-50: Clean up expired renames
function cleanExpiredRenames(): void {
  const now = Date.now();
  while (recentRenames.length > 0 && now - recentRenames[0].timestamp > RENAME_EXPIRY_MS) {
    recentRenames.shift();
  }
}

export function createRoutes(
  pendingFiles: Map<string, FileInfo>,
  config: Config,
  updateConfig: (newConfig: Partial<Config>) => Config,
  queueTranscription?: (videoPath: string) => void, // FR-30: Auto-transcribe on rename
  getActiveJob?: () => TranscriptionJob | null, // FR-130: Check rename conflicts
  getQueue?: () => TranscriptionJob[], // FR-130: Check rename conflicts
  io?: import('socket.io').Server<
    import('../../../shared/types.js').ClientToServerEvents,
    import('../../../shared/types.js').ServerToClientEvents
  >, // Socket.IO for real-time updates
  checkAspect: typeof checkTakeAspect = checkTakeAspect, // injectable for tests
  checkSound: typeof checkTakeSoundHoles = checkTakeSoundHoles, // injectable for tests
): Router {
  const router = Router();

  // Sound holes (D01 editing pass, item 5): store a take's check on its recording. Never fails a caller.
  // Recording sets: `takePath` names the take's own set, so a check that finishes after a set switch
  // still lands on the right take (two sets can both hold 01-1-intro).
  const recordSoundHoles = async (projectDir: string, filename: string, check: SoundHoleCheck, takePath?: string) => {
    try {
      const set = takePath ? (pathsForRecording(takePath)?.set ?? undefined) : undefined;
      const state = await readProjectState(projectDir, set);
      await writeProjectState(projectDir, setSoundHoleCheck(state, filename, check), set);
    } catch (err) {
      // The project is being copied: the take is checked again the next time the list loads.
      if (err instanceof ProjectBusyError) return;
      console.error(`[sound-holes] could not record check for ${filename}:`, err);
    }
  };

  // Backfill: a recording listed with no sound-hole check (an existing project, or a take promoted
  // before its ingest check finished) is checked in the background, one decode at a time. The row
  // shows "checking" meanwhile — never blank, so unchecked can't pass for clean. One refresh at the end.
  const soundInFlight = new Set<string>();
  const backfillSoundHoles = (projectDir: string, recordings: { filename: string; path: string }[]) => {
    if (isBusy(expandPath(projectDir))) return; // nothing is started for a project being copied
    for (const rec of recordings) {
      if (soundInFlight.has(rec.path)) continue;
      soundInFlight.add(rec.path);
      enqueueSoundCheck(async () => {
        if (!(await fs.pathExists(rec.path))) return; // renamed or trashed while queued
        const check = await checkSound(rec.path);
        await recordSoundHoles(projectDir, rec.filename, check, rec.path);
      })
        .catch((err) => console.error(`[sound-holes] backfill failed for ${rec.filename}:`, err))
        .finally(() => {
          soundInFlight.delete(rec.path);
          if (soundInFlight.size === 0) io?.emit('recordings:changed');
        });
    }
  };

  // GET /api/config - Get current configuration
  router.get('/config', (_req: Request, res: Response) => {
    res.json(config);
  });

  // FR-4: GET /api/suggested-naming - Calculate next chapter/segment based on existing files
  // NFR-6: Using projectDirectory with getProjectPaths()
  router.get('/suggested-naming', async (_req: Request, res: Response) => {
    try {
      const paths = getProjectPaths(expandPath(config.projectDirectory));

      // Check if directory exists
      if (!(await fs.pathExists(paths.recordings))) {
        const defaultResponse = {
          chapter: '01',
          sequence: '1',
          name: 'intro',
          existingFiles: [],
        } as SuggestedNaming;
        res.json(defaultResponse);
        return;
      }

      // Read all recordings (.mov and .mp4) in recordings directory
      const files = await fs.readdir(paths.recordings);
      const recordingFiles = files.filter((f) => isRecordingFile(f)).sort();
      const suggestion = calculateSuggested(recordingFiles);
      const response = { ...suggestion, existingFiles: recordingFiles } as SuggestedNaming;
      res.json(response);
    } catch (error) {
      console.error('Error calculating suggested naming:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to calculate suggested naming',
      });
    }
  });

  // POST /api/config - Update configuration
  // FR-89: Support all config fields including split project directory
  // FR-116: Support common names editing
  router.post('/config', (req: Request, res: Response) => {
    const {
      watchDirectory,
      projectDirectory,
      projectsRootDirectory,
      activeProject,
      imageSourceDirectory,
      glingDictionary,
      commonNames,
      machineRole,
      holdingPath,
      publishedPath,
    } = req.body;
    let updatedConfig: Config;
    try {
      updatedConfig = updateConfig({
        watchDirectory,
        projectDirectory,
        projectsRootDirectory,
        activeProject,
        imageSourceDirectory,
        glingDictionary,
        commonNames,
        machineRole,
        holdingPath,
        publishedPath,
      });
    } catch (error) {
      // AUD-02: the save was refused (config.json unreadable) — say so, never a silent success
      res.status(409).json({
        success: false,
        error: error instanceof Error ? error.message : 'Config not saved',
      });
      return;
    }
    console.log('Config updated:', updatedConfig);
    res.json(updatedConfig);
  });

  // GET /api/files - List pending files
  router.get('/files', (_req: Request, res: Response) => {
    const files = Array.from(pendingFiles.values());
    res.json(files);
  });

  // POST /api/rename - Rename and move a file
  router.post('/rename', async (req: Request, res: Response) => {
    const { originalPath, chapter, sequence, name, tags, destination }: RenameRequest = req.body;
    const isBroll = destination === 'b-roll'; // FR-161: chapter-less lane

    // Validate inputs (FR-161: b-roll needs no chapter — its absence IS the marker)
    if (!originalPath || !name || (!isBroll && !chapter)) {
      res.status(400).json({
        success: false,
        oldPath: originalPath,
        newPath: '',
        error: isBroll
          ? 'Missing required fields: originalPath and name are required'
          : 'Missing required fields: originalPath, chapter, and name are required',
      } as RenameResponse);
      return;
    }

    // FR-161: validate the b-roll name against the same grammar, rejecting — never slicing
    if (isBroll && !NAMING_RULES.name.pattern.test(name)) {
      res.status(400).json({
        success: false,
        oldPath: originalPath,
        newPath: '',
        error: NAMING_RULES.name.errorMessage,
      } as RenameResponse);
      return;
    }

    // Validate chapter format (2 digits)
    if (!isBroll && !NAMING_RULES.chapter.pattern.test(chapter!)) {
      res.status(400).json({
        success: false,
        oldPath: originalPath,
        newPath: '',
        error: NAMING_RULES.chapter.errorMessage,
      } as RenameResponse);
      return;
    }

    // Validate sequence if provided (1 or more digits)
    if (sequence && !NAMING_RULES.sequence.pattern.test(sequence)) {
      res.status(400).json({
        success: false,
        oldPath: originalPath,
        newPath: '',
        error: NAMING_RULES.sequence.errorMessage,
      } as RenameResponse);
      return;
    }

    try {
      // Check if source file exists
      if (!(await fs.pathExists(originalPath))) {
        res.status(404).json({
          success: false,
          oldPath: originalPath,
          newPath: '',
          error: 'Source file not found',
        } as RenameResponse);
        return;
      }

      // Build new filename
      // NFR-6: Using projectDirectory with getProjectPaths()
      // FR-161: b-roll = {kebab-name}[-TAGS].{ext}, no chapter prefix, lands in b-roll/
      // The source file's container is kept: an .mp4 is named .mp4, never relabelled .mov.
      const ext = recordingExtension(originalPath);
      const newFilename = isBroll
        ? [name, ...(tags || [])].join('-') + ext
        : buildRecordingFilename(chapter!, sequence, name, tags || [], ext);
      const paths = getProjectPaths(expandPath(config.projectDirectory));
      const targetDir = isBroll ? paths.broll : paths.recordings;
      const newPath = path.join(targetDir, newFilename);

      // Check for conflicts
      if (await fs.pathExists(newPath)) {
        res.status(409).json({
          success: false,
          oldPath: originalPath,
          newPath,
          error: `Target file already exists: ${newFilename}`,
        } as RenameResponse);
        return;
      }

      // The same take name in the other container (02-1-demo.mov beside 02-1-demo.mp4) would share
      // one transcript set — refuse it the same way as an exact clash.
      const newBase = stripRecordingExtension(newFilename);
      const sibling = (await fs.readdir(targetDir).catch(() => [] as string[])).find(
        (f) =>
          isRecordingFile(f) &&
          stripRecordingExtension(f) === newBase &&
          path.resolve(targetDir, f) !== path.resolve(originalPath)
      );
      if (sibling) {
        res.status(409).json({
          success: false,
          oldPath: originalPath,
          newPath,
          error: `Target take already exists as ${sibling}`,
        } as RenameResponse);
        return;
      }

      // Ensure target directory exists
      await fs.ensureDir(targetDir);

      // Move and rename file
      // Aspect check result from ingest (if the probe finished before promotion)
      const pendingInfo = pendingFiles.get(originalPath);
      const landedAspect = pendingInfo?.aspectCheck;
      const landedSound = pendingInfo?.soundHoles;

      // An existing take renamed in place (the recordings' inline name editor) is a take rename:
      // transcripts, state and any transcription in flight go with it (2026-10-12, D08 06-1-recap →
      // 06-1-outro left 06-1-recap.* behind and lost pass 2). A promote from the ingest folder is a move.
      const isTakeRename =
        !isBroll && path.resolve(path.dirname(originalPath)) === path.resolve(paths.recordings);
      if (isTakeRename) {
        const renamed = await renameRecording(path.basename(originalPath), newFilename, paths, null, []);
        if (!renamed.success) {
          res.status(500).json({
            success: false,
            oldPath: originalPath,
            newPath,
            error: renamed.error || 'Failed to rename recording',
          } as RenameResponse);
          return;
        }
      } else {
        await fs.move(originalPath, newPath);
      }

      // Remove from pending files
      pendingFiles.delete(originalPath);

      // Aspect warning (David, 2026-09-23): a mismatched take keeps its warning on the recording
      // row until dismissed. Recording only (b-roll is outside the flow). Never fails the promote.
      // Promoted before the ingest probe finished (an agent renames within the cropdetect window):
      // check the promoted file instead, in the background, so the take is never silently unchecked.
      const projectDir = config.projectDirectory;
      const recordWarning = async (check: AspectCheck) => {
        if (check.status !== 'mismatch') return;
        try {
          const set = pathsForRecording(newPath)?.set ?? undefined; // recording sets: the take's own set
          const state = await readProjectState(projectDir, set);
          await writeProjectState(projectDir, setAspectWarning(state, newFilename, check), set);
          io?.emit('recordings:changed');
        } catch (err) {
          console.error(`[aspect] could not record warning for ${newFilename}:`, err);
        }
      };
      // Sound holes: carry the ingest result onto the recording. Not finished yet → the listing backfills it.
      if (!isBroll && landedSound) await recordSoundHoles(projectDir, newFilename, landedSound, newPath);

      let aspect: RenameResponse['aspect'];
      if (!isBroll) {
        if (landedAspect) {
          aspect = landedAspect.status;
          await recordWarning(landedAspect);
        } else {
          aspect = 'pending';
          enqueueAspectCheck(() => checkAspect(newPath, projectDir, pendingInfo?.duration))
            .then(recordWarning)
            .catch((err) => console.error(`[aspect] late check failed for ${newFilename}:`, err));
        }
      }

      // FR-50: Track rename for undo functionality
      cleanExpiredRenames(); // Clean up old entries first
      const renameEntry: RecentRename = {
        id: generateRenameId(),
        originalPath,
        originalName: path.basename(originalPath),
        newPath,
        newName: newFilename,
        timestamp: Date.now(),
        ...(isTakeRename ? { takeRename: true } : {}),
      };
      recentRenames.push(renameEntry);
      // Keep only last MAX_RECENT_RENAMES entries
      while (recentRenames.length > MAX_RECENT_RENAMES) {
        recentRenames.shift();
      }
      console.log(`Tracked rename: ${renameEntry.originalName} -> ${renameEntry.newName}`);

      // FR-30: transcription fires for RECORDINGS only —
      // FR-161: b-roll is outside the recording flow.
      // Shadow generation removed 2026-09-04 (FR-83 deprecated — relay superseded it).
      if (!isBroll && queueTranscription) {
        queueTranscription(newPath);
      }

      res.json({
        success: true,
        oldPath: originalPath,
        newPath,
        aspect,
      } as RenameResponse);
    } catch (error) {
      console.error('Rename error:', error);
      res.status(500).json({
        success: false,
        oldPath: originalPath,
        newPath: '',
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      } as RenameResponse);
    }
  });

  // DELETE /api/files/:path - Remove a file from pending (discard without renaming)
  router.delete('/files/:encodedPath', (req: Request, res: Response) => {
    const filePath = decodeURIComponent(queryString(req.params.encodedPath));
    if (pendingFiles.has(filePath)) {
      pendingFiles.delete(filePath);
      res.json({ success: true, path: filePath });
    } else {
      res.status(404).json({ success: false, error: 'File not found in pending list' });
    }
  });

  // FR-5: POST /api/trash - Move file to .trash/ directory in target folder
  router.post('/trash', async (req: Request, res: Response) => {
    const { path: filePath } = req.body;

    if (!filePath) {
      res.status(400).json({ success: false, error: 'File path is required' });
      return;
    }

    try {
      // Check if source file exists
      if (!(await fs.pathExists(filePath))) {
        // File already gone, just remove from pending
        pendingFiles.delete(filePath);
        res.json({ success: true, trashPath: null });
        return;
      }

      // Create -trash directory as sibling to recordings folder
      // NFR-6: Using projectDirectory with getProjectPaths()
      const paths = getProjectPaths(expandPath(config.projectDirectory));
      await fs.ensureDir(paths.trash);

      // Move file to trash
      const filename = path.basename(filePath);
      const trashPath = path.join(paths.trash, filename);

      // Handle duplicate filenames in trash
      let finalTrashPath = trashPath;
      let counter = 1;
      while (await fs.pathExists(finalTrashPath)) {
        const ext = path.extname(filename);
        const base = path.basename(filename, ext);
        finalTrashPath = path.join(paths.trash, `${base}-${counter}${ext}`);
        counter++;
      }

      await fs.move(filePath, finalTrashPath);

      // Remove from pending files
      pendingFiles.delete(filePath);

      console.log(`Trashed: ${filename} -> ${finalTrashPath}`);
      res.json({ success: true, trashPath: finalTrashPath });
    } catch (error) {
      console.error('Trash error:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to trash file',
      });
    }
  });

  // FR-12: POST /api/projects - Create a new AppyDave video project
  // FR-163: Next project code — highest ever issued + 1, per root (D1/D2)
  router.get('/projects/next-code', async (_req: Request, res: Response) => {
    try {
      const result = await computeNextCode(config);
      // Seed the high-water mark on first computation (D2), and raise it whenever disk has passed it
      if (result.raisesMark && result.highest) {
        updateConfig({ projectCodeHighWater: { [result.root]: result.highest } });
      }
      res.json({ success: true, ...result });
    } catch (error) {
      console.error('[FR-163] next-code failed:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to compute next code',
      });
    }
  });

  router.post('/projects', async (req: Request, res: Response) => {
    const { code } = req.body;

    if (!code) {
      res.status(400).json({ success: false, error: 'Project code is required' });
      return;
    }

    // FR-168: optional render grain; anything but the explicit override means the default.
    const ships = (req.body as { ships?: unknown }).ships === 'per-chapter' ? 'per-chapter' : 'per-project';

    // Validate project code format: kebab-case, typically starts with b followed by number
    if (!NAMING_RULES.name.pattern.test(code)) {
      res.status(400).json({
        success: false,
        error: NAMING_RULES.name.errorMessage,
      });
      return;
    }

    try {
      const projectsRoot = expandPath(config.projectsRootDirectory!);
      const projectPath = path.join(projectsRoot, code);

      // Check if project already exists
      if (await fs.pathExists(projectPath)) {
        res.status(409).json({
          success: false,
          error: `Project "${code}" already exists`,
        });
        return;
      }

      // Step 4 (ruling 1, 2026-09-22; option A, 2026-09-23): create ONLY the project folder.
      // With no recordings anywhere, fli-core's projectLayoutSync reads it as the hub layout, so
      // the first promoted take lands in hub/recordings/ (POST /rename ensures the folder).
      await fs.ensureDir(projectPath);

      // FR-168: persist the render grain ONLY when it is the non-default. Choosing
      // 'per-project' writes nothing, so an ordinary new project still consists of exactly
      // one directory and acquires no state file it does not need.
      if (ships === 'per-chapter') {
        await writeProjectState(
          projectPath,
          setProjectShips(createEmptyState(), 'per-chapter')
        );
      }

      console.log(`Created project: ${code} at ${projectPath}`);

      // FR-163: raise the per-root high-water mark if this code tops it (never decreases)
      let highWaterWarning: string | null = null;
      const createdSeries = parseSeriesCode(code);
      if (createdSeries) {
        const rootKey = expandPath(config.projectsRootDirectory!);
        const current = config.projectCodeHighWater?.[rootKey];
        const currentSeries = current ? parseSeriesCode(current) : null;
        if (!currentSeries || compareSeriesCodes(createdSeries, currentSeries) > 0) {
          try {
            updateConfig({ projectCodeHighWater: { [rootKey]: codeToString(createdSeries) } });
          } catch (error) {
            // AUD-02: the project exists; only the high-water mark could not be saved. Say so.
            highWaterWarning = error instanceof Error ? error.message : String(error);
          }
        }
      }

      res.json({
        success: true,
        ...(highWaterWarning ? { warning: highWaterWarning } : {}),
        project: {
          code,
          path: projectPath,
          fileCount: 0,
          lastModified: '',
        },
      });
    } catch (error) {
      console.error('Error creating project:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create project',
      });
    }
  });

  // FR-161: GET /api/broll — list the current project's b-roll files
  router.get('/broll', async (_req: Request, res: Response) => {
    try {
      const paths = getProjectPaths(expandPath(config.projectDirectory));
      let files: { filename: string; size: number; timestamp: string }[] = [];
      try {
        const entries = await fs.readdir(paths.broll);
        for (const f of entries) {
          if (!/\.(mov|mp4)$/i.test(f)) continue;
          const st = await fs.stat(path.join(paths.broll, f));
          files.push({ filename: f, size: st.size, timestamp: st.mtime.toISOString() });
        }
      } catch {
        files = []; // folder absent = empty lane, not an error
      }
      files.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      res.json({ success: true, files });
    } catch (error) {
      console.error('[FR-161] broll list failed:', error);
      res.status(500).json({ success: false, error: 'Failed to list b-roll', files: [] });
    }
  });

  // FR-161: DELETE /api/broll/:filename — move to -trash/ (recoverable)
  router.delete('/broll/:filename', async (req: Request, res: Response) => {
    const filename = queryString(req.params.filename);
    if (!filename || filename.includes('..') || filename.includes('/')) {
      res.status(400).json({ success: false, error: 'Invalid filename' });
      return;
    }
    try {
      const paths = getProjectPaths(expandPath(config.projectDirectory));
      const src = path.join(paths.broll, filename);
      if (!(await fs.pathExists(src))) {
        res.status(404).json({ success: false, error: `Not found in b-roll: ${filename}` });
        return;
      }
      await fs.ensureDir(paths.trash);
      let dest = path.join(paths.trash, filename);
      if (await fs.pathExists(dest)) {
        dest = path.join(paths.trash, `${Date.now()}-${filename}`);
      }
      await fs.move(src, dest);
      res.json({ success: true, trashedTo: dest });
    } catch (error) {
      console.error('[FR-161] broll delete failed:', error);
      res.status(500).json({ success: false, error: 'Failed to delete b-roll file' });
    }
  });

  // FR-14: GET /api/recordings - List all recordings in project's recordings directory
  // NFR-6: Using projectDirectory with getProjectPaths()
  // FR-111 Phase 3: Rewritten to use state file instead of -safe folder
  router.get('/recordings', async (_req: Request, res: Response) => {
    try {
      const paths = getProjectPaths(expandPath(config.projectDirectory));

      // FR-111: Read project state for isSafe flags
      const state = await readProjectState(config.projectDirectory);

      const unifiedMap = new Map<string, RecordingFile>();

      // FR-111: Only scan main recordings folder (no -safe subfolder)
      if (await fs.pathExists(paths.recordings)) {
        const entries = await fs.readdir(paths.recordings, { withFileTypes: true });
        // Skip -safe directory if it still exists (migration not complete)
        const fileEntries = entries.filter((e) => e.isFile() && isRecordingFile(e.name));

        // FR-57: parallel processing
        const results = await Promise.all(
          fileEntries.map(async (entry) => {
            const filePath = path.join(paths.recordings, entry.name);
            const parsed = parseRecordingFilename(entry.name);
            if (!parsed) return null;

            const stats = await fs.stat(filePath);

            const baseName = stripRecordingExtension(entry.name);

            // FR-36: Get video duration
            const duration = await getVideoDuration(filePath);

            // Tags come from the raw filename by the same uppercase rule the rename writes with:
            // parsed.name has them stripped already, and a custom typed tag is in no config list.
            const nameAndTags = baseName.split('-').slice(parsed.sequence ? 2 : 1).join('-');
            const { tags } = extractTagsFromName(nameAndTags);
            const name = parsed.name;

            // FR-111/FR-120/FR-123: Check state for isSafe, isParked, and annotation
            const isSafe = isRecordingSafe(state, entry.name);
            const isParked = isRecordingParked(state, entry.name);
            const annotation = getRecordingAnnotation(state, entry.name);

            return {
              baseName,
              recording: {
                filename: entry.name,
                path: filePath,
                size: stats.size,
                timestamp: stats.mtime.toISOString(),
                duration: duration ?? undefined,
                chapter: parsed.chapter,
                sequence: parsed.sequence || '1',
                name,
                tags,
                folder: 'recordings' as const, // FR-111: Always 'recordings' now
                isSafe, // FR-111: From state file
                isParked, // FR-120: From state file
                annotation, // FR-123: From state file
                aspectWarning: getActiveAspectWarning(state, entry.name), // undismissed aspect mismatch
                soundHoles: state.recordings[entry.name]?.soundHoles, // absent = not checked yet (backfilled below)
                ...(state.recordings[entry.name]?.placeholder ? { isPlaceholder: true } : {}), // CT-0107 R7
              } satisfies RecordingFile,
            };
          })
        );

        for (const result of results) {
          if (result) {
            unifiedMap.set(result.baseName, result.recording);
          }
        }
      }

      // Convert map to array
      const recordings = Array.from(unifiedMap.values());
      backfillSoundHoles(config.projectDirectory, recordings.filter((r) => !r.soundHoles));

      // Sort by chapter (numeric), then sequence (numeric), then timestamp
      recordings.sort((a, b) => {
        const chapterCompare = parseChapterNum(a.chapter) - parseChapterNum(b.chapter);
        if (chapterCompare !== 0) return chapterCompare;
        const seqCompare = parseSequenceNum(a.sequence) - parseSequenceNum(b.sequence);
        if (seqCompare !== 0) return seqCompare;
        return a.timestamp.localeCompare(b.timestamp);
      });

      // FR-95: Calculate total size for header display
      let totalRecordingsSize = 0;
      for (const r of recordings) {
        totalRecordingsSize += r.size;
      }

      res.json({
        recordings,
        totalRecordingsSize, // FR-95: Total size of real recordings in bytes
        chapterTitles: getChapterTitles(state), // FR-157: { "03": "title" } from .flihub-state.json
        // FR-157 title + FR-168 render grain (drives the title LABELS on this screen)
        project: (() => {
          const { ships, declared } = resolveShips(state);
          return {
            code: path.basename(paths.project),
            title: state.title ?? null,
            ships,
            shipsDeclared: declared,
          };
        })(),
      });
    } catch (error) {
      console.error('Error listing recordings:', error);
      res.status(500).json({
        recordings: [],
        totalRecordingsSize: 0,
        error: error instanceof Error ? error.message : 'Failed to list recordings',
      });
    }
  });

  // FR-50: GET /api/recordings/recent-renames - Get recent renames for undo
  router.get('/recordings/recent-renames', (_req: Request, res: Response) => {
    cleanExpiredRenames(); // Clean up old entries first

    // Return recent renames (newest first) with human-readable info
    const renames = [...recentRenames].reverse().map((r) => ({
      id: r.id,
      originalName: r.originalName,
      newName: r.newName,
      timestamp: r.timestamp,
      age: Date.now() - r.timestamp, // milliseconds since rename
    }));

    res.json({ renames });
  });

  // FR-50: POST /api/recordings/undo-rename - Undo a recent rename
  router.post('/recordings/undo-rename', async (req: Request, res: Response) => {
    const { id } = req.body;

    if (!id) {
      res.status(400).json({ success: false, error: 'Rename ID is required' });
      return;
    }

    cleanExpiredRenames(); // Clean up old entries first

    // Find the rename entry
    const renameIndex = recentRenames.findIndex((r) => r.id === id);
    if (renameIndex === -1) {
      res.status(404).json({
        success: false,
        error: 'Rename not found or expired',
      });
      return;
    }

    const rename = recentRenames[renameIndex];

    try {
      // Check if the renamed file still exists at newPath
      if (!(await fs.pathExists(rename.newPath))) {
        // Remove from tracking since file is gone
        recentRenames.splice(renameIndex, 1);
        res.status(404).json({
          success: false,
          error: 'File has been moved or deleted since rename',
        });
        return;
      }

      // Check if original location is available (parent dir must exist)
      const originalDir = path.dirname(rename.originalPath);
      if (!(await fs.pathExists(originalDir))) {
        res.status(400).json({
          success: false,
          error: 'Original directory no longer exists',
        });
        return;
      }

      // Check if a file already exists at the original path
      if (await fs.pathExists(rename.originalPath)) {
        res.status(409).json({
          success: false,
          error: 'A file already exists at the original location',
        });
        return;
      }

      // A take renamed in place goes back the same way: transcripts, state and any transcription
      // in flight follow it (2026-10-12). Nothing is trashed — it is the same take.
      if (rename.takeRename) {
        const paths =
          pathsForRecording(rename.newPath) ?? getProjectPaths(expandPath(config.projectDirectory));
        const back = await renameRecording(rename.newName, rename.originalName, paths, null, []);
        if (!back.success) {
          res.status(500).json({ success: false, error: back.error || 'Failed to undo rename' });
          return;
        }
        recentRenames.splice(renameIndex, 1);
        console.log(`Undid rename: ${rename.newName} -> ${rename.originalName} (take)`);
        res.json({
          success: true,
          originalPath: rename.originalPath,
          originalName: rename.originalName,
          trashedTranscripts: [],
        });
        return;
      }

      // Move file back to original location with original name
      await fs.move(rename.newPath, rename.originalPath);

      // Remove from tracking
      recentRenames.splice(renameIndex, 1);

      console.log(`Undid rename: ${rename.newName} -> ${rename.originalName}`);

      // 2026-09-25: the undone take's transcripts go to -trash, so the freed name carries nothing
      // over to the next take. Never fails the undo — the file is already back.
      let trashedTranscripts: string[] = [];
      try {
        trashedTranscripts = await trashTranscriptsFor(rename.newPath);
        if (trashedTranscripts.length) {
          console.log(`Undo trashed ${trashedTranscripts.length} transcript file(s) of ${rename.newName}`);
        }
      } catch (err) {
        console.error(`[undo] could not trash transcripts of ${rename.newName}:`, err);
      }

      res.json({
        success: true,
        originalPath: rename.originalPath,
        originalName: rename.originalName,
        trashedTranscripts,
      });
    } catch (error) {
      console.error('Undo rename error:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to undo rename',
      });
    }
  });

  // FR-15: POST /api/recordings/safe - Mark file(s) as safe
  // FR-111 Phase 3: Rewritten to use state file instead of moving files
  router.post('/recordings/safe', async (req: Request, res: Response) => {
    const { files, chapter } = req.body;

    if (!files && !chapter) {
      res.status(400).json({ success: false, error: 'Either files array or chapter is required' });
      return;
    }

    try {
      const paths = getProjectPaths(expandPath(config.projectDirectory));

      // Read current state
      let state = await readProjectState(config.projectDirectory);

      let filesToMark: string[] = [];

      if (files && Array.isArray(files)) {
        // Mark specific files
        filesToMark = files;
      } else if (chapter) {
        // Mark all files in the chapter
        const entries = await fs.readdir(paths.recordings, { withFileTypes: true });
        filesToMark = entries
          .filter((e) => e.isFile() && isRecordingFile(e.name))
          .map((e) => e.name)
          .filter((name) => {
            const parsed = parseRecordingFilename(name);
            return parsed && parsed.chapter === chapter;
          });
      }

      const marked: string[] = [];
      const errors: string[] = [];

      for (const filename of filesToMark) {
        const filePath = path.join(paths.recordings, filename);

        try {
          // Verify file exists
          if (await fs.pathExists(filePath)) {
            // Update state to mark as safe
            state = setRecordingSafe(state, filename, true);
            marked.push(filename);
            console.log(`[FR-111] Marked safe: ${filename}`);
          } else {
            errors.push(`File not found: ${filename}`);
          }
        } catch (err) {
          errors.push(
            `Failed to mark ${filename}: ${err instanceof Error ? err.message : 'Unknown error'}`
          );
        }
      }

      // Write updated state
      await writeProjectState(config.projectDirectory, state);

      // Emit socket event for real-time UI updates
      if (io) {
        io.emit('recordings:changed');
      }

      res.json({
        success: errors.length === 0,
        moved: marked, // Keep 'moved' for API compatibility
        count: marked.length,
        errors: errors.length > 0 ? errors : undefined,
      });
    } catch (error) {
      console.error('Error marking as safe:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mark files as safe',
      });
    }
  });

  // FR-15: POST /api/recordings/restore - Restore file(s) from safe state
  // FR-111 Phase 3: Rewritten to use state file instead of moving files
  router.post('/recordings/restore', async (req: Request, res: Response) => {
    const { files } = req.body;

    if (!files || !Array.isArray(files) || files.length === 0) {
      res.status(400).json({ success: false, error: 'Files array is required' });
      return;
    }

    try {
      // Read current state
      let state = await readProjectState(config.projectDirectory);

      const restored: string[] = [];
      const errors: string[] = [];

      for (const filename of files) {
        try {
          // Check if file is currently marked as safe
          if (isRecordingSafe(state, filename)) {
            // Update state to mark as not safe (active)
            state = setRecordingSafe(state, filename, false);
            restored.push(filename);
            console.log(`[FR-111] Restored from safe: ${filename}`);
          } else {
            errors.push(`File not marked as safe: ${filename}`);
          }
        } catch (err) {
          errors.push(
            `Failed to restore ${filename}: ${err instanceof Error ? err.message : 'Unknown error'}`
          );
        }
      }

      // Write updated state
      await writeProjectState(config.projectDirectory, state);

      // Emit socket event for real-time UI updates
      if (io) {
        io.emit('recordings:changed');
      }

      res.json({
        success: errors.length === 0,
        restored,
        count: restored.length,
        errors: errors.length > 0 ? errors : undefined,
      });
    } catch (error) {
      console.error('Error restoring from safe:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to restore files from safe',
      });
    }
  });

  // Aspect warning: POST /api/recordings/aspect-dismiss { files: string[] } — hide the warning on
  // these recordings (kept in state with dismissedAt). Reports which files had nothing to dismiss.
  router.post('/recordings/aspect-dismiss', async (req: Request, res: Response) => {
    const { files } = req.body as { files?: unknown };
    if (!Array.isArray(files) || files.length === 0 || !files.every((f) => typeof f === 'string')) {
      res.status(400).json({ success: false, error: 'files (non-empty string array) is required' });
      return;
    }
    try {
      let state = await readProjectState(config.projectDirectory);
      const dismissed: string[] = [];
      const notFlagged: string[] = [];
      for (const filename of files as string[]) {
        if (getActiveAspectWarning(state, filename)) {
          state = dismissAspectWarning(state, filename);
          dismissed.push(filename);
        } else {
          notFlagged.push(filename);
        }
      }
      if (dismissed.length > 0) {
        await writeProjectState(config.projectDirectory, state);
        if (io) io.emit('recordings:changed');
      }
      res.json({ success: true, dismissed, notFlagged });
    } catch (error) {
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Failed to dismiss' });
    }
  });

  // FR-120: POST /api/recordings/park - Mark file(s) as parked
  router.post('/recordings/park', async (req: Request, res: Response) => {
    const { files, chapter } = req.body;

    if (!files && !chapter) {
      res.status(400).json({ success: false, error: 'Either files array or chapter is required' });
      return;
    }

    try {
      const paths = getProjectPaths(expandPath(config.projectDirectory));

      // Read current state
      let state = await readProjectState(config.projectDirectory);

      let filesToMark: string[] = [];

      if (files && Array.isArray(files)) {
        // Mark specific files
        filesToMark = files;
      } else if (chapter) {
        // Mark all files in the chapter
        const entries = await fs.readdir(paths.recordings, { withFileTypes: true });
        filesToMark = entries
          .filter((e) => e.isFile() && isRecordingFile(e.name))
          .map((e) => e.name)
          .filter((name) => {
            const parsed = parseRecordingFilename(name);
            return parsed && parsed.chapter === chapter;
          });
      }

      const parked: string[] = [];
      const errors: string[] = [];

      for (const filename of filesToMark) {
        const filePath = path.join(paths.recordings, filename);

        try {
          // Verify file exists
          if (await fs.pathExists(filePath)) {
            // Update state to mark as parked
            state = setRecordingParked(state, filename, true);
            parked.push(filename);
            console.log(`[FR-120] Marked parked: ${filename}`);
          } else {
            errors.push(`File not found: ${filename}`);
          }
        } catch (err) {
          errors.push(
            `Failed to mark ${filename}: ${err instanceof Error ? err.message : 'Unknown error'}`
          );
        }
      }

      // Write updated state
      await writeProjectState(config.projectDirectory, state);

      // Emit socket event for real-time UI updates
      if (io) {
        io.emit('recordings:changed');
      }

      res.json({
        success: errors.length === 0,
        parked,
        count: parked.length,
        errors: errors.length > 0 ? errors : undefined,
      });
    } catch (error) {
      console.error('Error marking as parked:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mark files as parked',
      });
    }
  });

  // FR-120: POST /api/recordings/unpark - Restore file(s) from parked state
  router.post('/recordings/unpark', async (req: Request, res: Response) => {
    const { files } = req.body;

    if (!files || !Array.isArray(files) || files.length === 0) {
      res.status(400).json({ success: false, error: 'Files array is required' });
      return;
    }

    try {
      // Read current state
      let state = await readProjectState(config.projectDirectory);

      const unparked: string[] = [];
      const errors: string[] = [];

      for (const filename of files) {
        try {
          // Check if file is currently marked as parked
          if (isRecordingParked(state, filename)) {
            // Update state to mark as not parked (active)
            state = setRecordingParked(state, filename, false);
            unparked.push(filename);
            console.log(`[FR-120] Unparked: ${filename}`);
          } else {
            errors.push(`File not marked as parked: ${filename}`);
          }
        } catch (err) {
          errors.push(
            `Failed to unpark ${filename}: ${err instanceof Error ? err.message : 'Unknown error'}`
          );
        }
      }

      // Write updated state
      await writeProjectState(config.projectDirectory, state);

      // Emit socket event for real-time UI updates
      if (io) {
        io.emit('recordings:changed');
      }

      res.json({
        success: errors.length === 0,
        unparked,
        count: unparked.length,
        errors: errors.length > 0 ? errors : undefined,
      });
    } catch (error) {
      console.error('Error unparking:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to unpark files',
      });
    }
  });

  // FR-156: POST /api/recordings/trash - Move recording(s) and every sibling
  // artifact (transcripts) into -trash/.
  // Pass dryRun: true to get the same discovery result without moving anything —
  // the confirmation dialog uses this so the warning always matches the action.
  router.post('/recordings/trash', async (req: Request, res: Response) => {
    const { files, dryRun } = req.body as { files?: string[]; dryRun?: boolean };

    if (!files || !Array.isArray(files) || files.length === 0) {
      res.status(400).json({ success: false, error: 'Files array is required' });
      return;
    }

    try {
      const projectDir = expandPath(config.projectDirectory);
      const paths = getProjectPaths(projectDir);

      const items: Array<{
        filename: string;
        artifacts: RecordingArtifact[];
        totalBytes: number;
      }> = [];
      const errors: string[] = [];

      for (const filename of files) {
        const artifacts = await findRecordingArtifacts(projectDir, filename);
        if (artifacts.length === 0) {
          errors.push(`No files found on disk for: ${filename}`);
          continue;
        }
        items.push({
          filename,
          artifacts,
          totalBytes: artifacts.reduce((sum, a) => sum + a.size, 0),
        });
      }

      const totalBytes = items.reduce((sum, i) => sum + i.totalBytes, 0);
      const artifactCount = items.reduce((sum, i) => sum + i.artifacts.length, 0);

      // Preview only — report what WOULD move, touch nothing
      if (dryRun) {
        res.json({
          success: errors.length === 0,
          dryRun: true,
          items,
          artifactCount,
          totalBytes,
          errors: errors.length > 0 ? errors : undefined,
        });
        return;
      }

      let state = await readProjectState(config.projectDirectory);
      const trashed: string[] = [];

      for (const item of items) {
        for (const artifact of item.artifacts) {
          try {
            await moveArtifactToTrash(paths.trash, artifact);
          } catch (err) {
            errors.push(
              `Failed to trash ${artifact.filename}: ${err instanceof Error ? err.message : 'Unknown error'}`
            );
          }
        }
        // Clear safe/parked flags so a restored-then-renamed file doesn't inherit them
        state = setRecordingSafe(state, item.filename, false);
        state = setRecordingParked(state, item.filename, false);
        trashed.push(item.filename);
        console.log(`[FR-156] Trashed ${item.artifacts.length} file(s) for: ${item.filename}`);
      }

      await writeProjectState(config.projectDirectory, state);

      if (io) {
        io.emit('recordings:changed');
        io.emit('transcripts:changed');
      }

      res.json({
        success: errors.length === 0,
        trashed,
        count: trashed.length,
        artifactCount,
        totalBytes,
        errors: errors.length > 0 ? errors : undefined,
      });
    } catch (error) {
      console.error('Error trashing recordings:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to trash recordings',
      });
    }
  });

  // FR-47/FR-130: POST /api/recordings/rename-chapter - Rename the label for all files in a chapter
  // Simplified using delete+regenerate pattern (152 lines → ~80 lines)
  router.post('/recordings/rename-chapter', async (req: Request, res: Response) => {
    const { chapter, currentLabel, newLabel } = req.body;

    if (!chapter || !currentLabel || !newLabel) {
      res.status(400).json({
        success: false,
        renamedFiles: [],
        error: 'chapter, currentLabel, and newLabel are required',
      });
      return;
    }

    // Validate new label format (kebab-case)
    if (!NAMING_RULES.name.pattern.test(newLabel)) {
      res.status(400).json({
        success: false,
        renamedFiles: [],
        error: NAMING_RULES.name.errorMessage,
      });
      return;
    }

    try {
      const paths = getProjectPaths(expandPath(config.projectDirectory));

      // Build set of known tags from config
      const knownTags = new Set((config.availableTags || []).map((t) => t.toUpperCase()));
      for (const cn of config.commonNames || []) {
        for (const tag of cn.suggestTags || []) {
          knownTags.add(tag.toUpperCase());
        }
      }

      // Find all recordings (.mov/.mp4) matching this chapter-label pattern
      const recordingsToRename: { oldFilename: string; newFilename: string }[] = [];

      // Helper to find recordings (.mov/.mp4, not transcripts)
      const findRecordings = async (dirPath: string) => {
        if (!(await fs.pathExists(dirPath))) return;

        const entries = await fs.readdir(dirPath);
        for (const filename of entries) {
          if (!isRecordingFile(filename)) continue;

          // Parse the filename
          const parsed = parseRecordingFilename(filename);
          if (!parsed || parsed.chapter !== chapter) continue;

          // Extract label (name without tags) from parsed name
          const nameParts = parsed.name.split('-');
          const fileTags: string[] = [];

          while (
            nameParts.length > 1 &&
            knownTags.has(nameParts[nameParts.length - 1].toUpperCase())
          ) {
            fileTags.unshift(nameParts.pop()!.toUpperCase());
          }

          const fileLabel = nameParts.join('-');

          // Check if this file's label matches what we're renaming
          if (fileLabel !== currentLabel) continue;

          // Build new filename
          const newFilename = buildRecordingFilename(
            parsed.chapter,
            parsed.sequence,
            newLabel,
            fileTags,
            recordingExtension(filename)
          );

          recordingsToRename.push({ oldFilename: filename, newFilename });
        }
      };

      // Find recordings in both locations
      await findRecordings(paths.recordings);
      await findRecordings(paths.safe);

      if (recordingsToRename.length === 0) {
        res.status(404).json({
          success: false,
          renamedFiles: [],
          error: 'No files found to rename',
        });
        return;
      }

      // Check for conflicts
      for (const { newFilename } of recordingsToRename) {
        const newPath = path.join(paths.recordings, newFilename);
        const newSafePath = path.join(paths.safe, newFilename);
        if ((await fs.pathExists(newPath)) || (await fs.pathExists(newSafePath))) {
          res.status(409).json({
            success: false,
            renamedFiles: [],
            error: `Target file already exists: ${newFilename}`,
          });
          return;
        }
      }

      // FR-130: Use delete+regenerate pattern for each recording
      const renamedFiles: string[] = [];
      const activeJob = getActiveJob ? getActiveJob() : null;
      const queue = getQueue ? getQueue() : [];

      console.log(`[FR-130] Processing ${recordingsToRename.length} files for rename`);

      for (const { oldFilename, newFilename } of recordingsToRename) {
        const result = await renameRecording(
          oldFilename,
          newFilename,
          paths,
          activeJob,
          queue
        );

        if (result.success) {
          renamedFiles.push(newFilename);
          console.log(`Renamed: ${oldFilename} -> ${newFilename}`);
        } else {
          console.error(`Failed to rename ${oldFilename}:`, result.error);
          res.status(500).json({
            success: false,
            renamedFiles,
            error: result.error || `Failed to rename ${oldFilename}`,
          });
          return;
        }
      }

      console.log(
        `[FR-130] All renames complete, sending success response with ${renamedFiles.length} files`
      );
      res.json({
        success: true,
        renamedFiles,
      });
    } catch (error) {
      console.error('Error renaming chapter:', error);
      res.status(500).json({
        success: false,
        renamedFiles: [],
        error: error instanceof Error ? error.message : 'Failed to rename files',
      });
    }
  });

  return router;
}
