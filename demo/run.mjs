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
  renameSync,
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

// One language and one time zone: `ps` words a start time by both, and a start time must read the same in every shell.
const sh = (cmd, args) => {
  try {
    return execFileSync(cmd, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      env: { ...process.env, LC_ALL: 'C', TZ: 'UTC' },
    });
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
    // Which made-up start state is loaded. Kept through a reset.
    set: path.join(dir, '.set'),
  };
}

/** The names a start state can have; the first is what a first start loads. */
const setsOf = (spec) => spec.sets ?? ['default'];
export const readSet = (spec, l) => {
  try {
    const name = readFileSync(l.set, 'utf8').trim();
    return setsOf(spec).includes(name) ? name : null;
  } catch {
    return null;
  }
};

const readPids = (l) => {
  try {
    return JSON.parse(readFileSync(l.pids, 'utf8'));
  } catch {
    return [];
  }
};
/** Only processes this script started: same pid AND same start time. */
const alive = (p) => startedAt(p.pid) === p.started && p.started !== '';
/** Its group still has a member. The system gives no new process a number a living group still uses. */
const groupAlive = (p) =>
  sh('ps', ['-ax', '-o', 'pgid='])
    .split('\n')
    .some((g) => Number(g) === p.pid);
/** Ours to stop: the process we started, or what it left behind when it died first. */
const ours = (p) => p.started !== '' && (alive(p) || (startedAt(p.pid) === '' && groupAlive(p)));

/** One start, stop or reset at a time: two at once would each start a copy, and only one would be remembered. */
async function alone(spec, work) {
  const l = layout(spec.app);
  assertDemoFolder({ dir: l.dir, root: l.root, app: spec.app });
  mkdirSync(l.root, { recursive: true });
  const lock = path.join(l.root, `.${spec.app}.lock`);
  const me = JSON.stringify({ pid: process.pid, started: startedAt(process.pid) });
  try {
    writeFileSync(lock, me, { flag: 'wx' });
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    let holder = null;
    try {
      holder = JSON.parse(readFileSync(lock, 'utf8'));
    } catch {
      // being written this moment, or cut short
    }
    if (!holder || alive(holder)) {
      throw new Error(`refused: another start, stop or reset is running (${lock})`);
    }
    // Its owner died. Take it by renaming, so only one of two callers can.
    const old = `${lock}.${process.pid}`;
    renameSync(lock, old);
    rmSync(old);
    writeFileSync(lock, me, { flag: 'wx' });
  }
  try {
    return await work();
  } finally {
    rmSync(lock, { force: true });
  }
}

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
  const running = readPids(l).filter(ours);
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
  const loaded = readSet(spec, l);
  const set = loaded ?? setsOf(spec)[0];
  // No set name beside it: seeded by an older copy of this folder, so made again.
  const fresh = !loaded || !existsSync(l.seeded);
  if (fresh) {
    // A seed that stopped half way is thrown away, never built on.
    for (const name of readdirSync(l.dir)) {
      if (name !== MARKER && name !== 'run')
        rmSync(path.join(l.dir, name), { recursive: true, force: true });
    }
    writeFileSync(l.set, `${set}\n`);
    await spec.seedFiles(l, set);
  }

  const faults = fence(spec, l);
  if (faults.length)
    throw new Error(`refused, the fence is not whole:\n  ${[...new Set(faults)].join('\n  ')}`);

  const profile = path.join(l.run, 'sandbox.sb');
  writeFileSync(
    profile,
    sandboxProfile({
      dir: l.dir,
      writable: spec.writable,
      unread: spec.unread,
      readable: spec.readable,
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
      await spec.seedCommands?.(l, set);
    } catch (e) {
      await stop(spec);
      throw e;
    }
    writeFileSync(l.seeded, `${new Date().toISOString()}\n`);
  }
  console.log(`up: ${spec.url}  (set: ${set}, data: ${l.dir})`);
}

export async function stop(spec) {
  const l = layout(spec.app);
  const mine = readPids(l).filter(ours);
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
  const anyLeft = () => mine.some(groupAlive);
  signal('SIGTERM');
  for (let i = 0; i < 50 && anyLeft(); i++) await sleep(200);
  if (anyLeft()) signal('SIGKILL');
  for (let i = 0; i < 50 && Object.values(spec.ports).some(listeners); i++) await sleep(100);
  const held = Object.values(spec.ports).filter(listeners);
  if (held.length) {
    throw new Error(
      `not stopped: port ${held.join(' and ')} is held by a process this copy did not start (pid ${held.map((p) => listeners(p).replace(/\n/g, ',')).join(' and ')}); nothing was emptied`
    );
  }
  if (existsSync(l.pids)) rmSync(l.pids);
  console.log(mine.length ? 'stopped' : 'not running');
}

export async function status(spec) {
  const l = layout(spec.app);
  const mine = readPids(l).filter(ours);
  const h = await health(spec);
  console.log(`${spec.app}-demo: ${mine.length ? 'running' : 'stopped'}  ${spec.url}`);
  console.log(`set: ${readSet(spec, l) ?? 'none loaded yet'}`);
  console.log(
    `server :${spec.ports.server} ${h.server ? 'UP' : 'down'}   client :${spec.ports.client} ${h.client ? 'UP' : 'down'}`
  );
  for (const p of mine) console.log(`  ${p.name} pid ${p.pid}`);
  return mine.length && h.server && h.client;
}

/** Back to a made-up start state (`name`, else the loaded one). Empties only the demo's own marked folder. */
export async function reset(spec, name) {
  const l = layout(spec.app);
  assertDemoFolder({ dir: l.dir, root: l.root, app: spec.app });
  const set = name ?? readSet(spec, l) ?? setsOf(spec)[0];
  const wasRunning = readPids(l).some(ours);
  await stop(spec);
  if (existsSync(l.dir)) {
    for (const name of readdirSync(l.dir)) {
      if (name !== MARKER) rmSync(path.join(l.dir, name), { recursive: true, force: true });
    }
  }
  prepare(spec);
  writeFileSync(l.set, `${set}\n`);
  await start(spec);
  if (!wasRunning) await stop(spec);
  console.log(`reset: the made-up start state of ${set} is back`);
}

/** An off-camera step: only on its own set, and only once that set is loaded. */
async function extra(spec, name) {
  const { set, run } = spec.extras[name];
  const l = layout(spec.app);
  if (readSet(spec, l) !== set || !existsSync(l.seeded)) {
    throw new Error(`refused: "${name}" belongs to ${set}. Run: node demo/demo.mjs reset ${set}`);
  }
  await run(l);
}

export async function main(spec, argv = process.argv.slice(2)) {
  const verbs = {
    start: () => alone(spec, () => start(spec)),
    stop: () => alone(spec, () => stop(spec)),
    reset: async () => {
      // Checked before anything is touched.
      if (argv[1] !== undefined && !setsOf(spec).includes(argv[1])) {
        throw new Error(`no set called "${argv[1]}". The sets: ${setsOf(spec).join(', ')}`);
      }
      await alone(spec, () => reset(spec, argv[1]));
    },
    status: async () => void (await status(spec)),
    health: async () => {
      const h = await health(spec);
      console.log(JSON.stringify(h));
      process.exitCode = h.server && h.client ? 0 : 1;
    },
    prove: async () => {
      const { prove } = await import('./prove.mjs');
      await alone(spec, () => prove(spec));
    },
  };
  for (const name of Object.keys(spec.extras ?? {})) {
    verbs[name] = () => alone(spec, () => extra(spec, name));
  }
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
