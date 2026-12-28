/**
 * The made-up pictures and clips: flat illustrations drawn here (SVG, rendered by a headless browser), clips made from
 * them by ffmpeg with the lines spoken by macOS `say`. Nothing is downloaded and nothing is anyone's real footage.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const INK = '#2b2a33';
const W = 1280;
const H = 720;

const rect = (x, y, w, h, fill, r = 0, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const circle = (x, y, r, fill, extra = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const text = (x, y, size, fill, s, extra = '') =>
  `<text x="${x}" y="${y}" font-family="Avenir Next, Helvetica" font-weight="700" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;
const glow = (id, x, y, r, colour) =>
  `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}"><stop offset="0" stop-color="${colour}" stop-opacity=".85"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>`;
const sky = (id, a, b) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

const plant = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${[-62, -30, 0, 32, 64]
    .map(
      (a, i) =>
        `<ellipse cx="0" cy="-86" rx="22" ry="78" fill="${i % 2 ? '#4f7d63' : '#6a9a78'}" transform="rotate(${a})"/>`
    )
    .join('')}<path d="M-52 -8 H52 L38 92 H-38 Z" fill="#c4704f"/></g>`;

const lamp = (x, y) =>
  `<g transform="translate(${x} ${y})"><path d="M0 0 L60 -170 L150 -230" stroke="${INK}" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M118 -262 L214 -232 L150 -176 Z" fill="#e2a23b"/>${rect(-52, -4, 104, 18, INK, 9)}</g>`;

/** The made-up presenter, Robin: a drawn person with headphones. */
const person = (x, y, s = 1, mouth = 0) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-190 330 C-180 150 -90 120 0 120 C90 120 180 150 190 330 Z" fill="#33607a"/>
  <path d="M-52 118 L0 176 L52 118 Z" fill="#f4e9da"/>
  ${rect(-34, 70, 68, 66, '#d99b76', 22)}
  ${circle(0, 0, 104, '#e8b08a')}
  <path d="M-106 6 C-122 -92 -52 -138 18 -126 C92 -120 126 -66 106 14 C90 -34 66 -58 46 -70 C6 -38 -50 -34 -88 -30 C-98 -14 -104 -2 -106 6 Z" fill="#4a2f27"/>
  ${circle(-36, 6, 9, INK)}${circle(36, 6, 9, INK)}
  <path d="M-56 -18 q20 -12 40 -2 M16 -20 q20 -10 40 2" stroke="#4a2f27" stroke-width="7" fill="none" stroke-linecap="round"/>
  <path d="M-30 46 Q0 ${66 + mouth} 30 46" stroke="#8a3f36" stroke-width="8" fill="${mouth ? '#8a3f36' : 'none'}" stroke-linecap="round"/>
  <path d="M-112 6 C-116 -160 116 -160 112 6" stroke="${INK}" stroke-width="15" fill="none"/>
  ${rect(-134, -20, 40, 80, INK, 18)}${rect(94, -20, 40, 80, INK, 18)}
