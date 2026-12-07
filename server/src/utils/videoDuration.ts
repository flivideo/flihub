import { execFile } from 'child_process';

/**
 * NFR-7: Get video duration using ffprobe
 * Returns duration in seconds, or null if ffprobe is unavailable or file is unreadable
 *
 * AUD-03: the path goes to ffprobe as one argument (execFile, no shell), so a take name with
 * `$(…)`, backticks or quotes runs nothing and still measures.
 */
export function getVideoDuration(filePath: string): Promise<number | null> {
  return new Promise((resolve) => {
    execFile(
      'ffprobe',
      ['-v', 'quiet', '-show_entries', 'format=duration', '-of', 'csv=p=0', filePath],
      (error, stdout) => {
        if (error) {
          // ffprobe not installed or file not readable
          return resolve(null);
        }
        const seconds = parseFloat(String(stdout).trim());
        resolve(isNaN(seconds) ? null : seconds);
      }
    );
  });
}
