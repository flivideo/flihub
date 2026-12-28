/**
 * The demo copy's fence (demo/README.md): where it may live, what it must be off, and the refusals. Pure where it can be,
 * so fence.test.mjs can prove each refusal.
 */
import { existsSync, readFileSync, readdirSync, realpathSync, lstatSync } from 'node:fs';
import path from 'node:path';

export const MARKER = '.fli-demo-marker';
export const markerText = (app) => `fli-demo:${app}\n`;

/** `p` with every symlink on the way followed; parts that do not exist yet are kept as written. */
export function realish(p) {
  let head = path.resolve(p);
  const tail = [];
  while (!existsSync(head) && path.dirname(head) !== head) {
    tail.unshift(path.basename(head));
    head = path.dirname(head);
  }
  return path.join(realpathSync(head), ...tail);
}

export function inside(dir, p) {
  const rel = path.relative(realish(dir), realish(p));
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

/** May this folder be written and emptied as the demo's own? Throws unless it is absent, empty or holds the marker. */
export function assertDemoFolder({ dir, root, app }) {
  if (path.resolve(dir) !== path.join(path.resolve(root), app)) {
    throw new Error(`refused: ${dir} is not ${path.join(root, app)}`);
  }
  if (!existsSync(dir)) return;
  for (const p of [root, dir]) {
    if (lstatSync(p).isSymbolicLink()) throw new Error(`refused: ${p} is a link to somewhere else`);
  }
  if (readdirSync(dir).length === 0) return;
  const marker = path.join(dir, MARKER);
  if (!existsSync(marker) || readFileSync(marker, 'utf8') !== markerText(app)) {
    throw new Error(`refused: ${dir} does not hold its own ${MARKER}; nothing there is touched`);
  }
}

/** Every port the registry gives an app, plus the fixed live ones. */
export function livePorts(registryFile) {
  const ports = new Set([5100, 5101, 7100, 7101, 7150, 7151, 7152, 7153, 7154, 7155, 7161, 7162]);
  try {
    const walk = (o) => {
      if (!o || typeof o !== 'object') return;
      // The demo copies' own registry rows are not live apps.
      if (/-demo$/.test(String(o.key ?? '')) || /demo copy/i.test(String(o.display ?? ''))) return;
      if (o.ports) for (const v of Object.values(o.ports)) if (Number(v)) ports.add(Number(v));
      for (const [k, v] of Object.entries(o)) if (!/-demo$/.test(k)) walk(v);
    };
    walk(JSON.parse(readFileSync(registryFile, 'utf8')));
  } catch (e) {
    if (e.code !== 'ENOENT') throw new Error(`refused: cannot read ${registryFile}: ${e.message}`);
  }
  return ports;
}

const CREDENTIAL = /(API_KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL)/i;
const OFF_URL = /^(|off|http:\/\/127\.0\.0\.1:1\/?)$/;

/**
 * Every reason this copy must not start; empty = go. `brandPaths` is every folder a brand or saved config names.
 */
export function fenceFaults({ dir, realHome, env, ports, live, brandPaths, secretFiles, offUrls }) {
  const faults = [];
  if (brandPaths.length === 0) faults.push('no brand path to check');
  for (const p of brandPaths)
    if (!inside(dir, p)) faults.push(`a brand path is outside ${dir}: ${p}`);
  for (const p of ports) if (live.has(p)) faults.push(`port ${p} belongs to a live app`);
  if (!env.HOME || !inside(dir, env.HOME)) faults.push(`HOME is not inside ${dir}`);
  if (env.HOME && realish(env.HOME) === realish(realHome)) faults.push('HOME is the real home');
  for (const name of offUrls) {
    if (!OFF_URL.test(env[name] ?? '')) faults.push(`${name} is not off or a stub`);
  }
  for (const [name, value] of Object.entries(env)) {
    if (CREDENTIAL.test(name) && value)
      faults.push(`the environment carries a credential: ${name}`);
  }
  for (const f of secretFiles) if (existsSync(f)) faults.push(`a credential file exists: ${f}`);
  return faults;
}

/**
 * macOS sandbox profile for the demo's servers, a second fence under the environment: no writing outside the demo folder
 * (and the build caches named), no reading the real data, no connection except to the demo's own ports.
 */
export function sandboxProfile({ dir, realHome, writable, ports, unread = [] }) {
  const q = (p) => JSON.stringify(realish(p));
  const hidden = [
    'dev/video-projects',
    '.config',
    '.fli',
    '.flihub',
    '.secrets',
    '.claude',
    'Movies',
    'Downloads',
    'ecamm',
    'Library/Application Support',
    'Library/Keychains',
  ].map((p) => path.join(realHome, p));
  return [
    '(version 1)',
    '(allow default)',
    `(deny file-write* (subpath "/Users") (subpath "/Volumes"))`,
    `(allow file-write* ${[dir, ...writable].map((p) => `(subpath ${q(p)})`).join(' ')})`,
    `(deny file-read* ${[...hidden, ...unread].map((p) => `(subpath ${q(p)})`).join(' ')} (subpath "/Volumes"))`,
    '(deny network-outbound)',
    `(allow network-outbound ${ports.map((p) => `(remote ip "localhost:${p}")`).join(' ')})`,
    `(allow network-outbound (remote unix-socket (subpath ${q(dir)})))`,
    '',
  ].join('\n');
}
