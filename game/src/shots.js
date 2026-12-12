// Deterministic screenshot scenes. One job: stage ?shot= scenes by
// playing the real rules forward from a fresh seeded world, so every
// screenshot frame is exactly what real play looks like.
import { LEVELS } from './config.js';
import { createLibrary, findPathAvoiding, stepPlayer, exploredPercent } from './world.js';

function walkPath(world, path) {
  for (const cell of path) {
    const dx = Math.sign(cell.x - world.player.x);
    const dy = Math.sign(cell.y - world.player.y);
    world.now += 130;
    const result = stepPlayer(world, dx, dy);
    world.now += 130;
    if (world.won || result === 'haunted') break;
  }
}

function walkToward(world, target, maxSteps) {
  let steps = 0;
  while (steps < (maxSteps || 200) && !world.won) {
    const path = findPathAvoiding(world, world.player, target);
    if (path.length === 0) break;
    walkPath(world, path.slice(0, 1));
    steps += 1;
    if (world.player.x === target.x && world.player.y === target.y) break;
  }
}

function collectNearestBookmark(world) {
  let best = null;
  let bestPath = null;
  for (const mark of world.bookmarks) {
    if (mark.taken) continue;
    const path = findPathAvoiding(world, world.player, mark);
    if (path.length > 0 && (!bestPath || path.length < bestPath.length)) {
      best = mark;
      bestPath = path;
    }
  }
  if (best) walkToward(world, best, 60);
}

function gatherAllPages(world) {
  for (const page of world.pages) {
    walkToward(world, page, 140);
    if (world.won) break;
  }
}

export function stageShot(world, shotName) {
  if (shotName === 'start') {
    // Fresh level 1 at the entrance, candle burning bright so the whole
    // stack room reads in the cover frame.
    world.now = 0;
    world.elapsedMs = 0;
    world.candleRadius = 7;
    world.toast = 'Find the torn pages. Beware the ghosts.';
    world.toastUntil = 30000;
    return world;
  }
  if (shotName === 'play') {
    // Mid-run: one page held, a bookmark kept, a ghost visible on its
    // dotted patrol path, map partly filled, hint thread showing.
    world.now = 1000;
    world.started = true;
    if (world.pages[0]) walkToward(world, world.pages[0], 80);
    collectNearestBookmark(world);
    const exitPath = findPathAvoiding(world, world.player, world.pages[1] || world.exit);
    if (exitPath.length > 5) walkPath(world, exitPath.slice(0, 4));
    world.elapsedMs = 74000;
    world.penaltyMs = 0;
    world.now = 75000;
    world.toast = 'Page 1 found — 1/2 pages.';
    world.toastUntil = world.now + 30000;
    const hint = findPathAvoiding(world, world.player, world.pages[1] || world.exit);
    if (hint.length > 0) {
      world.hintPath = hint.slice(0, 9);
      world.hintUntil = world.now + 30000;
    }
    return world;
  }
  if (shotName === 'map') {
    // Deep in level 3: a bigger stack, most of the map revealed, two
    // pages held, the door almost unsealed.
    const deep = createLibrary(2);
    deep.now = 1000;
    deep.started = true;
    for (const page of deep.pages.slice(0, 2)) walkToward(deep, page, 140);
    collectNearestBookmark(deep);
    collectNearestBookmark(deep);
    const exitPath = findPathAvoiding(deep, deep.player, deep.exit);
    if (exitPath.length > 6) walkPath(deep, exitPath.slice(0, 6));
    deep.elapsedMs = 171000;
    deep.now = 172000;
    deep.toast = `Map ${exploredPercent(deep)}% explored — one page left!`;
    deep.toastUntil = deep.now + 30000;
    return deep;
  }
  if (shotName === 'win') {
    // A finished run: gather every page by the real rules, then walk
    // to the unsealed door and hold the win.
    world.now = 1000;
    world.started = true;
    gatherAllPages(world);
    if (!world.won) {
      const exitPath = findPathAvoiding(world, world.player, world.exit);
      walkPath(world, exitPath);
    }
    world.elapsedMs = 101400;
    world.penaltyMs = 5000;
    world.now = 107000;
    return world;
  }
  return world;
}

export function shotLevelIndex(shotName) {
  if (shotName === 'map') return 2;
  return 0;
}

export function shotSeed(shotName) {
  return LEVELS[shotLevelIndex(shotName)].seed;
}
