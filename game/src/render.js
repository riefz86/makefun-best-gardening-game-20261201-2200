// Sunny Acres — every pixel. Canvas 2D, no image assets:
// the garden, the HUD, the seed cards, the calendar, the overlays.

import {
  VIEW, CROPS, PANEL, GARDEN, TOOLS, DAYS_PER_SEASON, START_COINS,
  cropById, seasonName, bedRect,
} from './config.js';
import { score, isRipe, basketValue, totalDay, totalDays } from './world.js';

const TOOL_Y = 556;
const TOOL_H = 36;
const END_DAY_Y = 600;
const SELL_Y = 648;
const ACTION_H = 40;
const BOTTOM_Y = 652;
const BOTTOM_H = 60;
const MSG_Y = 624;
const MSG_H = 22;

// Rects the input layer hit-tests against (same numbers as the drawing).
export function seedCardRect(i) {
  return { x: PANEL.x, y: PANEL.cardsY + i * (PANEL.cardH + PANEL.cardGap), w: PANEL.w, h: PANEL.cardH };
}
export function seedBuyRect(i) {
  const c = seedCardRect(i);
  return { x: c.x + c.w - 46, y: c.y + 8, w: 38, h: 30 };
}
export function toolButtonRect(i) {
  return { x: PANEL.x + i * 46, y: TOOL_Y, w: 40, h: TOOL_H };
}
export function endDayRect() {
  return { x: PANEL.x, y: END_DAY_Y, w: PANEL.w, h: ACTION_H };
}
export function sellRect() {
  return { x: PANEL.x, y: SELL_Y, w: PANEL.w, h: ACTION_H };
}

