import { Router, type RequestHandler } from 'express';
import { ROUTES, isVerbRoute } from '../events/routeTable.js';

/**
 * What FliHub is doing that a restart would break (brief strip-fixes, 7 Dec 2026): FliStudio's auto-update asks
 * `system.status` and updates FliHub only while this list is empty. App-local: the work it counts (FliHub's routes,
 * its transcription queue) is FliHub's own; the shape is fli-core's `SystemStatus.busy`.
 *
 * Counted:
 *  - a call still running on one of `LONG_VERBS`: filing a take, renumbering takes, the storage copies to and from
 *    the holding / archive drive (rsync), a thumbnail zip import. Through the web route or `POST /api/rpc` alike
 *    (the door runs the route through the app, so it passes here too);
 *  - the transcription FliHub is sending to FliTools or waiting on, and the ones still in its queue (the queue is in
 *    memory: a restart forgets it).
 * Left out: the aspect and sound checks on a new take (short, and run again on the next scan), FliTools' pass-2
 * upgrades (their watch is saved to `.transcript-follow.json` and survives a restart), the folder watchers.
 */

export interface BusyItem {
  what: string;
  since?: string;
}

/** The verbs whose call, while it runs, is work a restart would break; the words say what. */
export const LONG_VERBS: Readonly<Record<string, string>> = {
  'take.promote': 'filing a take into the project',
  'segment.apply': 'renumbering takes',
  'take.move': 'moving takes to another project',
  'take.move.undo': 'putting moved takes back',
  'storage.hold': 'copying a project to the holding drive',
  'storage.restore': 'copying held files back from the holding drive',
  'storage.archive': 'copying a project to the archive',
  'storage.unarchive': 'copying a project back from the archive',
  'storage.archive-held': 'archiving a held project',
  'storage.hold.restore': 'copying held files back from the holding drive',
  'storage.batch.offload': 'copying projects to the holding drive',
  'thumb.import': 'importing thumbnails',
};

/** The calls running now. */
export interface BusyTracker {
  middleware: RequestHandler;
  now: () => BusyItem[];
}

export function createBusyTracker(clock: () => Date = () => new Date()): BusyTracker {
  const live = new Map<number, BusyItem>();
  let next = 0;
  const table = Router();
  for (const route of ROUTES) {
    if (!isVerbRoute(route)) continue;
    const what = LONG_VERBS[route.verb];
    if (!what) continue;
    const method = route.method.toLowerCase() as 'get' | 'post' | 'put' | 'patch' | 'delete';
    table[method](route.path, (_req, res, go) => {
      const id = next++;
      live.set(id, { what, since: clock().toISOString() });
      const end = () => live.delete(id);
      res.once('finish', end);
      res.once('close', end);
      go('router'); // first match only
    });
  }
  return {
    middleware: (req, res, go) => {
      if (req.method === 'OPTIONS') return go();
      table(req, res, () => go());
    },
    now: () => [...live.values()],
  };
}

/** The transcription FliHub is running (sending to FliTools or waiting on) and the ones queued behind it. */
export function transcriptionBusy(
  active: { videoFilename: string; startedAt?: string } | null,
  queued: number
): BusyItem[] {
  const items: BusyItem[] = [];
  if (active)
    items.push({
      what: `transcribing ${active.videoFilename}`,
      ...(active.startedAt ? { since: active.startedAt } : {}),
    });
  if (queued > 0)
    items.push({
      what: `${queued} ${queued === 1 ? 'recording' : 'recordings'} waiting to be transcribed`,
    });
  return items;
}
