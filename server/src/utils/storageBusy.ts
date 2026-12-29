// While a project's copy is being proved and removed, nothing of FliHub's own writes into it. One server
// process, so a mark in memory is enough. (The `dam` command is another program and is not covered.)
import { realpathSync } from 'fs';
import path from 'path';
import type { Response } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import { isMoving } from './projectLock.js';

export const BUSY_MESSAGE = 'This project is being copied to the T7; try again in a moment.';

export const MOVING_MESSAGE = 'Takes are moving in or out of this project; try again in a moment.';

export class ProjectBusyError extends Error {
  constructor() {
    super(BUSY_MESSAGE);
    this.name = 'ProjectBusyError';
  }
}

const busy = new Map<string, number>();
const writes = new Map<string, Set<Promise<unknown>>>();
const queue = new Map<string, Promise<unknown>>();

/** The folder with links followed, whether or not it exists yet. */
function folderKey(dir: string): string {
  let rest = '';
  for (let at = path.resolve(dir); ; at = path.dirname(at)) {
    try {
      return path.join(realpathSync.native(at), rest);
    } catch {
      if (at === path.dirname(at)) return path.resolve(dir);
      rest = path.join(path.basename(at), rest);
    }
  }
}

export const isBusy = (projectDir: string) => busy.has(folderKey(projectDir));

/**
 * Run a storage job on a project: it is marked busy, writes already under way are finished first, and jobs
 * on the same project take turns, so two buttons at once never work on the same files.
 */
export async function whileBusy<T>(projectDir: string, job: () => Promise<T>): Promise<T> {
  // The other half of the move's own check: both look and mark with no gap.
  if (isMoving(projectDir)) throw new AppError(MOVING_MESSAGE, 409);
  const key = folderKey(projectDir);
  busy.set(key, (busy.get(key) ?? 0) + 1);
  const mine = (queue.get(key) ?? Promise.resolve())
    .catch(() => undefined)
    .then(async () => {
      await Promise.allSettled([...(writes.get(key) ?? [])]);
      return job();
    });
  queue.set(key, mine);
  try {
    return await mine;
  } finally {
    const left = busy.get(key)! - 1;
    if (left) busy.set(key, left);
    else busy.delete(key);
    if (queue.get(key) === mine) queue.delete(key);
  }
}

/** Do a write into a project, unless it is busy. The check and the registration happen with no gap. */
export async function writingTo(projectDir: string, write: () => Promise<void>): Promise<void> {
  const key = folderKey(projectDir);
  if (busy.has(key)) throw new ProjectBusyError();
  const running = write();
  const set = writes.get(key) ?? new Set();
  writes.set(key, set.add(running));
  try {
    await running;
  } finally {
    set.delete(running);
    if (!set.size) writes.delete(key);
  }
}

/** For a route's catch: answers 409 with the sentence, and says it did. */
export function answeredBusy(res: Response, error: unknown): boolean {
  if (!(error instanceof ProjectBusyError)) return false;
  res.status(409).json({ success: false, error: BUSY_MESSAGE });
  return true;
}
