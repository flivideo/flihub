/** A chapter's transcripts as one text file, `NN-chapter.txt`: derived, so it can always be made again. */
import fs from 'fs-extra';
import path from 'path';

/** Write `NN-chapter.txt` from the chapter's takes, in sequence order. Null when there are none. */
export async function combineChapterTranscript(
  transcriptsDir: string,
  chapter: string
): Promise<{ filename: string; path: string; files: string[] } | null> {
  // Match files like "07-1-intro.txt" but not "07-chapter.txt"
  const pattern = new RegExp(`^${chapter}-(\\d+)-(.+)\\.txt$`);
  const sequence = (f: string) => parseInt(pattern.exec(f)?.[1] ?? '0', 10);
  const files = (await fs.readdir(transcriptsDir))
    .filter((f) => pattern.test(f))
    .sort((a, b) => sequence(a) - sequence(b));
  if (files.length === 0) return null;

  const parts: string[] = [];
  for (const f of files) {
    parts.push((await fs.readFile(path.join(transcriptsDir, f), 'utf-8')).trim());
  }
  const filename = `${chapter}-chapter.txt`;
  const combined = path.join(transcriptsDir, filename);
  await fs.writeFile(combined, parts.join('\n\n'), 'utf-8');
  return { filename, path: combined, files };
}
