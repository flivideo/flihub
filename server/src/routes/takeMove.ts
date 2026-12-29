/**
 * Move takes to another project of the same brand, and undo (utils/takeMove.ts). A refusal answers 409 with
 * `refused: { code, line, files }` and changes nothing on disk.
 */
import { Router, type Response } from 'express';
import type { Server } from 'socket.io';
import type { Config, TranscriptionJob } from '../../../shared/types.js';
import { currentCall, UNNAMED } from '../events/seam.js';
import { listBrands } from '../utils/brands.js';
import { expandPath, queryString } from '../utils/pathUtils.js';
import {
  defaultMovesDir,
  listMoves,
  moveTakes,
  undoMove,
  type MoveDeps,
  type MoveInput,
  type Refusal,
} from '../utils/takeMove.js';

export function createTakeMoveRoutes(
  getConfig: () => Config,
  io?: Server,
  getActiveJob?: () => TranscriptionJob | null,
  getQueue?: () => TranscriptionJob[]
): Router {
  const router = Router();
  const root = () => expandPath(getConfig().projectsRootDirectory || '');

  const deps = async (): Promise<MoveDeps> => {
    const config = getConfig();
    const brands = await listBrands(root());
    return {
      root: root(),
      movesDir: defaultMovesDir(),
      holdingRoot: config.holdingPath ? expandPath(config.holdingPath) : null,
      publishedRoot: config.publishedPath ? expandPath(config.publishedPath) : null,
      otherRoots: brands.filter((b) => !b.active).map((b) => b.root),
      activeJob: getActiveJob ? getActiveJob() : null,
      queue: getQueue ? getQueue() : [],
      by: currentCall()?.principal ?? UNNAMED,
    };
  };

  const refuse = (res: Response, refused: Refusal) => {
    res.status(409).json({ success: false, error: refused.line, refused });
  };
  const failed = (res: Response, error: unknown) => {
    console.error('[take-move] failed:', error);
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : String(error) });
  };
  const notConfigured = (res: Response) => {
    if (getConfig().projectsRootDirectory) return false;
    res.status(400).json({ success: false, error: 'projectsRootDirectory not configured' });
    return true;
  };

  /** POST /api/takes/move — `{ from, to, takes, place?, dryRun? }`. */
  router.post('/move', async (req, res) => {
    if (notConfigured(res)) return;
    const { from, to, takes, place, dryRun } = (req.body ?? {}) as MoveInput;
    try {
      const result = await moveTakes({ from, to, takes, place, dryRun: dryRun === true }, await deps());
      // The watcher only watches the open project; the other one's list changed too.
      if (result.moveId) io?.emit('recordings:changed');
      if (result.refused) return refuse(res, result.refused);
      res.json({ success: true, ...result });
    } catch (error) {
      failed(res, error);
    }
  });

  /** POST /api/takes/move/undo — `{ moveId? }`: the newest move when none is given. */
  router.post('/move/undo', async (req, res) => {
    if (notConfigured(res)) return;
    const { moveId } = (req.body ?? {}) as { moveId?: string };
    try {
      const result = await undoMove(moveId || undefined, await deps());
      io?.emit('recordings:changed');
      if (result.refused) return refuse(res, result.refused);
      res.json({ success: true, ...result });
    } catch (error) {
      failed(res, error);
    }
  });

  /** GET /api/takes/move/list?code= — this brand's moves, newest first. */
  router.get('/move/list', async (req, res) => {
    if (notConfigured(res)) return;
    const code = queryString(req.query.code) || undefined;
    try {
      res.json({ success: true, moves: await listMoves(code, defaultMovesDir(), root()) });
    } catch (error) {
      failed(res, error);
    }
  });

  return router;
}
