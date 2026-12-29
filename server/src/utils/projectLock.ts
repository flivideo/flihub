/**
 * One change to a project's takes at a time, and the mark a move between two projects holds on both.
 * One server process, so memory is enough.
 */
import { realpathSync } from 'fs';
import path from 'path';

const running = new Map<string, Promise<unknown>>();
const moving = new Set<string>();

/** One name for a folder however it was typed (case, a symlinked root). */
const keyOf = (project: string) => {
  try {
    return realpathSync.native(project);
  } catch {
    return path.resolve(project);
  }
};

/** Run `work` after whatever is already queued on this project. */
export function serialized<T>(project: string, work: () => Promise<T>): Promise<T> {
  const key = keyOf(project);
  const next = (running.get(key) ?? Promise.resolve()).catch(() => undefined).then(work);
  running.set(key, next);
  return next.finally(() => {
    if (running.get(key) === next) running.delete(key);
  });
}

/** True while takes are moving into or out of this project. */
export const isMoving = (project: string): boolean => moving.has(keyOf(project));

/**
 * Hold both projects for a move, or answer null when either is already held. The check and the mark
 * happen with no gap, so of two presses at once one is told it is busy. Both queues are joined in sorted order.
 */
export function holdForMove<T>(a: string, b: string, work: () => Promise<T>): Promise<T> | null {
  const [first, second] = [keyOf(a), keyOf(b)].sort() as [string, string];
  if (moving.has(first) || moving.has(second)) return null;
  moving.add(first).add(second);
  return serialized(first, () => serialized(second, work)).finally(() => {
    moving.delete(first);
    moving.delete(second);
  });
}
