/** The made-up creator, brand, projects and words. Nothing here is a real person, client or video. */
export const BRAND = {
  key: 'northlight',
  name: 'Northlight Studio',
  folder: 'v-northlight',
  colour: '#e2a23b',
};

export const TAKES = {
  'a01-morning-pages-setup': [
    [
      '01-1-intro',
      'waving',
      'Hi, I am Robin, and this is the morning pages setup I use before I record anything.',
    ],
    [
      '02-1-the-notebook',
      'notebook',
      'One notebook, one pen, three pages, and no phone on the table.',
    ],
    ['03-1-outro', 'talking', 'Try it for a week and tell me what changed.'],
  ],
  'a02-batch-filming-day': [
    [
      '01-1-intro',
      'talking',
      'Four videos in one afternoon sounds like a lot. It is mostly preparation.',
    ],
    [
      '02-1-lights-once',
      'camera',
      'Set the lights once, tape the floor, and do not touch them again.',
    ],
    [
      '02-2-lights-once',
      'camera',
      'Light the room once. Mark the floor with tape. Then leave it alone.',
    ],
    ['03-1-outro', 'waving', 'Next time I will show you how I plan the four scripts.'],
  ],
  'a03-captions-people-actually-read': [
    [
      '01-1-intro',
      'talking',
      'Most people watch with the sound off, so your captions are doing the talking.',
    ],
    [
      '01-2-intro',
      'talking',
      'Most of your viewers have the sound off. Your captions are your voice.',
    ],
    [
      '02-1-one-idea',
      'editor',
      'Put one idea on screen at a time, short enough to read in a single glance.',
    ],
    [
      '02-2-one-idea',
      'editor',
      'One caption, one idea. If they have to read it twice, you have lost them.',
    ],
    [
      '03-1-before-after',
      'notes',
      'Here is the same clip before and after. Watch where your eyes go.',
    ],
    ['03-2-before-after', 'chart', 'Same words, shorter lines, and people stay noticeably longer.'],
    [
      '04-1-outro',
      'waving',
      'Pick your last video, fix the first ten captions, and see what happens.',
    ],
  ],
  'a04-desk-lighting-on-a-budget': [
    [
      '01-1-intro',
      'talking',
      'You do not need expensive lights. You need one soft one in the right place.',
    ],
    ['02-1-one-soft-light', 'lamp', 'Point the lamp at the wall and let the wall light your face.'],
  ],
};

export const TAGS = {
  'a01-morning-pages-setup': ['routine', 'published'],
  'a02-batch-filming-day': ['workflow', 'ready-to-edit'],
  'a03-captions-people-actually-read': ['captions', 'editing', 'tutorial'],
  'a04-desk-lighting-on-a-budget': ['gear', 'recording'],
};

export const HERO = 'a03-captions-people-actually-read';

export const BROLL = [
  [
    'coffee-and-notebook',
    'coffee',
    'Coffee beside a closed notebook, morning light',
    'Opening a video about a morning routine',
  ],
  [
    'open-notebook',
    'notebook',
    'Open notebook with a hand-drawn frame and a pencil',
    'Planning, note taking, first drafts',
  ],
  [
    'camera-on-desk',
    'camera',
    'Camera on a wooden desk with warm side light',
    'Talking about gear or filming day',
  ],
  [
    'morning-window',
    'window',
    'Sunrise through the studio window',
    'A calm transition between parts',
  ],
  [
    'typing-keyboard',
    'keyboard',
    'Close view of a keyboard under a cool desk light',
    'Editing and writing moments',
  ],
  ['desk-lamp', 'lamp', 'Desk lamp throwing a warm pool of light', 'Lighting and evening work'],
  [
    'caption-editor',
    'editor',
    'Caption editor with the current line highlighted',
    'Showing the one-idea rule in the editor',
  ],
  [
    'video-plan',
    'notes',
    'The four-point plan for the captions video',
    'Recapping the four points',
  ],
];

export const LAUNCH_TITLES = [
  'Captions People Actually Read',
  'Your Captions Are Too Long',
  'They Watch With The Sound Off',
];

export const STORY = {
  title: 'Captions People Actually Read',
  purpose: 'Show a solo creator how to write captions that hold a viewer who has the sound off.',
  hook: 'Most of your viewers cannot hear you. So what are they reading?',
  angle: 'Captions are not subtitles. They are the script your silent viewer gets.',
  parts: [
    [
      'Sound off',
      [
        'Most people watch with the sound off, so your captions are doing the talking.',
        'If they are long, late or crowded, the viewer scrolls on.',
      ],
    ],
    [
      'One idea at a time',
      [
        'Put one idea on screen at a time, short enough to read in a single glance.',
        'If someone has to read it twice, you have lost them.',
      ],
    ],
    [
      'Before and after',
      [
        'Here is the same clip twice. Watch where your eyes go.',
        'Same words, shorter lines, and people stay noticeably longer.',
      ],
    ],
    ['Your turn', ['Pick your last video, fix the first ten captions, and see what happens.']],
  ],
};

export const BOARD = [
  ['Most people watch with the sound off.', 'sketchOpen', 'Phone in hand, no sound'],
  ['Put one idea on screen at a time.', 'sketchIdea', 'One big word, presenter beside it'],
  ['Same words, shorter lines, longer watch.', 'sketchAfter', 'Before and after, side by side'],
  ['Fix the first ten captions.', 'sketchAsk', 'Presenter with one button'],
];

export const DESCRIPTION = `Most people watch with the sound off. Here is how to write captions they actually read.

In this video:
- why long captions lose people
- the one-idea rule
- the same clip before and after

Made with a phone, one lamp and a quiet room.`;

export const CHAPTERS = [
  { timestamp: '0:00', title: 'Sound off' },
  { timestamp: '0:12', title: 'One idea at a time' },
  { timestamp: '0:31', title: 'Before and after' },
  { timestamp: '0:48', title: 'Your turn' },
];
