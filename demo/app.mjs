/** What is different about FliHub's demo copy: its ports, environment, processes and fence. */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { demoPath } from './run.mjs';
import { addFourth, playwrightFrom, seedFiles } from './seed.mjs';
import { SETS } from './story.mjs';

export const REPO = path.resolve(import.meta.dirname, '..');
const NOWHERE = 'http://127.0.0.1:1';
const ports = { client: 5360, server: 5361 };
const home = (l) => path.join(l.dir, 'home');
const stateDir = (l) => path.join(l.dir, 'state');

export function demoEnv(l) {
  const h = home(l);
  return {
    PATH: demoPath(),
    LANG: 'en_AU.UTF-8',
    HOME: h,
    TMPDIR: l.tmp,
    FLI_DEMO_DIR: l.dir,
    NODE_ENV: 'development',
    PORT: String(ports.server),
    CLIENT_URL: `http://localhost:${ports.client}`,
    FLIHUB_CLIENT_PORT: String(ports.client),
    VITE_API_URL: `http://localhost:${ports.server}`,
    // Its own state folder: with this set, start-up also leaves whatever holds the port alone.
    FLIHUB_STATE_DIR: stateDir(l),
    FLIHUB_STORAGE_ROOT: path.join(h, 'drive'),
    WATCH_DIR: path.join(h, 'incoming'),
    PROJECTS_ROOT: path.join(h, 'dev', 'video-projects', 'v-northlight'),
    IMAGE_SOURCE_DIR: path.join(h, 'Downloads'),
    FLITOOLS_URL: NOWHERE,
    FLI_EVENTS_URL: 'off',
    FLI_TOOLTRAIL_URL: 'off',
    // Publishing: no token, and an address that answers nothing. Set here so a checkout's .env cannot fill them.
    YLO_BEARER_TOKEN: '',
    YLO_INBOX_URL: `${NOWHERE}/`,
  };
}

/** Every folder the brand list and the saved settings name. */
function brandPaths(l) {
  const brandsFile = path.join(home(l), '.config', 'appydave', 'brands.json');
  const configFile = path.join(stateDir(l), 'config.json');
  if (!existsSync(brandsFile) || !existsSync(configFile)) return [];
  const { brands } = JSON.parse(readFileSync(brandsFile, 'utf8'));
  const config = JSON.parse(readFileSync(configFile, 'utf8'));
  const root = path.join(home(l), 'dev', 'video-projects');
  return [
    // As the app reads them: /Users/<anyone>/x under video_projects is <home>/x; anything else must itself be inside.
    ...Object.values(brands).flatMap((b) => [
      b.locations.video_projects.replace(/^\/Users\/[^/]+/, home(l)),
      b.locations.ssd_backup,
    ]),
    ...[
      'watchDirectory',
      'projectsRootDirectory',
      'imageSourceDirectory',
      'publishedPath',
      'holdingPath',
    ]
      .map((k) => config[k])
      .filter(Boolean),
    ...(existsSync(root) ? readdirSync(root).map((f) => path.join(root, f)) : []),
  ];
}

export const spec = {
  app: 'flihub',
  sets: SETS,
  proveSet: 'flihub',
  extras: { fourth: { set: 'flihub', run: addFourth } },
  ports,
  url: `http://localhost:${ports.client}`,
  healthPath: '/api/config',
  writable: [
    path.join(REPO, 'node_modules', '.vite-temp'),
    path.join(REPO, 'client', 'node_modules', '.vite-temp'),
  ],
  readable: [REPO],
  unread: [path.join(REPO, '.env'), path.join(REPO, 'server', '.env')],
  brandPaths,
  secretFiles: (l) => [
    path.join(home(l), '.secrets'),
    path.join(home(l), '.config', 'flivideo', 'youtube-tokens'),
  ],
  offUrls: ['FLI_EVENTS_URL', 'FLI_TOOLTRAIL_URL', 'FLITOOLS_URL', 'YLO_INBOX_URL'],
  processes(l) {
    const env = demoEnv(l);
    const bin = (name) => path.join(REPO, 'node_modules', '.bin', name);
    return [
      {
        name: 'server',
        cwd: l.tmp,
        env,
        command: [
          bin('tsx'),
          '--tsconfig',
          path.join(REPO, 'server', 'tsconfig.json'),
          path.join(REPO, 'server', 'src', 'index.ts'),
        ],
      },
      {
        name: 'client',
        cwd: path.join(REPO, 'client'),
        env,
        command: [
          bin('vite'),
          '--config',
          path.join(REPO, 'demo', 'vite.demo.config.mjs'),
          '--port',
          String(ports.client),
          '--strictPort',
        ],
      },
    ];
  },
  repo: REPO,
  playwright: () => playwrightFrom(REPO),
  // FliHub's own ports (a normal copy may hold them) and a real FliStudio with the folders it writes itself.
  neighbours: [5100, 5101, 7154, 7155],
  neighbourWrites: ['.fli/studio', 'Library/Application Support/flistudio'],
  screens: [
    { name: 'flihub-incoming', url: '/#incoming' },
    { name: 'flihub-recordings', url: '/#recordings' },
    { name: 'flihub-projects', url: '/#projects' },
  ],
  async publishProbe(l, check) {
    // As a person on FliHub's own screen (its origin and screen token), so it is the missing credential that refuses.
    const api = `http://localhost:${ports.server}`;
    const origin = `http://localhost:${ports.client}`;
    const { token } = await (
      await fetch(`${api}/api/screen-token`, { headers: { origin } })
    ).json();
    const reply = await fetch(`${api}/api/poem-wui/send-ylo`, {
      method: 'POST',
      headers: {
        origin,
        'content-type': 'application/json',
        authorization: `Bearer ${token}`,
        'x-fli-principal': 'human:ui',
      },
      body: '{}',
    });
    const said = await reply.text();
    // 404: the route is gone (PR 10), so there is nothing to send with.
    check(
      reply.status === 404 || said.includes('YLO_BEARER_TOKEN is not set'),
      `send to YouTube Launch refuses: ${reply.status} ${said.slice(0, 160)}`
    );
  },
  seedFiles: (l) => seedFiles(l, REPO),
};
