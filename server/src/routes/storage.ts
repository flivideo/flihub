// storage-panel WU1: Storage routes — per-project Hold + Archive verbs.
//
// Endpoints:
//   GET  /api/projects/:code/storage-tree
//   POST /api/projects/:code/hold           — evacuate HEAVY subfolders to HOLDING (person only; throwaway projects only for now)
//   POST /api/projects/:code/restore-held   — bring back from HOLDING whatever isn't here
//   POST /api/projects/:code/archive        — copy whole folder to PUBLISHED, prove it, delete local
//   POST /api/projects/:code/held-archive   — the same from a held project, then remove the held copy
//   POST /api/projects/:code/unarchive      — copy whole folder from PUBLISHED back to local
//
// All mutations:
//   - Re-derive state from disk before acting (never trust client-supplied state).
//   - Pass holdExcludeArgs() to every rsync call.
//   - Delete a project copy only through `deleteProven` (utils/provenCopy.ts).
//   - Write flat: `<brand>/<code>/` — never with range buckets.
//   - Never touch youtube-FAILS.
//   - Refuse when tree.degraded === true (P8).
//
// Response envelope (P5):
//   Mutations return { success: boolean, error?, newState? }.
//   `success` replaces the earlier `ok` field for consistency with every other
//   FliHub route. `newState` stays at the top level (not wrapped in `data`)
//   so Wave-B client code can read it alongside success/error — this matches
//   the shape used by /ssd-status (flat `{ success, ssdMounted, ... }`) rather
//   than the deeper `{ success, data }` shape used by /hold/status. Tests and
//   hooks should destructure `{ success, newState, error }`.
import { Router, Request, Response } from 'express';
import { promises as fs } from 'fs';
import path from 'path';
import { expandPath, queryString } from '../utils/pathUtils.js';
import {
  holdExcludeArgs,
  checkSsdMounted,
  getDirStats,
  holdingHas,
  spawnAsync,
} from '../utils/holdUtils.js';
import {
  NO_FILES,
  NOTHING_DELETED,
  deleteProven,
  proveContained,
  proveCopy,
  whyNot,
  type CopyProof,
} from '../utils/provenCopy.js';
import {
  heavySubfoldersFor,
  getStorageTree,
} from '../utils/storageTree.js';
import {
  appendStorageActivity,
  readStorageActivity,
  defaultStorageActivityLogPath,
} from '../utils/storageActivityLog.js';
import { holdDeleteRefusal, isInside } from '../utils/holdDeleteGuard.js';
import type {
  Config,
  StorageMutationResponse,
  StorageTreeResponse,
  StorageState,
  StorageActivityAction,
  StorageActivityResponse,
} from '../../../shared/types.js';

const CANT_CHECK_HOLDING =
  "Can't check the holding drive, so nothing was archived. Plug it in and try again. Nothing was changed.";
const PUBLISHED_HAS_CONTENT =
  'PUBLISHED destination already has content for this project; resolve manually before archiving';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isValidCode(code: string): boolean {
  if (!code) return false;
  if (/[/\\]/.test(code)) return false;
  if (code.includes('..')) return false;
  return true;
}

