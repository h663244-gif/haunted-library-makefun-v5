// Haunted Library: level shapes, palette and tuning. One job: constants.
export const GAME_NAME = 'HAUNTED LIBRARY';
export const GAME_TAGLINE = 'Gather the torn pages by candlelight. Outwit the ghosts. Find the reading-room door.';

// Six levels. Harder for a stated reason each time: a bigger stack room,
// more torn pages to gather before the door unseals, more patrolling
// ghosts, and a shorter candle radius on the later levels.
export const LEVELS = [
  { cols: 11, rows: 11, pages: 2, bookmarks: 4, ghosts: 1, candle: 5, seed: 1207, note: 'The quiet stacks — learn the shelves' },
  { cols: 13, rows: 11, pages: 3, bookmarks: 4, ghosts: 2, candle: 5, seed: 2413, note: 'Two ghosts walk the aisles' },
  { cols: 15, rows: 13, pages: 3, bookmarks: 5, ghosts: 2, candle: 5, seed: 3619, note: 'A longer stack, a dimmer candle' },
  { cols: 17, rows: 15, pages: 4, bookmarks: 5, ghosts: 3, candle: 5, seed: 4823, note: 'Four pages, three ghosts' },
  { cols: 19, rows: 17, pages: 4, bookmarks: 6, ghosts: 3, candle: 4, seed: 6031, note: 'The deep archive' },
  { cols: 21, rows: 19, pages: 5, bookmarks: 6, ghosts: 4, candle: 4, seed: 7247, note: 'The grand reading room' },
];

export const PALETTE = {
  page: '#120d18',
  panel: '#1d1426',
  panelEdge: '#4a3560',
  floorA: '#d9c49a',
  floorB: '#cbb382',
  shelf: '#3b2a1e',
  shelfTop: '#5a4230',
  shelfEdge: '#241812',
  spineA: '#7a3b3b',
  spineB: '#3b5a7a',
  spineC: '#6a6a35',
  spineD: '#5a3b7a',
  reader: '#f5e6b8',
  readerEdge: '#8a6a2a',
  flame: '#ffb703',
  exit: '#7CFC9A',
  exitGlow: 'rgba(124,252,154,0.5)',
  sealed: '#9a8a6a',
  pageInk: '#fdf6e3',
  bookmark: '#e85d75',
  ghost: '#e8e4ff',
  ghostGlow: 'rgba(200,190,255,0.45)',
  patrol: 'rgba(200,190,255,0.75)',
  hint: '#ffd23f',
  text: '#f3ead8',
  muted: '#b8a8c8',
  accent: '#ffd23f',
  danger: '#ff6b81',
};

export const STEP_MS = 120;
export const GHOST_STEP_MS = 700;
export const HINT_SECONDS_COST = 5;
export const GHOST_SECONDS_COST = 5;
export const HINT_FLASH_MS = 2600;
