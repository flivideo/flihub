/**
 * The made-up creator, brand, project and takes. Nothing here is a real person, client or video.
 * One subject: a home baker's sourdough.
 */
export const BRAND = {
  key: 'northlight',
  name: 'Northlight Studio',
  folder: 'v-northlight',
  colour: '#e2a23b',
};

/** The start states, by name. FliHub has one. */
export const SETS = ['flihub'];

export const PROJECT = 'e99-sourdough-demo';

// Three tries at the same intro, waiting in Incoming: file, drawing, the words said, seconds, minutes ago.
export const TAKES = [
  ['take-a.mp4', 'take1', 'Sourdough is just flour, water and time.', 4, 6],
  ['take-b.mp4', 'take2', 'Sourdough is only flour, water and a bit of time.', 5, 4],
  ['take-c.mp4', 'take3', 'Sourdough is flour, water and patience. That is all.', 6, 2],
];

/** The one that arrives during the run (`fourth`). */
export const FOURTH = ['take-d.mp4', 'flour', 'Now we feed the starter, flour and water.', 5];
