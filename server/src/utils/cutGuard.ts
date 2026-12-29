/**
 * The ONE answer to "is this take used by an edit?", for every change that renames or moves a take: FliCut's
 * cuts, FliEdit's edits, FliStudio's draft in either place and, where the change cannot follow it, FliHub's
 * own edit manifest.
 */
import fs from 'fs-extra';
import path from 'path';
import type { ProjectState } from '../../../shared/types.js';

const IN_ROOT = /^fli\.(cut|edit)\..+\.json$/;
const DRAFTS = ['.cache/flistudio/cut-draft.json', 'fli.studio.cut-draft.json'];

export interface CutFile {
  cut: string;
  strings: Set<string>;
}

/** Every string each of the project's cut files holds. An unreadable one holds `*`: every take. */
export async function cutReferences(project: string): Promise<CutFile[]> {
  const names = await fs.readdir(project).catch(() => [] as string[]);
  const files = names.filter((n) => IN_ROOT.test(n));
  for (const draft of DRAFTS) {
    if (await fs.pathExists(path.join(project, draft))) files.push(draft);
  }
  const out: CutFile[] = [];
  for (const cut of files) {
    const strings = new Set<string>();
    try {
      const walk = (v: unknown): void => {
        if (typeof v === 'string') strings.add(v);
        else if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === 'object') Object.values(v).forEach(walk);
      };
      walk(JSON.parse(await fs.readFile(path.join(project, cut), 'utf8')));
    } catch {
      // An unreadable cut can't be proved safe: treat it as referencing everything.
      strings.add('*');
    }
    out.push({ cut, strings });
  }
  return out;
}

/** The cut file that names this recording, or null. */
export function referencedBy(
  cuts: CutFile[],
  project: string,
  recordingsDir: string,
  filename: string
): string | null {
  const abs = path.join(recordingsDir, filename);
  const rel = path.relative(project, abs).split(path.sep).join('/');
  for (const { cut, strings } of cuts) {
    if (strings.has('*') || strings.has(abs) || strings.has(rel)) return cut;
    for (const s of strings) if (s.endsWith(`/${filename}`) || s === filename) return cut;
  }
  return null;
}

/** True when FliHub's edit manifest lists this recording as copied out to an edit folder. */
export function inEditManifest(state: ProjectState, filename: string): boolean {
  return Object.values(state.editManifest ?? {}).some((folder) =>
    (folder as { files?: Array<{ filename: string }> } | undefined)?.files?.some(
      (f) => f.filename === filename
    )
  );
}
