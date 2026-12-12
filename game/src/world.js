// Library rules: torn pages, bookmarks, the sealed door, ghost touches,
// hints, timer and fog-of-war exploration. Rendering lives elsewhere.
import { LEVELS, HINT_SECONDS_COST, GHOST_SECONDS_COST } from './config.js';
import { generateShelves, farthestOpenCell, openNeighbours, distanceField, OPEN, shortestRoute } from './maze.js';
import { makeRng, shuffleInPlace } from './rng.js';
import { createGhosts, ghostAt, stepGhosts } from './ghosts.js';

function cellKey(x, y) {
  return `${x},${y}`;
}

export function createLibrary(levelIndex, seedOverride) {
  const level = LEVELS[levelIndex];
  const seed = seedOverride ?? level.seed;
  const grid = generateShelves(level.cols, level.rows, seed);
  const start = { x: 1, y: 1 };
  const exit = farthestOpenCell(grid, start);
  const rng = makeRng(seed + 331);

  const world = {
    levelIndex,
    level,
    grid,
    cols: level.cols,
    rows: level.rows,
    start: { ...start },
    exit: { ...exit },
    player: { ...start },
    previous: { ...start },
    slideFrom: 0,
    slideTo: 0,
    sliding: false,
    pages: [],
    bookmarks: [],
    ghosts: [],
    collectedPages: 0,
    totalPages: level.pages,
    collectedBookmarks: 0,
    totalBookmarks: level.bookmarks,
    candleRadius: level.candle,
    moves: 0,
    elapsedMs: 0,
    penaltyMs: 0,
    haunts: 0,
    started: false,
    won: false,
    paused: false,
    hintPath: [],
    hintUntil: 0,
    toast: '',
    toastUntil: 0,
    bumpUntil: 0,
    bumpCell: null,
    flickerUntil: 0,
    ghostClock: 0,
    visited: new Set(),
    now: 0,
  };
  placeLibraryObjects(world, rng);
  world.ghosts = createGhosts(grid, [start, ...world.pages, exit], level.ghosts, seed);
  markVisited(world, start.x, start.y);
  return world;
}

function placeLibraryObjects(world, rng) {
  const dist = distanceField(world.grid, world.start);
  const candidates = [];
  for (let y = 1; y < world.rows - 1; y += 1) {
    for (let x = 1; x < world.cols - 1; x += 1) {
      if (world.grid[y][x] !== OPEN) continue;
      if ((x === world.start.x && y === world.start.y) || (x === world.exit.x && y === world.exit.y)) continue;
      candidates.push({ x, y, d: dist[y][x] });
    }
  }
  shuffleInPlace(candidates, rng);
  candidates.sort((a, b) => b.d - a.d);
  const used = new Set([cellKey(world.start.x, world.start.y), cellKey(world.exit.x, world.exit.y)]);
  // Torn pages sit far apart and far from the entrance: gathering them
  // is the journey, and the door only unseals once all are held.
  const pageSpots = [];
  for (const spacing of [5, 3, 1, 0]) {
    pageSpots.length = 0;
    for (const cell of candidates) {
      if (pageSpots.length >= world.level.pages) break;
      if (used.has(cellKey(cell.x, cell.y))) continue;
      if (pageSpots.every((p) => Math.max(Math.abs(p.x - cell.x), Math.abs(p.y - cell.y)) >= spacing)) {
        pageSpots.push(cell);
      }
    }
    if (pageSpots.length >= world.level.pages) break;
  }
  world.pages = pageSpots.slice(0, world.level.pages).map((c, i) => ({
    x: c.x,
    y: c.y,
    taken: false,
    label: `Page ${i + 1}`,
  }));
  for (const p of world.pages) used.add(cellKey(p.x, p.y));
  const rest = candidates.filter((c) => !used.has(cellKey(c.x, c.y)));
  shuffleInPlace(rest, rng);
  world.bookmarks = rest.slice(0, world.level.bookmarks).map((c) => ({ x: c.x, y: c.y, taken: false }));
}

export function markVisited(world, x, y) {
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < world.cols && ny >= 0 && ny < world.rows) world.visited.add(`${nx},${ny}`);
    }
  }
}

export function canEnterCell(world, x, y) {
  if (x < 0 || x >= world.cols || y < 0 || y >= world.rows) return false;
  return world.grid[y][x] === OPEN;
}

export function findPath(world, from, to) {
  // While the door is sealed, routes to anywhere else go around it:
  // stepping onto it only rattles the chains and stops the walk.
  const sealed = world.collectedPages < world.totalPages;
  const blocked =
    sealed && !(to.x === world.exit.x && to.y === world.exit.y)
      ? new Set([`${world.exit.x},${world.exit.y}`])
      : null;
  return shortestRoute(world.grid, from, to, blocked);
}

// Like findPath, but also routes around the cells ghosts currently
// occupy, so a click-to-walk or a staged walk never steps onto one.
export function findPathAvoiding(world, from, to) {
  const blocked = new Set(world.ghosts.map((g) => `${g.x},${g.y}`));
  const sealed = world.collectedPages < world.totalPages;
  if (sealed && !(to.x === world.exit.x && to.y === world.exit.y)) {
    blocked.add(`${world.exit.x},${world.exit.y}`);
  }
  blocked.delete(`${to.x},${to.y}`);
  const path = shortestRoute(world.grid, from, to, blocked);
  return path.length > 0 ? path : findPath(world, from, to);
}