</g>`;

const room = (
  wall,
  wall2,
  warm
) => `<defs>${sky('wall', wall, wall2)}${glow('warm', 1010, 190, 470, warm)}</defs>
  ${rect(0, 0, W, H, 'url(#wall)')}${rect(0, 0, W, H, 'url(#warm)')}
  ${rect(74, 92, 318, 14, '#8a6248', 6)}${rect(74, 268, 318, 14, '#8a6248', 6)}
  ${[0, 1, 2, 3, 4, 5].map((i) => rect(96 + i * 34, 196 - (i % 3) * 14, 26, 72 + (i % 3) * 14, ['#c4574a', '#e2a23b', '#33607a', '#6a9a78', '#f4e9da', '#7a5c8f'][i], 3)).join('')}
  ${circle(345, 62, 30, '#f4e9da')}${plant(322, 196, 0.45)}`;

const desk = `${rect(0, 596, W, 124, '#9a6b4b')}${rect(0, 596, W, 14, '#b98562')}`;
const mic = `<g transform="translate(905 596)"><path d="M0 0 V-118" stroke="${INK}" stroke-width="12"/>${rect(-34, -232, 68, 122, '#3c3b46', 34)}${[0, 1, 2, 3].map((i) => rect(-34, -212 + i * 22, 68, 5, '#565564')).join('')}${rect(-52, -6, 104, 16, INK, 8)}</g>`;

// Bread things, each drawn around (0, 0) so a scene can place and size it.
const at = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;

const bubbles = (spots) =>
  spots
    .map(([x, y, r]) => circle(x, y, r, '#fff6dd', 'stroke="#c9a36a" stroke-width="4"'))
    .join('');

/** A glass jar of starter, risen to a rubber band. */
const jar = (x, y, s = 1) =>
  at(
    x,
    y,
    s,
    `<path d="M-130 -20 Q-70 -60 0 -34 Q70 -8 130 -40 V190 Q130 220 100 220 H-100 Q-130 220 -130 190 Z" fill="#ead6ac"/>
    ${bubbles([
      [-80, 30, 22],
      [-20, 90, 15],
      [50, 20, 27],
      [85, 110, 18],
      [-70, 150, 26],
      [20, 165, 20],
      [-35, -5, 12],
      [95, -12, 10],
    ])}
    <rect x="-140" y="-170" width="280" height="400" rx="34" fill="#cfe6ee" fill-opacity=".22" stroke="#e8f4f8" stroke-width="10"/>
    ${rect(-154, -204, 308, 44, '#b9c4cb', 14)}${rect(-142, -48, 284, 13, '#c4574a', 6)}
    <path d="M-112 -140 V180" stroke="#fff" stroke-width="14" opacity=".45" stroke-linecap="round"/>`
  );

/** A round loaf, crust up, with a cross cut into it. `flat` is the one that did not rise. */
const loaf = (x, y, s = 1, flat = 1) =>
  at(
    x,
    y,
    s,
    `<g transform="scale(1 ${flat})"><path d="M-250 70 C-250 -110 -130 -170 0 -170 C130 -170 250 -110 250 70 C250 110 200 120 0 120 C-200 120 -250 110 -250 70 Z" fill="#b4702f"/>
    <path d="M-205 0 C-170 -110 -80 -138 0 -140 C90 -138 175 -100 205 -5" stroke="#d99a52" stroke-width="34" fill="none" stroke-linecap="round"/>
    <path d="M-105 -105 Q0 -30 110 -100 M-35 -140 Q35 -60 25 40" stroke="#f0d29c" stroke-width="24" fill="none" stroke-linecap="round"/></g>`
  );

/** A sliced loaf, the cut face showing its holes. */
const crumb = (x, y, s = 1) =>
  at(
    x,
    y,
    s,
    `<path d="M-260 150 V-20 C-260 -170 -130 -210 0 -210 C130 -210 260 -170 260 -20 V150 Q260 180 230 180 H-230 Q-260 180 -260 150 Z" fill="#a3622b"/>
    <path d="M-222 140 V-18 C-222 -138 -110 -172 0 -172 C110 -172 222 -138 222 -18 V140 Z" fill="#f3dfb6"/>
    ${[
      [-150, -30, 34, 24],
      [-60, -110, 22, 30],
      [30, -50, 44, 30],
      [130, -90, 26, 20],
      [-100, 60, 26, 36],
      [70, 60, 32, 22],
      [160, 30, 20, 28],
      [-20, 100, 18, 14],
      [-170, 95, 16, 22],
      [150, 112, 24, 14],
      [20, -140, 14, 11],
    ]
      .map(
        ([cx, cy, rx, ry]) =>
          `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#c9a36a"/>`
      )
      .join('')}`
  );

const bowl = (x, y, s = 1, inside = '#f7f1e6') =>
  at(
    x,
    y,
    s,
    `<ellipse cx="0" cy="0" rx="260" ry="52" fill="#d9cdb8"/><ellipse cx="0" cy="8" rx="226" ry="36" fill="${inside}"/>
    <path d="M-260 0 C-240 140 -130 190 0 190 C130 190 240 140 260 0 C170 70 -170 70 -260 0 Z" fill="#33607a"/>`
  );

/** A floury hand, fingers towards +x. */
const hand = (x, y, turn, flip = 1) =>
  `<g transform="translate(${x} ${y}) scale(${flip} 1) rotate(${turn})">
    <path d="M-330 0 H-90" stroke="#e8b08a" stroke-width="96" stroke-linecap="round"/>${rect(-365, -56, 110, 112, '#c4704f', 24)}
    ${circle(-60, 0, 66, '#e8b08a')}${[-48, -16, 16, 48].map((dy) => `<path d="M-60 ${dy} H36" stroke="#e8b08a" stroke-width="30" stroke-linecap="round"/>`).join('')}
    <path d="M-80 50 L-20 96" stroke="#e8b08a" stroke-width="34" stroke-linecap="round"/></g>`;

const bench = (wall, wall2) =>
  `<defs>${sky('w', wall, wall2)}${glow('g', 260, 120, 620, '#ffd89a')}</defs>${rect(0, 0, W, H, 'url(#w)')}${rect(0, 0, W, H, 'url(#g)')}
  ${rect(0, 470, W, 250, '#9a6b4b')}${rect(0, 470, W, 14, '#b98562')}${[540, 610, 680].map((y) => rect(0, y, W, 3, '#8a5a3f')).join('')}`;

const dust = (spots) =>
  spots.map(([x, y, r]) => circle(x, y, r, '#fffaf0', 'opacity=".9"')).join('');

/** The name of a take on a pill in the corner, so three takes can be told apart at a glance. */
const label = (words, colour) =>
  `${rect(48, 48, 60 + words.length * 33, 100, colour, 24)}${text(78, 120, 62, INK, words)}`;

/** Big words on a thumbnail. */
const shout = (words) =>
  words
    .map((w, i) =>
      text(
        70,
        290 + i * 215,
        200,
        '#ffde59',
        w,
        `stroke="${INK}" stroke-width="14" paint-order="stroke"`
      )
    )
    .join('');

const poster = (id, a, b) => `<defs>${sky(id, a, b)}</defs>${rect(0, 0, W, H, `url(#${id})`)}`;

export const SCENES = {
  // Three takes of one intro: different wall, place, pose and name.
  take1: () =>
    `${room('#3d4a63', '#27303f', '#e8a45c')}${person(430, 350, 1.05)}${desk}${mic}${jar(1130, 470, 0.55)}${label('Take 1', '#cfe0ee')}`,
  take2: () =>
    `${room('#4f6b58', '#263a2f', '#f4d58a')}${person(820, 330, 1.12, 10)}${desk}${lamp(150, 596)}${loaf(250, 560, 0.55)}${label('Take 2', '#f4e9da')}`,
  take3: () =>
    `${room('#8a4f57', '#3f2634', '#ffc77a')}${person(600, 320, 1.2, 20)}<path d="M790 580 L900 350" stroke="#33607a" stroke-width="66" stroke-linecap="round"/>${circle(912, 316, 48, '#e8b08a')}${desk}${jar(1100, 450, 0.68)}${label('Take 3, the good one', '#ffde59')}`,
  intro: () =>
    `${room('#5b4a63', '#2f2a3d', '#f0b56a')}${person(500, 340, 1.08, 12)}${desk}${jar(930, 440, 0.75)}`,
  starter: () => `${bench('#f6d9ae', '#f9ecd4')}${jar(640, 330, 1.45)}${plant(1100, 470, 1.1)}`,
  flour: () =>
    `${bench('#cfd8d2', '#e9ece4')}${bowl(640, 480, 1.25)}
    <path d="M626 210 C600 330 590 420 560 480 H720 C690 420 670 330 668 214 Z" fill="#fffaf0"/>
    ${dust([
      [540, 430, 9],
      [755, 455, 12],
      [700, 390, 6],
      [520, 470, 7],
      [590, 380, 5],
      [790, 490, 8],
    ])}
    ${at(560, 180, 1, `<g transform="rotate(38)">${rect(-190, -110, 250, 220, '#c4704f', 30)}${rect(40, -96, 40, 192, '#a9573a', 10)}</g>`)}`,
  dough: () =>
    `${bench('#d9c4a6', '#efe2cc')}
    <path d="M420 500 C390 390 500 300 640 320 C770 260 900 380 870 480 C910 580 760 620 640 596 C500 630 390 590 420 500 Z" fill="#f1dcae"/>
    <path d="M520 420 Q660 350 790 440 M520 540 Q640 490 760 550" stroke="#d8b97f" stroke-width="16" fill="none" stroke-linecap="round"/>
    ${hand(430, 470, 16)}${hand(860, 420, -12, -1)}${dust([
      [300, 620, 10],
      [360, 660, 6],
      [950, 630, 8],
      [1010, 590, 5],
    ])}`,
  scoring: () =>
    `${bench('#4a5568', '#6b7486')}${loaf(600, 460, 1.3)}
    ${at(760, 270, 1, `<g transform="rotate(-38)">${rect(40, -22, 330, 44, '#7a5236', 20)}<path d="M-120 -4 L50 -20 V20 H-80 Z" fill="#dfe6ea" stroke="#8d989e" stroke-width="5"/></g>`)}`,
  oven: () =>
    `${rect(0, 0, W, H, '#5d5566')}${rect(200, 50, 880, 640, '#c9c4bc', 30)}${rect(240, 160, 800, 490, '#2b2a33', 24)}
    <defs>${glow('heat', 640, 560, 420, '#ff9a3c')}</defs>${rect(270, 190, 740, 430, 'url(#heat)', 14)}
    ${[300, 420, 540, 660, 780].map((x) => circle(x, 108, 24, '#3c3b46')).join('')}${rect(290, 500, 700, 12, '#8d989e', 6)}${loaf(640, 420, 0.85)}
    ${rect(330, 196, 620, 26, '#b9c4cb', 13)}<path d="M300 620 L560 220 H640 L380 620 Z" fill="#fff" opacity=".08"/>`,
  crumb: () =>
    `${bench('#f0e2c8', '#fbf4e4')}${crumb(520, 420, 1.1)}${at(980, 540, 1, `<g transform="rotate(-8)">${rect(-120, -110, 240, 190, '#a3622b', 60)}${rect(-100, -90, 200, 150, '#f3dfb6', 46)}${circle(-40, -30, 18, '#c9a36a')}${circle(30, 10, 24, '#c9a36a')}${circle(45, -50, 11, '#c9a36a')}</g>`)}`,
  loaf: () => `${bench('#e9cfa8', '#f7e7cb')}${loaf(640, 420, 1.5)}${plant(1140, 470, 1)}`,
  // Thumbnails: the words are the picture's words as recorded with it.
  brick: () =>
    `${poster('p1', '#8a4b2a', '#4a2717')}${loaf(900, 470, 1.35, 0.5)}${shout(['BRICK'])}`,
  feedme: () =>
    `${poster('p2', '#2f5d50', '#17342c')}${jar(1010, 410, 1.3)}${shout(['FEED', 'ME'])}`,
  nopot: () =>
    `${poster('p3', '#3b4a7a', '#1c2440')}${at(940, 440, 1, `${rect(-200, -60, 400, 220, '#3c3b46', 40)}${rect(-225, -100, 450, 56, '#565564', 26)}${rect(-60, -140, 120, 46, '#565564', 16)}${circle(0, 40, 240, 'none', 'stroke="#e0685c" stroke-width="42"')}<path d="M-170 -130 L170 210" stroke="#e0685c" stroke-width="42"/>`)}${shout(['NO', 'POT'])}`,
};

const svg = (scene) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${SCENES[scene]()}</svg>`;

