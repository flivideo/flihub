import path from 'path';
import fs from 'fs-extra';
import { migrateTargetToProject } from '../../../shared/paths.js';
import type { Config, DiskThresholds } from '../../../shared/types.js';

// B062: Default pain thresholds for disk space observability
export const DEFAULT_DISK_THRESHOLDS: DiskThresholds = {
  stagePenaltyMultiplier: 0.5,
  columns: {
    trash:   { faint: '0',      amber: '300MB',  red: '1GB'   },
    rec:     { faint: '2GB',    amber: '5GB',    red: '10GB'  },
    other:   { faint: '500MB',  amber: '1GB',    red: null    },
    total:   { faint: '3GB',    amber: '8GB',    red: '15GB'  },
  }
};

// Recording containers FliHub accepts: Ecamm writes .mov, Cap's automation export writes .mp4 (cap-autoexport, 19 Nov).
export const DEFAULT_FILE_EXTENSIONS = ['.mov', '.mp4'];

// Convert on read: a saved list that lacks .mp4 (older configs hold ['.mov'] only) gains it. Nothing is written here;
// the value only reaches disk through FliHub's own saveConfig path. Other entries and their order are kept.
export function withMp4(list: unknown): string[] {
  const kept = Array.isArray(list) ? list.filter((e): e is string => typeof e === 'string') : [];
  if (kept.length === 0) return [...DEFAULT_FILE_EXTENSIONS];
  return kept.some((e) => e.toLowerCase() === '.mp4') ? kept : [...kept, '.mp4'];
}

// Default configuration values
// NFR-6: Includes migration from targetDirectory to projectDirectory
// FR-89 Part 5: Stores projectsRootDirectory + activeProject (derives projectDirectory)
export function getDefaultConfig(): Config {
  return {
    watchDirectory: process.env.WATCH_DIR || '~/Movies/Ecamm Live/',
    projectDirectory: '/tmp/project/', // Derived from root + active
    projectsRootDirectory: '~/dev/video-projects/v-appydave',
    activeProject: '',
    fileExtensions: [...DEFAULT_FILE_EXTENSIONS],
    availableTags: ['CTA', 'SKOOL'], // NFR-2: Global tags (always visible)
    commonNames: [
      // NFR-3: Default common names with rules
      { name: 'intro', autoSequence: true },
      { name: 'demo' },
      { name: 'summary' },
      { name: 'outro', suggestTags: ['ENDCARD'] }, // suggestTags appear only for this name
    ],
    imageSourceDirectory: process.env.IMAGE_SOURCE_DIR || '~/Downloads', // FR-17
  };
}

/**
 * AUD-02 (codebase audit, 6 Dec 2026). Three rules for config.json:
 *  1. A config.json that exists but can't be read or parsed (or isn't a JSON object) is NEVER
 *     replaced by defaults on disk. FliHub runs on defaults in memory, and every save is refused
 *     with a reason that names the file, until the file is fixed and FliHub restarted.
 *  2. A save keeps every field on disk it does not manage (unknown fields, diskThresholds,
 *     fileExtensions, chapterRecordings, whisper*, …). It used to rewrite the file from a fixed list.
 *  3. A save is atomic (temp file + rename in the same folder) and keeps the file's mode.
 *
 * App-local for now: these must be synchronous (start-up load, sync route handlers). fli-core
 * v0.57.0 exports atomicWriteSync (which also writes through a symlink); moving onto it is a
 * separate change.
 */

/** Paths whose config.json was present but unreadable at load, with why. */
const brokenConfigs = new Map<string, string>();

/** Why `configPath` can't be saved, or null when it can. */
export function configProblem(configPath: string): string | null {
  return brokenConfigs.get(path.resolve(configPath)) ?? null;
}

export type ConfigSaveResult = { saved: true } | { saved: false; reason: string };

/** Fields saveConfig manages: these are written (or removed) from the in-memory config. */
const MANAGED_KEYS = [
  'watchDirectory',
  'projectsRootDirectory',
  'activeProject',
  'availableTags',
  'commonNames',
  'imageSourceDirectory',
  'glingDictionary',
  'projectPriorities',
  'projectStages',
  'projectStageOverrides',
  'projectCodeHighWater',
  'poemWuiUrl',
  'brandConfigPath',
  'machineRole',
  'holdingPath',
  'publishedPath',
] as const;

