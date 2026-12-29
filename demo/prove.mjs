/**
 * `node demo/demo.mjs prove`: the evidence that this copy is fenced. Run on a build Mac, not while filming: it stops,
 * starts and resets the demo copy, and drives a headless browser. Prints what it measured; exits 1 on any failure.
 * Screenshots go to ~/dev/scratch/demo-shots (not in git).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { lstatSync, mkdirSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { health, layout, listeners, readSet, reset, start, status, stop } from './run.mjs';

const HOME = os.userInfo().homedir;
const REAL = [
  'dev/video-projects',
  '.config/appydave',
  '.fli',
  '.flihub',
  'Movies',
  'Downloads',
  'Library/Application Support/flistudio',
  'Library/Application Support/flihub',
].map((p) => path.join(HOME, p));

const sh = (cmd, args) => {
  try {
    return execFileSync(cmd, args, {
      encoding: 'utf8',
      maxBuffer: 1 << 26,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch (e) {
    return String(e.stdout ?? '');
  }
};

/** Name → size and time of everything under the real folders. */
function snapshot() {
  const seen = new Map();
  const walk = (p) => {
    let s;
    try {
      s = lstatSync(p);
    } catch {
      return;
    }
    if (s.isDirectory()) {
      let names = [];
      try {
        names = readdirSync(p);
      } catch {
        return;
      }
      for (const n of names) walk(path.join(p, n));
    } else seen.set(p, `${s.size}:${s.mtimeMs}`);
  };
  REAL.forEach(walk);
  return seen;
}

const tree = (pids) =>
  pids.flatMap((p) => [
    p,
    ...tree(
      sh('pgrep', ['-P', String(p)])
        .split('\n')
        .filter(Boolean)
        .map(Number)
    ),
  ]);