/** Draw each named scene to `<dir>/<name>.png`; returns name → path. `from` is a folder whose node_modules has Playwright. */
export async function draw(dir, from) {
  mkdirSync(dir, { recursive: true });
  const { chromium } = createRequire(path.join(from, 'package.json'))('playwright-core');
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
  const out = {};
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    for (const name of Object.keys(SCENES)) {
      await page.setContent(`<body style="margin:0">${svg(name)}</body>`);
      out[name] = path.join(dir, `${name}.png`);
      await page.screenshot({ path: out[name] });
    }
  } finally {
    await browser.close();
  }
  return out;
}

const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args]);

/** A clip of a picture with a slow push-in, `line` spoken over it (silence when there is none). Returns seconds. */
export function clip(png, out, { line, seconds, tmp }) {
  mkdirSync(path.dirname(out), { recursive: true });
  let audio = ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'];
  let length = seconds ?? 5;
  const aiff = path.join(tmp, 'line.aiff');
  if (line) {
    writeFileSync(path.join(tmp, 'line.txt'), line);
    execFileSync('say', ['-v', 'Samantha', '-o', aiff, '-f', path.join(tmp, 'line.txt')]);
    const probed = execFileSync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'csv=p=0',
      aiff,
    ]);
    length = seconds ?? Math.ceil(Number(String(probed).trim()) + 1);
    audio = ['-i', aiff];
  }
  const frames = length * 25;
  ff([
    '-i',
    png,
    ...audio,
    '-filter_complex',
    `[0:v]scale=1920:1080,zoompan=z='1+0.05*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${W}x${H}:fps=25,format=yuv420p[v];[1:a]apad[a]`,
    '-map',
    '[v]',
    '-map',
    '[a]',
    '-t',
    String(length),
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '25',
    '-c:a',
    'aac',
    '-b:a',
    '96k',
    '-movflags',
    '+faststart',
    out,
  ]);
  rmSync(aiff, { force: true });
  return length;
}
