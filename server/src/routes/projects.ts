// FR-32: Project stats and priority management
// FR-33: Final video and SRT detection
// FR-34: Chapter timestamp extraction
// FR-34 Enhancement: LLM-based chapter verification
// FR-59: Inbox management
// B062: Disk space observability
// FR-152: Safe project deletion
import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs-extra';
import type { Server as SocketServer } from 'socket.io';
import { expandPath, queryString } from '../utils/pathUtils.js';
import { filesUnder, safeDelete } from '../utils/safeDelete.js';
import { resolveProjectCode } from '../utils/projectResolver.js';
import { detectFinalMedia } from '../utils/finalMedia.js';
import { extractChapters } from '../utils/chapterExtraction.js';
import { verifyChapterWithLLM } from '../utils/llmVerification.js';
import { getProjectStatsRaw } from '../utils/projectStats.js';
import { getProjectPaths } from '../../../shared/paths.js';
import { readDirSafe } from '../utils/filesystem.js';
import { isRecordingFile, stripRecordingExtension } from '../../../shared/naming.js';
import { calculateProjectDiskSize } from '../utils/diskUtils.js';
import { TRASH_FOLDER } from '@flivideo/core';
import type {
  Config,
  ProjectStats,
  ChapterVerifyRequest,
  ChapterOverride,
  SetChapterOverrideRequest,
  TranscriptSyncResponse,
  DiskSizeData,
} from '../../../shared/types.js';
import { AppError } from '../middleware/errorHandler.js';
import { whileBusy } from '../utils/storageBusy.js';

// B062: In-memory disk size cache — lost on server restart by design
const diskSizeCache = new Map<string, DiskSizeData>();

// B064: Exported mutator so hold routes can update hold metadata without importing the full cache
export function updateDiskCacheHoldData(code: string, heldAt: string, holdingPath: string): void {
  const existing = diskSizeCache.get(code);
  if (existing) {
    diskSizeCache.set(code, { ...existing, heldAt, holdingPath });
  }
}

// B064: Exported mutator so hold routes can invalidate a cache entry after delete
export function invalidateDiskCacheEntry(code: string): void {
  diskSizeCache.delete(code);
}

