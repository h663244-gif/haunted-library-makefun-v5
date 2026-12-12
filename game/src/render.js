// Main maze canvas: shelves, parchment floor, candlelight, ghosts and
// their patrol paths, torn pages, bookmarks and the reading-room door.
// One job: draw the library as the reader sees it.
import { PALETTE } from './config.js';
import { OPEN } from './maze.js';
import { exploredPercent } from './world.js';

const SPINES = [PALETTE.spineA, PALETTE.spineB, PALETTE.spineC, PALETTE.spineD];

export function mazeGeometry(canvas, world) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssW = canvas.clientWidth || canvas.width / dpr;
  const cssH = canvas.clientHeight || canvas.height / dpr;
  const cell = Math.floor(Math.min(cssW / world.cols, cssH / world.rows));
  const ox = Math.floor((cssW - cell * world.cols) / 2);
  const oy = Math.floor((cssH - cell * world.rows) / 2);
  return { cell, ox, oy, cssW, cssH };
}

export function cellFromPoint(canvas, world, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const g = mazeGeometry(canvas, world);
  const x = Math.floor((clientX - rect.left - g.ox) / g.cell);
  const y = Math.floor((clientY - rect.top - g.oy) / g.cell);
  if (x < 0 || x >= world.cols || y < 0 || y >= world.rows) return null;
  return { x, y };
}

function playerPixel(world, g, now) {
  let px = world.player.x;
  let py = world.player.y;
  if (world.sliding && world.slideTo > world.slideFrom) {
    const t = Math.max(0, Math.min(1, (now - world.slideFrom) / (world.slideTo - world.slideFrom)));
    px = world.previous.x + (world.player.x - world.previous.x) * t;
    py = world.previous.y + (world.player.y - world.previous.y) * t;
  }
  return { x: g.ox + (px + 0.5) * g.cell, y: g.oy + (py + 0.5) * g.cell };
}

function drawShelfCell(ctx, x, y, cell, world) {
  ctx.fillStyle = PALETTE.shelf;
  ctx.fillRect(x, y, cell, cell);
  ctx.fillStyle = PALETTE.shelfTop;
  ctx.fillRect(x, y + 2, cell, Math.max(3, cell * 0.14));
  // Book spines: a row of coloured strips, seeded by position so the
  // shelves look the same every frame.
  const seed = (world.grid[y] ? 1 : 0) + x * 31 + y * 17;
  const strips = 4;
  const w = cell / strips;
  for (let i = 0; i < strips; i += 1) {
    const h = cell * (0.52 + (((seed + i * 7) % 5) / 5) * 0.28);
    ctx.fillStyle = SPINES[(seed + i) % SPINES.length];
    ctx.fillRect(x + i * w + 1, y + cell - h - 2, w - 2, h);
    ctx.fillStyle = 'rgba(255,240,200,0.35)';
    ctx.fillRect(x + i * w + 1, y + cell - h - 2, w - 2, 2);
  }
  ctx.strokeStyle = PALETTE.shelfEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
}

