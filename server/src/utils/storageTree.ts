// storage-panel WU1: Storage tree utility — per-project hierarchical view of
// Local / HOLDING / PUBLISHED with Heavy/Light classification.
//
// Re-derives state from disk on every call. Never trusts client-supplied state.
import { promises as fs } from 'fs';
import path from 'path';
import { getDirStats, checkSsdMounted } from './holdUtils.js';
import { hasMarker } from './copyMarkers.js';
import { ARCHIVING, HELD_OLDER, MARKERS, REMOVING, UNARCHIVING, hasNoFiles, listFiles } from './provenCopy.js';
import type {
  StorageTreeResponse,
  StorageTreeNode,
  StorageTreeSizes,
  StorageState,
  StorageClassification,
  StorageLocation,
} from '../../../shared/types.js';

// ---------------------------------------------------------------------------
// Single source of truth for Heavy subfolders. Anything outside this list that
// lives at the top of a project folder is classified as Light.
// `recordings/-chapters/` is nested within `recordings/` and rides along in
// the rsync — the directory walk treats it as a regular child of recordings.
// ---------------------------------------------------------------------------
export const HEAVY_SUBFOLDERS = ['recordings', 'hub/recordings', 'recording-shadows', 'final', 'b-roll'] as const; // FR-161: b-roll travels on hold/offload
// 'hub/recordings' is the hub layout (2026-09-22). Only the recordings travel; 'hub/transcripts'
// stays local, as legacy 'recording-transcripts/' always has. Nested entries are relative paths.
// 'recording-shadows' stays ONLY so legacy folders (FR-83, deprecated 2026-09-04) still travel
// on hold/offload instead of being stranded. No code creates or reads shadows any more.
export type HeavySubfolder = typeof HEAVY_SUBFOLDERS[number];

/** Recording sets: each set's takes, `hub/sets/<set>/recordings`, are heavy too (its transcripts stay light). */
const SET_RECORDINGS = /^hub\/sets\/[a-z0-9]+(?:-[a-z0-9]+)*\/recordings$/;

export function isHeavySubfolder(name: string): boolean {
  return (HEAVY_SUBFOLDERS as readonly string[]).includes(name) || SET_RECORDINGS.test(name);
}

/**
 * The heavy subfolders to move for a project: HEAVY_SUBFOLDERS plus `hub/sets/<set>/recordings` for every set
 * found in ANY of `dirs` (the local folder and the holding copy), so a hold, restore or archive carries every
 * set's takes and never only the old single folder. Relative paths; never throws.
 */
