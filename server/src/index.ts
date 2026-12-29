import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import { env } from './config/env.js';
import { createBusyTracker, transcriptionBusy } from './door/busy.js';
import { createDoorRouter } from './door/router.js';
import { publishControl, withdrawControl } from './door/control.js';
import { gitSha } from './door/describe.js';
import { log } from './config/logger.js';
import { createWatcher } from './watcher.js';
import { checkTakeAspect, enqueueAspectCheck } from './utils/aspectCheck.js';
import { checkTakeSoundHoles, enqueueSoundCheck } from './utils/soundHoles.js';
import { BUSY_MESSAGE, isBusy } from './utils/storageBusy.js';
import { isLoopbackOrigin, listenLoopback } from './utils/loopback.js';
import { announce, installFlushOnExit } from '@flivideo/core';
import { createFlihubEvents, installFrontDoor } from './events/seam.js';
import { flushOnRestart } from './events/flushOnRestart.js';
import { expandPath } from './utils/pathUtils.js';
import { createRoutes } from './routes/index.js';
import { createAssetRoutes } from './routes/assets.js';
import { createThumbRoutes } from './routes/thumbs.js';
import { createSystemRoutes } from './routes/system.js';
import { createTranscriptionRoutes } from './routes/transcriptions.js';
import { createProjectRoutes } from './routes/projects.js';
import { createQueryRoutes } from './routes/query/index.js';
import { createChapterRoutes } from './routes/chapters.js';
import { createVideoRoutes } from './routes/video.js';
import { createEditRoutes } from './routes/edit.js';
import { createManageRoutes } from './routes/manage.js';
import { createSegmentRoutes } from './routes/segments.js';
import { createTakeMoveRoutes } from './routes/takeMove.js';
import { markStoppedMoves } from './utils/takeMove.js';
import { createPoemWuiRoutes } from './routes/poem-wui.js';
import { createStateRoutes } from './routes/state.js';
import { createDeveloperRoutes } from './routes/developer.js';
import { createHoldRoutes } from './routes/hold.js'; // B064: archive-offload hold routes
import { createStorageRoutes } from './routes/storage.js'; // storage-panel WU1: per-project Hold + Archive verbs
import { createMicCheckRoutes } from './routes/miccheck.js'; // MicCheck: live monitoring session API
import { createBrandsRouter } from './routes/brands.js'; // Brand dropdown: list + switch
import { createBrollRegisterRouter } from './routes/brollRegister.js'; // FR-177: B-roll button → broll.register
import { createContextRouter } from './routes/context.js'; // W3 open contract: door 3
import { createSetRoutes } from './routes/sets.js'; // Recording sets: strip, All sets, active set, New set
import { createContextController } from './utils/openContext.js'; // W3 open contract: doors 2 + 3
import { migrateSafeFolder, needsMigration } from './utils/safeMigration.js';
import { loadConfig, saveConfig } from './config/configManager.js';
import { WatcherManager } from './WatcherManager.js';
import { errorHandler } from './middleware/errorHandler.js';
import type {
  ServerToClientEvents,
  ClientToServerEvents,
  FileInfo,
  Config,
} from '../../shared/types.js';
import type { FSWatcher } from 'chokidar';

// Load environment variables
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const PORT = env.PORT;
// Where this server keeps its own files. Another folder is for a test run that must touch none of them.
const STATE_DIR = process.env.FLIHUB_STATE_DIR || path.join(__dirname, '..');
const CONFIG_FILE = path.join(STATE_DIR, 'config.json');
// W3: remembers which launch (FLIVIDEO_LAUNCH_ID) already set the context, so restarts keep later picks
const LAUNCH_STAMP_FILE = path.join(STATE_DIR, '.launch-context.json');

// Attempt to kill any process using our port (handles orphaned processes after crash)
function cleanupPort(port: number | string): void {
  try {
    // Find process IDs using the port
    const result = execSync(`lsof -ti:${port} 2>/dev/null || true`, { encoding: 'utf-8' });
    const pids = result.trim().split('\n').filter(Boolean);

    if (pids.length > 0) {
      console.log(`Found existing processes on port ${port}: ${pids.join(', ')}`);
      // Kill them
      for (const pid of pids) {
        try {
          execSync(`kill -9 ${pid} 2>/dev/null || true`);
          console.log(`Killed process ${pid}`);
        } catch {
          // Process may have already exited
        }
      }
      // Brief pause to let port release
      execSync('sleep 0.5');
    }
  } catch {
    // lsof might not be available on all systems, continue anyway
  }
}

