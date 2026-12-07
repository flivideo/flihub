import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import path from 'path';
import os from 'os';
import fs from 'fs-extra';
import {
  loadConfig,
  saveConfig,
  getDefaultConfig,
  configProblem,
  DEFAULT_DISK_THRESHOLDS,
} from '../config/configManager.js';

// Real disk, temp folder: AUD-02 is about what reaches the file, which a mocked fs can't show.
let dir: string;
let TEST_CONFIG_PATH: string;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flihub-config-'));
  TEST_CONFIG_PATH = path.join(dir, 'config.json');
});
afterEach(() => fs.removeSync(dir));

const writeRaw = (text: string) => fs.writeFileSync(TEST_CONFIG_PATH, text);
const writeObj = (obj: Record<string, unknown>) => writeRaw(JSON.stringify(obj, null, 2));
const onDisk = () => JSON.parse(fs.readFileSync(TEST_CONFIG_PATH, 'utf8')) as Record<string, unknown>;

// ---------------------------------------------------------------------------
// getDefaultConfig
// ---------------------------------------------------------------------------
describe('getDefaultConfig', () => {
  it('returns an object with all required fields', () => {
    const defaults = getDefaultConfig();
    expect(defaults).toMatchObject({
      projectDirectory: '/tmp/project/',
      fileExtensions: ['.mov', '.mp4'],
      availableTags: ['CTA', 'SKOOL'],
    });
    expect(Array.isArray(defaults.commonNames)).toBe(true);
    expect(defaults.commonNames.length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// loadConfig — missing file → defaults, saving allowed
// ---------------------------------------------------------------------------
describe('loadConfig — missing file', () => {
  it('returns default config, writes nothing, and a later save creates the file', () => {
    const config = loadConfig(TEST_CONFIG_PATH);

    expect(config.fileExtensions).toEqual(['.mov', '.mp4']);
    expect(config.availableTags).toEqual(['CTA', 'SKOOL']);
    expect(fs.existsSync(TEST_CONFIG_PATH)).toBe(false);
    expect(configProblem(TEST_CONFIG_PATH)).toBeNull();

    expect(saveConfig(TEST_CONFIG_PATH, config)).toEqual({ saved: true });
    expect(onDisk().availableTags).toEqual(['CTA', 'SKOOL']);
  });
});

// ---------------------------------------------------------------------------
// AUD-02 — an unreadable config.json is never saved over
// ---------------------------------------------------------------------------
describe('AUD-02 loadConfig — broken file', () => {
  for (const [label, text] of [
    ['truncated JSON', '{'],
    ['an array', '[1,2]'],
    ['null', 'null'],
  ] as const) {
    it(`${label}: defaults in memory, every save refused naming the file, bytes untouched`, () => {
      writeRaw(text);

      const config = loadConfig(TEST_CONFIG_PATH);
      expect(config.availableTags).toEqual(['CTA', 'SKOOL']);
      expect(configProblem(TEST_CONFIG_PATH)).toContain(TEST_CONFIG_PATH);

      const result = saveConfig(TEST_CONFIG_PATH, { ...config, activeProject: 'b99-changed' });
      expect(result.saved).toBe(false);
      if (!result.saved) expect(result.reason).toContain(TEST_CONFIG_PATH);
      expect(fs.readFileSync(TEST_CONFIG_PATH, 'utf8')).toBe(text);
      expect(fs.readdirSync(dir)).toEqual(['config.json']); // no temp file left behind
    });
  }

  it('a file that breaks after a good load: the save is refused, bytes untouched', () => {
    writeObj({ watchDirectory: '~/x', projectsRootDirectory: '~/p', activeProject: 'a' });
    const config = loadConfig(TEST_CONFIG_PATH);
    writeRaw('{"half');

    const result = saveConfig(TEST_CONFIG_PATH, config);
    expect(result.saved).toBe(false);
    expect(fs.readFileSync(TEST_CONFIG_PATH, 'utf8')).toBe('{"half');
  });

  it('a fixed file clears the block on the next load', () => {
    writeRaw('{');
    loadConfig(TEST_CONFIG_PATH);
    writeObj({ watchDirectory: '~/x', projectsRootDirectory: '~/p' });
    const config = loadConfig(TEST_CONFIG_PATH);
    expect(configProblem(TEST_CONFIG_PATH)).toBeNull();
    expect(saveConfig(TEST_CONFIG_PATH, config)).toEqual({ saved: true });
  });
});

// ---------------------------------------------------------------------------
// loadConfig — valid JSON → parses and returns merged config
// ---------------------------------------------------------------------------
describe('loadConfig — valid JSON', () => {
  it('merges saved values over defaults', () => {
    writeObj({
      watchDirectory: '~/Movies/MyRecordings/',
      projectsRootDirectory: '~/dev/video-projects',
      activeProject: 'my-project',
      fileExtensions: ['.mov', '.mp4'],
      availableTags: ['CTA', 'SKOOL', 'CUSTOM'],
      commonNames: [{ name: 'intro', autoSequence: true }],
      imageSourceDirectory: '~/Desktop',
    });

    const config = loadConfig(TEST_CONFIG_PATH);

    expect(config.watchDirectory).toBe('~/Movies/MyRecordings/');
    expect(config.projectsRootDirectory).toBe('~/dev/video-projects');
    expect(config.activeProject).toBe('my-project');
    expect(config.projectDirectory).toBe(path.join('~/dev/video-projects', 'my-project'));
    expect(config.fileExtensions).toEqual(['.mov', '.mp4']);
    expect(config.availableTags).toContain('CUSTOM');
    expect(config.diskThresholds).toEqual(DEFAULT_DISK_THRESHOLDS);
  });

  it('derives projectDirectory from projectsRootDirectory when no activeProject', () => {
    writeObj({
      watchDirectory: '~/Movies/Ecamm Live/',
      projectsRootDirectory: '~/dev/video-projects',
      activeProject: '',
      fileExtensions: ['.mov'],
      availableTags: ['CTA'],
      commonNames: [],
      imageSourceDirectory: '~/Downloads',
    });

    const config = loadConfig(TEST_CONFIG_PATH);
    expect(config.projectDirectory).toBe('~/dev/video-projects');
  });
});

// ---------------------------------------------------------------------------
// loadConfig — migrations save, and keep every other field (AUD-02)
// ---------------------------------------------------------------------------
describe('loadConfig — migration: targetDirectory', () => {
  it('migrates targetDirectory to the split format and saves it', () => {
    writeObj({
      watchDirectory: '~/Movies/Ecamm Live/',
      targetDirectory: '/old/projects/b40/recordings',
      fileExtensions: ['.mov'],
      availableTags: ['CTA'],
      commonNames: [],
      imageSourceDirectory: '~/Downloads',
      projectCodeHighWater: { '/old/projects': 'b40' },
    });

    const config = loadConfig(TEST_CONFIG_PATH);

    expect(config.projectsRootDirectory).toBe('/old/projects');
    expect(config.activeProject).toBe('b40');
    const saved = onDisk();
    expect(saved.projectsRootDirectory).toBe('/old/projects');
    expect(saved.targetDirectory).toBeUndefined();
    expect(saved.projectDirectory).toBeUndefined();
    expect(saved.projectCodeHighWater).toEqual({ '/old/projects': 'b40' });
    expect(saved.fileExtensions).toEqual(['.mov']);
  });
});

describe('loadConfig — migration: projectDirectory split', () => {
  it('splits projectDirectory into projectsRootDirectory + activeProject', () => {
    writeObj({
      watchDirectory: '~/Movies/Ecamm Live/',
      projectDirectory: '/dev/video-projects/b67',
      fileExtensions: ['.mov'],
      availableTags: ['CTA'],
      commonNames: [],
      imageSourceDirectory: '~/Downloads',
      somethingNew: { keep: true },
    });

    const config = loadConfig(TEST_CONFIG_PATH);

    expect(config.projectsRootDirectory).toBe('/dev/video-projects');
    expect(config.activeProject).toBe('b67');
    expect(config.projectDirectory).toBe(path.join('/dev/video-projects', 'b67'));
    const saved = onDisk();
    expect(saved.projectsRootDirectory).toBe('/dev/video-projects');
    expect(saved.projectDirectory).toBeUndefined();
    expect(saved.somethingNew).toEqual({ keep: true });
  });
});

// ---------------------------------------------------------------------------
// saveConfig
// ---------------------------------------------------------------------------
describe('saveConfig', () => {
  it('writes the correct shape to the config path', () => {
    const config = {
      ...getDefaultConfig(),
      watchDirectory: '~/Movies/Ecamm Live/',
      projectsRootDirectory: '~/dev/video-projects',
      activeProject: 'my-project',
      availableTags: ['CTA', 'SKOOL'],
      imageSourceDirectory: '~/Downloads',
      poemWuiUrl: 'http://localhost:5041',
      brandConfigPath: '/path/to/brand-config.json',
    };

    expect(saveConfig(TEST_CONFIG_PATH, config)).toEqual({ saved: true });

    const savedData = onDisk();
    expect(savedData.watchDirectory).toBe('~/Movies/Ecamm Live/');
    expect(savedData.projectsRootDirectory).toBe('~/dev/video-projects');
    expect(savedData.activeProject).toBe('my-project');
    // projectDirectory should NOT be saved (derived field)
    expect(savedData.projectDirectory).toBeUndefined();
    expect(savedData.poemWuiUrl).toBe('http://localhost:5041');
    expect(savedData.brandConfigPath).toBe('/path/to/brand-config.json');
  });

  it('does not write projectPriorities when empty (and removes a stale one)', () => {
    writeObj({ projectPriorities: { old: 'pinned' } });
    saveConfig(TEST_CONFIG_PATH, { ...getDefaultConfig(), projectPriorities: {} });
    expect(onDisk().projectPriorities).toBeUndefined();
  });

  it('writes projectPriorities when non-empty', () => {
    saveConfig(TEST_CONFIG_PATH, {
      ...getDefaultConfig(),
      projectPriorities: { myProject: 'pinned' as const },
    });
    expect(onDisk().projectPriorities).toEqual({ myProject: 'pinned' });
  });

  it('a write that fails is reported, never thrown, and leaves the old file', () => {
    writeObj({ watchDirectory: '~/old' });
    const config = loadConfig(TEST_CONFIG_PATH);
    fs.chmodSync(dir, 0o500); // folder read-only: the temp file can't be created
    try {
      const result = saveConfig(TEST_CONFIG_PATH, { ...config, watchDirectory: '~/new' });
      expect(result.saved).toBe(false);
    } finally {
      fs.chmodSync(dir, 0o700);
    }
    expect(onDisk().watchDirectory).toBe('~/old');
  });
});

// ---------------------------------------------------------------------------
// AUD-02 — a save keeps the fields it does not manage, and the file mode
// ---------------------------------------------------------------------------
describe('AUD-02 saveConfig keeps what it does not manage', () => {
  it('custom diskThresholds, fileExtensions, chapterRecordings, whisper* and unknown fields survive load + save', () => {
    const custom = {
      stagePenaltyMultiplier: 1,
      columns: { trash: { faint: '1', amber: '2', red: '3' } },
    };
    writeObj({
      watchDirectory: '~/x',
      projectsRootDirectory: '~/p',
      activeProject: 'a',
      diskThresholds: custom,
      fileExtensions: ['.mov', '.mkv'],
      chapterRecordings: { includeTitle: false },
      whisperModel: 'large',
      aFieldFromTheFuture: [1, 2, 3],
    });

    const config = loadConfig(TEST_CONFIG_PATH);
    expect(saveConfig(TEST_CONFIG_PATH, { ...config, activeProject: 'b' })).toEqual({ saved: true });

    const saved = onDisk();
    expect(saved.activeProject).toBe('b');
    expect(saved.diskThresholds).toEqual(custom);
    expect(saved.fileExtensions).toEqual(['.mov', '.mkv']); // as on disk, not the .mp4-widened copy
    expect(saved.chapterRecordings).toEqual({ includeTitle: false });
    expect(saved.whisperModel).toBe('large');
    expect(saved.aFieldFromTheFuture).toEqual([1, 2, 3]);
  });

  it('default diskThresholds applied at load are not written', () => {
    writeObj({ watchDirectory: '~/x', projectsRootDirectory: '~/p' });
    saveConfig(TEST_CONFIG_PATH, loadConfig(TEST_CONFIG_PATH));
    expect(onDisk().diskThresholds).toBeUndefined();
  });

  it('keeps the file mode', () => {
    writeObj({ watchDirectory: '~/x', projectsRootDirectory: '~/p' });
    fs.chmodSync(TEST_CONFIG_PATH, 0o600);
    saveConfig(TEST_CONFIG_PATH, { ...loadConfig(TEST_CONFIG_PATH), activeProject: 'z' });
    expect(fs.statSync(TEST_CONFIG_PATH).mode & 0o777).toBe(0o600);
    expect(onDisk().activeProject).toBe('z');
  });
});

// ---------------------------------------------------------------------------
// cap-autoexport: .mp4 is accepted next to .mov for every config (converted on read, never written here)
// ---------------------------------------------------------------------------
describe('loadConfig — fileExtensions gain .mp4', () => {
  const read = (saved: Record<string, unknown>) => {
    writeObj(saved);
    return loadConfig(TEST_CONFIG_PATH);
  };

  it("an older config with ['.mov'] only reads as ['.mov', '.mp4'] and nothing is written", () => {
    const saved = { watchDirectory: '~/x', projectsRootDirectory: '~/p', fileExtensions: ['.mov'] };
    const config = read(saved);
    expect(config.fileExtensions).toEqual(['.mov', '.mp4']);
    expect(onDisk()).toEqual(saved);
  });
  it('a config without the key gets the default pair', () => {
    expect(read({ watchDirectory: '~/x', projectsRootDirectory: '~/p' }).fileExtensions).toEqual(['.mov', '.mp4']);
  });
  it('keeps other entries, and a list that already has .mp4 is unchanged', () => {
    expect(read({ fileExtensions: ['.mov', '.mkv'] }).fileExtensions).toEqual(['.mov', '.mkv', '.mp4']);
    expect(read({ fileExtensions: ['.MP4', '.mov'] }).fileExtensions).toEqual(['.MP4', '.mov']);
  });
});
