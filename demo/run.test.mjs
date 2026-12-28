/** Start, stop and reset on a tiny made-up app: what is stopped, what is left alone, and what two callers at once get. */
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const RUN = path.join(import.meta.dirname, 'run.mjs');
const skip = process.platform !== 'darwin';

const freePort = () =>
  new Promise((r) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => r(port));
    });
  });

/** Every process whose command line names this folder. */
const naming = (folder) =>
  execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8', maxBuffer: 1 << 26 })
    .split('\n')
    .filter((line) => line.includes(folder))
    .map((line) => Number.parseInt(line, 10))
    .filter((pid) => pid !== process.pid);

/** A home of its own with a two-process app in it; `run(verb, env)` answers { code, said }. */
async function tiny(t) {
  const home = realpathSync(mkdtempSync(path.join(tmpdir(), 'fli-demo-run-')));
  const ports = { server: await freePort(), client: await freePort() };
  const dir = path.join(home, 'fli-demo', 'tiny');
  // The first process answers from a child, as tsx does.
  writeFileSync(
    path.join(home, 'app.mjs'),
    // It ends itself when its folder is gone, or after three minutes: a run that is cut off cleans nothing up.
    `import { spawn } from 'node:child_process'; import http from 'node:http'; import { existsSync } from 'node:fs';
     const born = Date.now();
     setInterval(() => { if (!existsSync(process.argv[1]) || Date.now() - born > 180_000) process.exit(); }, 500);
     if (process.argv[3]) spawn(process.execPath, [process.argv[1], process.argv[2]], { stdio: 'inherit' });
     else http.createServer((q, s) => s.end('ok')).listen(+process.argv[2], '127.0.0.1');`
  );
  writeFileSync(
    path.join(home, 'demo.mjs'),
    `import { mkdirSync, writeFileSync } from 'node:fs';
     import { main } from ${JSON.stringify(RUN)};
     const ports = ${JSON.stringify(ports)}, dir = ${JSON.stringify(dir)}, home = ${JSON.stringify(home)};
     const env = { HOME: dir + '/home', PATH: process.env.PATH };
     const p = (name, port, ...more) => ({ name, env, cwd: dir, command: [process.execPath, home + '/app.mjs', String(port), ...more] });
     const made = (v) => writeFileSync(dir + '/home/made', v);
     await main({ app: 'tiny', sets: ['one', 'two'], ports,
       extras: { more: { set: 'two', run: async () => writeFileSync(dir + '/home/more', 'x') } }, url: 'http://127.0.0.1:' + ports.client, healthPath: '/', writable: [], readable: [home],
       offUrls: [], secretFiles: () => [], brandPaths: () => [dir + '/home/x'],
       processes: () => [p('server', ports.server, 'child'), p('client', ports.client)],
       seedFiles: async (l, set) => { mkdirSync(dir + '/home', { recursive: true }); made(set ?? 'x'); } });`
  );
  const run = (verb, env = {}) =>
    new Promise((r) =>
      execFile(
        process.execPath,
        [path.join(home, 'demo.mjs'), ...verb.split(' ')],
        { env: { ...process.env, HOME: home, ...env } },
        (e, out, err) => r({ code: e ? e.code : 0, said: out + err })
      )
    );
  const holders = () =>
    Object.values(ports).flatMap((port) => {
      try {
        return execFileSync('lsof', ['-nP', '-t', `-iTCP:${port}`, '-sTCP:LISTEN'], {
          encoding: 'utf8',
        })
          .split('\n')
          .filter(Boolean)
          .map(Number);
      } catch {
        return [];
      }
    });
  const clean = () => {
    // By folder, not by port: the process that starts the port holder never holds a port.
    for (const pid of naming(home)) {
      try {
        process.kill(pid, 'SIGKILL');
      } catch {
        // already gone
      }
    }
    rmSync(home, { recursive: true, force: true });
  };
  t.after(clean);
  return { run, holders, clean, home, ports, dir, root: path.dirname(dir) };
}

test('a shell in another time zone or language still stops it', { skip }, async (t) => {
  const a = await tiny(t);
  assert.equal((await a.run('start', { LANG: 'en_US.UTF-8' })).code, 0);
  const stop = await a.run('stop', { LANG: 'en_AU.UTF-8', TZ: 'Asia/Tokyo' });
  assert.match(stop.said, /^stopped/m);
  assert.deepEqual(a.holders(), []);
});