export async function heavySubfoldersFor(...dirs: string[]): Promise<string[]> {
  const out: string[] = [...HEAVY_SUBFOLDERS];
  for (const dir of dirs) {
    let sets: import('fs').Dirent[] = [];
    try {
      sets = await fs.readdir(path.join(dir, 'hub', 'sets'), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const s of sets) {
      const rel = `hub/sets/${s.name}/recordings`;
      if (s.isDirectory() && SET_RECORDINGS.test(rel) && !out.includes(rel)) out.push(rel);
    }
  }
  return out;
}

/** Top-level folders that CONTAIN a nested heavy subfolder (e.g. 'hub'); the tree splits them. */
const HEAVY_CONTAINERS: ReadonlySet<string> = new Set(
  HEAVY_SUBFOLDERS.filter((s) => s.includes('/')).map((s) => s.split('/')[0]),
);

// ---------------------------------------------------------------------------
// Async predicates — never throw.
// ---------------------------------------------------------------------------

async function dirExists(p: string): Promise<boolean> {
  try {
    const stat = await fs.stat(p);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

/**
 * Returns true if NONE of the HEAVY_SUBFOLDERS exist (or all are empty) inside
 * localDir. Used by state derivation to distinguish `held` (heavy evacuated)
 * from `active`.
 */
async function heavySubfoldersAbsent(localDir: string): Promise<boolean> {
  for (const sub of await heavySubfoldersFor(localDir)) {
    const p = path.join(localDir, sub);
    if (await dirExists(p)) {
      const stats = await getDirStats(p);
      if (stats.fileCount > 0) return false;
    }
  }
  return true;
}

async function hasAnyContent(dir: string): Promise<boolean> {
  if (!(await dirExists(dir))) return false;
  const stats = await getDirStats(dir);
  return stats.fileCount > 0;
}

// ---------------------------------------------------------------------------
// Tree walkers.
// ---------------------------------------------------------------------------

/**
 * Walk a single top-level child of a project folder and build a tree node.
 * - Classification is based on the TOP name (heavy subfolder or not).
 * - For directories, we recursively expand one level deep into files plus
 *   sub-directories (we don't go arbitrarily deep for file listing; we return
 *   direct children only to keep the payload small while still letting the UI
 *   show `recordings/-chapters/` as a child when present).
 */
async function buildTopLevelNode(
  parent: string,
  name: string,
  location: StorageLocation,
  classification: StorageClassification,
): Promise<StorageTreeNode | null> {
  const p = path.join(parent, name);
  try {
    const stat = await fs.stat(p);
    if (stat.isDirectory()) {
      // Total bytes (recursive) for the directory
      const dirStats = await getDirStats(p);
      const children = await listImmediateChildren(p, location, classification);
      return {
        name,
        path: p,
        sizeBytes: dirStats.totalBytes,
        classification,
        location,
        children: children.length > 0 ? children : undefined,
      };
    }
    return {
      name,
      path: p,
      sizeBytes: stat.size,
      classification,
      location,
    };
  } catch {
    return null;
  }
}

/**
 * Return immediate children (files + sub-dirs) of a directory. Sub-dirs are
 * rolled up (size = recursive bytes) so the UI doesn't explode with deep
 * content. Classification and location are inherited from the parent node.
 */
async function listImmediateChildren(
  dir: string,
  location: StorageLocation,
  classification: StorageClassification,
): Promise<StorageTreeNode[]> {
  const out: StorageTreeNode[] = [];
  let entries: import('fs').Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    if (e.name === '.DS_Store' || e.name.startsWith('._')) continue;
    const p = path.join(dir, e.name);
    try {
      if (e.isDirectory()) {
        const stats = await getDirStats(p);
        out.push({
          name: e.name,
          path: p,
          sizeBytes: stats.totalBytes,
          classification,
          location,
        });
      } else if (e.isFile()) {
        const stat = await fs.stat(p);
        out.push({
          name: e.name,
          path: p,
          sizeBytes: stat.size,
          classification,
          location,
        });
      }
    } catch {
      // ignore removed/unreadable entries
    }
  }
  // Largest first
  out.sort((a, b) => b.sizeBytes - a.sizeBytes);
  return out;
}

/** `hub/sets.json`-level files and every `hub/sets/<set>/<child>`, each classified on its own relative path. */
async function setNodes(dir: string, location: StorageLocation): Promise<StorageTreeNode[]> {
  const out: StorageTreeNode[] = [];
  let sets: import('fs').Dirent[] = [];
  try {
    sets = await fs.readdir(path.join(dir, 'hub', 'sets'), { withFileTypes: true });
  } catch {
    return out;
  }
  for (const s of sets) {
    if (s.name === '.DS_Store' || s.name.startsWith('._')) continue;
    if (!s.isDirectory()) {
      const node = await buildTopLevelNode(dir, `hub/sets/${s.name}`, location, 'light');
      if (node) out.push(node);
      continue;
    }
    let inner: import('fs').Dirent[] = [];
    try {
      inner = await fs.readdir(path.join(dir, 'hub', 'sets', s.name), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const c of inner) {
      if (c.name === '.DS_Store' || c.name.startsWith('._')) continue;
      const rel = `hub/sets/${s.name}/${c.name}`;
      const node = await buildTopLevelNode(dir, rel, location, isHeavySubfolder(rel) ? 'heavy' : 'light');
      if (node) out.push(node);
    }
  }
  return out;
}

/**
 * Build the top-level tree for a folder (local, holding, or published).
 * Each direct child becomes one TreeNode; HEAVY_SUBFOLDERS get `classification: 'heavy'`.
 */
async function buildLocationTree(
  dir: string,
  location: StorageLocation,
): Promise<StorageTreeNode[]> {
  const out: StorageTreeNode[] = [];
  let entries: import('fs').Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    if (e.name === '.DS_Store' || e.name.startsWith('._') || MARKERS.includes(e.name)) continue;
    if (e.isDirectory() && HEAVY_CONTAINERS.has(e.name)) {
      // Split a container (hub/) into one node per child, so hub/recordings counts as heavy
      // and hub/transcripts as light. Node names are relative paths ('hub/recordings').
      let children: import('fs').Dirent[] = [];
      try {
        children = await fs.readdir(path.join(dir, e.name), { withFileTypes: true });
      } catch {
        // unreadable container — contributes nothing
      }
      for (const c of children) {
        if (c.name === '.DS_Store' || c.name.startsWith('._')) continue;
        const rel = `${e.name}/${c.name}`;
        if (rel === 'hub/sets' && c.isDirectory()) {
          // Recording sets: one node per `hub/sets/<set>/<child>`, so each set's recordings count as heavy.
          out.push(...(await setNodes(dir, location)));
          continue;
        }
        const node = await buildTopLevelNode(dir, rel, location, isHeavySubfolder(rel) ? 'heavy' : 'light');
        if (node) out.push(node);
      }
      continue;
    }
    const classification: StorageClassification = isHeavySubfolder(e.name) ? 'heavy' : 'light';
    const node = await buildTopLevelNode(dir, e.name, location, classification);
    if (node) out.push(node);
  }
  // Heavy first, then largest within group
  out.sort((a, b) => {
    if (a.classification !== b.classification) {
      return a.classification === 'heavy' ? -1 : 1;
    }
    return b.sizeBytes - a.sizeBytes;
  });
  return out;
}

// ---------------------------------------------------------------------------
// Public API: getStorageTree
// ---------------------------------------------------------------------------

export interface GetStorageTreeOpts {
  projectsRoot: string;
  holdingRoot: string | null;
  publishedRoot: string | null;
}

/**
 * Whether every held file looks to be in the archive, at its own path or under a `-held-older` folder
 * there: same name and size. For what the screen says only; Archive fingerprints them before any delete.
 */
async function heldLooksArchived(holdingDir: string, publishedDir: string): Promise<boolean> {
  const [held, archive] = await Promise.all([listFiles(holdingDir), listFiles(publishedDir)]);
  if (held.unreadable.length || archive.unreadable.length) return false;
  const older = new RegExp(`^${HELD_OLDER}/[^/]+/`);
  const there = new Set(
    [...archive.entries].flatMap(([rel, e]) => [
      `${e.size} ${rel}`,
      `${e.size} ${rel.replace(older, '')}`,
    ])
  );
  return [...held.entries].every(([rel, e]) => there.has(`${e.size} ${rel}`));
}

/**
 * Build a StorageTreeResponse for a project. Re-derives state from disk.
 *
 * State rules:
 *   - archived: PUBLISHED exists AND local does not exist; also while an Unarchive is unfinished
 *   - held:     HOLDING exists with content AND heavy subfolders absent from local
 *   - else:     active (with `archiveCopy` when PUBLISHED has a copy too)
 *
 * Degraded, the states FliHub never makes itself:
 *   - HOLDING and PUBLISHED both have the project, unless the Archive under way says why, or there is
 *     no local folder and the held copy is all in the archive (`heldLeftover`)
 *   - an unfinished copy with nothing to finish it from
 */
export async function getStorageTree(
  projectCode: string,
  opts: GetStorageTreeOpts,
): Promise<StorageTreeResponse> {
  const { projectsRoot, holdingRoot, publishedRoot } = opts;

  const localDir = path.join(projectsRoot, projectCode);
  const holdingDir = holdingRoot ? path.join(holdingRoot, projectCode) : null;
  const publishedDir = publishedRoot ? path.join(publishedRoot, projectCode) : null;

  // Existence checks
  const [localExists, holdingHas, publishedHas] = await Promise.all([
    dirExists(localDir),
    holdingDir ? hasAnyContent(holdingDir) : Promise.resolve(false),
    publishedDir ? hasAnyContent(publishedDir) : Promise.resolve(false),
  ]);

  // storage-panel P7: SSD mount probe — delegate to holdUtils.checkSsdMounted
  // which checks two dirname levels up (volume root). holdingRoot /
  // publishedRoot are the brand-scoped roots (e.g. .../T7/youtube-HOLDING/appydave).
  let ssdMounted = false;
  if (holdingRoot) {
    ssdMounted = await checkSsdMounted(holdingRoot);
  } else if (publishedRoot) {
    ssdMounted = await checkSsdMounted(publishedRoot);
  }


  // Derive state
  const [archiving, unarchiving, removing] = await Promise.all([
    publishedDir ? hasMarker(publishedDir, ARCHIVING) : Promise.resolve(false),
    hasMarker(localDir, UNARCHIVING),
    hasMarker(localDir, REMOVING),
  ]);
  let state: StorageState;
  let archiveCopy: 'kept' | 'incomplete' | undefined;
  let heldLeftover = false;
  let emptyShell = false;
  let error: string | undefined;

  if (unarchiving) {
    state = 'archived';
    // An unplugged drive is not a missing copy.
    if (!publishedHas && publishedRoot && (await checkSsdMounted(publishedRoot))) {
      error = "This Mac's copy is incomplete and there is no archive copy. Resolve via Finder.";
    }
  } else if (removing) {
    state = 'active';
    if (!publishedHas && publishedRoot && (await checkSsdMounted(publishedRoot))) {
      error = "This Mac's copy is partly removed and there is no archive copy. Resolve via Finder.";
    }
  } else if (publishedHas && !localExists) {
    state = 'archived';
    if (archiving) {
      error = 'The archive copy is incomplete and this Mac has no copy. Resolve via Finder.';
    } else if (holdingHas) {
      heldLeftover = await heldLooksArchived(holdingDir!, publishedDir!);
    }
  } else if (publishedHas) {
    state = 'active';
    archiveCopy = archiving ? 'incomplete' : 'kept';
    // Folders with no files in them: Archive finishes by removing them.
    emptyShell = !archiving && (await hasNoFiles(localDir));
  } else if (holdingHas && (await heavySubfoldersAbsent(localDir))) {
    state = 'held';
  } else {
    state = 'active';
  }

  const underWay = removing || archiveCopy === 'incomplete' || emptyShell;
  if (holdingHas && publishedHas && !heldLeftover && !underWay) {
    error =
      (error ? error + ' ' : '') +
      `Both HOLDING and PUBLISHED contain copies of ${projectCode} — data is in two places. Resolve via Finder.`;
  }

  // Build nodes. Prefer the active-storage location for the tree view:
  //   active  → local tree
  //   held    → local tree (light stays) + holding tree (heavy)
  //   archived → published tree
  const nodes: StorageTreeNode[] = [];
  let localTotal = 0;
  let heavyTotal = 0;
  let lightTotal = 0;
  let heldTotal = 0;
  let archivedTotal = 0;

  if (localExists) {
    const localNodes = await buildLocationTree(localDir, 'local');
    nodes.push(...localNodes);
    for (const n of localNodes) {
      localTotal += n.sizeBytes;
      if (n.classification === 'heavy') heavyTotal += n.sizeBytes;
      else lightTotal += n.sizeBytes;
    }
  }

  if (holdingHas && holdingDir) {
    const holdingNodes = await buildLocationTree(holdingDir, 'holding');
    // Annotate held content — merged into the tree so the UI can group.
    nodes.push(...holdingNodes);
    heldTotal = holdingNodes.reduce((sum, n) => sum + n.sizeBytes, 0);
  }

  if (publishedHas && publishedDir) {
    const publishedNodes = await buildLocationTree(publishedDir, 'published');
    // For archived state, the published tree IS the tree. For degraded cases,
    // we still surface it so the user can see where it is.
    if (state === 'archived') {
      nodes.push(...publishedNodes);
    }
    archivedTotal = publishedNodes.reduce((sum, n) => sum + n.sizeBytes, 0);
  }

  const sizes: StorageTreeSizes = {
    localTotal,
    heavyTotal,
    lightTotal,
    heldTotal,
    archivedTotal,
  };

  return {
    state,
    nodes,
    sizes,
    paths: {
      local: localDir,
      holding: holdingDir,
      published: publishedDir,
    },
    ssdMounted,
    ...(error ? { degraded: true, error } : {}),
    ...(archiveCopy ? { archiveCopy } : {}),
    ...(unarchiving ? { unarchiveIncomplete: true } : {}),
    ...(heldLeftover ? { heldLeftover: true } : {}),
    ...(removing ? { macCopy: 'partial' as const } : {}),
  };
}

// ---------------------------------------------------------------------------
// Heavy-subfolder rsync helpers — used by POST /hold and POST /restore-held.
// Kept close to HEAVY_SUBFOLDERS so adding a new heavy folder is a one-line change.
// ---------------------------------------------------------------------------

export function heavySubfolderPaths(projectDir: string): string[] {
  return HEAVY_SUBFOLDERS.map((s) => path.join(projectDir, s));
}
