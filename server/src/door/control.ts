/**
 * `~/Library/Application Support/flihub/control.json`: the door's port and this run's token (fli-core's
 * shared shape, readable by this user only). A failure to write it is said and never stops FliHub: only
 * calls that must prove a person need it, and the screen is handed the token by the server itself.
 */
import { controlFilePath, removeControlFile, writeControlFile } from '@flivideo/core';
import { flihubVersion } from './describe.js';

const file = () => controlFilePath('flihub');

export async function publishControl(port: number, token: string): Promise<void> {
  try {
    await writeControlFile(file(), {
      port,
      url: `http://127.0.0.1:${port}`,
      token,
      pid: process.pid,
      startedAt: new Date().toISOString(),
      version: flihubVersion(),
    });
  } catch (error) {
    console.warn('[door] control.json was not written:', error);
  }
}

export async function withdrawControl(): Promise<void> {
  try {
    await removeControlFile(file());
  } catch (error) {
    console.warn('[door] control.json was not removed:', error);
  }
}
