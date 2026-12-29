/** The made-up start state: the project and takes as files, settings pointing only inside the demo folder. */
import { existsSync, mkdirSync, renameSync, utimesSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { clip, draw } from './art.mjs';
import { BRAND, FOURTH, PROJECT, TAKES } from './story.mjs';

const json = (file, value) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
};

export async function seedFiles(l, repo) {
  const home = path.join(l.dir, 'home');
  const root = path.join(home, 'dev', 'video-projects', BRAND.folder);
  const drive = path.join(home, 'drive');
  const published = path.join(drive, 'youtube-PUBLISHED', BRAND.key);
  const holding = path.join(drive, 'youtube-HOLDING', BRAND.key);
  const incoming = path.join(home, 'incoming');
  for (const d of [published, holding, incoming, path.join(home, 'Downloads')]) {
    mkdirSync(d, { recursive: true });
  }
  json(path.join(home, '.config', 'appydave', 'brands.json'), {
    brands: {
      [BRAND.key]: {
        key: BRAND.key,
        name: BRAND.name,
        shortcut: 'nl',
        type: 'owned',
        // The app rewrites /Users/<anyone> onto its own home (fli-core), so this lands in the demo home.
        locations: {
          video_projects: `/Users/demo/dev/video-projects/${BRAND.folder}`,
          ssd_backup: published,
        },
      },
    },
  });
  json(path.join(home, '.fli', 'machine.json'), { schema: 1, labRoot: path.join(home, 'lab') });
  json(path.join(root, 'fli.brand.json'), { schema: 1, brand: BRAND.key, colour: BRAND.colour });
  json(path.join(l.dir, 'state', 'config.json'), {
    watchDirectory: incoming,
    projectsRootDirectory: root,
    activeProject: PROJECT,
    imageSourceDirectory: path.join(home, 'Downloads'),
    publishedPath: published,
    holdingPath: holding,
    poemWuiUrl: 'http://127.0.0.1:1',
  });
  json(path.join(root, PROJECT, '.keep.json'), {});

  // Playwright is FliStudio's, the checkout beside this one.
  const art = await draw(path.join(l.dir, 'art'), playwrightFrom(repo));
  for (const [name, scene, line, seconds, minutesAgo] of TAKES) {
    const file = path.join(incoming, name);
    clip(art[scene], file, { line, seconds, tmp: l.tmp });
    const at = new Date(Date.now() - minutesAgo * 60_000);
    utimesSync(file, at, at);
  }
}

/** `fourth`: the next take lands in the watch folder, whole, as a recorder would leave it. */
export function addFourth(l) {
  const [name, scene, line, seconds] = FOURTH;
  const file = path.join(l.dir, 'home', 'incoming', name);
  if (existsSync(file)) {
    console.log(`${name} is already waiting in Incoming`);
    return;
  }
  const made = path.join(l.tmp, name);
  clip(path.join(l.dir, 'art', `${scene}.png`), made, { line, seconds, tmp: l.tmp });
  renameSync(made, file);
  console.log(`${name} is in Incoming`);
}

export function playwrightFrom(repo) {
  const found = [
    path.resolve(repo, '..', 'flistudio'),
    path.resolve(repo, '..', '..', 'flistudio'),
    path.resolve(repo, '..', '..', 'flistudio-worktrees', path.basename(repo)),
  ].find((d) => existsSync(path.join(d, 'node_modules', 'playwright-core')));
  if (!found)
    throw new Error('refused: drawing needs the FliStudio checkout beside this one (npm ci there)');
  return found;
}