test('what a dead first process left behind is stopped too', { skip }, async (t) => {
  const a = await tiny(t);
  await a.run('start');
  const [first] = JSON.parse(readFileSync(path.join(a.dir, 'run', 'pids.json'), 'utf8'));
  process.kill(first.pid, 'SIGKILL');
  await a.run('stop');
  assert.deepEqual(a.holders(), []);
});

test('two starts at once: one copy, and stop ends it', { skip }, async (t) => {
  const a = await tiny(t);
  const both = await Promise.all([a.run('start'), a.run('start')]);
  assert.deepEqual(both.map((b) => b.code).sort(), [0, 1], both.map((b) => b.said).join('\n'));
  assert.equal(a.holders().length, 2);
  assert.equal((await a.run('stop')).code, 0);
  assert.deepEqual(a.holders(), []);
});

test('a lock whose owner died does not block the next start', { skip }, async (t) => {
  const a = await tiny(t);
  mkdirSync(a.root, { recursive: true });
  writeFileSync(path.join(a.root, '.tiny.lock'), JSON.stringify({ pid: 999999, started: 'x' }));
  assert.equal((await a.run('start')).code, 0);
});

test(
  'reset with a stranger on the port: refuses, empties nothing, stops nobody',
  { skip },
  async (t) => {
    const a = await tiny(t);
    await a.run('start');
    await a.run('stop');
    const stranger = createServer();
    await new Promise((r) => stranger.listen(a.ports.server, '127.0.0.1', r));
    t.after(() => stranger.close());
    const reset = await a.run('reset');
    assert.equal(reset.code, 1);
    assert.match(reset.said, /not stopped: port/);
    assert.ok(existsSync(path.join(a.dir, 'home', 'made')));
    assert.ok(stranger.listening);
  }
);

const made = (a) => readFileSync(path.join(a.dir, 'home', 'made'), 'utf8');

test('a first start loads the first set and status names it', { skip }, async (t) => {
  const a = await tiny(t);
  await a.run('start');
  assert.equal(made(a), 'one');
  assert.match((await a.run('status')).said, /^set: one$/m);
});

test('reset with a name loads that set; without one, the loaded set again', { skip }, async (t) => {
  const a = await tiny(t);
  assert.equal((await a.run('reset two')).code, 0);
  assert.equal(made(a), 'two');
  writeFileSync(path.join(a.dir, 'home', 'changed-while-filming'), 'x');
  assert.equal((await a.run('reset')).code, 0);
  assert.equal(made(a), 'two');
  assert.ok(!existsSync(path.join(a.dir, 'home', 'changed-while-filming')));
  assert.match((await a.run('status')).said, /^set: two$/m);
});

test('an unknown set name changes nothing and lists the names', { skip }, async (t) => {
  const a = await tiny(t);
  await a.run('reset two');
  writeFileSync(path.join(a.dir, 'home', 'keep'), 'x');
  const said = await a.run('reset three');
  assert.equal(said.code, 1);
  assert.match(said.said, /one, two/);
  assert.equal(made(a), 'two');
  assert.ok(existsSync(path.join(a.dir, 'home', 'keep')));
});

test('a copy seeded before sets had names is made again', { skip }, async (t) => {
  const a = await tiny(t);
  await a.run('reset two');
  rmSync(path.join(a.dir, '.set'), { force: true });
  writeFileSync(path.join(a.dir, 'home', 'old-world'), 'x');
  await a.run('start');
  assert.equal(made(a), 'one');
  assert.ok(!existsSync(path.join(a.dir, 'home', 'old-world')));
});

test('an extra runs only on its own set', { skip }, async (t) => {
  const a = await tiny(t);
  await a.run('start');
  const refused = await a.run('more');
  assert.equal(refused.code, 1);
  assert.match(refused.said, /reset two/);
  assert.ok(!existsSync(path.join(a.dir, 'home', 'more')));
  await a.run('reset two');
  assert.equal((await a.run('more')).code, 0);
  assert.ok(existsSync(path.join(a.dir, 'home', 'more')));
});

test('cleanup leaves no process of a copy that was never stopped', { skip }, async (t) => {
  const a = await tiny(t);
  assert.equal((await a.run('start')).code, 0);
  assert.ok(naming(a.home).length >= 3, 'the copy is running');
  a.clean();
  for (let i = 0; i < 25 && naming(a.home).length; i++)
    await new Promise((r) => setTimeout(r, 200));
  assert.deepEqual(naming(a.home), []);
});
