/** Each refusal of the demo copy's fence, on temp folders. `node --test demo/fence.test.mjs` */
import { execFileSync } from 'node:child_process';
import { userInfo } from 'node:os';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  MARKER,
  assertDemoFolder,
  fenceFaults,
  livePorts,
  markerText,
  sandboxProfile,
} from './fence.mjs';

const temp = (t) => {
  const d = mkdtempSync(path.join(os.tmpdir(), 'fli-demo-fence-'));
  t.after(() => rmSync(d, { recursive: true, force: true }));
  return d;
};

test('a folder is only the demo’s own when absent, empty or marked', (t) => {
  const root = temp(t);
  const dir = path.join(root, 'app');
  const ok = () => assertDemoFolder({ dir, root, app: 'app' });
  ok();
  mkdirSync(dir);
  ok();
  writeFileSync(path.join(dir, 'somebody-elses.txt'), 'x');
  assert.throws(ok, /does not hold its own/);
  writeFileSync(path.join(dir, MARKER), markerText('other'));
  assert.throws(ok, /does not hold its own/);
  writeFileSync(path.join(dir, MARKER), markerText('app'));
  ok();
  assert.throws(() => assertDemoFolder({ dir: root, root, app: 'app' }), /is not/);
});

test('a demo folder that is a link to somewhere else is refused', (t) => {
  const root = temp(t);
  const real = temp(t);
  writeFileSync(path.join(real, MARKER), markerText('app'));
  symlinkSync(real, path.join(root, 'app'));
  assert.throws(
    () => assertDemoFolder({ dir: path.join(root, 'app'), root, app: 'app' }),
    /is a link/
  );
});

const good = (dir) => ({
  dir,
  realHome: os.homedir(),
  env: { HOME: path.join(dir, 'home'), TOOL_URL: 'off' },
  ports: [7360],
  live: new Set([7150]),
  brandPaths: [path.join(dir, 'brand')],
  secretFiles: [path.join(dir, 'no-such-secret')],
  offUrls: ['TOOL_URL'],
});

test('a whole fence has no faults', (t) => {
  assert.deepEqual(fenceFaults(good(temp(t))), []);
});

test('each broken part of the fence is named', (t) => {
  const dir = temp(t);
  const outside = temp(t);
  writeFileSync(path.join(dir, 'secret'), 'x');
  symlinkSync(outside, path.join(dir, 'linked'));
  const cases = [
    [{ brandPaths: [] }, /no brand path/],
    [{ brandPaths: [outside] }, /brand path is outside/],
    [{ brandPaths: [path.join(dir, 'linked', 'x')] }, /brand path is outside/],
    [{ ports: [7150] }, /belongs to a live app/],
    [{ env: { HOME: outside } }, /HOME is not inside/],
    [
      { env: { HOME: path.join(dir, 'home'), TOOL_URL: 'http://127.0.0.1:7101' } },
      /TOOL_URL is not off/,
    ],
    [
      { env: { HOME: path.join(dir, 'home'), SOME_TOKEN: 'x' } },
      /carries a credential: SOME_TOKEN/,
    ],
    [{ secretFiles: [path.join(dir, 'secret')] }, /credential file exists/],
  ];
  for (const [change, says] of cases) {
    assert.match(fenceFaults({ ...good(dir), ...change }).join('\n'), says);
  }
});

test('live ports come from the registry; the demo rows do not count', (t) => {
  const file = path.join(temp(t), 'apps.json');
  writeFileSync(
    file,
    JSON.stringify({
      apps: [
        { key: 'thing', ports: { web: 4100 } },
        { key: 'thing-demo', ports: { web: 7360 } },
      ],
    })
  );
  const live = livePorts(file);
  assert.ok(live.has(4100) && live.has(7151));
  assert.ok(!live.has(7360));
  writeFileSync(file, 'not json');
  assert.throws(() => livePorts(file), /cannot read/);
});

test('the sandbox profile denies writing, reading, signalling and calling out, then allows only the demo', (t) => {
  const dir = temp(t);
  const p = sandboxProfile({ dir, writable: [], ports: [7360] });
  assert.match(p, /\(deny file-write\*\)\n/);
  assert.match(p, /\(deny file-read-data \(subpath "\/Users"\) \(subpath "\/Volumes"\)\)/);
  assert.match(p, /\(deny signal\)\n\(allow signal \(target same-sandbox\)\)/);
  assert.match(
    p,
    /\(deny network-outbound\)\n\(allow network-outbound \(remote ip "localhost:7360"\)\)/
  );
});

test('macOS itself refuses each of them', { skip: process.platform !== 'darwin' }, (t) => {
  const dir = temp(t);
  const profile = path.join(dir, 'p.sb');
  writeFileSync(profile, sandboxProfile({ dir, writable: [], ports: [7360] }));
  const elsewhere = temp(t);
  const probe = `
    const fs = require('fs');
    const t = (f) => { try { f(); return 'ALLOWED'; } catch (e) { return e.code; } };
    console.log(JSON.stringify({
      own: t(() => fs.writeFileSync(${JSON.stringify(path.join(dir, 'x'))}, 'x')),
      elsewhere: t(() => fs.writeFileSync(${JSON.stringify(path.join(elsewhere, 'x'))}, 'x')),
      home: t(() => fs.readdirSync(${JSON.stringify(userInfo().homedir)})),
      signal: t(() => process.kill(${process.pid}, 0)),
    }));`;
  const said = execFileSync(
    '/usr/bin/sandbox-exec',
    ['-f', profile, process.execPath, '-e', probe],
    {
      encoding: 'utf8',
      cwd: dir,
    }
  );
  assert.deepEqual(JSON.parse(said), {
    own: 'ALLOWED',
    elsewhere: 'EPERM',
    home: 'EPERM',
    signal: 'EPERM',
  });
});
