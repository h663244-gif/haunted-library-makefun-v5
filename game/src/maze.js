// Shelf-maze generation. One job: build a fully connected maze grid and
// the distance helpers the world, ghosts and hints all share.
import { makeRng, shuffleInPlace } from './rng.js';

export const WALL = 1;
export const OPEN = 0;

// Iterative recursive backtracker on odd cells, then braid a few loops
// open so a wrong turn is a detour rather than a trap with no way round.
export function generateShelves(cols, rows, seed) {
  const rng = makeRng(seed);
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(WALL));
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = OPEN;
  const dirs = [
    { dx: 2, dy: 0 },
    { dx: -2, dy: 0 },
    { dx: 0, dy: 2 },
    { dx: 0, dy: -2 },
  ];
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (const d of dirs) {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      if (nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1 && grid[ny][nx] === WALL) {
        options.push(d);
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = options[Math.floor(rng() * options.length)];
    grid[cur.y + pick.dy / 2][cur.x + pick.dx / 2] = OPEN;
    const next = { x: cur.x + pick.dx, y: cur.y + pick.dy };
    grid[next.y][next.x] = OPEN;
    stack.push(next);
  }
  // Braid: knock through a wall beside some dead ends to make loops.
  const deadEnds = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[y][x] === OPEN && openNeighbours(grid, x, y).length === 1) deadEnds.push({ x, y });
    }
  }
  shuffleInPlace(deadEnds, rng);
  const braidCount = Math.floor(deadEnds.length * 0.45);
  for (const cell of deadEnds.slice(0, braidCount)) {
    const walls = [
      { x: cell.x + 1, y: cell.y },
      { x: cell.x - 1, y: cell.y },
      { x: cell.x, y: cell.y + 1 },
      { x: cell.x, y: cell.y - 1 },
    ].filter((w) => w.x > 0 && w.x < cols - 1 && w.y > 0 && w.y < rows - 1 && grid[w.y][w.x] === WALL);
    if (walls.length === 0) continue;
    const wall = walls[Math.floor(rng() * walls.length)];
    const beyond = { x: wall.x + (wall.x - cell.x), y: wall.y + (wall.y - cell.y) };
    if (beyond.x >= 0 && beyond.x < cols && beyond.y >= 0 && beyond.y < rows && grid[beyond.y][beyond.x] === OPEN) {
      grid[wall.y][wall.x] = OPEN;
    }
  }
  return grid;
}

export function openNeighbours(grid, x, y) {
  const out = [];
  const tries = [
    { x: x + 1, y },
    { x: x - 1, y },
    { x, y: y + 1 },
    { x, y: y - 1 },
  ];
  for (const t of tries) {
    if (t.y >= 0 && t.y < grid.length && t.x >= 0 && t.x < grid[0].length && grid[t.y][t.x] === OPEN) {
      out.push(t);
    }
  }
  return out;
}

// Breadth-first distances from `from` over open cells; -1 = unreachable.
export function distanceField(grid, from) {
  const rows = grid.length;
  const cols = grid[0].length;
  const dist = Array.from({ length: rows }, () => new Array(cols).fill(-1));
  dist[from.y][from.x] = 0;
  const queue = [{ ...from }];
  while (queue.length > 0) {
    const cell = queue.shift();
    for (const next of openNeighbours(grid, cell.x, cell.y)) {
      if (dist[next.y][next.x] === -1) {
        dist[next.y][next.x] = dist[cell.y][cell.x] + 1;
        queue.push(next);
      }
    }
  }
  return dist;
}

export function farthestOpenCell(grid, from) {
  const dist = distanceField(grid, from);
  let best = { ...from };
  let bestDist = -1;
  for (let y = 0; y < grid.length; y += 1) {
    for (let x = 0; x < grid[0].length; x += 1) {
      if (grid[y][x] === OPEN && dist[y][x] > bestDist) {
        bestDist = dist[y][x];
        best = { x, y };
      }
    }
  }
  return best;
}

// Shortest route between two cells as a list after `from`, or [].
export function shortestRoute(grid, from, to, blocked) {
  if (from.x === to.x && from.y === to.y) return [];
  const prev = new Map();
  const key = (c) => `${c.x},${c.y}`;
  prev.set(key(from), null);
  const queue = [{ ...from }];
  while (queue.length > 0) {
    const cell = queue.shift();
    for (const next of openNeighbours(grid, cell.x, cell.y)) {
      if (blocked && blocked.has(key(next))) continue;
      if (prev.has(key(next))) continue;
      prev.set(key(next), cell);
      if (next.x === to.x && next.y === to.y) {
        const path = [];
        let cur = next;
        while (cur && !(cur.x === from.x && cur.y === from.y)) {
          path.unshift(cur);
          cur = prev.get(key(cur));
        }
        return path;
      }
      queue.push(next);
    }
  }
  return [];
}

// Every cell lying on some shortest route between `from` and `to`.
export function shortestRouteCells(grid, from, to) {
  const fromDist = distanceField(grid, from);
  const toDist = distanceField(grid, to);
  const total = fromDist[to.y][to.x];
  const cells = new Set();
  if (total < 0) return cells;
  for (let y = 0; y < grid.length; y += 1) {
    for (let x = 0; x < grid[0].length; x += 1) {
      if (grid[y][x] !== OPEN) continue;
      if (fromDist[y][x] >= 0 && toDist[y][x] >= 0 && fromDist[y][x] + toDist[y][x] === total) {
        cells.add(`${x},${y}`);
      }
    }
  }
  return cells;
}
