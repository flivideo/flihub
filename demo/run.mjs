/**
 * Start, stop and report the demo copy's processes. Shared shape with the other app's demo/ folder; the app itself is
 * described by `app.mjs`.
 */
import { spawn, execFileSync } from 'node:child_process';
import {
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
  existsSync,
} from 'node:fs';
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

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const sh = (cmd, args) => {
  try {
    return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return '';
  }
};
export const listeners = (port) =>
  sh('lsof', ['-nP', '-t', `-iTCP:${port}`, '-sTCP:LISTEN']).trim();
const startedAt = (pid) => sh('ps', ['-o', 'lstart=', '-p', String(pid)]).trim();

/** The shell's PATH without any folder that would let the demo reach a real app or agent (my-app, rig, herdr-app). */
export function demoPath(envPath = process.env.PATH ?? '') {
  const reach = ['my-app', 'rig', 'herdr-app', 'claude'];
  const dirs = envPath
    .split(':')
    .filter((d) => d && !reach.some((b) => existsSync(path.join(d, b))));
  return [
    ...new Set([path.dirname(process.execPath), ...dirs, '/usr/bin', '/bin', '/usr/sbin']),
  ].join(':');
}

export function layout(app) {
  const root = path.join(os.homedir(), 'fli-demo');
  const dir = path.join(root, app);
  return {
    root,
    dir,
    run: path.join(dir, 'run'),
    tmp: path.join(dir, 'run', 'tmp'),
    pids: path.join(dir, 'run', 'pids.json'),
    seeded: path.join(dir, '.seeded'),
  };
}

const readPids = (l) => {
  try {
    return JSON.parse(readFileSync(l.pids, 'utf8'));
  } catch {
    return [];
  }
};
/** Only processes this script started: same pid AND same start time. */
const alive = (p) => startedAt(p.pid) === p.started && p.started !== '';

export async function health(spec) {
  const answers = async (url) => {
    try {
      return (await fetch(url, { signal: AbortSignal.timeout(2000) })).ok;
    } catch {
      return false;
    }
  };
  return {
    server: await answers(`http://127.0.0.1:${spec.ports.server}${spec.healthPath}`),
    client: await answers(`http://127.0.0.1:${spec.ports.client}/`),
  };
}

function prepare(spec) {
  const l = layout(spec.app);
  assertDemoFolder({ dir: l.dir, root: l.root, app: spec.app });
  mkdirSync(l.tmp, { recursive: true });
  writeFileSync(path.join(l.dir, MARKER), markerText(spec.app));
  return l;
}

export function fence(spec, l = layout(spec.app)) {
  const realHome = os.userInfo().homedir;
  const registry = path.join(realHome, '.config', 'appydave', 'apps.json');
  return spec.processes(l).flatMap((p) =>
    fenceFaults({
      dir: l.dir,
      realHome,
      env: p.env,
      ports: Object.values(spec.ports),
      live: livePorts(registry),
      brandPaths: spec.brandPaths(l),
      secretFiles: spec.secretFiles(l),
      offUrls: spec.offUrls,
    })
  );
}