export function inRect(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// ---------------------------------------------------------------- the garden

function drawBed(ctx, world, index) {
  const bed = world.beds[index];
  const r = bedRect(index);
  const hovered = world.hoverBed === index && world.phase === 'play' && !world.paused;
  ctx.save();
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fillStyle = bed.rich ? '#4a2f1a' : '#6b4a2f';
  ctx.fill();
  ctx.strokeStyle = hovered ? '#ffd94d' : '#3d2b18';
  ctx.lineWidth = hovered ? 4 : 2;
  ctx.stroke();
  // Soil rows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i++) {
    const y = r.y + (r.h / 3) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 14, y);
    ctx.lineTo(r.x + r.w - 14, y);
    ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  if (bed.weed) drawWeeds(ctx, cx, cy);
  if (bed.crop) drawCrop(ctx, bed, cx, cy);
  if (bed.aphid) drawAphids(ctx, cx, cy - 26);
  if (bed.rich) {
    text(ctx, 'RICH', r.x + 10, r.y + 14, 11, '#ffd94d');
    ctx.fillStyle = '#ffd94d';
    for (const [sx, sy] of [[r.w - 22, 12], [r.w - 34, 26], [r.w - 14, 30]]) {
      ctx.beginPath();
      ctx.arc(r.x + sx, r.y + sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (bed.crop && bed.crop.wateredToday) {
    ctx.fillStyle = '#4db2ff';
    for (const [dx, dy] of [[-70, -58], [70, -58], [-70, 58]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (bed.crop && !bed.crop.withered && bed.crop.dryDays > 0 && !bed.crop.wateredToday) {
    text(ctx, `DRY ${bed.crop.dryDays}d`, r.x + r.w - 10, r.y + r.h - 12, 11, '#ffb14d', 'bold', 'right');
  }
  if (bed.crop && isRipe(bed)) {
    text(ctx, bed.crop.golden ? '★ GOLDEN — RIPE!' : 'RIPE!', cx, r.y + r.h - 14, 13, bed.crop.golden ? '#ffd94d' : '#b6ff7a');
  }
  ctx.restore();
}

function drawWeeds(ctx, cx, cy) {
  ctx.strokeStyle = '#2f7d32';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const [dx, lean] of [[-34, -8], [-12, 4], [10, -6], [32, 6]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy + 26);
    ctx.quadraticCurveTo(cx + dx + lean, cy - 6, cx + dx + lean * 2, cy - 26);
    ctx.stroke();
  }
  text(ctx, 'WEEDS', cx, cy + 44, 11, '#c9f2b0');
}

function drawAphids(ctx, cx, cy) {
  ctx.fillStyle = '#20242a';
  for (const [dx, dy] of [[-14, 0], [0, -4], [14, 2], [-6, 6], [8, 8]]) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff5a4d';
  ctx.beginPath();
  ctx.arc(cx + 24, cy - 12, 11, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '!', cx + 24, cy - 12, 13, '#ffffff');
}

function drawCrop(ctx, bed, cx, cy) {
  const crop = bed.crop;
  const def = cropById(crop.type);
  if (crop.withered) {
    ctx.strokeStyle = '#8a6a3b';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const lean of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.moveTo(cx + lean, cy + 24);
      ctx.quadraticCurveTo(cx + lean + 6, cy, cx + lean - 8, cy - 18);
      ctx.stroke();
    }
    text(ctx, 'WITHERED', cx, cy + 44, 11, '#d8b078');
    return;
  }
  const f = Math.min(1, crop.progress / def.grow);
  if (f < 0.25) {
    // Freshly sown: a little mound and two seed dots.
    ctx.fillStyle = '#3d2b18';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 14, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.body;
    ctx.beginPath();
    ctx.arc(cx - 6, cy + 10, 3.5, 0, Math.PI * 2);
    ctx.arc(cx + 7, cy + 12, 3.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (f < 0.6) {
    // Sprout: two young leaves.
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 22);
    ctx.quadraticCurveTo(cx - 6, cy, cx - 18, cy - 14);
    ctx.moveTo(cx, cy + 22);
    ctx.quadraticCurveTo(cx + 6, cy, cx + 18, cy - 14);
    ctx.stroke();
    return;
  }
  if (f < 1) {
    // Growing plant, sized by progress.
    const s = 0.55 + f * 0.45;
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 24);
    ctx.lineTo(cx, cy - 26 * s);
    ctx.stroke();
    ctx.fillStyle = def.leaf;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + side * 16 * s, cy - 4 * s, 15 * s, 7 * s, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Ripe: the crop itself, drawn per kind.
  if (crop.golden) {
    ctx.save();
    ctx.shadowColor = '#ffd94d';
    ctx.shadowBlur = 26;
    ctx.fillStyle = 'rgba(255,217,77,0.25)';
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(cx, cy);
  if (crop.type === 'radish') {
    ctx.fillStyle = def.leaf;
    for (const a of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.ellipse(Math.sin(a) * 14, -30, 7, 16, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = def.body;
    ctx.beginPath();
    ctx.arc(0, 4, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(-8, -2, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.type === 'carrot') {
    ctx.fillStyle = def.leaf;
    for (const a of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.ellipse(Math.sin(a) * 12, -32, 6, 15, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = def.body;
    ctx.beginPath();
    ctx.moveTo(-16, -12);
    ctx.lineTo(16, -12);
    ctx.lineTo(0, 30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 2;
    for (const y of [0, 10, 20]) {
      ctx.beginPath();
      ctx.moveTo(-8 + y * 0.2, y);
      ctx.lineTo(8 - y * 0.2, y);
      ctx.stroke();
    }
  } else if (crop.type === 'sunflower') {
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 28);
    ctx.lineTo(0, -18);
    ctx.stroke();
    ctx.fillStyle = def.body;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 24, -22 + Math.sin(a) * 24, 11, 6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(0, -22, 15, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.type === 'tomato') {
    ctx.fillStyle = def.leaf;
    ctx.beginPath();
    ctx.arc(-12, 2, 20, 0, Math.PI * 2);
    ctx.arc(12, 2, 20, 0, Math.PI * 2);
    ctx.arc(0, -12, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.body;
    for (const [dx, dy] of [[-14, 8], [12, 10], [0, -6], [16, -8]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Pumpkin: a big ribbed squash.
    ctx.fillStyle = def.body;
    ctx.beginPath();
    ctx.ellipse(0, 6, 36, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85c10';
    ctx.lineWidth = 3;
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.ellipse(dx, 6, 8, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(8, -30, 20, -28);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- panels

function drawHud(ctx, world) {
  ctx.fillStyle = '#22331c';
  ctx.fillRect(0, 0, VIEW.w, 64);
  text(ctx, `🪙 ${world.coins}`, 24, 32, 22, '#ffd94d');
  text(ctx, `SCORE ${score(world)}`, 170, 32, 20, '#ffffff');
  text(ctx, `Day ${world.day}/${DAYS_PER_SEASON}  ·  Season ${world.season}/4 ${seasonName(world.season)}`, 640, 26, 20, '#ffffff', 'bold', 'center');
  const tonight = world.weather === 'rain' ? '🌧 Rain tonight' : world.weather === 'heatwave' ? '🔥 Heatwave tonight' : '☀️ Sunny tonight';
  text(ctx, tonight, 640, 50, 13, '#cfe8ff', 'normal', 'center');
  const demand = cropById(world.demand);
  text(ctx, `★ DEMAND: ${demand.name} +50%`, 1060, 26, 16, '#ffd94d', 'bold', 'right');
  text(ctx, `Compost: ${world.compost}  ·  Basket: ${world.basket.length} (${basketValue(world)}c)`, 1060, 50, 13, '#e8f5d8', 'normal', 'right');
}

function drawSeedCards(ctx, world) {
  text(ctx, 'SEEDS — click to select, + to buy', PANEL.x, 78, 13, '#ffffff');
  CROPS.forEach((crop, i) => {
    const r = seedCardRect(i);
    const selected = world.selectedSeed === crop.id && world.tool === 'plant';
    const isDemand = world.demand === crop.id;
    ctx.save();
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fillStyle = isDemand ? '#fff3c4' : '#fff8e7';
    ctx.fill();
    ctx.strokeStyle = selected ? '#57c84d' : '#c9a86a';
    ctx.lineWidth = selected ? 4 : 2;
    ctx.stroke();
    // Crop colour chip.
    ctx.fillStyle = crop.body;
    ctx.beginPath();
    ctx.arc(r.x + 22, r.y + 24, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(r.x + 22, r.y + 8, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, r.x + 44, r.y + 20, 17, '#2c2417');
    if (isDemand) text(ctx, '★ +50% TODAY', r.x + 44, r.y + 40, 11, '#b8860b');
    text(ctx, `Seed ${crop.seed}c · Sell ${crop.sell}c · ${crop.grow}d`, r.x + 44, r.y + (isDemand ? 58 : 46), 12, '#6b5a3e', 'normal');
    text(ctx, `Own: ${world.seeds[crop.id] || 0}`, r.x + 44, r.y + 68, 12, '#2c2417');
    // Buy button.
    const b = seedBuyRect(i);
    const afford = world.coins >= crop.seed;
    rr(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fillStyle = afford ? '#57c84d' : '#b9b2a4';
    ctx.fill();
    text(ctx, `+${crop.seed}c`, b.x + b.w / 2, b.y + b.h / 2 + 1, 12, '#ffffff', 'bold', 'center');
    ctx.restore();
  });
}

function drawToolButtons(ctx, world) {
  TOOLS.forEach((tool, i) => {
    const r = toolButtonRect(i);
    const active = world.tool === tool.id;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fillStyle = active ? '#57c84d' : '#3a4a34';
    ctx.fill();
    text(ctx, tool.name, r.x + r.w / 2, r.y + 12, 9, '#ffffff', 'bold', 'center');
    text(ctx, tool.key, r.x + r.w / 2, r.y + 26, 10, '#d8ecd2', 'normal', 'center');
  });
  const end = endDayRect();
  rr(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.fillStyle = '#e8862e';
  ctx.fill();
  text(ctx, 'END DAY  ⏎ Space', end.x + end.w / 2, end.y + end.h / 2, 15, '#ffffff', 'bold', 'center');
  const sell = sellRect();
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 10);
  ctx.fillStyle = world.basket.length > 0 ? '#c9a227' : '#6b6252';
  ctx.fill();
  text(ctx, `SELL BASKET (${world.basket.length})  S`, sell.x + sell.w / 2, sell.y + sell.h / 2, 14, '#ffffff', 'bold', 'center');
}

function drawBottom(ctx, world) {
  // Message line.
  if (world.message && Date.now() - world.messageAt < 9000) {
    ctx.fillStyle = 'rgba(20,30,16,0.85)';
    rr(ctx, GARDEN.x, MSG_Y, 1016, MSG_H, 8);
    ctx.fill();
    text(ctx, world.message, GARDEN.x + 12, MSG_Y + MSG_H / 2 + 1, 13, '#ffffff', 'normal');
  }
  // Calendar strip: the season's 10 days.
  ctx.fillStyle = 'rgba(20,30,16,0.85)';
  rr(ctx, GARDEN.x, BOTTOM_Y, 1016, BOTTOM_H, 10);
  ctx.fill();
  text(ctx, `${seasonName(world.season)} — Season ${world.season}/4`, GARDEN.x + 14, BOTTOM_Y + 18, 13, '#ffffff');
  text(ctx, `Year progress: ${totalDay(world)}/${totalDays()} days`, GARDEN.x + 14, BOTTOM_Y + 42, 12, '#cfe8ff', 'normal');
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const x = GARDEN.x + 210 + (d - 1) * 40;
    const y = BOTTOM_Y + 14;
    rr(ctx, x, y, 32, 32, 6);
    ctx.fillStyle = d < world.day ? '#57c84d' : d === world.day ? '#ffd94d' : '#3a4a34';
    ctx.fill();
    text(ctx, String(d), x + 16, y + 17, 14, d === world.day ? '#2c2417' : '#ffffff', 'bold', 'center');
  }
  // Basket contents on the right, kept short so it never covers the calendar.
  const counts = {};
  for (const item of world.basket) {
    const key = item.type + (item.golden ? ':gold' : '');
    counts[key] = (counts[key] || 0) + 1;
  }
  const parts = Object.entries(counts).map(([key, n]) => {
    const [type, gold] = key.split(':');
    return `${gold ? '★ ' : ''}${cropById(type).name} ×${n}`;
  });
  const shown = parts.slice(0, 4);
  if (parts.length > 4) shown.push(`+${parts.length - 4} more`);
  text(
    ctx,
    parts.length ? `Basket: ${shown.join('  ')}  (${basketValue(world)}c)` : 'Basket: empty — harvest ripe crops (H)',
    GARDEN.x + 1000, BOTTOM_Y + 42, 12, '#ffffff', 'normal', 'right',
  );
}

function drawWateringCan(ctx, world) {
  if (world.tool !== 'water' || world.phase !== 'play' || world.paused) return;
  const { x, y } = world.mouse;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#3f7fd9';
  rr(ctx, -16, -12, 32, 22, 6);
  ctx.fill();
  ctx.strokeStyle = '#2c5da8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(16, -4);
  ctx.lineTo(34, -14);
  ctx.stroke();
  ctx.fillStyle = '#7db8ff';
  ctx.beginPath();
  ctx.arc(36, -15, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4db2ff';
  for (const [dx, dy] of [[30, 2], [38, 6], [44, 0]]) {
    ctx.beginPath();
    ctx.arc(dx, dy + 14, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- overlays

function dim(ctx) {
  ctx.fillStyle = 'rgba(12,20,10,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function drawTitle(ctx, world) {
  dim(ctx);
  ctx.fillStyle = '#fff8e7';
  rr(ctx, 340, 110, 600, 470, 18);
  ctx.fill();
  ctx.strokeStyle = '#57c84d';
  ctx.lineWidth = 4;
  ctx.stroke();
  text(ctx, '☀️ SUNNY ACRES', 640, 168, 46, '#2c7a24', 'bold', 'center');
  text(ctx, 'A year in the garden — 4 seasons, 40 days', 640, 212, 18, '#5a4a32', 'normal', 'center');
  text(ctx, 'Plant seeds, water them every day, and chase GOLDEN crops.', 640, 244, 15, '#5a4a32', 'normal', 'center');
  text(ctx, 'Compost weeds for rich soil · Shovel aphids off your plants', 640, 268, 15, '#5a4a32', 'normal', 'center');
  text(ctx, 'Watch the daily demand — one crop pays +50% today!', 640, 292, 15, '#5a4a32', 'normal', 'center');
  const lines = [
    'Click a seed card (or 1–5) — plant with the mouse',
    'W water · H harvest · X shovel · C compost',
    'S sell the basket · Space end the day · R restart',
    'P pause · M mute',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 336 + i * 26, 15, '#2c2417', 'normal', 'center'));
  text(ctx, 'Click or press Space to start', 640, 500, 20, '#2c7a24', 'bold', 'center');
  text(ctx, `Coins to start: ${START_COINS}  ·  Survive all 40 days for your final score`, 640, 540, 13, '#8a7a5e', 'normal', 'center');
}

function drawGameOver(ctx, world) {
  dim(ctx);
  ctx.fillStyle = '#fff8e7';
  rr(ctx, 330, 80, 620, 560, 18);
  ctx.fill();
  ctx.strokeStyle = world.overReason === 'bankrupt' ? '#d9382b' : '#57c84d';
  ctx.lineWidth = 4;
  ctx.stroke();
  const title = world.overReason === 'bankrupt' ? '💸 BANKRUPT!' : '🎉 YEAR COMPLETE!';
  text(ctx, title, 640, 140, 40, world.overReason === 'bankrupt' ? '#d9382b' : '#2c7a24', 'bold', 'center');
  if (world.overReason === 'bankrupt') {
    text(ctx, 'No coins, no seeds, no crops left in the basket.', 640, 182, 15, '#5a4a32', 'normal', 'center');
  } else {
    text(ctx, `You gardened all ${totalDays()} days of the year.`, 640, 182, 15, '#5a4a32', 'normal', 'center');
  }
  text(ctx, 'FINAL SCORE', 640, 238, 20, '#8a7a5e', 'bold', 'center');
  text(ctx, String(score(world)), 640, 310, 84, '#2c7a24', 'bold', 'center');
  text(ctx, `Coins ${world.coins}  +  Total earned ${world.earned}`, 640, 366, 16, '#5a4a32', 'normal', 'center');
  const rows = [
    `Days gardened: ${Math.min(totalDay(world), totalDays())} / ${totalDays()}`,
    `Crops planted: ${world.stats.planted}   ·   Harvested: ${world.stats.harvested}`,
    `Golden crops: ${world.stats.golden}   ·   Crops sold: ${world.stats.sold}`,
    `Aphids brushed off: ${world.stats.aphids}   ·   Weeds cleared: ${world.stats.weeds}`,
    `Compost made: ${world.stats.compostMade}`,
  ];
  rows.forEach((row, i) => text(ctx, row, 640, 410 + i * 28, 15, '#2c2417', 'normal', 'center'));
  text(ctx, 'Press R to play again', 640, 580, 20, '#2c7a24', 'bold', 'center');
}

function drawPaused(ctx) {
  dim(ctx);
  text(ctx, '⏸ PAUSED', 640, 340, 44, '#ffffff', 'bold', 'center');
  text(ctx, 'Press P to keep gardening', 640, 392, 18, '#d8ecd2', 'normal', 'center');
}

// ---------------------------------------------------------------- entry point

export function draw(ctx, world) {
  // Grass, tinted by the season.
  const grass = ['#5da244', '#69a844', '#8a8a3c', '#7d9bb0'][world.season - 1] || '#5da244';
  ctx.fillStyle = grass;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Soft sun in the corner.
  ctx.fillStyle = 'rgba(255,240,170,0.85)';
  ctx.beginPath();
  ctx.arc(1210, 108, 34, 0, Math.PI * 2);
  ctx.fill();
  drawHud(ctx, world);
  drawSeedCards(ctx, world);
  drawToolButtons(ctx, world);
  for (let i = 0; i < world.beds.length; i++) drawBed(ctx, world, i);
  drawBottom(ctx, world);
  drawWateringCan(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  else if (world.phase === 'over') drawGameOver(ctx, world);
  else if (world.paused) drawPaused(ctx);
}
