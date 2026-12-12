// Keyboard and click-to-walk input. One job: turn keys and clicks into
// steps through the world's own step function, one cell at a time.
import { stepPlayer, findPathAvoiding } from './world.js';

export function createInput(getWorld, hooks) {
  let walkQueue = [];
  let walking = false;

  function takeStep(dx, dy) {
    const world = getWorld();
    const before = world.collectedPages;
    const result = stepPlayer(world, dx, dy);
    if (result === 'moved' || result === 'win') hooks.onStep(result, world);
    else if (result === 'haunted') hooks.onStep(result, world);
    else if (result === 'sealed') hooks.onSealed(world);
    else if (result === 'bump') hooks.onBump(world);
    if (world.collectedPages > before) hooks.onPage(world);
    return result;
  }

  function planWalk(target) {
    const world = getWorld();
    if (world.won || world.paused) return;
    const path = findPathAvoiding(world, world.player, target);
    if (path.length === 0) {
      hooks.onUnreachable();
      return;
    }
    walkQueue = path;
    walking = true;
  }

  function drainWalkQueue(now) {
    const world = getWorld();
    if (!walking || walkQueue.length === 0) {
      walking = false;
      return;
    }
    if (world.sliding && world.slideTo > now) return;
    const next = walkQueue.shift();
    const dx = Math.sign(next.x - world.player.x);
    const dy = Math.sign(next.y - world.player.y);
    const result = takeStep(dx, dy);
    if (result === 'blocked' || result === 'bump' || result === 'sealed' || result === 'haunted') {
      walkQueue = [];
      walking = false;
    }
    if (world.won) {
      walkQueue = [];
      walking = false;
    }
  }

  function handleKey(event) {
    const world = getWorld();
    if (world.won || world.paused) {
      if (event.key === 'r' || event.key === 'R') hooks.onRestart();
      if (event.key === 'p' || event.key === 'P') hooks.onPause();
      return;
    }
    const key = event.key.toLowerCase();
    const moves = {
      arrowup: [0, -1],
      w: [0, -1],
      arrowdown: [0, 1],
      s: [0, 1],
      arrowleft: [-1, 0],
      a: [-1, 0],
      arrowright: [1, 0],
      d: [1, 0],
    };
    if (moves[key]) {
      walkQueue = [];
      walking = false;
      takeStep(moves[key][0], moves[key][1]);
      event.preventDefault();
      return;
    }
    if (key === 'r') hooks.onRestart();
    if (key === 'n') hooks.onNewMaze();
    if (key === 'h') hooks.onHint();
    if (key === 'p') hooks.onPause();
  }

  return {
    handleKey,
    handleCanvasClick(cell) {
      if (!cell) return;
      planWalk(cell);
    },
    drainWalkQueue,
    stopWalking() {
      walkQueue = [];
      walking = false;
    },
  };
}