function resolveRoots(config: Config): {
  projectsRoot: string | null;
  holdingRoot: string | null;
  publishedRoot: string | null;
} {
  const projectsRoot = config.projectsRootDirectory
    ? expandPath(config.projectsRootDirectory)
    : null;
  const holdingRoot = config.holdingPath ? expandPath(config.holdingPath) : null;
  const publishedRoot = config.publishedPath ? expandPath(config.publishedPath) : null;
  return { projectsRoot, holdingRoot, publishedRoot };
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

function okResponse(newState: StorageState): StorageMutationResponse {
  return { success: true, newState };
}

function errResponse(error: string, newState?: StorageState): StorageMutationResponse {
  return { success: false, error, ...(newState ? { newState } : {}) };
}

/** Copy what `from` has into `to`. A failure is returned, not thrown: the proof then names the files. */
async function copyInto(from: string, to: string, extra: string[] = []): Promise<unknown> {
  try {
    await fs.mkdir(to, { recursive: true });
    await spawnAsync('rsync', ['-a', ...holdExcludeArgs(), ...extra, from + '/', to + '/']);
    return null;
  } catch (err) {
    return err;
  }
}

/** Copy, then fingerprint both sides. `why` is set when anything stands in the way of deleting `from`. */
async function copyAndProve(
  from: string,
  to: string,
  fromName: string,
  toName: string,
): Promise<{ proof: CopyProof; why: string }> {
  const failed = await copyInto(from, to);
  const proof = await proveCopy(from, to);
  if (!proof.ok) return { proof, why: whyNot(proof, fromName, toName) };
  return { proof, why: failed ? `the copy failed (${String(failed)})` : '' };
}

// ---------------------------------------------------------------------------
// Router factory
// ---------------------------------------------------------------------------

export function createStorageRoutes(
  getConfig: () => Config,
  getLogPath: () => string = defaultStorageActivityLogPath,
  /** Why Hold may not delete from a project (`utils/holdDeleteGuard.ts`). Replaced only by tests. */
  holdRefusal: typeof holdDeleteRefusal = holdDeleteRefusal,
): Router {
  const router = Router();

  // WU5: append one entry per successful mutation. Failures here are
  // best-effort — never surface as a mutation error (the disk work is done).
  // P7: explicit try/catch in addition to the swallow inside
  // `appendStorageActivity` so a refactor of the latter can never propagate
  // a throw back into the mutation handler.
  async function logActivity(
    projectCode: string,
    action: StorageActivityAction,
    sizeBytes: number,
  ): Promise<void> {
    try {
      await appendStorageActivity(
        { projectCode, action, sizeBytes, timestamp: new Date().toISOString() },
        getLogPath(),
      );
    } catch (err) {
      console.warn('[storage] activity log failed:', err);
    }
  }

  // -------------------------------------------------------------------------
  // GET /:code/storage-tree
  // -------------------------------------------------------------------------
  router.get('/:code/storage-tree', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    if (!isValidCode(code)) {
      res.status(400).json({ success: false, error: 'Invalid project code' });
      return;
    }
    const config = getConfig();
    const { projectsRoot, holdingRoot, publishedRoot } = resolveRoots(config);
    if (!projectsRoot) {
      res.status(400).json({ success: false, error: 'projectsRootDirectory not configured' });
      return;
    }

    try {
      const tree: StorageTreeResponse = await getStorageTree(code, {
        projectsRoot,
        holdingRoot,
        publishedRoot,
      });
      res.json(tree);
    } catch (error) {
      console.error(`[storage-panel] storage-tree error for ${code}:`, error);
      res.status(500).json({ success: false, error: String(error) });
    }
  });

  // -------------------------------------------------------------------------
  // POST /:code/hold
  // Evacuate HEAVY subfolders from local to HOLDING/<brand>/<code>/.
  // Light files + folder shell stay on local.
  //
  // P3: transactional two-pass —
  //   Pass 1: rsync every heavy subfolder to HOLDING and prove it. If ANY fails,
  //           STOP and return 500 with no local deletion. HOLDING may have
  //           partial copies of subfolders already rsynced — caller is told
  //           which so they can clean up manually.
  //   Pass 2: only if every Pass-1 step verified, delete heavy subfolders
  //           from local.
  // -------------------------------------------------------------------------
  router.post('/:code/hold', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    if (!isValidCode(code)) {
      res.status(400).json(errResponse('Invalid project code'));
      return;
    }
    const config = getConfig();
    const { projectsRoot, holdingRoot, publishedRoot } = resolveRoots(config);

    if (!projectsRoot) {
      res.status(400).json(errResponse('projectsRootDirectory not configured'));
      return;
    }
    if (!holdingRoot) {
      res.status(400).json(errResponse('holdingPath not configured'));
      return;
    }

    const localDir = path.join(projectsRoot, code);
    const holdingDir = path.join(holdingRoot, code);

    // The old Hold had a dry run. This one deletes, so a caller asking for one is refused, never obeyed.
    const { dryRun } = (req.body ?? {}) as { dryRun?: unknown };
    if (dryRun !== undefined && dryRun !== false) {
      res.status(400).json(errResponse('Hold has no dry run: nothing was changed.'));
      return;
    }

    try {
      const refusal = await holdRefusal(projectsRoot, code);
      if (refusal) {
        res.status(403).json(errResponse(refusal));
        return;
      }

      // Mount check first — if T7 is unplugged, we cannot safely derive state
      // (holding / published probes would report false negatives).
      if (!(await checkSsdMounted(holdingRoot))) {
        res.status(400).json(errResponse('Holding SSD is not mounted'));
        return;
      }

      // Re-derive state from disk
      const tree = await getStorageTree(code, {
        projectsRoot,
        holdingRoot,
        publishedRoot,
      });

      // P8: refuse when storage is degraded
      if (tree.degraded) {
        res.status(409).json(
          errResponse(
            `Project is in a degraded storage state; resolve manually before mutating. Details: ${tree.error ?? 'unknown'}`,
            tree.state,
          ),
        );
        return;
      }

      if (tree.state !== 'active') {
        res.status(400).json(errResponse(`Cannot hold: project is in state '${tree.state}'`, tree.state));
        return;
      }

      // P9: refuse when there is nothing heavy to hold
      if (tree.sizes.heavyTotal === 0) {
        res.status(400).json(errResponse('No heavy content to hold', tree.state));
        return;
      }

      // Ensure destination exists
      await fs.mkdir(holdingDir, { recursive: true });

      // P3 Pass 1: copy and prove every heavy subfolder that exists locally.
      const proofs: { sub: string; proof: CopyProof }[] = [];
      const copied: string[] = []; // for caller cleanup hint on failure

      for (const sub of await heavySubfoldersFor(localDir, holdingDir)) {
        const src = path.join(localDir, sub);
        const dest = path.join(holdingDir, sub);
        try {
          const stat = await fs.stat(src);
          if (!stat.isDirectory()) continue;
        } catch {
          // Subfolder doesn't exist on local — skip
          continue;
        }
        await fs.mkdir(dest, { recursive: true });
        // A link out of the project, or a holding copy that IS the local folder, would lose the files.
        if (!(await isInside(localDir, src)) || (await fs.realpath(src)) === (await fs.realpath(dest))) {
          res.status(409).json(
            errResponse(
              `Hold refused for '${sub}': it leads outside the project, or is the same folder as its holding copy. Local NOT modified.`,
              tree.state,
            ),
          );
          return;
        }
        copied.push(sub);
        const { proof, why } = await copyAndProve(src, dest, 'this Mac', 'the T7');
        // A folder with no files on either side has nothing to hold: it is left where it is.
        if (proof.problem === NO_FILES) {
          continue;
        }
        if (why) {
          res.status(500).json(
            errResponse(
              `Not held: in '${sub}', ${why}. Nothing was deleted. A partial copy is left in ${holdingDir} (${copied.join(', ')}).`,
              tree.state,
            ),
          );
          return;
        }
        proofs.push({ sub, proof });
      }

      // P3 Pass 2: ALL proofs passed — now delete from local.
      const removed: string[] = [];
      for (const { sub, proof } of proofs) {
        const result = await deleteProven(proof, localDir);
        if (!result.ok) {
          const moved = removed.length
            ? `Already moved to the T7, every file checked: ${removed.join(', ')}.`
            : result.after;
          res
            .status(500)
            .json(errResponse(`Not held: '${sub}': ${result.reason}. ${moved}`, tree.state));
          return;
        }
        removed.push(sub);
      }

      await logActivity(code, 'hold', tree.sizes.heavyTotal);
      res.json(okResponse('held'));
    } catch (error) {
      console.error(`[storage-panel] hold error for ${code}:`, error);
      res.status(500).json(errResponse(String(error)));
    }
  });

  // -------------------------------------------------------------------------
  // POST /:code/restore-held
  // Bring back whatever the held copy has that isn't here. HOLDING copy stays.
  // -------------------------------------------------------------------------
  router.post('/:code/restore-held', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    if (!isValidCode(code)) {
      res.status(400).json(errResponse('Invalid project code'));
      return;
    }
    const config = getConfig();
    const { projectsRoot, holdingRoot, publishedRoot } = resolveRoots(config);

    if (!projectsRoot) {
      res.status(400).json(errResponse('projectsRootDirectory not configured'));
      return;
    }
    if (!holdingRoot) {
      res.status(400).json(errResponse('holdingPath not configured'));
      return;
    }

    const localDir = path.join(projectsRoot, code);
    const holdingDir = path.join(holdingRoot, code);

    try {
      if (!(await checkSsdMounted(holdingRoot))) {
        res.status(400).json(errResponse('Holding SSD is not mounted'));
        return;
      }

      const tree = await getStorageTree(code, {
        projectsRoot,
        holdingRoot,
        publishedRoot,
      });

      // P8: refuse when storage is degraded
      if (tree.degraded) {
        res.status(409).json(
          errResponse(
            `Project is in a degraded storage state; resolve manually before mutating. Details: ${tree.error ?? 'unknown'}`,
            tree.state,
          ),
        );
        return;
      }

      if (tree.state !== 'held') {
        res.status(400).json(
          errResponse(`Cannot restore-held: project is in state '${tree.state}'`, tree.state),
        );
        return;
      }

      // Everything in the held copy that isn't here. A file already here is never overwritten.
      const failed = await copyInto(holdingDir, localDir, ['--ignore-existing']);
      if (failed) {
        res.status(500).json(errResponse(`Restore failed: ${String(failed)}`, tree.state));
        return;
      }

      await logActivity(code, 'restore-held', tree.sizes.heldTotal);
      res.json(okResponse('active'));
    } catch (error) {
      console.error(`[storage-panel] restore-held error for ${code}:`, error);
      res.status(500).json(errResponse(String(error)));
    }
  });

  // -------------------------------------------------------------------------
  // POST /:code/archive
  // Copy WHOLE local folder → PUBLISHED/<brand>/<code>/ (flat, no buckets),
  // prove every file, then delete local folder entirely.
  //
  // P1: refuse when PUBLISHED destination already has real content.
  // P4: every file fingerprinted on both sides (utils/provenCopy.ts).
  // -------------------------------------------------------------------------
  router.post('/:code/archive', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    if (!isValidCode(code)) {
      res.status(400).json(errResponse('Invalid project code'));
      return;
    }
    const config = getConfig();
    const { projectsRoot, holdingRoot, publishedRoot } = resolveRoots(config);

    if (!projectsRoot) {
      res.status(400).json(errResponse('projectsRootDirectory not configured'));
      return;
    }
    if (!publishedRoot) {
      res.status(400).json(errResponse('publishedPath not configured'));
      return;
    }

    const localDir = path.join(projectsRoot, code);
    const publishedDir = path.join(publishedRoot, code);

    try {
      if (!(await checkSsdMounted(publishedRoot))) {
        res.status(400).json(errResponse('Published SSD is not mounted'));
        return;
      }

      // Not while we can't tell what the holding drive has of this project.
      if (holdingRoot && (await holdingHas(holdingRoot, code)) === 'unknown') {
        res.status(409).json(errResponse(CANT_CHECK_HOLDING));
        return;
      }

      const tree = await getStorageTree(code, {
        projectsRoot,
        holdingRoot,
        publishedRoot,
      });

      // P8: refuse when storage is degraded
      if (tree.degraded) {
        res.status(409).json(
          errResponse(
            `Project is in a degraded storage state; resolve manually before mutating. Details: ${tree.error ?? 'unknown'}`,
            tree.state,
          ),
        );
        return;
      }

      if (tree.state === 'archived') {
        res.status(400).json(errResponse('Already archived', tree.state));
        return;
      }
      // Also allow archive from `held` state but the local folder must still
      // exist with its light content. For simplicity in WU1, require `active`
      // — `held → archive` shortcut is a UI concern (WU2) that restores first.
      if (tree.state !== 'active') {
        res.status(400).json(
          errResponse(`Cannot archive: project is in state '${tree.state}' (restore first)`, tree.state),
        );
        return;
      }

      // P1: refuse when the PUBLISHED destination already has real content.
      if (await pathExists(publishedDir)) {
        const existing = await getDirStats(publishedDir);
        if (existing.fileCount > 0) {
          res.status(409).json(errResponse(PUBLISHED_HAS_CONTENT, tree.state));
          return;
        }
      }

      const { proof, why } = await copyAndProve(localDir, publishedDir, 'this Mac', 'the T7');
      if (why) {
        res.status(500).json(
          errResponse(
            `Not archived: ${why}. Nothing was deleted. A partial copy is left at ${publishedDir}.`,
            tree.state,
          ),
        );
        return;
      }

      const result = await deleteProven(proof, projectsRoot);
      if (!result.ok) {
        res.status(500).json(
          errResponse(
            `Not archived: ${result.reason}. ${result.after} The copy is left at ${publishedDir}.`,
            tree.state,
          ),
        );
        return;
      }

      await logActivity(code, 'archive', tree.sizes.localTotal);
      res.json(okResponse('archived'));
    } catch (error) {
      console.error(`[storage-panel] archive error for ${code}:`, error);
      res.status(500).json(errResponse(String(error)));
    }
  });

  // -------------------------------------------------------------------------
  // POST /:code/unarchive
  // Copy whole PUBLISHED folder → local. T7 copy stays.
  //
  // P2: refuse when local dir already exists (even empty shell).
  // -------------------------------------------------------------------------
  router.post('/:code/unarchive', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    if (!isValidCode(code)) {
      res.status(400).json(errResponse('Invalid project code'));
      return;
    }
    const config = getConfig();
    const { projectsRoot, holdingRoot, publishedRoot } = resolveRoots(config);

    if (!projectsRoot) {
      res.status(400).json(errResponse('projectsRootDirectory not configured'));
      return;
    }
    if (!publishedRoot) {
      res.status(400).json(errResponse('publishedPath not configured'));
      return;
    }

    const localDir = path.join(projectsRoot, code);
    const publishedDir = path.join(publishedRoot, code);

    try {
      if (!(await checkSsdMounted(publishedRoot))) {
        res.status(400).json(errResponse('Published SSD is not mounted'));
        return;
      }

      const tree = await getStorageTree(code, {
        projectsRoot,
        holdingRoot,
        publishedRoot,
      });

      // P8: refuse when storage is degraded
      if (tree.degraded) {
        res.status(409).json(
          errResponse(
            `Project is in a degraded storage state; resolve manually before mutating. Details: ${tree.error ?? 'unknown'}`,
            tree.state,
          ),
        );
        return;
      }

      if (tree.state !== 'archived') {
        res.status(400).json(
          errResponse(`Cannot unarchive: project is in state '${tree.state}'`, tree.state),
        );
        return;
      }

      // P2: refuse when local dir already exists at all.
      if (await pathExists(localDir)) {
        res.status(409).json(
          errResponse(
            'Local folder already exists; resolve manually before unarchiving',
            tree.state,
          ),
        );
        return;
      }

      const failed = await copyInto(publishedDir, localDir);
      if (failed) throw failed;

      await logActivity(code, 'unarchive', tree.sizes.archivedTotal);
      res.json(okResponse('active'));
    } catch (error) {
      console.error(`[storage-panel] unarchive error for ${code}:`, error);
      res.status(500).json(errResponse(String(error)));
    }
  });

  // -------------------------------------------------------------------------
  // POST /:code/held-archive — Held → Archived, in one go:
  //   1) bring back everything in the held copy that isn't here (never overwriting)
  //   2) copy the whole project to PUBLISHED and prove it
  //   3) prove that everything in the held copy is in PUBLISHED
  //   4) only with both proofs good: delete local, then holding
  // -------------------------------------------------------------------------
  router.post('/:code/held-archive', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    if (!isValidCode(code)) {
      res.status(400).json(errResponse('Invalid project code'));
      return;
    }
    const config = getConfig();
    const { projectsRoot, holdingRoot, publishedRoot } = resolveRoots(config);

    if (!projectsRoot) {
      res.status(400).json(errResponse('projectsRootDirectory not configured'));
      return;
    }
    if (!holdingRoot) {
      res.status(400).json(errResponse('holdingPath not configured'));
      return;
    }
    if (!publishedRoot) {
      res.status(400).json(errResponse('publishedPath not configured'));
      return;
    }

    const localDir = path.join(projectsRoot, code);
    const holdingDir = path.join(holdingRoot, code);
    const publishedDir = path.join(publishedRoot, code);

    try {
      if (!(await checkSsdMounted(holdingRoot))) {
        res.status(400).json(errResponse('Holding SSD is not mounted'));
        return;
      }
      if (!(await checkSsdMounted(publishedRoot))) {
        res.status(400).json(errResponse('Published SSD is not mounted'));
        return;
      }

      const tree = await getStorageTree(code, { projectsRoot, holdingRoot, publishedRoot });

      // P8: refuse when storage is degraded
      if (tree.degraded) {
        res.status(409).json(
          errResponse(
            `Project is in a degraded storage state; resolve manually before mutating. Details: ${tree.error ?? 'unknown'}`,
            tree.state,
          ),
        );
        return;
      }
      if (tree.state !== 'held') {
        res.status(400).json(
          errResponse(`Cannot held-archive: project is in state '${tree.state}'`, tree.state),
        );
        return;
      }
      if (await pathExists(publishedDir)) {
        const existing = await getDirStats(publishedDir);
        if (existing.fileCount > 0) {
          res.status(409).json(errResponse(PUBLISHED_HAS_CONTENT, tree.state));
          return;
        }
      }

      const refuse = (why: string, left: string, after = NOTHING_DELETED) => {
        res.status(500).json(errResponse(`Not archived: ${why}. ${after}${left}`, tree.state));
      };

      const failed = await copyInto(holdingDir, localDir, ['--ignore-existing']);
      if (failed) {
        const check = await proveContained(holdingDir, localDir);
        refuse(
          check.unreadable.length
            ? whyNot(check, 'the T7', 'this Mac')
            : `the held files could not be brought back (${String(failed)})`,
          '',
        );
        return;
      }

      const published = await copyAndProve(localDir, publishedDir, 'this Mac', 'the T7');
      const left = ` A partial copy is left at ${publishedDir}.`;
      if (published.why) {
        refuse(published.why, left);
        return;
      }
      const held = await proveContained(holdingDir, publishedDir);
      if (!held.ok) {
        refuse(whyNot(held, 'the held copy', 'the archive'), left);
        return;
      }

      const local = await deleteProven(published.proof, projectsRoot);
      if (!local.ok) {
        refuse(local.reason, left, local.after);
        return;
      }
      const holdingGone = await deleteProven(held, holdingRoot);
      if (!holdingGone.ok) {
        res.status(500).json(
          errResponse(
            `Archived, and the local folder deleted, but the held copy was not removed: ${holdingGone.reason}. ${holdingGone.after} It is at ${holdingDir}.`,
          ),
        );
        return;
      }

      await logActivity(code, 'held-archive', tree.sizes.heldTotal + tree.sizes.localTotal);
      res.json(okResponse('archived'));
    } catch (error) {
      console.error(`[storage-panel] held-archive error for ${code}:`, error);
      res.status(500).json(errResponse(String(error)));
    }
  });

  // -------------------------------------------------------------------------
  // GET /:code/storage-activity?limit=10 — WU5: recent activity for project.
  // Returns most-recent-first. Tolerant of missing log file (returns []).
  // -------------------------------------------------------------------------
  router.get('/:code/storage-activity', async (req: Request, res: Response) => {
    const code = queryString(req.params.code);
    if (!isValidCode(code)) {
      res.status(400).json({ success: false, error: 'Invalid project code', entries: [] } satisfies StorageActivityResponse);
      return;
    }
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 100) : 10;
    try {
      const entries = await readStorageActivity({
        projectCode: code,
        limit,
        logPath: getLogPath(),
      });
      res.json({ success: true, entries } satisfies StorageActivityResponse);
    } catch (error) {
      console.error(`[storage-panel] storage-activity error for ${code}:`, error);
      res.status(500).json({ success: false, error: String(error), entries: [] } satisfies StorageActivityResponse);
    }
  });

  return router;
}