/** Never written: derived at load (projectDirectory) or replaced by a migration. */
const DERIVED_KEYS = ['projectDirectory', 'targetDirectory'];

/** Read config.json as a plain object. Throws a message that names the file. */
function readConfigObject(configPath: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    throw new Error(`FliHub's config file ${configPath} can't be read (${why})`);
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`FliHub's config file ${configPath} is not a JSON object`);
  }
  return parsed as Record<string, unknown>;
}

/** Write `data` as JSON atomically, keeping the existing file's mode. */
function writeConfigAtomic(configPath: string, data: Record<string, unknown>): void {
  let mode: number | undefined;
  try {
    mode = fs.statSync(configPath).mode & 0o7777;
  } catch {
    mode = undefined; // new file: default mode
  }
  const tmp = path.join(
    path.dirname(configPath),
    `.${path.basename(configPath)}.${process.pid}.${Date.now()}.tmp`
  );
  try {
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', mode !== undefined ? { mode } : {});
    if (mode !== undefined) fs.chmodSync(tmp, mode); // writeFile's mode is masked by umask
    fs.renameSync(tmp, configPath);
  } catch (error) {
    try {
      fs.removeSync(tmp);
    } catch {
      /* nothing to clean */
    }
    throw error;
  }
}

// Load config from file, falling back to env vars, then defaults
// NFR-6: Includes migration from targetDirectory to projectDirectory
// FR-89 Part 5: Stores projectsRootDirectory + activeProject (derives projectDirectory)
// AUD-02: a present-but-unreadable file gives defaults IN MEMORY ONLY and blocks every save.
export function loadConfig(configPath: string): Config {
  const defaults = getDefaultConfig();
  brokenConfigs.delete(path.resolve(configPath));

  if (!fs.existsSync(configPath)) return defaults;

  let saved: Record<string, unknown> & Partial<Config> & { targetDirectory?: string };
  try {
    saved = readConfigObject(configPath);
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    brokenConfigs.set(
      path.resolve(configPath),
      `${why}. FliHub is running on defaults and will not save over it: fix or remove the file, then restart FliHub.`
    );
    console.error(`[config] ${configProblem(configPath)}`);
    return defaults;
  }
  console.log('Loaded config from:', configPath);

  let needsSave = false;

  // NFR-6: Migrate old targetDirectory to projectDirectory (then split below)
  if (saved.targetDirectory && !saved.projectDirectory && !saved.projectsRootDirectory) {
    console.log('Migrating targetDirectory...');
    saved.projectDirectory = migrateTargetToProject(saved.targetDirectory);
    delete saved.targetDirectory;
    needsSave = true;
  }

  // FR-89 Part 5: Migrate old projectDirectory to projectsRootDirectory + activeProject
  if (saved.projectDirectory && !saved.projectsRootDirectory) {
    console.log('Migrating projectDirectory to split format...');
    saved.projectsRootDirectory = path.dirname(saved.projectDirectory);
    saved.activeProject = path.basename(saved.projectDirectory);
    delete saved.projectDirectory; // Remove old field
    needsSave = true;
    console.log(
      `Migration complete: root=${saved.projectsRootDirectory}, active=${saved.activeProject}`
    );
  }

  // Save migrated config if format changed. AUD-02: every other field is kept as it was.
  if (needsSave) {
    const toSave: Record<string, unknown> = { ...saved };
    for (const k of DERIVED_KEYS) delete toSave[k];
    toSave.watchDirectory = saved.watchDirectory || defaults.watchDirectory;
    toSave.activeProject = saved.activeProject || '';
    toSave.availableTags = saved.availableTags || defaults.availableTags;
    toSave.commonNames = saved.commonNames || defaults.commonNames;
    toSave.imageSourceDirectory = saved.imageSourceDirectory || defaults.imageSourceDirectory;
    try {
      writeConfigAtomic(configPath, toSave);
      console.log('Config migration saved');
    } catch (error) {
      console.error('[config] Config migration could not be saved:', error);
    }
  }

  // FR-89 Part 5: Derive projectDirectory from root + active (for backward compatibility)
  if (saved.projectsRootDirectory && saved.activeProject) {
    saved.projectDirectory = path.join(saved.projectsRootDirectory, saved.activeProject);
  } else if (saved.projectsRootDirectory) {
    saved.projectDirectory = saved.projectsRootDirectory; // No active project yet
  }

  // B062: Apply disk threshold defaults if not set in saved config (memory only, never written)
  const diskThresholds = saved.diskThresholds ?? DEFAULT_DISK_THRESHOLDS;

  return {
    ...defaults,
    ...(saved as Partial<Config>),
    diskThresholds,
    fileExtensions: withMp4(saved.fileExtensions),
  };
}