export async function prove(spec) {
  const l = layout(spec.app);
  const fails = [];
  const check = (ok, what) => {
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`);
    if (!ok) fails.push(what);
  };
  const neighbour = () =>
    Object.fromEntries(
      spec.neighbours.map((port) => [port, listeners(port).split('\n').join(',')])
    );

  const before = snapshot();
  const others = neighbour();
  console.log(`neighbours (port: pid) before: ${JSON.stringify(others)}`);
  console.log(
    `snapshot: ${before.size} files under ${REAL.map((p) => p.replace(HOME, '~')).join(', ')}`
  );

  console.log('\n== start, stop, start again, reset');
  const was = readSet(spec, l);
  await stop(spec);
  if (spec.proveSet && was !== spec.proveSet) await reset(spec, spec.proveSet);
  await start(spec);
  check((await health(spec)).server, 'start: healthy');
  await stop(spec);
  check(
    !(await health(spec)).server && !listeners(spec.ports.client),
    'stop: nothing left listening'
  );
  await start(spec);
  check((await health(spec)).client, 'start again: healthy');
  await reset(spec);
  check(await status(spec), 'reset while running: running again afterwards');

  console.log('\n== open files and connections of the demo processes');
  const pids = tree(
    Object.values(spec.ports).flatMap((p) => listeners(p).split('\n').filter(Boolean).map(Number))
  );
  const open = sh('lsof', ['-nP', '-p', pids.join(','), '-Fn'])
    .split('\n')
    .filter((n) => n.startsWith('n/'))
    .map((n) => n.slice(1));
  const repo = spec.repo;
  const outside = [
    ...new Set(
      open.filter(
        (f) =>
          (f.startsWith(`${HOME}/`) || f.startsWith('/Volumes')) &&
          !f.startsWith(`${l.dir}/`) &&
          f !== l.dir &&
          !f.startsWith(`${repo}/`) &&
          f !== repo &&
          !f.startsWith(`${HOME}/.nvm/`) &&
          // The build tool holds the parent folders of the two places above open; a folder's handle is no file in it.
          !`${repo}/`.startsWith(`${f}/`) &&
          !`${l.dir}/`.startsWith(`${f}/`)
      )
    ),
  ];
  check(
    outside.length === 0,
    `open files in a real folder: ${outside.length ? outside.join(', ') : 'none'} (${open.length} open names looked at)`
  );
  const links = sh('lsof', ['-nP', '-a', '-p', pids.join(','), '-iTCP', '-Fn'])
    .split('\n')
    .filter((n) => n.includes('->'));
  const ours = Object.values(spec.ports);
  const strays = links.filter((n) => {
    const [from, to] = n.slice(1).split('->');
    const port = (a) => Number(a.slice(a.lastIndexOf(':') + 1));
    return (
      !/^(127\.0\.0\.1|\[::1\])/.test(to) ||
      (!ours.includes(port(from)) && !ours.includes(port(to)))
    );
  });
  check(
    strays.length === 0,
    `server connections other than to the demo's own ports: ${strays.join(', ') || 'none'}`
  );

  console.log('\n== the sandbox itself (a probe run under the same profile)');
  const probe = `
    const fs = require('fs'), net = require('net');
    const t = (f) => { try { f(); return 'ALLOWED'; } catch (e) { return e.code; } };
    const c = (host, port) => new Promise((r) => { const s = net.connect({ host, port });
      s.on('connect', () => { s.destroy(); r('ALLOWED'); }); s.on('error', (e) => r(e.code)); });
    (async () => console.log(JSON.stringify({
      readRealRegistry: t(() => fs.readdirSync(${JSON.stringify(path.join(HOME, '.config', 'appydave'))})),
      readRealProjects: t(() => fs.readdirSync(${JSON.stringify(path.join(HOME, 'dev', 'video-projects'))})),
      writeInRealHome: t(() => { const f = ${JSON.stringify(path.join(HOME, 'fli-demo-probe'))}; fs.writeFileSync(f, 'x'); fs.rmSync(f); }),
      connectOtherLocalPort: await c('127.0.0.1', ${spec.neighbours.find((p) => listeners(p)) ?? 7151}),
      connectInternet: await c('1.1.1.1', 443),
    })))();`;
  const out = spawnSync(
    '/usr/bin/sandbox-exec',
    ['-f', path.join(l.run, 'sandbox.sb'), process.execPath, '-e', probe],
    {
      encoding: 'utf8',
      cwd: l.tmp,
    }
  );
  console.log(out.stdout.trim() || out.stderr.trim());
  const answers = JSON.parse(out.stdout || '{}');
  check(
    Object.values(answers).length === 5 && Object.values(answers).every((v) => v === 'EPERM'),
    'all five refused by the sandbox (EPERM)'
  );

  console.log('\n== publishing');
  await spec.publishProbe(l, check);

  console.log('\n== screens at 1920x1080, and every address they call');
  const shots = path.join(HOME, 'dev', 'scratch', 'demo-shots');
  mkdirSync(shots, { recursive: true });
  const { chromium } = createRequire(path.join(spec.playwright(), 'package.json'))(
    'playwright-core'
  );
  const browser = await chromium.launch();
  const hosts = new Set();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (u.protocol.startsWith('http')) hosts.add(u.host);
    });
    page.on('websocket', (w) => hosts.add(new URL(w.url()).host));
    for (const s of spec.screens) {
      await page.goto(spec.url + s.url);
      await page.waitForTimeout(3500);
      await s.then?.(page);
      await page.screenshot({ path: path.join(shots, `${s.name}.png`) });
      console.log(`shot ${s.name}: tab title "${await page.title()}"`);
    }
  } finally {
    await browser.close();
  }
  const own = Object.values(spec.ports).map((p) => `localhost:${p}`);
  const external = [...hosts].filter((h) => !own.includes(h));
  console.log(`addresses called: ${[...hosts].join(', ')}`);
  check(
    external.every((h) => /^fonts\.(googleapis|gstatic)\.com$/.test(h)),
    `outside this copy only fonts: ${external.join(', ') || 'nothing'}`
  );

  console.log('\n== real folders afterwards');
  const after = snapshot();
  const changed = [...new Set([...before.keys(), ...after.keys()])].filter(
    (k) => before.get(k) !== after.get(k)
  );
  // A real app running beside the demo writes its own logs; anything else that changed is listed and fails.
  const theirs = changed.filter((f) =>
    spec.neighbourWrites.some((w) => f.startsWith(path.join(HOME, w)))
  );
  const unexplained = changed.filter((f) => !theirs.includes(f));
  if (theirs.length)
    console.log(
      `changed by the real app running beside: ${theirs.map((f) => f.replace(HOME, '~')).join(', ')}`
    );
  check(
    unexplained.length === 0,
    `real folders unchanged: ${unexplained.map((f) => f.replace(HOME, '~')).join(', ') || `yes, ${after.size} files`}`
  );
  const now = neighbour();
  check(
    JSON.stringify(now) === JSON.stringify(others),
    `neighbours still the same processes: ${JSON.stringify(now)}`
  );
  console.log(`demo size: ${sh('du', ['-sh', l.dir]).split('\t')[0]}`);
  await stop(spec);
  // The set that was loaded when this began is the one left loaded.
  if (spec.proveSet && was && was !== spec.proveSet) await reset(spec, was);
  console.log(fails.length ? `\n${fails.length} FAILED` : '\nALL PASSED');
  if (fails.length) process.exitCode = 1;
}