// Clean up port before starting (a test run on its own port kills nothing)
if (!process.env.FLIHUB_STATE_DIR) cleanupPort(PORT);

const app = express();
const httpServer = createServer(app);

// Loopback only: CORS allows loopback pages (any port), everything else is refused
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: (origin, cb) => cb(null, isLoopbackOrigin(origin)),
    methods: ['GET', 'POST'],
  },
  allowRequest: (req, cb) => cb(null, isLoopbackOrigin(req.headers.origin)),
});

// Middleware: every call is recorded first, then the loopback fence, CORS and the body (events/seam.ts)
const events = createFlihubEvents();
installFlushOnExit(); // a restart or Ctrl-C sends the reads still held for roll-up
installFrontDoor(app, events);
// What a restart would break, for system.status (FliStudio's auto-update waits while it is not empty)
const busyCalls = createBusyTracker();
app.use(busyCalls.middleware);
// Routes that move or remove files in the open project are refused while it is being copied to the T7,
// before they touch anything. Switching project and everything else still works.
app.use(
  ['/api/rename', '/api/trash', '/api/recordings', '/api/manage', '/api/segments', '/api/broll'],
  (req, res, next) => {
    const projectDir = currentConfig.projectDirectory;
    if (req.method === 'GET' || !projectDir || !isBusy(expandPath(projectDir))) return next();
    res.status(409).json({ success: false, error: BUSY_MESSAGE });
  }
);

// In-memory store for pending files
const pendingFiles: Map<string, FileInfo> = new Map();

// Load config — delegates to configManager with the resolved CONFIG_FILE path
// NFR-6: Includes migration from targetDirectory to projectDirectory
// FR-89 Part 5: Stores projectsRootDirectory + activeProject (derives projectDirectory)
function loadConfigFromFile(): Config {
  return loadConfig(CONFIG_FILE);
}

// Save config — delegates to configManager with the resolved CONFIG_FILE path
// FR-89 Part 5: Saves projectsRootDirectory + activeProject (not projectDirectory)
// AUD-02: a refused save throws (with the reason naming the file), so no caller can report success.
function saveConfigToFile(config: Config): void {
  const result = saveConfig(CONFIG_FILE, config);
  if (!result.saved) throw new Error(result.reason);
}

// Current configuration
const currentConfig: Config = loadConfigFromFile();

// Current ecamm watcher instance (separate from WatcherManager as it has special handling)
let watcher: FSWatcher | null = null;

// NFR-6: Centralized watcher management for real-time updates
const watcherManager = new WatcherManager(io);

// Function to handle new file detection
function onNewFile(file: FileInfo) {
  console.log('New file detected:', file.filename);
  pendingFiles.set(file.path, file);
  io.emit('file:new', file);
  queueAspectCheck(file);
  queueSoundCheck(file);
}

// Sound holes (D01 editing pass, item 5): decode the landed take's audio and flag stretches where it
// drops to digital zero mid-speech, so David knows before editing. Background, one at a time; the
// result rides on the pending file + 'file:sound-holes', and on promotion into the state file.
function queueSoundCheck(file: FileInfo) {
  enqueueSoundCheck(async () => {
    if (!pendingFiles.has(file.path)) return; // promoted or discarded first — the listing backfills it
    const soundHoles = await checkTakeSoundHoles(file.path);
    const pending = pendingFiles.get(file.path);
    if (!pending) return;
    pendingFiles.set(file.path, { ...pending, soundHoles });
    io.emit('file:sound-holes', { path: file.path, soundHoles });
    if (soundHoles.status !== 'ok')
      console.warn(`[sound-holes] ${file.filename}: ${soundHoles.message}`);
  }).catch((err) => console.error('[sound-holes] check failed:', err));
}

// Aspect check (David, 2026-09-23): after a take lands, compare it with the ACTIVE project's
// declared aspect (fli.studio.json) — the project it is about to be promoted into. Runs in the
// background, one probe at a time, so the take appears in Incoming without waiting for ffmpeg.
// Never blocks, renames or moves anything; the result rides on the pending file + 'file:aspect'.
function queueAspectCheck(file: FileInfo) {
  enqueueAspectCheck(async () => {
    if (!pendingFiles.has(file.path)) return; // promoted or discarded before its turn
    const projectDir = currentConfig.projectDirectory
      ? expandPath(currentConfig.projectDirectory)
      : '';
    const aspectCheck = await checkTakeAspect(file.path, projectDir, file.duration);
    const pending = pendingFiles.get(file.path);
    if (!pending) return;
    pendingFiles.set(file.path, { ...pending, aspectCheck });
    io.emit('file:aspect', { path: file.path, aspectCheck });
    if (aspectCheck.status === 'mismatch') {
      console.warn(`[aspect] ${file.filename}: ${aspectCheck.message}`);
    }
  }).catch((err) => console.error('[aspect] check failed:', err));
}

