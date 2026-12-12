// Patrolling ghosts. One job: build each ghost's patrol loop and step
// ghosts along it. Ghosts never walk the mandatory route (entrance ->
// torn pages -> reading-room door), so a fair run is always possible;
// their patrol path is drawn on the floor so the danger is readable.
import { OPEN, openNeighbours, shortestRoute, shortestRouteCells, distanceField } from './maze.js';
import { makeRng, shuffleInPlace } from './rng.js';

function cellKey(x, y) {
  return `${x},${y}`;
}

// Cells a ghost must avoid: every shortest route between any pair of
// waypoints the reader must visit, plus the waypoints themselves.
export function mandatoryRouteCells(grid, waypoints) {
  const cells = new Set(waypoints.map((w) => cellKey(w.x, w.y)));
  for (const from of waypoints) {
    for (const to of waypoints) {
      for (const key of shortestRouteCells(grid, from, to)) cells.add(key);
    }
  }
  return cells;
}

function patrolRoute(grid, from, to, forbidden) {
  // A route that stays off the mandatory route; the patrol is a
  // there-and-back walk along it.
  const blocked = new Set(forbidden);
  blocked.delete(cellKey(from.x, from.y));
  blocked.delete(cellKey(to.x, to.y));
  return shortestRoute(grid, from, to, blocked);
}

// The single chain a greedy reader walks: start, then the nearest
// unvisited page, and so on, then the door. Used only when no cell
// stays off every waypoint-pair route (small braided rooms): ghosts
// keep off this chain instead, so the greedy route is always fair.
function greedyChainCells(grid, waypoints) {
  const cells = new Set();
  const pages = waypoints.slice(1, -1);
  const exit = waypoints[waypoints.length - 1];
  let cur = waypoints[0];
  const remaining = [...pages];
  const order = [];
  while (remaining.length > 0) {
    const dist = distanceField(grid, cur);
    remaining.sort((a, b) => dist[a.y][a.x] - dist[b.y][b.x]);
    const next = remaining.shift();
    order.push(next);
    cur = next;
  }
  order.push(exit);
  cur = waypoints[0];
  cells.add(cellKey(cur.x, cur.y));
  for (const next of order) {
    for (const cell of shortestRoute(grid, cur, next, null)) cells.add(cellKey(cell.x, cell.y));
    cells.add(cellKey(next.x, next.y));
    cur = next;
  }
  return cells;
}

function collectSideCells(grid, forbidden, startDist, minStartDist) {
  const cells = [];
  for (let y = 1; y < grid.length - 1; y += 1) {
    for (let x = 1; x < grid[0].length - 1; x += 1) {
      if (grid[y][x] !== OPEN) continue;
      if (forbidden.has(cellKey(x, y))) continue;
      if (startDist[y][x] >= 0 && startDist[y][x] <= minStartDist) continue;
      cells.push({ x, y });
    }
  }
  return cells;
}