export function createProjectRoutes(
  getConfig: () => Config,
  saveConfig: (config: Config) => void,
  io?: SocketServer
): Router {
  const router = Router();

  // NFR-9: Helper to convert raw stats to ProjectStats format
  async function getProjectStats(
    projectPath: string,
    code: string,
    config: Config
  ): Promise<ProjectStats> {
    const raw = await getProjectStatsRaw(projectPath, code, config);

    // FR-111: recordingsCount and safeCount removed (safe status is per-file)
    return {
      code: raw.code,
      path: raw.projectPath,
      priority: raw.priority,
      totalFiles: raw.totalFiles,
      chapterCount: raw.chapterCount,
      transcriptCount: raw.transcriptSync.matched,
      transcriptPercent: raw.transcriptPercent,
      // FR-168: render grain, resolved upstream in getProjectStatsRaw
      ships: raw.ships,
      shipsDeclared: raw.shipsDeclared,
      transcriptSync: {
        matched: raw.transcriptSync.matched,
        missingCount: raw.transcriptSync.missingTranscripts.length,
        orphanedCount: raw.transcriptSync.orphanedTranscripts.length,
      },
      stage: raw.stage,
      createdAt: raw.createdAt,
      lastModified: raw.lastModified,
      totalDuration: null,
      imageCount: raw.imageCount,
      thumbCount: raw.thumbCount,
      // FR-80/FR-82: Content indicators with counts
      hasInbox: raw.hasInbox,
      hasAssets: raw.hasAssets,
      hasChapters: raw.hasChapters,
      inboxCount: raw.inboxCount,
      chapterVideoCount: raw.chapterVideoCount,
      // FR-148: Has files in final/ directory
      hasFinal: raw.hasFinal,
    };
  }

  // GET /api/projects/stats - Get extended stats for all projects
  router.get('/stats', async (_req: Request, res: Response) => {
    const config = getConfig();
    const projectsDir = expandPath(config.projectsRootDirectory!);

    try {
      // Check if projects directory exists
      if (!(await fs.pathExists(projectsDir))) {
        res.json({ projects: [], error: 'Projects directory not found' });
        return;
      }

      const entries = await fs.readdir(projectsDir, { withFileTypes: true });
      // Bug fix: Filter out system folders (hidden, -trash, -safe, archived)
      const folders = entries.filter(
        (e) =>
          e.isDirectory() &&
          !e.name.startsWith('.') && // hidden folders
          !e.name.startsWith('-') && // system folders (-trash, -safe)
          e.name !== 'archived' // archive folder
      );

      const stats: ProjectStats[] = [];

      for (const folder of folders) {
        const projectPath = path.join(projectsDir, folder.name);
        const projectStats = await getProjectStats(projectPath, folder.name, config);
        stats.push(projectStats);
      }

      // NFR-87: Sort by project code only (natural order) - stars just mark interest
      stats.sort((a, b) => a.code.localeCompare(b.code));

      res.json({ projects: stats });
    } catch (error) {
      console.error('Error getting project stats:', error);
      res.status(500).json({ success: false, error: 'Failed to get project stats' });
    }
  });

  // PUT /api/projects/:code/priority - Update project priority (pin/unpin)
  router.put('/:code/priority', async (req: Request, res: Response) => {
    const codeInput = queryString(req.params.code);
    const { priority } = req.body;

    if (!['pinned', 'normal'].includes(priority)) {
      res
        .status(400)
        .json({ success: false, error: 'Invalid priority value. Use "pinned" or "normal".' });
      return;
    }

    // FR-119: Resolve short codes (e.g., "c10" -> "c10-poem-epic-3")
    const resolved = await resolveProjectCode(codeInput, getConfig().projectsRootDirectory!);
    if (!resolved) {
      res.status(404).json({ success: false, error: `Project not found: ${codeInput}` });
      return;
    }
    const { code } = resolved;

    const config = getConfig();

    // Initialize if needed
    if (!config.projectPriorities) {
      config.projectPriorities = {};
    }

    // Set or remove priority
    if (priority === 'normal') {
      delete config.projectPriorities[code];
    } else {
      config.projectPriorities[code] = priority;
    }

    // Clean up empty object
    if (Object.keys(config.projectPriorities).length === 0) {
      delete config.projectPriorities;
    }

    try {
      saveConfig(config);
    } catch (error) {
      // AUD-02: config.json could not be saved — refuse visibly
      res.status(409).json({
        success: false,
        error: error instanceof Error ? error.message : 'Config not saved',
      });
      return;
    }

    console.log(`Updated priority for ${code}: ${priority}`);
    res.json({ success: true, code, priority });
  });

  // PUT /api/projects/:code/stage - Update project stage (manual override)
  // FR-80: Updated to support new 8-stage workflow
  router.put('/:code/stage', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const { stage } = req.body;

    // FR-80: Valid stages from the new workflow model + 'auto' for reset
    // FR-149: Added shelved and remix; review kept for backward compat
    const validStages = [
      'planning',
      'recording',
      'first-edit',
      'second-edit',
      'review',
      'ready-to-publish',
      'published',
      'archived',
      'shelved',
      'remix',
      'auto',
    ];

    if (!validStages.includes(stage)) {
      res.status(400).json({
        success: false,
        error: `Invalid stage. Valid values: ${validStages.join(', ')}`,
      });
      return;
    }

    const config = getConfig();

    // Initialize if needed
    if (!config.projectStageOverrides) {
      config.projectStageOverrides = {};
    }

    // Set or remove stage override ('auto' removes the override)
    if (stage === 'auto') {
      delete config.projectStageOverrides[code];
    } else {
      config.projectStageOverrides[code] = stage;
    }

    // Clean up empty object
    if (Object.keys(config.projectStageOverrides).length === 0) {
      delete config.projectStageOverrides;
    }

    try {
      saveConfig(config);
    } catch (error) {
      // AUD-02: config.json could not be saved — refuse visibly
      res.status(409).json({
        success: false,
        error: error instanceof Error ? error.message : 'Config not saved',
      });
      return;
    }

    console.log(`Updated stage for ${code}: ${stage}`);
    res.json({ success: true, code, stage });
  });

  // FR-48: GET /api/projects/:code/transcript-sync - Get detailed transcript sync status
  router.get('/:code/transcript-sync', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const projectsDir = expandPath(getConfig().projectsRootDirectory!);
    const projectPath = path.join(projectsDir, code);

    // Verify project exists
    if (!(await fs.pathExists(projectPath))) {
      res.status(404).json({ success: false, error: `Project not found: ${code}` });
      return;
    }

    const { recordings: recordingsDir, transcripts: transcriptsDir } = getProjectPaths(projectPath);

    // FR-111: Only scan recordings/ (no more -safe folder)
    const files = await readDirSafe(recordingsDir);
    const recordingNames = files.filter((f) => isRecordingFile(f));
    const recordingFiles = recordingNames.map((f) => stripRecordingExtension(f));
    // Base name → real filename, so the client never rebuilds `<base>.mov` for an .mp4 take
    const recordingFilenames = Object.fromEntries(
      recordingNames.map((f) => [stripRecordingExtension(f), f])
    );

    // Get all .txt files (base names, exclude *-chapter.txt)
    const transcriptDirFiles = await readDirSafe(transcriptsDir);
    const transcriptFiles = transcriptDirFiles
      .filter((f) => f.endsWith('.txt') && !f.endsWith('-chapter.txt'))
      .map((f) => f.replace('.txt', ''));

    const recordingSet = new Set(recordingFiles);
    const transcriptSet = new Set(transcriptFiles);

    const matched = recordingFiles.filter((r) => transcriptSet.has(r));
    const missingTranscripts = recordingFiles.filter((r) => !transcriptSet.has(r));
    const orphanedTranscripts = transcriptFiles.filter((t) => !recordingSet.has(t));

    const response: TranscriptSyncResponse = {
      success: true,
      matched,
      missingTranscripts,
      orphanedTranscripts,
      recordingsDir,
      recordingFilenames,
    };

    res.json(response);
  });

  // GET /api/projects/:code/final - Get final video and SRT info for a project
  router.get('/:code/final', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const projectsDir = expandPath(getConfig().projectsRootDirectory!);
    const projectPath = path.join(projectsDir, code);

    // Verify project exists
    if (!(await fs.pathExists(projectPath))) {
      res.status(404).json({ success: false, error: `Project not found: ${code}` });
      return;
    }

    try {
      const result = await detectFinalMedia(projectPath, code);
      res.json(result);
    } catch (error) {
      console.error(`Error detecting final media for ${code}:`, error);
      res.status(500).json({ success: false, error: 'Failed to detect final media' });
    }
  });

  // GET /api/projects/:code/chapters - FR-34: Extract chapter timestamps from SRT
  router.get('/:code/chapters', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const projectsDir = expandPath(getConfig().projectsRootDirectory!);
    const projectPath = path.join(projectsDir, code);

    // Verify project exists
    if (!(await fs.pathExists(projectPath))) {
      res
        .status(404)
        .json({ success: false, error: `Project not found: ${code}`, chapters: [], formatted: '' });
      return;
    }

    try {
      // First, detect final media to get SRT path
      const finalMedia = await detectFinalMedia(projectPath, code);

      if (!finalMedia.srt) {
        res.json({
          success: false,
          error: 'No SRT file found for this project',
          chapters: [],
          formatted: '',
        });
        return;
      }

      // Extract chapters using the SRT
      const result = await extractChapters(projectPath, finalMedia.srt.path);
      res.json(result);
    } catch (error) {
      console.error(`Error extracting chapters for ${code}:`, error);
      res
        .status(500)
        .json({ success: false, error: 'Failed to extract chapters', chapters: [], formatted: '' });
    }
  });

  // POST /api/projects/:code/chapters/verify - FR-34 Enhancement: Verify chapter with LLM
  router.post('/:code/chapters/verify', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const verifyRequest = req.body as ChapterVerifyRequest;

    if (!verifyRequest.chapter || !verifyRequest.name) {
      res.status(400).json({
        success: false,
        error: 'Missing required fields: chapter, name',
      });
      return;
    }

    try {
      console.log(
        `LLM verification requested for ${code} chapter ${verifyRequest.chapter}: ${verifyRequest.name}`
      );
      const result = await verifyChapterWithLLM(verifyRequest);
      console.log(
        `LLM verification result: ${result.recommendation.action} (${result.recommendation.confidence}%)`
      );
      res.json(result);
    } catch (error) {
      console.error(`Error verifying chapter for ${code}:`, error);
      res.status(500).json({
        success: false,
        chapter: verifyRequest.chapter,
        name: verifyRequest.name,
        recommendation: {
          action: 'skip',
          confidence: 0,
          reasoning: 'Server error during LLM verification',
        },
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // GET /api/projects/:code/chapters/overrides - Get all chapter overrides for a project
  router.get('/:code/chapters/overrides', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const projectsDir = expandPath(getConfig().projectsRootDirectory!);
    const projectPath = path.join(projectsDir, code);
    const overridesPath = getProjectPaths(projectPath).chapterOverrides; // per set in a set project

    try {
      if (await fs.pathExists(overridesPath)) {
        const overrides = await fs.readJson(overridesPath);
        res.json({ success: true, overrides });
      } else {
        res.json({ success: true, overrides: [] });
      }
    } catch (error) {
      console.error(`Error reading overrides for ${code}:`, error);
      res.status(500).json({ success: false, error: 'Failed to read overrides', overrides: [] });
    }
  });

  // POST /api/projects/:code/chapters/override - Set a chapter override
  router.post('/:code/chapters/override', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const overrideRequest = req.body as SetChapterOverrideRequest;

    if (!overrideRequest.chapter || !overrideRequest.name || !overrideRequest.action) {
      res.status(400).json({
        success: false,
        error: 'Missing required fields: chapter, name, action',
      });
      return;
    }

    if (overrideRequest.action === 'override' && !overrideRequest.timestamp) {
      res.status(400).json({
        success: false,
        error: 'Timestamp required when action is "override"',
      });
      return;
    }

    const projectsDir = expandPath(getConfig().projectsRootDirectory!);
    const projectPath = path.join(projectsDir, code);
    const overridesPath = getProjectPaths(projectPath).chapterOverrides; // per set in a set project

    try {
      // Load existing overrides
      let overrides: ChapterOverride[] = [];
      if (await fs.pathExists(overridesPath)) {
        overrides = await fs.readJson(overridesPath);
      }

      const isThis = (o: ChapterOverride) =>
        o.chapter === overrideRequest.chapter && o.name === overrideRequest.name;

      // The new override replaces the saved one, so a reason left out would drop the saved note.
      if (
        typeof overrideRequest.reason !== 'string' &&
        overrides.some((o) => isThis(o) && o.reason)
      ) {
        res.status(400).json({
          success: false,
          error:
            "Missing input: reason. This override has a saved note: send it again, or reason: '' to clear it.",
        });
        return;
      }

      // Parse timestamp to seconds if provided
      let timestampSeconds: number | undefined;
      if (overrideRequest.timestamp) {
        const parts = overrideRequest.timestamp.split(':').map(Number);
        if (parts.length === 2) {
          timestampSeconds = parts[0] * 60 + parts[1];
        } else if (parts.length === 3) {
          timestampSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
        }
      }

      // Create new override
      const newOverride: ChapterOverride = {
        chapter: overrideRequest.chapter,
        name: overrideRequest.name,
        action: overrideRequest.action,
        timestamp: overrideRequest.timestamp,
        timestampSeconds,
        reason: overrideRequest.reason,
        createdAt: new Date().toISOString(),
      };

      // Remove existing override for this chapter/name combo
      overrides = overrides.filter((o) => !isThis(o));

      // Add new override
      overrides.push(newOverride);

      // Sort by chapter number
      overrides.sort((a, b) => a.chapter - b.chapter);

      // Save
      await fs.writeJson(overridesPath, overrides, { spaces: 2 });

      console.log(
        `Set override for ${code} chapter ${overrideRequest.chapter}: ${overrideRequest.action}`
      );
      res.json({ success: true, override: newOverride });
    } catch (error) {
      console.error(`Error setting override for ${code}:`, error);
      res.status(500).json({ success: false, error: 'Failed to set override' });
    }
  });

  // DELETE /api/projects/:code/chapters/override/:chapter/:name - Remove a chapter override
  router.delete('/:code/chapters/override/:chapter/:name', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const chapter = queryString(req.params.chapter);
    const name = queryString(req.params.name);
    const chapterNum = parseInt(chapter, 10);

    const projectsDir = expandPath(getConfig().projectsRootDirectory!);
    const projectPath = path.join(projectsDir, code);
    const overridesPath = getProjectPaths(projectPath).chapterOverrides; // per set in a set project

    try {
      if (!(await fs.pathExists(overridesPath))) {
        res.json({ success: true, message: 'No overrides file exists' });
        return;
      }

      let overrides: ChapterOverride[] = await fs.readJson(overridesPath);
      const initialLength = overrides.length;

      overrides = overrides.filter((o) => !(o.chapter === chapterNum && o.name === name));

      if (overrides.length === initialLength) {
        res.status(404).json({ success: false, error: 'Override not found' });
        return;
      }

      if (overrides.length === 0) {
        await fs.remove(overridesPath);
      } else {
        await fs.writeJson(overridesPath, overrides, { spaces: 2 });
      }

      console.log(`Removed override for ${code} chapter ${chapter}: ${name}`);
      res.json({ success: true });
    } catch (error) {
      console.error(`Error removing override for ${code}:`, error);
      res.status(500).json({ success: false, error: 'Failed to remove override' });
    }
  });

  // B062: POST /api/projects/disk/scan-all — Scan all projects and populate the disk size cache
  router.post('/disk/scan-all', async (_req: Request, res: Response) => {
    const config = getConfig();

    if (!config.projectsRootDirectory) {
      res.status(400).json({ success: false, error: 'projectsRootDirectory not configured' });
      return;
    }

    const projectsRoot = expandPath(config.projectsRootDirectory);

    try {
      if (!(await fs.pathExists(projectsRoot))) {
        res.status(400).json({ success: false, error: 'projectsRootDirectory does not exist' });
        return;
      }

      const entries = await fs.readdir(projectsRoot, { withFileTypes: true });
      const codes = entries
        .filter(
          (e) =>
            e.isDirectory() &&
            !e.name.startsWith('.') &&
            !e.name.startsWith('-') &&
            e.name !== 'archived'
        )
        .map((e) => e.name);

      await Promise.all(
        codes.map(async (code) => {
          const projectDir = path.join(projectsRoot, code);
          try {
            const result = await calculateProjectDiskSize(projectDir);
            diskSizeCache.set(code, result);
          } catch (err) {
            console.error(`[B062] scan-all: failed to calculate disk size for ${code}:`, err);
          }
        })
      );

      res.json({ success: true, results: Object.fromEntries(diskSizeCache) });
    } catch (error) {
      console.error('[B062] scan-all error:', error);
      res.status(500).json({ success: false, error: String(error) });
    }
  });

  // B062: GET /api/projects/:code/disk — Get disk size for a single project (cache-first)
  router.get('/:code/disk', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);

    const cached = diskSizeCache.get(code);
    if (cached) {
      res.json({ success: true, data: cached, fromCache: true });
      return;
    }

    const config = getConfig();

    if (!config.projectsRootDirectory) {
      res.status(400).json({ success: false, error: 'projectsRootDirectory not configured' });
      return;
    }

    const projectsRoot = expandPath(config.projectsRootDirectory);
    const projectDir = path.join(projectsRoot, code);

    try {
      const result = await calculateProjectDiskSize(projectDir);
      diskSizeCache.set(code, result);
      res.json({ success: true, data: result, fromCache: false });
    } catch (error) {
      console.error(`[B062] disk size error for ${code}:`, error);
      res.status(500).json({ success: false, error: String(error) });
    }
  });

  // Trash visibility (David, 2026-09-23: -trash/ is allowed only if it is ALWAYS visible and
  // emptiable any time). GET /api/projects/:code/trash — read -trash/ fresh on every call (no
  // disk cache), so the always-on header indicator never shows a stale count.
  // fileCount/totalBytes = every file in -trash/, subfolders included (links by their own size), which is exactly what
  // DELETE below removes (David 2026-10-05, matching FliStudio). nestedCount = the part of fileCount inside subfolders.
  router.get('/:code/trash', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    if (!code || /[/\\]/.test(code) || code.includes('..')) {
      res.status(400).json({ success: false, error: 'Invalid project code' });
      return;
    }
    const config = getConfig();
    if (!config.projectsRootDirectory) {
      res.json({ success: false, error: 'projectsRootDirectory not configured' });
      return;
    }
    const trashDir = path.join(expandPath(config.projectsRootDirectory), code, TRASH_FOLDER);
    try {
      let entries: import('fs').Dirent[] = [];
      let exists = true;
      try {
        entries = await fs.readdir(trashDir, { withFileTypes: true });
      } catch {
        exists = false;
      }
      let fileCount = 0;
      let totalBytes = 0;
      let nestedCount = 0;
      for (const e of entries) {
        const full = path.join(trashDir, e.name);
        if (e.isDirectory()) {
          const inside = await filesUnder(full, e.name);
          nestedCount += inside.length;
          fileCount += inside.length;
          totalBytes += inside.reduce((n, f) => n + f.size, 0);
        } else {
          try {
            totalBytes += (await fs.lstat(full)).size;
            fileCount++;
          } catch {
            // removed between readdir and lstat
          }
        }
      }
      res.json({ success: true, exists, fileCount, totalBytes, nestedCount });
    } catch (error) {
      res.status(500).json({ success: false, error: String(error) });
    }
  });

  // B062 Wave 2: Delete trash folder contents for a project
  router.delete('/:code/trash', async (req: Request, res: Response) => {
    try {
      const config = getConfig();
      const code = queryString(req.params.code);

      if (!config.projectsRootDirectory) {
        res.json({ success: false, error: 'projectsRootDirectory not configured' });
        return;
      }

      const projectsRoot = expandPath(config.projectsRootDirectory);
      const projectDir = path.join(projectsRoot, code);
      const trashDir = path.join(projectDir, TRASH_FOLDER);

      const result = await safeDelete(trashDir, {
        rootDir: projectsRoot,
        allowedSuffix: TRASH_FOLDER,
        description: 'project trash folder',
        includeSubfolders: true,
      });

      // Invalidate disk cache for this project so next drawer open recalculates
      diskSizeCache.delete(code);

      res.json(result);
    } catch (error) {
      res.status(500).json({ success: false, deleted: [], error: String(error) });
    }
  });

  // FR-152: DELETE /api/projects/:code — Permanently delete a project's local directory
  // Guard 1: confirmationCode must match project code exactly
  router.delete('/:code', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const { confirmationCode } = req.body as { confirmationCode?: string };

    // FR-152: Guard 0 — validate code format
    if (!code || /[/\\]/.test(code) || code.includes('..')) {
      res.status(400).json({ success: false, error: 'Invalid project code' });
      return;
    }

    // FR-152: Guard 1 — confirmation code must match exactly
    if (confirmationCode !== code) {
      res
        .status(400)
        .json({ success: false, error: 'Confirmation code does not match project code' });
      return;
    }

    const config = getConfig();

    if (!config.projectsRootDirectory) {
      res.status(400).json({ success: false, error: 'projectsRootDirectory not configured' });
      return;
    }

    const projectsRoot = expandPath(config.projectsRootDirectory);
    const projectDir = path.join(projectsRoot, code);

    // FR-152: Guard — cannot delete the currently active project (watchers point to it)
    if (config.projectDirectory) {
      const activeProjectDir = expandPath(config.projectDirectory);
      if (path.resolve(projectDir) === path.resolve(activeProjectDir)) {
        res.status(400).json({
          success: false,
          error: 'Cannot delete the currently active project — switch to a different project first',
        });
        return;
      }
    }

    // FR-152: Guard — project directory must exist
    if (!(await fs.pathExists(projectDir))) {
      res.status(404).json({ success: false, error: `Project not found: ${code}` });
      return;
    }

    try {
      // Refused while takes move in or out; marked busy so no move starts under the delete.
      await whileBusy(projectDir, () => fs.remove(projectDir));
      // FR-152: Invalidate disk cache entry after deletion
      diskSizeCache.delete(code);
      // FR-152: Notify clients that the project list has changed
      io?.emit('projects:changed');
      console.log(`[FR-152] Permanently deleted project: ${projectDir}`);
      res.json({ success: true, deleted: projectDir });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, error: error.message });
        return;
      }
      console.error(`[FR-152] Failed to delete project ${code}:`, error);
      res.status(500).json({ success: false, error: 'Failed to delete project directory' });
    }
  });

  // FR-59: POST /api/projects/:code/inbox/write - Write file to inbox subfolder
  router.post('/:code/inbox/write', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const { subfolder, filename, content } = req.body;

    // Validate subfolder
    const validSubfolders = ['raw', 'dataset', 'presentation'];
    if (!validSubfolders.includes(subfolder)) {
      res.status(400).json({
        success: false,
        error: `Invalid subfolder. Use one of: ${validSubfolders.join(', ')}`,
      });
      return;
    }

    if (!filename || typeof filename !== 'string') {
      res.status(400).json({ success: false, error: 'Filename is required' });
      return;
    }

    if (content === undefined) {
      res.status(400).json({ success: false, error: 'Content is required' });
      return;
    }

    const projectsDir = expandPath(getConfig().projectsRootDirectory!);
    const projectPath = path.join(projectsDir, code);

    // Verify project exists
    if (!(await fs.pathExists(projectPath))) {
      res.status(404).json({ success: false, error: `Project not found: ${code}` });
      return;
    }

    const paths = getProjectPaths(projectPath);

    // Get the target folder
    const subfolderPaths: Record<string, string> = {
      raw: paths.inboxRaw,
      dataset: paths.inboxDataset,
      presentation: paths.inboxPresentation,
    };
    const targetDir = subfolderPaths[subfolder];

    try {
      // Ensure directory exists
      await fs.ensureDir(targetDir);

      // Write file
      const filePath = path.join(targetDir, filename);
      await fs.writeFile(filePath, content, 'utf-8');

      console.log(`[FR-59] Wrote file to inbox: ${code}/inbox/${subfolder}/${filename}`);
      res.json({
        success: true,
        path: filePath,
        subfolder,
        filename,
      });
    } catch (error) {
      console.error(`Error writing to inbox for ${code}:`, error);
      res.status(500).json({ success: false, error: 'Failed to write file to inbox' });
    }
  });

  return router;
}
