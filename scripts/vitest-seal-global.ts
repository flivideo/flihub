// Sealed test run (AS-13a), run-wide half: one temp folder holds every test file's home, and is removed when the run
// ends, so a file whose tests were all skipped (its afterAll never runs) leaves nothing behind. The per-file half is
// scripts/vitest-seal-setup.ts, listed in `setupFiles`.
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export default function setup(): () => void {
  const root = mkdtempSync(path.join(os.tmpdir(), 'sealed-homes-'));
  process.env['SEALED_HOMES'] = root;
  return () => rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