export function createGhosts(grid, waypoints, count, seed) {
  const rng = makeRng(seed + 913);
  const startDist = distanceField(grid, waypoints[0]);
  let forbidden = mandatoryRouteCells(grid, waypoints);
  let sideCells = collectSideCells(grid, forbidden, startDist, 4);
  if (sideCells.length < count) {
    // No side branch survives the strict rule: relax to the greedy
    // chain, and accept cells a couple of steps from the entrance.
    forbidden = greedyChainCells(grid, waypoints);
    sideCells = collectSideCells(grid, forbidden, startDist, 1);
  }
  shuffleInPlace(sideCells, rng);
  // Small or heavily braided stack rooms may leave no side-branch cell
  // at all: fall back to the open cells farthest from the entrance
  // (never the entrance itself), so a ghost still patrols somewhere
  // the reader can see coming.
  const farCells = [];
  const farOrder = [];
  for (let y = 1; y < grid.length - 1; y += 1) {
    for (let x = 1; x < grid[0].length - 1; x += 1) {
      if (grid[y][x] !== OPEN) continue;
      if (cellKey(x, y) === cellKey(waypoints[0].x, waypoints[0].y)) continue;
      if (waypoints.some((w) => w.x === x && w.y === y)) continue;
      farOrder.push({ x, y, d: startDist[y][x] });
    }
  }
  farOrder.sort((a, b) => b.d - a.d);
  for (const cell of farOrder) {
    if (!sideCells.some((c) => c.x === cell.x && c.y === cell.y)) farCells.push(cell);
  }
  const homes = sideCells.length >= count ? sideCells : [...sideCells, ...farCells];
  const ghosts = [];
  const used = new Set();
  for (const home of homes) {
    if (ghosts.length >= count) break;
    if (used.has(cellKey(home.x, home.y))) continue;
    // Find a far side-branch cell to patrol to.
    let best = null;
    let bestRoute = [];
    for (const target of sideCells) {
      if (target.x === home.x && target.y === home.y) continue;
      if (used.has(cellKey(target.x, target.y))) continue;
      const route = patrolRoute(grid, home, target, forbidden);
      if (route.length >= 2 && route.length <= 9 && route.length > bestRoute.length) {
        best = target;
        bestRoute = route;
      }
    }
    if (!best) {
      // Fall back to a one-step sway with a neighbouring side cell.
      const neighbour = openNeighbours(grid, home.x, home.y).find((n) => !forbidden.has(cellKey(n.x, n.y)));
      if (!neighbour) continue;
      best = neighbour;
      bestRoute = [neighbour];
    }
    const loop = [home, ...bestRoute];
    for (const cell of loop) used.add(cellKey(cell.x, cell.y));
    ghosts.push({
      x: home.x,
      y: home.y,
      loop,
      loopIndex: 0,
      forward: true,
      name: ['Warden', 'Whisper', 'Moth', 'Scribe'][ghosts.length % 4],
    });
  }
  // Last resort: a ghost swaying between a far cell and its neighbour.
  // Never the entrance, and named in turn like every other ghost.
  let fallbackIndex = 0;
  while (ghosts.length < count && fallbackIndex < farCells.length) {
    const cell = farCells[fallbackIndex];
    fallbackIndex += 1;
    if (used.has(cellKey(cell.x, cell.y))) continue;
    if (isCutCell(grid, cell, waypoints)) continue;
    const neighbour = openNeighbours(grid, cell.x, cell.y).find(
      (n) => !forbidden.has(cellKey(n.x, n.y)) && !waypoints.some((w) => w.x === n.x && w.y === n.y),
    );
    ghosts.push({
      x: cell.x,
      y: cell.y,
      loop: neighbour ? [cell, neighbour] : [cell],
      loopIndex: 0,
      forward: true,
      name: ['Warden', 'Whisper', 'Moth', 'Scribe'][ghosts.length % 4],
    });
    used.add(cellKey(cell.x, cell.y));
  }
  return ghosts;
}

// A cell is a cut cell when blocking it alone strands a waypoint:
// a stationary ghost may never sit on one, or the room is unwinnable.
function isCutCell(grid, cell, waypoints) {
  const blocked = new Set([cellKey(cell.x, cell.y)]);
  const dist = distanceField(grid, waypoints[0]);
  void dist;
  const seen = new Set([cellKey(waypoints[0].x, waypoints[0].y)]);
  const queue = [{ ...waypoints[0] }];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const next of openNeighbours(grid, cur.x, cur.y)) {
      const key = cellKey(next.x, next.y);
      if (blocked.has(key) || seen.has(key)) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  return waypoints.some((w) => !seen.has(cellKey(w.x, w.y)));
}

export function stepGhosts(world) {
  for (const ghost of world.ghosts) {
    if (ghost.loop.length <= 1) continue;
    if (ghost.forward) {
      ghost.loopIndex += 1;
      if (ghost.loopIndex >= ghost.loop.length - 1) ghost.forward = false;
    } else {
      ghost.loopIndex -= 1;
      if (ghost.loopIndex <= 0) ghost.forward = true;
    }
    const cell = ghost.loop[ghost.loopIndex];
    ghost.x = cell.x;
    ghost.y = cell.y;
  }
}

export function ghostAt(world, x, y) {
  return world.ghosts.find((g) => g.x === x && g.y === y) || null;
}
