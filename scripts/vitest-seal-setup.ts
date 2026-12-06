// Sealed test run (AS-13a): no test may write into the real home or post to the live event / trace service.
// Runs first in every test file (vitest `setupFiles`), before the code under test is imported:
// - HOME and the XDG folders point at a temp folder made for this file, so every default path (~/.fli,
//   ~/.config/appydave, ~/Library/Application Support/<app>) resolves inside it. It sits in the run's folder from the
//   seal globalSetup (scripts/vitest-seal-global.ts) (removed when the run ends), or in the temp folder when vitest was started without that.
// - FLI_EVENTS_URL and FLI_TOOLTRAIL_URL are `off`. A test that wants one starts a fake and sets the address itself.
// - git gets a test identity, since the real ~/.gitconfig is no longer read.
// The real home is read from the user database (os.userInfo), which HOME does not change. server/src/seal.test.ts proves it.
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll } from 'vitest';

const realHome = os.userInfo().homedir;
const sealedHome = mkdtempSync(path.join(process.env['SEALED_HOMES'] ?? os.tmpdir(), 'home-'));

process.env['HOME'] = sealedHome;
process.env['XDG_CONFIG_HOME'] = path.join(sealedHome, '.config');
process.env['XDG_DATA_HOME'] = path.join(sealedHome, '.local', 'share');
process.env['XDG_STATE_HOME'] = path.join(sealedHome, '.local', 'state');
process.env['XDG_CACHE_HOME'] = path.join(sealedHome, '.cache');
process.env['FLI_EVENTS_URL'] = 'off';
process.env['FLI_TOOLTRAIL_URL'] = 'off';
process.env['GIT_AUTHOR_NAME'] ??= 'Sealed Test';
process.env['GIT_AUTHOR_EMAIL'] ??= 'sealed-test@example.invalid';
process.env['GIT_COMMITTER_NAME'] ??= 'Sealed Test';
process.env['GIT_COMMITTER_EMAIL'] ??= 'sealed-test@example.invalid';

if (os.homedir() === realHome)
  throw new Error('test seal: os.homedir() is still the real home; refusing to run tests.');

afterAll(() =>
  rmSync(sealedHome, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
);