// Save config to file
// FR-89 Part 5: Saves projectsRootDirectory + activeProject (not projectDirectory)
// AUD-02: refuses (never writes) when the file was unreadable at load or is unreadable now;
// keeps every field it does not manage; atomic; keeps the file mode. Never throws.
export function saveConfig(configPath: string, config: Config): ConfigSaveResult {
  const problem = configProblem(configPath);
  if (problem) {
    console.error(`[config] Save refused: ${problem}`);
    return { saved: false, reason: problem };
  }

  try {
    // Start from what is on disk, so unmanaged fields survive.
    let base: Record<string, unknown> = {};
    if (fs.existsSync(configPath)) {
      try {
        base = readConfigObject(configPath);
      } catch (error) {
        const why = error instanceof Error ? error.message : String(error);
        const reason = `${why}. Not saved, so nothing was written over it.`;
        console.error(`[config] Save refused: ${reason}`);
        return { saved: false, reason };
      }
    }
    for (const k of MANAGED_KEYS) delete base[k];
    for (const k of DERIVED_KEYS) delete base[k];

    const toSave: Record<string, unknown> = {
      ...base,
      watchDirectory: config.watchDirectory,
      // FR-89 Part 5: Save split format
      projectsRootDirectory: config.projectsRootDirectory,
      activeProject: config.activeProject || '',
      availableTags: config.availableTags, // NFR-2: Persist tags
      commonNames: config.commonNames, // NFR-3: Persist common names
      imageSourceDirectory: config.imageSourceDirectory, // FR-17: Persist image source
      glingDictionary: config.glingDictionary || [], // FR-108: Persist Gling dictionary
    };
    // FR-32: Only save projectPriorities if it has values
    if (config.projectPriorities && Object.keys(config.projectPriorities).length > 0) {
      toSave.projectPriorities = config.projectPriorities;
    }
    // FR-32: Only save projectStages if it has values
    if (config.projectStages && Object.keys(config.projectStages).length > 0) {
      toSave.projectStages = config.projectStages;
    }
    // FR-110: Save project stage overrides (per-project manual assignments)
    if (config.projectStageOverrides && Object.keys(config.projectStageOverrides).length > 0) {
      toSave.projectStageOverrides = config.projectStageOverrides;
    }
    // FR-163: per-root high-water mark for project codes
    if (config.projectCodeHighWater && Object.keys(config.projectCodeHighWater).length > 0) {
      toSave.projectCodeHighWater = config.projectCodeHighWater;
    }
    // FR-144: Persist POEM WUI settings
    if (config.poemWuiUrl) {
      toSave.poemWuiUrl = config.poemWuiUrl;
    }
    if (config.brandConfigPath) {
      toSave.brandConfigPath = config.brandConfigPath;
    }
    // B039: machine role
    if (config.machineRole !== undefined) toSave.machineRole = config.machineRole;
    // B064: archive-offload — holding SSD path (optional, machine-specific)
    if (config.holdingPath !== undefined) toSave.holdingPath = config.holdingPath;
    if (config.publishedPath !== undefined) toSave.publishedPath = config.publishedPath;
    writeConfigAtomic(configPath, toSave);
    console.log('Config saved to:', configPath);
    return { saved: true };
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    const reason = `FliHub's config file ${configPath} could not be saved (${why})`;
    console.error(`[config] ${reason}`);
    return { saved: false, reason };
  }
}
