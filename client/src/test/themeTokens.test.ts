import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Guard: a colour utility with no @theme token silently draws nothing (the element inherits
// its parent's colour: white-on-white inside the blue toolbar). Fails if any text/bg/border-
// utility for FliHub's warm palette has no matching --color-* token in index.css.
const SRC = join(__dirname, '..');
const PREFIX = '(?:text|bg|border|ring|divide|placeholder|fill|stroke|outline|from|to|via|caret|accent|decoration)';
const NAME = '((?:warm|surface|page|border-warm)[a-z-]*)';
const CLASS_RE = new RegExp(`(?<![\\w-])${PREFIX}-${NAME}(?:/\\d+)?(?![\\w-])`, 'g');

function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { if (f !== 'test' && f !== '__tests__') walk(p, out); }
    else if (/\.(tsx?|jsx?)$/.test(f) && !/\.test\./.test(f)) out.push(p);
  }
  return out;
}

describe('warm theme tokens', () => {
  it('every warm/surface/page colour utility used in client/src has a --color-* token', () => {
    const css = readFileSync(join(SRC, 'index.css'), 'utf8');
    const tokens = new Set([...css.matchAll(/--color-([a-z-]+)\s*:/g)].map((m) => m[1]));
    const missing = new Map<string, string>();
    for (const file of walk(SRC)) {
      const src = readFileSync(file, 'utf8');
      for (const m of src.matchAll(CLASS_RE)) {
        if (!tokens.has(m[1])) missing.set(m[0], file.replace(SRC, 'client/src'));
      }
    }
    expect([...missing].map(([c, f]) => `${c} (${f})`)).toEqual([]);
  });
});
