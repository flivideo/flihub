/**
 * Hold deletes local files after checking the copy. Until David has tried it and says so, it runs only
 * on a throwaway project that was opted in by hand (1 Dec 2026). Two marks, both needed:
 *   1. the folder name has the word `throwaway` (`z99-throwaway-hold`);
 *   2. the folder holds a file named `.flihub-allow-hold-delete`.
 * There is no global switch on purpose: one setting would open every real project at once.
 */
import { promises as fs } from 'fs';
import path from 'path';

export const HOLD_OPT_IN_FILE = '.flihub-allow-hold-delete';
const THROWAWAY = /(^|-)throwaway(-|$)/;

/** Why Hold may not delete from this project, or null when it may. Anything unreadable is a refusal. */
export async function holdDeleteRefusal(
  projectsRoot: string,
  code: string
): Promise<string | null> {
  const how =
    `Hold deletes local files and is switched off for real projects until it has been tried. ` +
    `It runs only on a folder with "throwaway" in its name that holds a file named ${HOLD_OPT_IN_FILE}.`;
  if (!THROWAWAY.test(code)) return how;
  const dir = path.join(projectsRoot, code);
  try {
    // A link wearing a throwaway name must not lead the delete into a real project.
    if (!(await fs.lstat(dir)).isDirectory()) return how;
    if (!(await fs.lstat(path.join(dir, HOLD_OPT_IN_FILE))).isFile()) return how;
  } catch {
    return how;
  }
  return null;
}

/**
 * Whether `target` is really inside `dir`, links followed: false for a folder reached through a link
 * that leaves the project.
 */
export async function isInside(dir: string, target: string): Promise<boolean> {
  const [base, real] = await Promise.all([fs.realpath(dir), fs.realpath(target)]);
  return real.startsWith(base + path.sep);
}