export async function start(spec) {
  const l = layout(spec.app);
  const running = readPids(l).filter(alive);
  const up = await health(spec);
  if (running.length && up.server && up.client) {
    console.log(`already running: ${spec.url}`);
    return;
  }
  if (running.length) await stop(spec);
  for (const port of Object.values(spec.ports)) {
    if (listeners(port)) throw new Error(`refused: port ${port} is already in use`);
  }
  prepare(spec);
  spec.preflight?.(l);
  const fresh = !existsSync(l.seeded);
  if (fresh) {
    // A seed that stopped half way is thrown away, never built on.
    for (const name of readdirSync(l.dir)) {
      if (name !== MARKER && name !== 'run')
        rmSync(path.join(l.dir, name), { recursive: true, force: true });
    }
    await spec.seedFiles(l);
  }

  const faults = fence(spec, l);
  if (faults.length)
    throw new Error(`refused, the fence is not whole:\n  ${[...new Set(faults)].join('\n  ')}`);

  const profile = path.join(l.run, 'sandbox.sb');
  writeFileSync(
    profile,
    sandboxProfile({
      dir: l.dir,
      realHome: os.userInfo().homedir,
      writable: spec.writable,
      unread: spec.unread,
      ports: Object.values(spec.ports),
    })
  );
  const pids = [];
  for (const p of spec.processes(l)) {
    const log = openSync(path.join(l.run, `${p.name}.log`), 'w');
    const child = spawn('/usr/bin/sandbox-exec', ['-f', profile, ...p.command], {
      cwd: p.cwd,
      env: p.env,
      detached: true,
      stdio: ['ignore', log, log],
    });
    child.unref();
    pids.push({ name: p.name, pid: child.pid, started: startedAt(child.pid) });
    writeFileSync(l.pids, JSON.stringify(pids));
  }
  for (let i = 0; i < 180; i++) {
    const h = await health(spec);
    if (h.server && h.client) break;
    const dead = pids.filter((p) => !alive(p));
    if (dead.length || i === 179) {
      const tails = pids.map(
        (p) =>
          `--- ${p.name}\n${readFileSync(path.join(l.run, `${p.name}.log`), 'utf8').slice(-1500)}`
      );
      await stop(spec);
      throw new Error(`did not start\n${tails.join('\n')}`);
    }
    await sleep(500);
  }
  if (fresh) {
    try {
      await spec.seedCommands?.(l);
    } catch (e) {
      await stop(spec);
      throw e;
    }
    writeFileSync(l.seeded, `${new Date().toISOString()}\n`);
  }
  console.log(`up: ${spec.url}  (data: ${l.dir})`);
}

export async function stop(spec) {
  const l = layout(spec.app);
  const mine = readPids(l).filter(alive);
  // Each was started detached, so it leads its own process group: the group is exactly what it started.
  const signal = (s) => {
    for (const p of mine) {
      try {
        process.kill(-p.pid, s);
      } catch {
        // already gone
      }
    }
  };
  const groupAlive = () =>
    mine.some((p) =>
      sh('ps', ['-ax', '-o', 'pgid='])
        .split('\n')
        .some((g) => Number(g) === p.pid)
    );
  signal('SIGTERM');
  for (let i = 0; i < 50 && groupAlive(); i++) await sleep(200);
  if (groupAlive()) signal('SIGKILL');
  if (existsSync(l.pids)) rmSync(l.pids);
  for (let i = 0; i < 50 && Object.values(spec.ports).some(listeners); i++) await sleep(100);
  console.log(mine.length ? 'stopped' : 'not running');
}

export async function status(spec) {
  const l = layout(spec.app);
  const mine = readPids(l).filter(alive);
  const h = await health(spec);
  console.log(`${spec.app}-demo: ${mine.length ? 'running' : 'stopped'}  ${spec.url}`);
  console.log(
    `server :${spec.ports.server} ${h.server ? 'UP' : 'down'}   client :${spec.ports.client} ${h.client ? 'UP' : 'down'}`
  );
  for (const p of mine) console.log(`  ${p.name} pid ${p.pid}`);
  return mine.length && h.server && h.client;
}

/** Back to the made-up start state. Empties only the demo's own folder, and only when its marker is in it. */
export async function reset(spec) {
  const l = layout(spec.app);
  assertDemoFolder({ dir: l.dir, root: l.root, app: spec.app });
  const wasRunning = readPids(l).some(alive);
  await stop(spec);
  if (existsSync(l.dir)) {
    for (const name of readdirSync(l.dir)) {
      if (name !== MARKER) rmSync(path.join(l.dir, name), { recursive: true, force: true });
    }
  }
  await start(spec);
  if (!wasRunning) await stop(spec);
  console.log('reset: the made-up start state is back');
}

export async function main(spec, argv = process.argv.slice(2)) {
  const verbs = {
    start: () => start(spec),
    stop: () => stop(spec),
    reset: () => reset(spec),
    status: async () => void (await status(spec)),
    health: async () => {
      const h = await health(spec);
      console.log(JSON.stringify(h));
      process.exitCode = h.server && h.client ? 0 : 1;
    },
    prove: async () => (await import('./prove.mjs')).prove(spec),
  };
  const verb = verbs[argv[0]];
  if (!verb) {
    console.log(`usage: node demo/demo.mjs ${Object.keys(verbs).join('|')}`);
    process.exitCode = 2;
    return;
  }
  try {
    await verb();
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
