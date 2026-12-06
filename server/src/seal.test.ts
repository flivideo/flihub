// AS-13a: a test run is sealed. Fails when a run can write into the real home or post to the live event / trace
// service (scripts/vitest-seal-*.ts, listed in the shared, client and server vitest configs).
import { existsSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const realHome = realpathSync(os.userInfo().homedir);
const insideRealHome = (p: string) => {
  const r = realpathSync(p);
  return r === realHome || r.startsWith(realHome + path.sep);
};

describe('sealed test run (AS-13a)', () => {
  it('home is a temp folder, not the real home', () => {
    expect(insideRealHome(os.homedir())).toBe(false);
  });

  it('a write to a default home path lands outside the real home', () => {
    const name = `seal-probe-${process.pid}-${Date.now()}`;
    const dir = path.join(os.homedir(), '.fli');
    // Checked before writing, so an unsealed run fails here instead of leaving a file in the real ~/.fli.
    expect(insideRealHome(os.homedir())).toBe(false);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, name), 'probe');
    expect(insideRealHome(dir)).toBe(false);
    expect(existsSync(path.join(realHome, '.fli', name))).toBe(false);
  });

  it('the event and trace addresses are off', () => {
    expect(process.env['FLI_EVENTS_URL']).toBe('off');
    expect(process.env['FLI_TOOLTRAIL_URL']).toBe('off');
  });
});
