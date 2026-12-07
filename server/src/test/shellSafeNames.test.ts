/**
 * AUD-03 (codebase audit, 6 Dec 2026): file names must never reach a shell.
 *
 * A take named `a$(touch PWNED).mov` used to run `touch PWNED` when ffprobe measured it, and a
 * name with a `"` failed to measure. These tests put a fake `ffprobe` first on PATH (so no real
 * ffmpeg is needed and nothing is skipped), feed it hostile names, and check that nothing ran and
 * the duration still comes back.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { getVideoDuration } from '../utils/videoDuration.js';
import { openerFor } from '../routes/system.js';

let dir: string;
let binDir: string;
let oldPath: string | undefined;

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flihub-aud03-'));
  binDir = fs.mkdtempSync(path.join(os.tmpdir(), 'flihub-aud03-bin-'));
  // Fake ffprobe: prints 12.5 when its last argument is a file that exists, else fails.
  const fake = path.join(binDir, 'ffprobe');
  fs.writeFileSync(
    fake,
    '#!/bin/sh\nfor last; do :; done\nif [ -f "$last" ]; then echo 12.5; else exit 1; fi\n'
  );
  fs.chmodSync(fake, 0o755);
  oldPath = process.env.PATH;
  process.env.PATH = `${binDir}${path.delimiter}${oldPath ?? ''}`;
});

afterAll(() => {
  process.env.PATH = oldPath;
  fs.rmSync(dir, { recursive: true, force: true });
  fs.rmSync(binDir, { recursive: true, force: true });
});

const HOSTILE = [
  'a$(touch PWNED).mov',
  'b`touch PWNED`.mov',
  'c"; touch PWNED; echo ".mov',
  "d'quoted' name.mov",
  'e with spaces.mov',
];

describe('AUD-03 getVideoDuration never runs a shell', () => {
  for (const name of HOSTILE) {
    it(`measures ${JSON.stringify(name)} and runs nothing`, async () => {
      const file = path.join(dir, name);
      fs.writeFileSync(file, 'x');
      // A shell would run `touch PWNED` in the process cwd.
      const pwned = path.join(process.cwd(), 'PWNED');
      fs.rmSync(pwned, { force: true });
      const seconds = await getVideoDuration(file);
      const ran = fs.existsSync(pwned);
      fs.rmSync(pwned, { force: true });
      expect(ran).toBe(false);
      expect(seconds).toBe(12.5);
    });
  }
});

describe('AUD-03 the open/reveal commands pass the path as one argument', () => {
  const target = '/tmp/x $(touch PWNED) "q" `b`.mov';

  it('darwin: open <path>', () => {
    expect(openerFor('darwin', target)).toEqual({ cmd: 'open', args: [target] });
  });

  it('linux: xdg-open <path>', () => {
    expect(openerFor('linux', target)).toEqual({ cmd: 'xdg-open', args: [target] });
  });

  it('win32: explorer.exe <path>, no cmd.exe `start`', () => {
    expect(openerFor('win32', target)).toEqual({ cmd: 'explorer.exe', args: [target] });
  });

  it('unknown platform: null', () => {
    expect(openerFor('aix', target)).toBeNull();
  });
});

describe('AUD-03 fence: no shell-string exec in server/src', () => {
  it('only index.ts (fixed port number, no file names) may call exec/execSync', () => {
    const root = fileURLToPath(new URL('..', import.meta.url));
    const hits: string[] = [];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) {
          if (e.name !== 'test') walk(p);
        } else if (e.name.endsWith('.ts') && !e.name.endsWith('.test.ts')) {
          const src = fs.readFileSync(p, 'utf8');
          if (/import\s*\{[^}]*\b(exec|execSync)\b[^}]*\}\s*from\s*['"](node:)?child_process['"]/.test(src)) {
            hits.push(path.relative(root, p));
          }
        }
      }
    };
    walk(root);
    expect(hits.filter((h) => h !== 'index.ts')).toEqual([]);
  });
});
