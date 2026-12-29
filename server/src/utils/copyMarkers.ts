// The note a job leaves at the top of a project copy until it has finished (names in provenCopy.ts).
// Each is on the drive itself before the job goes on, and so is its removal.
import { promises as fs } from 'fs';
import path from 'path';

async function sync(file: string) {
  const handle = await fs.open(file, 'r');
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}

export const hasMarker = (dir: string, name: string) =>
  fs.lstat(path.join(dir, name)).then(
    () => true,
    () => false
  );

export async function writeMarker(dir: string, name: string) {
  await fs.writeFile(path.join(dir, name), `${new Date().toISOString()}\n`);
  await sync(path.join(dir, name));
  await sync(dir);
}

export async function removeMarker(dir: string, name: string) {
  await fs.rm(path.join(dir, name), { force: true });
  await sync(dir);
}