function drawGhostFigure(ctx, cx, cy, r, now) {
  const bob = Math.sin(now / 260) * r * 0.08;
  const top = cy - r + bob;
  ctx.save();
  ctx.shadowColor = PALETTE.ghostGlow;
  ctx.shadowBlur = 14;
  ctx.fillStyle = PALETTE.ghost;
  ctx.beginPath();
  ctx.arc(cx, top + r * 0.55, r * 0.72, Math.PI, 0);
  ctx.lineTo(cx + r * 0.72, cy + r * 0.8 + bob);
  ctx.lineTo(cx + r * 0.36, cy + r * 0.55 + bob);
  ctx.lineTo(cx, cy + r * 0.8 + bob);
  ctx.lineTo(cx - r * 0.36, cy + r * 0.55 + bob);
  ctx.lineTo(cx - r * 0.72, cy + r * 0.8 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#241a33';
  ctx.beginPath();
  ctx.arc(cx - r * 0.26, top + r * 0.5, r * 0.13, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.26, top + r * 0.5, r * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, top + r * 0.82, r * 0.12, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTornPage(ctx, cx, cy, cell, now) {
  const s = cell * 0.34;
  const tilt = Math.sin(now / 900) * 0.08;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.fillStyle = PALETTE.pageInk;
  ctx.shadowColor = 'rgba(255,220,140,0.8)';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(-s, -s * 0.8);
  ctx.lineTo(s, -s * 0.8);
  ctx.lineTo(s * 0.8, s * 0.8);
  ctx.lineTo(-s * 0.6, s * 0.6);
  ctx.lineTo(-s, s * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#8a7a55';
  ctx.lineWidth = 1;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, i * s * 0.4);
    ctx.lineTo(s * 0.7, i * s * 0.4);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawLibrary(canvas, world) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const now = performance.now();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = mazeGeometry(canvas, world);
  ctx.fillStyle = '#0a0710';
  ctx.fillRect(0, 0, g.cssW, g.cssH);
  // Library backdrop: faint shelf silhouettes fill the margins around
  // a squarish stack room, so the stage never reads as empty black.
  ctx.fillStyle = '#171021';
  ctx.fillRect(0, 0, g.cssW, g.cssH);
  ctx.fillStyle = 'rgba(90,66,48,0.35)';
  for (let bx = 0; bx < g.cssW; bx += 26) {
    ctx.fillRect(bx + 4, 0, 5, g.cssH);
  }

  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      const px = g.ox + x * g.cell;
      const py = g.oy + y * g.cell;
      if (world.grid[y][x] === OPEN) {
        ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.floorA : PALETTE.floorB;
        ctx.fillRect(px, py, g.cell, g.cell);
        ctx.strokeStyle = 'rgba(90,60,30,0.18)';
        ctx.strokeRect(px + 0.5, py + 0.5, g.cell - 1, g.cell - 1);
      } else {
        drawShelfCell(ctx, px, py, g.cell, world);
      }
    }
  }

  ctx.strokeStyle = 'rgba(255,210,63,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(g.ox - 3, g.oy - 3, g.cell * world.cols + 6, g.cell * world.rows + 6);

  const centre = (c) => ({ x: g.ox + (c.x + 0.5) * g.cell, y: g.oy + (c.y + 0.5) * g.cell });

  // Ghost patrol paths: dotted floor lines, so the danger is readable
  // before a ghost arrives.
  ctx.save();
  ctx.strokeStyle = PALETTE.patrol;
  ctx.fillStyle = PALETTE.patrol;
  ctx.lineWidth = 2;
  for (const ghost of world.ghosts) {
    for (let i = 0; i < ghost.loop.length - 1; i += 1) {
      const a = centre(ghost.loop[i]);
      const b = centre(ghost.loop[i + 1]);
      ctx.setLineDash([3, 7]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    const home = centre(ghost.loop[0]);
    ctx.beginPath();
    ctx.arc(home.x, home.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Hint route: a gold dotted thread along the floor.
  if (world.hintPath.length > 0 && world.hintUntil > world.now) {
    ctx.save();
    ctx.strokeStyle = PALETTE.hint;
    ctx.lineWidth = 3;
    ctx.setLineDash([2, 8]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    const start = centre(world.player);
    ctx.moveTo(start.x, start.y);
    for (const cell of world.hintPath) {
      const p = centre(cell);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // The reading-room door: sealed with chains until every page is held.
  const exitP = centre(world.exit);
  const sealed = world.collectedPages < world.totalPages;
  ctx.save();
  ctx.shadowColor = sealed ? 'rgba(200,170,100,0.4)' : PALETTE.exitGlow;
  ctx.shadowBlur = sealed ? 8 : 18;
  ctx.fillStyle = sealed ? PALETTE.sealed : PALETTE.exit;
  const doorW = g.cell * 0.78;
  const doorH = g.cell * 0.88;
  ctx.beginPath();
  ctx.moveTo(exitP.x - doorW / 2, exitP.y + doorH / 2);
  ctx.lineTo(exitP.x - doorW / 2, exitP.y - doorH * 0.1);
  ctx.arc(exitP.x, exitP.y - doorH * 0.1, doorW / 2, Math.PI, 0);
  ctx.lineTo(exitP.x + doorW / 2, exitP.y + doorH / 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#120d18';
  ctx.font = `bold ${Math.max(9, g.cell * 0.24)}px Trebuchet MS, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(sealed ? 'SEALED' : 'EXIT', exitP.x, exitP.y + g.cell * 0.28);
  if (sealed) {
    ctx.strokeStyle = '#3a2c18';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(exitP.x - doorW * 0.3, exitP.y - doorH * 0.25);
    ctx.lineTo(exitP.x + doorW * 0.3, exitP.y + doorH * 0.25);
    ctx.moveTo(exitP.x + doorW * 0.3, exitP.y - doorH * 0.25);
    ctx.lineTo(exitP.x - doorW * 0.3, exitP.y + doorH * 0.25);
    ctx.stroke();
  }
  ctx.restore();

  // Torn pages and bookmarks.
  for (const page of world.pages) {
    if (page.taken) continue;
    const p = centre(page);
    drawTornPage(ctx, p.x, p.y, g.cell, now);
  }
  for (const mark of world.bookmarks) {
    if (mark.taken) continue;
    const p = centre(mark);
    ctx.save();
    ctx.fillStyle = PALETTE.bookmark;
    ctx.shadowColor = 'rgba(232,93,117,0.7)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - g.cell * 0.3);
    ctx.lineTo(p.x + g.cell * 0.14, p.y - g.cell * 0.08);
    ctx.lineTo(p.x, p.y + g.cell * 0.3);
    ctx.lineTo(p.x - g.cell * 0.14, p.y - g.cell * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Ghosts.
  for (const ghost of world.ghosts) {
    const p = centre(ghost);
    drawGhostFigure(ctx, p.x, p.y, g.cell * 0.42, now);
    ctx.fillStyle = 'rgba(232,228,255,0.9)';
    ctx.font = `${Math.max(8, g.cell * 0.18)}px Trebuchet MS, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(ghost.name.toUpperCase(), p.x, p.y - g.cell * 0.52);
  }

  // The reader with a candle.
  const rp = playerPixel(world, g, now);
  const flicker = world.flickerUntil > world.now ? Math.sin(now / 40) * 3 : Math.sin(now / 180) * 1.5;
  ctx.save();
  ctx.shadowColor = 'rgba(255,200,90,0.9)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = PALETTE.reader;
  ctx.beginPath();
  ctx.arc(rp.x, rp.y, g.cell * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.readerEdge;
  ctx.beginPath();
  ctx.arc(rp.x - g.cell * 0.1, rp.y - g.cell * 0.05, g.cell * 0.05, 0, Math.PI * 2);
  ctx.arc(rp.x + g.cell * 0.1, rp.y - g.cell * 0.05, g.cell * 0.05, 0, Math.PI * 2);
  ctx.fill();
  // Candle flame held to one side.
  ctx.fillStyle = PALETTE.flame;
  ctx.beginPath();
  ctx.ellipse(rp.x + g.cell * 0.34, rp.y - g.cell * 0.22 + flicker * 0.3, g.cell * 0.09, g.cell * 0.16 + flicker * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Bump flash on the wall just hit.
  if (world.bumpUntil > world.now && world.bumpCell) {
    const p = centre(world.bumpCell);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,210,63,0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(p.x - g.cell / 2 + 2, p.y - g.cell / 2 + 2, g.cell - 4, g.cell - 4);
    ctx.restore();
  }

  // Candlelight: a soft radial darkness beyond the candle's reach.
  // Walls and floor stay faintly readable through it.
  const glowRadius = world.candleRadius * g.cell * 1.7;
  const grad = ctx.createRadialGradient(rp.x, rp.y, glowRadius * 0.25, rp.x, rp.y, glowRadius);
  grad.addColorStop(0, 'rgba(6,4,12,0)');
  grad.addColorStop(0.55, 'rgba(6,4,12,0.12)');
  grad.addColorStop(0.85, 'rgba(6,4,12,0.48)');
  grad.addColorStop(1, 'rgba(6,4,12,0.74)');
  ctx.fillStyle = grad;
  ctx.fillRect(g.ox, g.oy, g.cell * world.cols, g.cell * world.rows);

  // Toast pill along the bottom of the maze.
  if (world.toast && world.toastUntil > world.now) {
    ctx.save();
    ctx.font = `bold ${Math.max(12, g.cell * 0.32)}px Trebuchet MS, sans-serif`;
    const w = ctx.measureText(world.toast).width + 28;
    const bx = g.ox + (g.cell * world.cols - w) / 2;
    const by = g.oy + g.cell * world.rows - 34;
    ctx.fillStyle = 'rgba(18,13,24,0.92)';
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, w, 26, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText(world.toast, bx + w / 2, by + 18);
    ctx.restore();
  }

  // Small corner note so a still screenshot names the run's state.
  ctx.save();
  ctx.fillStyle = 'rgba(243,234,216,0.85)';
  ctx.font = `${Math.max(10, g.cell * 0.26)}px Trebuchet MS, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText(`Map ${exploredPercent(world)}% explored`, g.ox + 6, g.oy + 16);
  ctx.restore();
}

export function pageLegendText(world) {
  const missing = world.totalPages - world.collectedPages;
  if (missing === 0) return 'All pages held — the door is unsealed. Go to EXIT!';
  return `Pages to find: ${missing} more torn page${missing === 1 ? '' : 's'} before the door unseals.`;
}
