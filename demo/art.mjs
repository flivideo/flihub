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

const lines = (x, y, widths, fill, gap = 34, h = 13) =>
  widths.map((w, i) => rect(x, y + i * gap, w, h, fill, h / 2)).join('');

const windowFrame = (title, body) => `${rect(0, 0, W, H, '#e9e2d8')}
  ${rect(60, 44, 1160, 632, '#fffdf9', 18, 'stroke="#d5cbbd" stroke-width="2"')}
  ${rect(60, 44, 1160, 58, '#f3ede3', 18)}${circle(96, 73, 9, '#e0685c')}${circle(126, 73, 9, '#e2b23b')}${circle(156, 73, 9, '#5faf6e')}
  ${text(640, 82, 22, '#6d655a', title, 'text-anchor="middle"')}${body}`;

export const SCENES = {
  talking: () =>
    `${room('#3d4a63', '#27303f', '#e8a45c')}${lamp(1010, 596)}${person(640, 330, 1.12, 8)}${desk}${mic}${plant(1190, 520)}`,
  waving: () =>
    `${room('#5b4a63', '#2f2a3d', '#f0b56a')}${person(560, 340, 1.05)}<path d="M740 560 L850 330" stroke="#33607a" stroke-width="66" stroke-linecap="round"/>${circle(862, 296, 48, '#e8b08a')}${desk}${plant(130, 520, 1.1)}${lamp(1050, 596)}`,
  editor: () =>
    windowFrame(
      'Captions — Morning Pages',
      `${rect(96, 130, 720, 405, '#27303f', 10)}${person(456, 310, 0.75, 8)}${rect(246, 462, 420, 52, '#111', 8, 'opacity=".82"')}${text(456, 497, 28, '#ffde59', 'read it in one glance', 'text-anchor="middle"')}
      ${rect(850, 130, 336, 405, '#f6f1e8', 10)}${[0, 1, 2, 3, 4, 5].map((i) => rect(872, 154 + i * 62, 292, 48, i === 2 ? '#ffde59' : '#fff', 8) + lines(890, 173 + i * 62, [200 - (i % 3) * 30], '#7b7266', 0, 11)).join('')}
      ${rect(96, 560, 1090, 92, '#f6f1e8', 10)}${[0, 150, 270, 470, 610, 800, 930].map((x, i) => rect(116 + x, 582, [138, 108, 188, 128, 178, 118, 140][i], 48, ['#7fa7c4', '#9cbf9f'][i % 2], 6)).join('')}${rect(520, 560, 4, 92, '#c4574a')}`
    ),
  notes: () =>
    windowFrame(
      'Video plan',
      `${rect(60, 102, 270, 574, '#f6f1e8')}${lines(96, 150, [170, 130, 190, 110, 160, 140], '#b5a999', 52, 14)}
      ${text(380, 178, 44, INK, 'Captions people actually read')}${[0, 1, 2, 3].map((i) => circle(394, 244 + i * 92, 15, i < 3 ? '#5faf6e' : '#d5cbbd') + text(428, 253 + i * 92, 28, INK, ['Open with the scroll-past problem', 'One idea per caption', 'Show the before and after', 'Ask for one thing'][i]) + lines(428, 276 + i * 92, [520 - i * 40], '#d9d0c2', 0, 10)).join('')}`
    ),
  chart: () =>
    windowFrame(
      'Watch time — practice video',
      `${text(130, 176, 36, INK, 'People stay when captions are short')}${[0, 1, 2, 3, 4, 5, 6].map((i) => rect(150 + i * 145, 600 - [120, 165, 150, 235, 290, 320, 380][i], 96, [120, 165, 150, 235, 290, 320, 380][i], i > 3 ? '#e2a23b' : '#7fa7c4', 8)).join('')}${rect(120, 604, 1040, 5, '#b5a999')}`
    ),
  coffee:
    () => `<defs>${sky('w', '#f2d9b8', '#d9a577')}</defs>${rect(0, 0, W, H, 'url(#w)')}${rect(0, 500, W, 220, '#8a5a3f')}
    ${rect(150, 446, 340, 74, '#f4efe6', 8, 'transform="rotate(-4 320 480)"')}${rect(150, 424, 340, 30, '#33607a', 6, 'transform="rotate(-4 320 440)"')}
    <path d="M560 300 H830 L808 560 Q806 590 776 590 H614 Q584 590 582 560 Z" fill="#fffaf2"/><path d="M828 350 q120 0 96 92 q-18 62 -112 50" stroke="#fffaf2" stroke-width="30" fill="none"/><ellipse cx="695" cy="304" rx="135" ry="30" fill="#e8ded0"/><ellipse cx="695" cy="308" rx="116" ry="22" fill="#5b3524"/>
    ${[640, 695, 750].map((x, i) => `<path d="M${x} 270 q-34 -44 0 -86 q34 -42 0 -86" stroke="#fff" stroke-width="13" opacity="${0.75 - i * 0.12}" fill="none" stroke-linecap="round"/>`).join('')}${plant(1100, 470, 1.3)}`,
  notebook:
    () => `${rect(0, 0, W, H, '#b98562')}${[0, 1, 2, 3, 4, 5].map((i) => rect(0, 60 + i * 130, W, 4, '#a3714f')).join('')}
    <g transform="rotate(-5 640 360)">${rect(230, 90, 410, 560, '#fffaf0', 10)}${rect(642, 90, 410, 560, '#fffaf0', 10)}${rect(632, 90, 18, 560, '#d9cdb8')}
    ${lines(280, 170, [300, 320, 270, 310, 190, 290, 300, 240], '#5d6b8a', 54, 9)}${lines(692, 170, [260, 300, 210], '#5d6b8a', 54, 9)}${rect(700, 380, 290, 190, 'none', 8, 'stroke="#5d6b8a" stroke-width="7"')}</g>
    <g transform="rotate(32 1110 420)">${rect(1096, 220, 30, 360, '#e2a23b', 8)}<path d="M1096 580 L1111 632 L1126 580 Z" fill="${INK}"/></g>`,
  camera:
    () => `<defs>${sky('w', '#4a5f78', '#232c3b')}${glow('g', 300, 200, 520, '#f0b56a')}</defs>${rect(0, 0, W, H, 'url(#w)')}${rect(0, 0, W, H, 'url(#g)')}${rect(0, 560, W, 160, '#6e4a35')}
    ${rect(360, 226, 560, 340, '#22222a', 34)}${rect(440, 176, 180, 62, '#22222a', 16)}${circle(640, 398, 148, '#3a3a46')}${circle(640, 398, 112, '#14141a')}${circle(640, 398, 70, '#2f5d8c')}${circle(610, 368, 24, '#fff', 'opacity=".8"')}${circle(850, 282, 20, '#e0685c')}`,
  window:
    () => `<defs>${sky('w', '#f6c98f', '#f7e6c8')}</defs>${rect(0, 0, W, H, '#5d5566')}${rect(250, 60, 780, 500, 'url(#w)', 6)}${circle(780, 250, 84, '#fff3d0')}
    <path d="M250 470 q170 -120 340 -20 q170 -90 440 10 V560 H250 Z" fill="#7d9b76"/>${rect(632, 60, 16, 500, '#efe6da')}${rect(250, 300, 780, 16, '#efe6da')}${rect(230, 558, 820, 28, '#efe6da', 6)}${rect(0, 620, W, 100, '#9a6b4b')}${plant(360, 470, 0.85)}${lamp(940, 620)}`,
  keyboard:
    () => `<defs>${sky('w', '#37405a', '#222737')}${glow('g', 640, 60, 600, '#7fa7c4')}</defs>${rect(0, 0, W, H, 'url(#w)')}${rect(0, 0, W, H, 'url(#g)')}
    <g transform="translate(110 210)">${rect(0, 0, 1060, 400, '#d9d4ca', 30)}${[0, 1, 2, 3].map((r) => Array.from({ length: 12 - (r % 2) }, (_, c) => rect(34 + c * 84 + (r % 2) * 42, 34 + r * 84, 72, 70, r === 1 && c === 4 ? '#ffde59' : '#fffaf2', 12)).join('')).join('')}${rect(290, 372, 470, 6, '#b5ac9d')}</g>`,
  lamp: () =>
    `<defs>${sky('w', '#2c3347', '#181c28')}${glow('g', 720, 330, 420, '#ffcf7a')}</defs>${rect(0, 0, W, H, 'url(#w)')}${rect(0, 0, W, H, 'url(#g)')}${rect(0, 590, W, 130, '#6e4a35')}<g transform="translate(440 590) scale(1.6)"><path d="M0 0 L60 -170 L150 -230" stroke="#e8ded0" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M118 -262 L214 -232 L150 -176 Z" fill="#e2a23b"/>${rect(-52, -4, 104, 18, '#e8ded0', 9)}</g>${plant(1060, 500)}`,
  thumbnail:
    () => `<defs>${sky('w', '#1f2a44', '#33607a')}</defs>${rect(0, 0, W, H, 'url(#w)')}${circle(980, 360, 300, '#ffde59')}${person(985, 410, 1.35, 16)}
    ${text(70, 250, 122, '#fff', 'CAPTIONS')}${text(70, 390, 122, '#fff', 'THEY')}${rect(60, 432, 500, 150, '#ffde59', 20)}${text(88, 548, 122, INK, 'READ')}`,
  sketchOpen: () =>
    sketch(
      `${person(640, 340, 0.9)}${rect(300, 120, 190, 270, 'none', 24, `stroke="${INK}" stroke-width="8"`)}${lines(325, 160, [140, 110, 130], INK, 40, 8)}`
    ),
  sketchIdea: () =>
    sketch(
      `${rect(250, 160, 340, 300, 'none', 20, `stroke="${INK}" stroke-width="8"`)}${text(420, 340, 70, INK, 'ONE', 'text-anchor="middle"')}${person(880, 360, 0.8)}<path d="M620 310 H700 M670 280 L705 310 L670 340" stroke="${INK}" stroke-width="10" fill="none"/>`
    ),
  sketchAfter: () =>
    sketch(
      `${[0, 1].map((i) => rect(180 + i * 500, 140, 420, 350, 'none', 20, `stroke="${INK}" stroke-width="8"`) + text(390 + i * 500, 210, 40, INK, i ? 'AFTER' : 'BEFORE', 'text-anchor="middle"')).join('')}${lines(220, 260, [340, 340, 340, 280, 320, 250], INK, 34, 9)}${rect(735, 370, 310, 60, '#ffde59', 10)}`
    ),
  sketchAsk: () =>
    sketch(
      `${person(430, 360, 0.85, 14)}${rect(720, 250, 340, 130, '#ffde59', 65, `stroke="${INK}" stroke-width="8"`)}${text(890, 335, 54, INK, 'TRY ONE', 'text-anchor="middle"')}`
    ),
};

