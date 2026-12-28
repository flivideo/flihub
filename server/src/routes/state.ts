/**
 * FR-111: Per-Project State API Routes
 *
 * Provides read/write access to .flihub-state.json files.
 * State includes per-recording flags like 'safe' (hidden from active view).
 *
 * Endpoints:
 * - GET /api/projects/:code/state - Read project state
 * - POST /api/projects/:code/state - Update project state
 * - PUT /api/projects/:code/title - FR-157: Set project title ('' clears)
 * - PUT /api/projects/:code/chapters/:chapter/title - FR-157: Set chapter title ('' clears)
 * - GET/POST/DELETE /api/projects/:code/words - the project's fli.words.json ("remember for this video")
 */

import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs-extra';
import type { Server as SocketServer } from 'socket.io';
import {
  WORDS_FILE,
  WordInput,
  WordRef,
  readWordsFile,
  rememberWord,
  removeWordAt,
  wordKey,
  type ChangeWordsResult,
} from '@flivideo/core';
import { expandPath, queryString } from '../utils/pathUtils.js';
import { UNNAMED, currentCall } from '../events/seam.js';
import {
  readProjectState,
  writeProjectState,
  setProjectShips,
  resolveShips,
  mergeRecordingStates,
  setProjectDictionary,
  setProjectTitle,
  setChapterTitle,
  normaliseChapterKey,
} from '../utils/projectState.js';
import type {
  Config,
  ProjectStateResponse,
  UpdateProjectStateRequest,
  ServerToClientEvents,
  ClientToServerEvents,
} from '../../../shared/types.js';
import { answeredBusy } from '../utils/storageBusy.js';

