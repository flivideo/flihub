/** The made-up start state: the projects and takes as files, settings pointing only inside the demo folder. */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { clip, draw, jpeg, srt } from './art.mjs';
import { BRAND, HERO, TAKES, TAGS } from './story.mjs';

const json = (file, value) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
};
const write = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
};

/** New takes waiting in Incoming, named as the recorder names them. */
const INCOMING = [
  [
    '2026-12-28 09-41-12.mov',
    'talking',
    'Here is one more take of the intro, a little slower this time.',
  ],
  ['2026-12-28 09-44-03.mov', 'editor', 'Watch the caption change as I shorten the sentence.'],
];

export async function seedFiles(l, repo) {
  const home = path.join(l.dir, 'home');
  const root = path.join(home, 'dev', 'video-projects', BRAND.folder);
  const drive = path.join(home, 'drive');
  const published = path.join(drive, 'youtube-PUBLISHED', BRAND.key);
  const holding = path.join(drive, 'youtube-HOLDING', BRAND.key);
  for (const d of [published, holding, path.join(home, 'incoming'), path.join(home, 'Downloads')]) {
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
    watchDirectory: path.join(home, 'incoming'),
    projectsRootDirectory: root,
    activeProject: HERO,
    imageSourceDirectory: path.join(home, 'Downloads'),
    publishedPath: published,
    holdingPath: holding,
    poemWuiUrl: 'http://127.0.0.1:1',
  });

  // Playwright is FliStudio's, the checkout beside this one.
  const art = await draw(path.join(l.dir, 'art'), playwrightFrom(repo));
  let day = 1;
  for (const [folder, takes] of Object.entries(TAKES)) {
    const [code, ...words] = folder.split('-');
    const project = path.join(root, folder);
    json(path.join(project, 'fli.studio.json'), {
      schema: 1,
      id: `00000000-0000-4000-8000-00000000000${day}`,
      brand: BRAND.key,
      code,
      name: words.join(' ').replace(/^\w/, (c) => c.toUpperCase()),
      createdAt: new Date(Date.now() - (30 - day++ * 6) * 86_400_000).toISOString(),
      tags: TAGS[folder],
    });
    for (const [take, scene, line] of takes) {
      const seconds = clip(art[scene], path.join(project, 'hub', 'recordings', `${take}.mov`), {
        line,
        tmp: l.tmp,
      });
      write(path.join(project, 'hub', 'transcripts', `${take}.srt`), srt(line, seconds));
      write(path.join(project, 'hub', 'transcripts', `${take}.txt`), `${line}\n`);
    }
  }
  for (const [name, scene, line] of INCOMING) {
    clip(art[scene], path.join(home, 'incoming', name), { line, tmp: l.tmp });
  }
  for (const [name, scene] of [
    ['thumbnail-idea', 'thumbnail'],
    ['before-and-after', 'sketchAfter'],
  ]) {
    jpeg(art[scene], path.join(home, 'Downloads', `${name}.jpg`));
  }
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

export async function seedCommands() {}