export function hintPathFor(world) {
  for (const page of world.pages) {
    if (page.taken) continue;
    const path = findPath(world, world.player, page);
    if (path.length > 0) return path;
  }
  return findPath(world, world.player, world.exit);
}

export function applyHint(world) {
  const path = hintPathFor(world);
  if (path.length === 0) {
    world.toast = 'No route yet — the shelves hide it.';
    world.toastUntil = world.now + 1800;
    return false;
  }
  world.hintPath = path;
  world.hintUntil = world.now + 2600;
  world.penaltyMs += HINT_SECONDS_COST * 1000;
  world.toast = `A whisper shows the way (+${HINT_SECONDS_COST}s)`;
  world.toastUntil = world.now + 1800;
  return true;
}

export function isDeadEnd(world, x, y) {
  if (x === world.exit.x && y === world.exit.y) return false;
  if (world.pages.some((p) => p.x === x && p.y === y && !p.taken)) return false;
  if (world.bookmarks.some((b) => b.x === x && b.y === y && !b.taken)) return false;
  return openNeighbours(world.grid, x, y).length === 1;
}

// One grid step. Returns 'moved' | 'bump' | 'sealed' | 'win' | 'blocked' | 'haunted'.
export function stepPlayer(world, dx, dy) {
  if (world.won || world.paused) return 'blocked';
  const nx = world.player.x + dx;
  const ny = world.player.y + dy;
  if (!canEnterCell(world, nx, ny)) {
    world.bumpCell = { x: nx, y: ny };
    world.bumpUntil = world.now + 220;
    world.toast = 'A bookshelf. Turn back!';
    world.toastUntil = world.now + 1200;
    return 'bump';
  }
  if (nx === world.exit.x && ny === world.exit.y && world.collectedPages < world.totalPages) {
    world.bumpCell = { x: nx, y: ny };
    world.bumpUntil = world.now + 220;
    const missing = world.totalPages - world.collectedPages;
    world.toast = `The door is sealed — ${missing} torn page${missing === 1 ? '' : 's'} still missing.`;
    world.toastUntil = world.now + 1800;
    return 'sealed';
  }
  world.previous = { ...world.player };
  world.player = { x: nx, y: ny };
  world.slideFrom = world.now;
  world.slideTo = world.now + 120;
  world.sliding = true;
  world.moves += 1;
  world.started = true;
  world.hintPath = [];
  markVisited(world, nx, ny);
  collectAt(world, nx, ny);
  if (nx === world.exit.x && ny === world.exit.y) {
    world.won = true;
    world.toast = 'The reading-room door swings open!';
    return 'win';
  }
  if (ghostAt(world, nx, ny)) return hauntPlayer(world);
  if (isDeadEnd(world, nx, ny)) {
    world.toast = 'Dead end — a wrong turn costs time.';
    world.toastUntil = world.now + 1600;
  }
  return 'moved';
}

function collectAt(world, x, y) {
  for (const page of world.pages) {
    if (!page.taken && page.x === x && page.y === y) {
      page.taken = true;
      world.collectedPages += 1;
      if (world.collectedPages >= world.totalPages) {
        world.toast = 'Last page! The reading-room door is unsealed.';
      } else {
        world.toast = `${page.label} found — ${world.collectedPages}/${world.totalPages} pages.`;
      }
      world.toastUntil = world.now + 1800;
    }
  }
  for (const mark of world.bookmarks) {
    if (!mark.taken && mark.x === x && mark.y === y) {
      mark.taken = true;
      world.collectedBookmarks += 1;
      world.toast = `Bookmark ${world.collectedBookmarks}/${world.totalBookmarks} — a pressed flower, kept.`;
      world.toastUntil = world.now + 1200;
    }
  }
}

export function hauntPlayer(world) {
  world.haunts += 1;
  world.penaltyMs += GHOST_SECONDS_COST * 1000;
  world.flickerUntil = world.now + 600;
  world.player = { ...world.start };
  world.previous = { ...world.start };
  world.sliding = false;
  markVisited(world, world.start.x, world.start.y);
  world.toast = `A ghost brushed past! Back to the entrance (+${GHOST_SECONDS_COST}s).`;
  world.toastUntil = world.now + 2000;
  return 'haunted';
}

export function checkGhostCollision(world) {
  if (world.won) return false;
  if (!ghostAt(world, world.player.x, world.player.y)) return false;
  hauntPlayer(world);
  return true;
}

export function updateLibrary(world, now, deltaMs) {
  world.now = now;
  if (world.paused || world.won) return;
  if (world.started) world.elapsedMs += deltaMs;
  world.ghostClock += deltaMs;
  if (world.ghostClock >= 700) {
    world.ghostClock = 0;
    stepGhosts(world);
    checkGhostCollision(world);
  }
}

export function exploredPercent(world) {
  let open = 0;
  let seen = 0;
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      if (world.grid[y][x] !== OPEN) continue;
      open += 1;
      if (world.visited.has(`${x},${y}`)) seen += 1;
    }
  }
  return open === 0 ? 0 : Math.round((seen / open) * 100);
}

export function displaySeconds(world) {
  return Math.floor((world.elapsedMs + world.penaltyMs) / 1000);
}

export function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