export function createStateRoutes(
  getConfig: () => Config,
  io: SocketServer<ClientToServerEvents, ServerToClientEvents>
): Router {
  const router = Router();

  /**
   * GET /api/projects/:code/state
   * Read project state file
   *
   * Returns:
   * - { success: true, state: ProjectState }
   * - { success: false, error: string } on error
   *
   * If state file doesn't exist, returns empty state: { version: 1, recordings: {} }
   */
  router.get('/projects/:code/state', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);

    try {
      // Resolve project directory
      const config = getConfig();
      if (!config.projectsRootDirectory) {
        return res
          .status(400)
          .json({ success: false, error: 'projectsRootDirectory not configured' });
      }
      const projectsRoot = expandPath(config.projectsRootDirectory);
      const entries = await fs.readdir(projectsRoot, { withFileTypes: true });

      // Find project folder matching code
      const projectFolder = entries.find((e) => e.isDirectory() && e.name.startsWith(code));

      if (!projectFolder) {
        return res.status(404).json({
          success: false,
          error: `Project not found: ${code}`,
        });
      }

      const projectDir = path.join(projectsRoot, projectFolder.name);
      const state = await readProjectState(projectDir);

      res.json({
        success: true,
        state,
      } as ProjectStateResponse);
    } catch (error) {
      if (answeredBusy(res, error)) return;
      console.error(`[FR-111] Error reading state for ${code}:`, error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to read state',
      });
    }
  });

  /**
   * POST /api/projects/:code/state
   * Update project state file
   *
   * Request body: { recordings: Record<string, RecordingState> }
   * Merges with existing state (doesn't replace entirely)
   *
   * Returns:
   * - { success: true }
   * - { success: false, error: string } on error
   */
  router.post('/projects/:code/state', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const body = req.body as UpdateProjectStateRequest;

    console.log('[SERVER SAVE] Request:', { code, recordings: body.recordings });

    if (!body.recordings || typeof body.recordings !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid recordings object',
      });
    }

    try {
      // Resolve project directory
      const config = getConfig();
      if (!config.projectsRootDirectory) {
        return res
          .status(400)
          .json({ success: false, error: 'projectsRootDirectory not configured' });
      }
      const projectsRoot = expandPath(config.projectsRootDirectory);
      const entries = await fs.readdir(projectsRoot, { withFileTypes: true });

      // Find project folder matching code
      const projectFolder = entries.find((e) => e.isDirectory() && e.name.startsWith(code));

      if (!projectFolder) {
        console.error('[SERVER SAVE] Project not found:', code);
        return res.status(404).json({
          success: false,
          error: `Project not found: ${code}`,
        });
      }

      const projectDir = path.join(projectsRoot, projectFolder.name);
      console.log('[SERVER SAVE] Project dir:', projectDir);

      // Read existing state and merge
      const existingState = await readProjectState(projectDir);
      console.log('[SERVER SAVE] Existing state:', JSON.stringify(existingState, null, 2));

      const newState = mergeRecordingStates(existingState, body.recordings);
      console.log('[SERVER SAVE] New state:', JSON.stringify(newState, null, 2));

      // Write updated state
      await writeProjectState(projectDir, newState);
      console.log('[SERVER SAVE] ✓ Written to disk');

      // FR-123: Emit socket event so UI updates in real-time
      io.emit('recordings:changed');
      console.log('[SERVER SAVE] ✓ Socket event emitted');

      res.json({ success: true });
    } catch (error) {
      if (answeredBusy(res, error)) return;
      console.error(`[FR-111] Error writing state for ${code}:`, error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to write state',
      });
    }
  });

  /**
   * PATCH /api/projects/:code/state/dictionary
   * FR-118: Update project-specific Gling dictionary
   *
   * Request body: { words: string[] }
   *
   * Returns:
   * - { success: true, words: string[] }
   * - { success: false, error: string } on error
   */
  router.patch('/projects/:code/state/dictionary', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const { words } = req.body as { words?: string[] };

    if (!Array.isArray(words)) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid words array',
      });
    }

    try {
      // Resolve project directory
      const config = getConfig();
      if (!config.projectsRootDirectory) {
        return res
          .status(400)
          .json({ success: false, error: 'projectsRootDirectory not configured' });
      }
      const projectsRoot = expandPath(config.projectsRootDirectory);
      const entries = await fs.readdir(projectsRoot, { withFileTypes: true });

      // Find project folder matching code
      const projectFolder = entries.find((e) => e.isDirectory() && e.name.startsWith(code));

      if (!projectFolder) {
        return res.status(404).json({
          success: false,
          error: `Project not found: ${code}`,
        });
      }

      const projectDir = path.join(projectsRoot, projectFolder.name);

      // Read existing state, update dictionary, write back
      const existingState = await readProjectState(projectDir);
      const newState = setProjectDictionary(existingState, words);
      await writeProjectState(projectDir, newState);

      // FR-125: Emit socket event for dictionary changes
      io.emit('recordings:changed');

      res.json({
        success: true,
        words: newState.glingDictionary || [],
      });
    } catch (error) {
      if (answeredBusy(res, error)) return;
      console.error(`[FR-118] Error updating dictionary for ${code}:`, error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update dictionary',
      });
    }
  });

  /**
   * Resolve a project code to its directory, or null.
   */
  async function resolveProjectDir(code: string): Promise<string | null> {
    const config = getConfig();
    if (!config.projectsRootDirectory) return null;
    const projectsRoot = expandPath(config.projectsRootDirectory);
    const entries = await fs.readdir(projectsRoot, { withFileTypes: true });
    const projectFolder = entries.find((e) => e.isDirectory() && e.name.startsWith(code));
    return projectFolder ? path.join(projectsRoot, projectFolder.name) : null;
  }

  /**
   * The project's word list, `<project>/fli.words.json` (fli-core v0.14.0; David 2026-10-04: FliHub reads and writes
   * project-level words only, never brand or global). Writes go through fli-core's one locked write path, the same
   * code FliStudio's words.add uses, so it works with FliStudio down.
   *
   * GET    /api/projects/:code/words                → { success, file, words, issue }
   * POST   /api/projects/:code/words { entry }      → { success, file, words }  (entry: fli-core WordInput)
   * DELETE /api/projects/:code/words { entry }      → { success, file, words }  (entry: fli-core WordRef)
   *
   * Who: the x-fli-principal header when it names a principal, else agent:anonymous (the screen
   * sends human:ui).
   */
  router.get('/projects/:code/words', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    try {
      const projectDir = await resolveProjectDir(code);
      if (!projectDir) {
        return res.status(404).json({ success: false, error: `Project not found: ${code}` });
      }
      const file = path.join(projectDir, WORDS_FILE);
      const read = await readWordsFile(file);
      res.json({
        success: true,
        file,
        words: read?.kind === 'valid' ? read.value : null,
        issue: read?.kind === 'invalid' ? `${read.reason}: ${read.message}` : null,
      });
    } catch (error) {
      if (answeredBusy(res, error)) return;
      res.status(500).json({ success: false, error: errorText(error) });
    }
  });

  router.post('/projects/:code/words', async (req: Request, res: Response) => {
    const entry = WordInput.safeParse((req.body as { entry?: unknown })?.entry);
    if (!entry.success) {
      return res.status(400).json({ success: false, error: 'Missing or invalid entry' });
    }
    await changeWords(req, res, async (projectDir) => {
      const lost = await mishearingsLost(projectDir, entry.data);
      if (lost) return lost;
      return rememberWord(
        'project',
        { projectDir },
        entry.data,
        currentCall()?.principal ?? UNNAMED
      );
    });
  });

  router.delete('/projects/:code/words', async (req: Request, res: Response) => {
    const entry = WordRef.safeParse((req.body as { entry?: unknown })?.entry);
    if (!entry.success) {
      return res.status(400).json({ success: false, error: 'Missing or invalid entry' });
    }
    await changeWords(req, res, (projectDir) =>
      removeWordAt(path.join(projectDir, WORDS_FILE), entry.data)
    );
  });

  /**
   * Without `merge`, a name entry replaces the saved one, so leaving out `heardAs` would drop the saved mishearings.
   * Returns the refusal for that case, or null when nothing would be lost.
   */
  async function mishearingsLost(
    projectDir: string,
    entry: WordInput
  ): Promise<ChangeWordsResult | null> {
    if (entry.kind !== 'name' || entry.heardAs !== undefined || entry.merge) return null;
    const file = path.join(projectDir, WORDS_FILE);
    const read = await readWordsFile(file);
    if (read?.kind !== 'valid') return null;
    const key = wordKey(entry.term);
    if (!read.value.names.some((n) => wordKey(n.term) === key && n.heardAs?.length)) return null;
    return {
      kind: 'refused',
      reason: 'invalid-input',
      path: file,
      message:
        'Missing input: heardAs. This word has saved mishearings: send merge: true to keep them, or heardAs: [] to clear them.',
    };
  }

  async function changeWords(
    req: Request,
    res: Response,
    write: (projectDir: string) => Promise<ChangeWordsResult>
  ) {
    const code = queryString(req.params.code);
    try {
      const projectDir = await resolveProjectDir(code);
      if (!projectDir) {
        return res.status(404).json({ success: false, error: `Project not found: ${code}` });
      }
      const out = await write(projectDir);
      if (out.kind === 'refused') {
        const status = {
          'invalid-input': 400,
          'not-found': 404,
          busy: 409,
          'unusable-file': 409,
          'io-error': 500,
        };
        return res
          .status(status[out.reason])
          .json({ success: false, reason: out.reason, error: out.message });
      }
      io.emit('recordings:changed');
      res.json({ success: true, file: out.path, words: out.words });
    } catch (error) {
      if (answeredBusy(res, error)) return;
      res.status(500).json({ success: false, error: errorText(error) });
    }
  }

  /**
   * PUT /api/projects/:code/title
   * FR-157: Set the project-level YouTube title. Body: { title: string } ('' clears)
   */
  router.put('/projects/:code/title', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const { title } = req.body as { title?: unknown };
    if (typeof title !== 'string') {
      return res.status(400).json({ success: false, error: 'Missing or invalid title (string)' });
    }
    try {
      const projectDir = await resolveProjectDir(code);
      if (!projectDir) {
        return res.status(404).json({ success: false, error: `Project not found: ${code}` });
      }
      const state = setProjectTitle(await readProjectState(projectDir), title);
      await writeProjectState(projectDir, state);
      io.emit('projects:changed');
      res.json({ success: true, title: state.title ?? null });
    } catch (error) {
      if (answeredBusy(res, error)) return;
      console.error(`[FR-157] Error setting title for ${code}:`, error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set title',
      });
    }
  });

  /**
   * PUT /api/projects/:code/ships
   * FR-168: set the render grain. Body: { ships: 'per-project' | 'per-chapter' }
   * Required as well as the create-time selector, because BOTH known per-chapter projects
   * already existed before the field did and can never pass through the create form.
   */
  router.put('/projects/:code/ships', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const { ships } = req.body as { ships?: unknown };
    if (ships !== 'per-project' && ships !== 'per-chapter') {
      return res
        .status(400)
        .json({ success: false, error: "ships must be 'per-project' or 'per-chapter'" });
    }
    try {
      const projectDir = await resolveProjectDir(code);
      if (!projectDir) {
        return res.status(404).json({ success: false, error: `Project not found: ${code}` });
      }
      const state = setProjectShips(await readProjectState(projectDir), ships);
      await writeProjectState(projectDir, state);
      io.emit('projects:changed');
      io.emit('recordings:changed');
      const { ships: resolved, declared } = resolveShips(state);
      res.json({ success: true, ships: resolved, shipsDeclared: declared });
    } catch (error) {
      if (answeredBusy(res, error)) return;
      console.error(`[FR-168] Error setting ships for ${code}:`, error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set ships',
      });
    }
  });

  /**
   * PUT /api/projects/:code/chapters/:chapter/title
   * FR-157: Set a chapter's YouTube title. Body: { title: string } ('' clears)
   */
  router.put('/projects/:code/chapters/:chapter/title', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    const chapterKey = normaliseChapterKey(queryString(req.params.chapter));
    const { title } = req.body as { title?: unknown };
    if (!chapterKey) {
      return res.status(400).json({ success: false, error: 'Invalid chapter (1-99)' });
    }
    if (typeof title !== 'string') {
      return res.status(400).json({ success: false, error: 'Missing or invalid title (string)' });
    }
    try {
      const projectDir = await resolveProjectDir(code);
      if (!projectDir) {
        return res.status(404).json({ success: false, error: `Project not found: ${code}` });
      }
      const state = setChapterTitle(await readProjectState(projectDir), chapterKey, title);
      await writeProjectState(projectDir, state);
      io.emit('recordings:changed');
      res.json({
        success: true,
        chapter: chapterKey,
        title: state.chapters?.[chapterKey]?.title ?? null,
      });
    } catch (error) {
      if (answeredBusy(res, error)) return;
      console.error(`[FR-157] Error setting chapter title for ${code}/${chapterKey}:`, error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set chapter title',
      });
    }
  });

  return router;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