// FR-4: Function to handle file deletion from disk
function onFileDeleted(filePath: string) {
  if (pendingFiles.has(filePath)) {
    pendingFiles.delete(filePath);
    io.emit('file:deleted', { path: filePath });
    console.log('File removed from pending (deleted from disk):', filePath);
  }
}

// Function to start/restart the watcher
function startWatcher(watchDir: string): void {
  // Close existing watcher if any
  if (watcher) {
    console.log('Stopping previous watcher...');
    watcher.close();
  }

  // Clear pending files when watch directory changes
  pendingFiles.clear();

  // Create new watcher with delete callback
  watcher = createWatcher(watchDir, onNewFile, onFileDeleted);
  console.log(`Watcher started for: ${watchDir}`);
}

// Function to update config and restart watchers if needed
// NFR-6: Uses WatcherManager for centralized watcher management
// FR-89 Part 5: Handles projectsRootDirectory + activeProject
function updateConfig(newConfig: Partial<Config>): Config {
  const oldConfig = { ...currentConfig };
  const watchDirChanged =
    newConfig.watchDirectory && newConfig.watchDirectory !== currentConfig.watchDirectory;

  if (newConfig.watchDirectory) currentConfig.watchDirectory = newConfig.watchDirectory;
  if (newConfig.imageSourceDirectory)
    currentConfig.imageSourceDirectory = newConfig.imageSourceDirectory;

  // FR-89 Part 5: Handle split project directory fields
  if (newConfig.projectsRootDirectory !== undefined) {
    currentConfig.projectsRootDirectory = newConfig.projectsRootDirectory;
  }
  if (newConfig.activeProject !== undefined) {
    currentConfig.activeProject = newConfig.activeProject;
  }

  // FR-89 Part 5: Derive projectDirectory from root + active (for backward compatibility)
  if (currentConfig.projectsRootDirectory && currentConfig.activeProject) {
    currentConfig.projectDirectory = path.join(
      currentConfig.projectsRootDirectory,
      currentConfig.activeProject
    );
  } else if (currentConfig.projectsRootDirectory) {
    currentConfig.projectDirectory = currentConfig.projectsRootDirectory;
  }

  // FR-108: Handle Gling dictionary
  if (newConfig.glingDictionary !== undefined)
    currentConfig.glingDictionary = newConfig.glingDictionary;

  // FR-116: Handle common names
  if (newConfig.commonNames !== undefined) currentConfig.commonNames = newConfig.commonNames;

  // B039: Handle machine role field
  if (newConfig.machineRole !== undefined) currentConfig.machineRole = newConfig.machineRole;

  // FR-163: merge per-root project-code high-water marks (callers guarantee never-decrease)
  if (newConfig.projectCodeHighWater !== undefined) {
    currentConfig.projectCodeHighWater = {
      ...currentConfig.projectCodeHighWater,
      ...newConfig.projectCodeHighWater,
    };
  }

  // storage-panel: Handle T7 holding + published paths
  if (newConfig.holdingPath !== undefined) currentConfig.holdingPath = newConfig.holdingPath;
  if (newConfig.publishedPath !== undefined) currentConfig.publishedPath = newConfig.publishedPath;

  // Persist config to file. AUD-02: a refused save still lets the change apply for this session
  // (watchers included), then throws so the caller reports "not saved" instead of success.
  let notSaved: string | null = null;
  try {
    saveConfigToFile(currentConfig);
  } catch (error) {
    notSaved = error instanceof Error ? error.message : String(error);
  }

  // Restart ecamm watcher if watch directory changed
  if (watchDirChanged) {
    startWatcher(currentConfig.watchDirectory);
  }

  // NFR-6: Let WatcherManager handle config-dependent watchers
  watcherManager.updateFromConfig(oldConfig, currentConfig);

  if (notSaved) throw new Error(`Applied for this session only, not saved: ${notSaved}`);
  return currentConfig;
}

// FR-30: Setup transcription routes (must be before main routes to get queueTranscription)
// FR-130: Also get queue getters for rename conflict detection
const {
  router: transcriptionRoutes,
  queueTranscription,
  killActiveProcess,
  getActiveJob,
  getQueue,
} = createTranscriptionRoutes(
  () => currentConfig,
  io,
  undefined,
  {},
  {
    // 2026-10-12: renames + pass-2 watches survive a restart, so a late pass 2 still finds its take
    stateFile: path.join(STATE_DIR, '.transcript-follow.json'),
    pass2PollMs: 20_000,
  }
);
app.use('/api/transcriptions', transcriptionRoutes);

