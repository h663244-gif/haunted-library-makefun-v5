// Fog-of-war minimap. One job: draw only the shelves the reader has
// glimpsed, filling in as they walk; the door glows once glimpsed.
import { PALETTE } from './config.js';
import { OPEN } from './maze.js';

export function drawMinimap(canvas, world) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssW = canvas.clientWidth || canvas.width / dpr;
  const cssH = canvas.clientHeight || canvas.height / dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0a0710';
  ctx.fillRect(0, 0, cssW, cssH);
  const cell = Math.min(cssW / world.cols, cssH / world.rows);
  const ox = (cssW - cell * world.cols) / 2;
  const oy = (cssH - cell * world.rows) / 2;
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      if (!world.visited.has(`${x},${y}`)) continue;
      const px = ox + x * cell;
      const py = oy + y * cell;
      ctx.fillStyle = world.grid[y][x] === OPEN ? '#e8d5a8' : '#4a3560';
      ctx.fillRect(px, py, cell, cell);
    }
  }
  // Untaken pages glimpsed on the map show as pale dots.
  for (const page of world.pages) {
    if (page.taken) continue;
    if (!world.visited.has(`${page.x},${page.y}`)) continue;
    ctx.fillStyle = PALETTE.pageInk;
    ctx.fillRect(ox + page.x * cell + cell * 0.25, oy + page.y * cell + cell * 0.25, cell * 0.5, cell * 0.5);
  }
  if (world.visited.has(`${world.exit.x},${world.exit.y}`)) {
    const sealed = world.collectedPages < world.totalPages;
    ctx.fillStyle = sealed ? PALETTE.sealed : PALETTE.exit;
    ctx.fillRect(ox + world.exit.x * cell, oy + world.exit.y * cell, cell, cell);
  }
  ctx.fillStyle = PALETTE.accent;
  ctx.beginPath();
  ctx.arc(ox + (world.player.x + 0.5) * cell, oy + (world.player.y + 0.5) * cell, Math.max(3, cell * 0.35), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(ox + 0.5, oy + 0.5, cell * world.cols - 1, cell * world.rows - 1);
}