function sketch(body) {
  return `${rect(0, 0, W, H, '#fbf7ee')}<g style="filter:grayscale(.75)">${body}</g>${rect(20, 20, W - 40, H - 40, 'none', 14, `stroke="${INK}" stroke-width="5" opacity=".55"`)}`;
}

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

export const jpeg = (png, out, width = W) =>
  ff(['-i', png, '-vf', `scale=${width}:-2`, '-q:v', '3', out]);

/** A clip of a picture with a slow push-in, `line` spoken over it (silence when there is none). Returns seconds. */
export function clip(png, out, { line, seconds = 5, tmp }) {
  mkdirSync(path.dirname(out), { recursive: true });
  let audio = ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'];
  let length = seconds;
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
    length = Math.ceil(Number(String(probed).trim()) + 1);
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
    out,
  ]);
  rmSync(aiff, { force: true });
  return length;
}

const stamp = (s) =>
  `${new Date(Math.round(s * 1000)).toISOString().slice(11, 23).replace('.', ',')}`;

/** SRT for one spoken line, split into short captions across the clip. */
export function srt(line, seconds) {
  const words = line.split(' ');
  const chunks = [];
  for (let i = 0; i < words.length; i += 7) chunks.push(words.slice(i, i + 7).join(' '));
  const each = (seconds - 0.6) / chunks.length;
  return `${chunks.map((c, i) => `${i + 1}\n${stamp(0.2 + i * each)} --> ${stamp(0.2 + (i + 1) * each)}\n${c}\n`).join('\n')}`;
}