// Setup routes with config update callback and transcription queue function
// FR-130: Also pass queue getters for rename conflict detection
// Socket.IO for real-time state updates (park/unpark)
const routes = createRoutes(
  pendingFiles,
  currentConfig,
  updateConfig,
  queueTranscription,
  getActiveJob,
  getQueue,
  io
);
app.use('/api', routes);

// FR-17: Setup asset routes for image management
const assetRoutes = createAssetRoutes(() => currentConfig);
app.use('/api/assets', assetRoutes);

// FR-27: Setup thumbnail routes for YouTube thumbnail management
const thumbRoutes = createThumbRoutes(() => currentConfig);
app.use('/api/thumbs', thumbRoutes);

// FR-29: Setup system routes for folder operations
// FR-90: Pass watcherManager to system routes
const systemRoutes = createSystemRoutes(() => currentConfig, watcherManager);
app.use('/api/system', systemRoutes);

// FR-32: Setup project routes for stats and priority management
const projectRoutes = createProjectRoutes(
  () => currentConfig,
  (config: Config) => {
    Object.assign(currentConfig, config);
    saveConfigToFile(currentConfig);
  }
);
app.use('/api/projects', projectRoutes);

// NFR-8: Setup query routes for external data access (LLM context, tools)
const queryRoutes = createQueryRoutes(() => currentConfig);
app.use('/api/query', queryRoutes);

// FR-58: Chapter recording routes (creation 410 Gone — roadmap §1.2e; legacy status/config remain)
const chapterRoutes = createChapterRoutes(() => currentConfig);
app.use('/api/chapters', chapterRoutes);

// FR-70: Setup video streaming routes
const videoRoutes = createVideoRoutes(() => currentConfig);
app.use('/api/video', videoRoutes);

// FR-102: Setup edit prep routes
const editRoutes = createEditRoutes(() => currentConfig);
app.use('/api/edit', editRoutes);

// FR-131: Setup manage panel routes (bulk operations + Phase 2 regen)
const manageRoutes = createManageRoutes(
  () => currentConfig,
  io,
  queueTranscription,
  getActiveJob,
  getQueue
);
app.use('/api/manage', manageRoutes);

// CT-0107: segment editing (replace / insert / reorder / delete-and-close-up), guarded and journalled
app.use(
  '/api/segments',
  createSegmentRoutes(() => currentConfig, io, queueTranscription, getActiveJob, getQueue)
);

// Move takes to another project, with undo (utils/takeMove.ts); a move a kill cut short is marked for Undo
app.use('/api/takes', createTakeMoveRoutes(() => currentConfig, io, getActiveJob, getQueue));
void markStoppedMoves().catch((err) => console.error('[take-move] could not check for stopped moves:', err));

// FR-144: Setup POEM WUI routes
const poemWuiRoutes = createPoemWuiRoutes(() => currentConfig);
app.use('/api/poem-wui', poemWuiRoutes);

// FR-111: Setup project state routes (FR-123: pass io for socket events)
const stateRoutes = createStateRoutes(() => currentConfig, io);
app.use('/api', stateRoutes);

// FR-127: Setup developer tools routes
const developerRoutes = createDeveloperRoutes(currentConfig);
app.use('/api/developer', developerRoutes);

// B064: Setup hold/offload routes — archive projects to/from T7 SSD
const holdRoutes = createHoldRoutes(() => currentConfig);
app.use('/api/projects', holdRoutes);

// storage-panel WU1: Setup storage routes — per-project Hold + Archive verbs
const storageRoutes = createStorageRoutes(() => currentConfig);
app.use('/api/projects', storageRoutes);

// MicCheck: write side of the microphone-monitoring API.
// Reads live under /api/query/miccheck/* (the namespace the flihub skill reaches).
const micCheckRoutes = createMicCheckRoutes(() => currentConfig, io);
app.use('/api/miccheck', micCheckRoutes);

// Brand switching — reads ~/.config/appydave/brands.json + on-disk v-* roots
app.use(
  '/api/sets',
  createSetRoutes(
    () => currentConfig,
    io,
    (dir) => watcherManager.restartSetWatchers(dir)
  )
);
app.use(
  '/api/brands',
  createBrandsRouter(() => currentConfig, updateConfig, io)
);
app.use(
  '/api/broll-register',
  createBrollRegisterRouter(pendingFiles, () => currentConfig)
); // FR-177

// W3 open contract — launch args (door 2) and POST /api/context (door 3) share one applyContext
const contextController = createContextController({
  getConfig: () => currentConfig,
  updateConfig,
  emit: (event, data) => {
    if (event === 'context:changed') {
      if (data) io.emit('context:changed', data);
    } else {
      io.emit(event);
    }
  },
  launchStampPath: LAUNCH_STAMP_FILE,
});
app.use('/api/context', createContextRouter(contextController));
// C4-07/08: the shared door, slice 1 — describe/1 and status, read-only (shows FliHub on FliStudio's map and in `fli apps`)
app.use(
  '/api',
  createDoorRouter({
    events,
    identity: { gitSha: gitSha(), startedAt: new Date().toISOString(), port: PORT },
    context: async () => {
      const state = await contextController.getState();
      return state.context ? { brand: state.context.brand, project: state.context.project } : null;
    },
    busy: () => [...busyCalls.now(), ...transcriptionBusy(getActiveJob(), getQueue().length)],
  })
);

// NFR-6: Global error handler (must be after routes)
app.use(errorHandler);

// Socket.io connection handling
io.on('connection', (socket) => {
  log.info('Client connected', { socketId: socket.id });

  // Send current pending files to newly connected client
  pendingFiles.forEach((file) => {
    socket.emit('file:new', file);
  });

  socket.on('disconnect', () => {
    log.info('Client disconnected', { socketId: socket.id });
  });
});

// Export for use in routes
export { io, pendingFiles };

// W3 door 2: --brand/--project/--video or FLIVIDEO_* env. Never an error: a refusal or a missing
// argument leaves the config as it was and the app on its picker (GET /api/context says why).
try {
  await contextController.applyLaunch(process.argv.slice(2), process.env);
} catch (err) {
  console.error('[context] launch context failed; starting on the picker:', err);
}

// FR-111: Run safe folder migration on startup (async, non-blocking)
(async () => {
  if (currentConfig.projectDirectory) {
    try {
      if (await needsMigration(currentConfig.projectDirectory)) {
        console.log('[FR-111] Starting safe folder migration...');
        const result = await migrateSafeFolder(currentConfig.projectDirectory);
        console.log(`[FR-111] Migration complete: ${result.migrated} files`);
        if (result.errors.length > 0) {
          console.warn('[FR-111] Migration warnings:', result.errors);
        }
      }
    } catch (err) {
      console.error('[FR-111] Migration error (non-fatal):', err);
    }
  }
})();

// Start initial watchers
startWatcher(currentConfig.watchDirectory);
// NFR-6: Initialize all watchers via WatcherManager
watcherManager.initAll(currentConfig);

// Start server
listenLoopback(httpServer, PORT, () => {
  log.info('FliHub server started', {
    port: PORT,
    host: '127.0.0.1 + ::1',
    nodeEnv: env.NODE_ENV,
    watchDirectory: currentConfig.watchDirectory,
    projectDirectory: currentConfig.projectDirectory,
  });
  // control.json: where the door is and this run's token, for a caller that must claim to be a person
  void publishControl(Number(PORT), events.token);
  // Tool Trail learns where the manifest is; fire and forget, repeated while FliHub lives
  void announce({ id: 'flihub', name: 'FliHub' }, `http://127.0.0.1:${PORT}/api/openrpc.json`);
});

/** The last things before exit: the held events, and a control file that would point at nothing. */
const leave = () =>
  Promise.allSettled([events.flush(), withdrawControl()]).finally(() => process.exit(0));

// Graceful shutdown handler
function gracefulShutdown(signal: string) {
  console.log(`\n${signal} received. Shutting down...`);

  // Kill any active Whisper transcription process
  killActiveProcess();

  if (watcher) watcher.close();
  // NFR-6: Close all watchers via WatcherManager
  watcherManager.closeAll();
  console.log('All watchers closed');

  // Close all socket connections
  io.close();

  httpServer.close(() => {
    console.log('Server closed');
    void leave();
  });

  // Force exit after 3 seconds if something hangs
  setTimeout(() => {
    console.log('Force exit');
    void leave();
  }, 3000);
}

// Handle both SIGINT (Ctrl+C) and SIGTERM (nodemon restart)
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
// SIGUSR2 is nodemon's restart signal
flushOnRestart(events);

// Global error handlers to catch crashes and log them
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION:', err);
  console.error('Stack:', err.stack);
  // Don't exit - let nodemon handle restart
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('UNHANDLED REJECTION at:', promise);
  console.error('Reason:', reason);
});
