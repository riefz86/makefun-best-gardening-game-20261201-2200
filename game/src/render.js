// Sunny Acres — everything the eye sees: sky, beds, plants at every stage, the seed
// and harvest inventory, the season calendar, and the watering can in hand.
// One job only: painting. It never changes the world, it only reads it.

import { CROPS, CROP_BY_ID, SEASONS, SEASON_DAYS } from './config.js';
import { plotStage, isMature, seasonOf, seasonGoal, sellPrice, basketValue, basketCount, plotRect } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SEASON = 'season';

export const SIDEBAR_W = 216;
export const HUD_H = 72;
export const GARDEN = { x: 232, y: 88, width: 1032, height: 556, gap: 10 };
export const BOTTOM_Y = 656;

const particles = [];
const floats = [];

export function burst(x, y, colour, n = 12) {
  for (let i = 0; i < n; i += 1) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 180 - 40,
      life: 0.6 + Math.random() * 0.4, age: 0, colour,
      r: 2 + Math.random() * 3,
    });
  }
}

export function floatText(x, y, text, colour = '#fff') {
  floats.push({ x, y, text, colour, age: 0, life: 1.1 });
}

function updateFx(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
    if (p.age >= p.life) particles.splice(i, 1);
  }
  for (let i = floats.length - 1; i >= 0; i -= 1) {
    const f = floats[i];
    f.age += dt;
    f.y -= 34 * dt;
    if (f.age >= f.life) floats.splice(i, 1);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, len, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, crop, stage, cx, baseY, scale, t) {
  const s = scale;
  const sway = Math.sin(t * 1.6 + cx * 0.05) * 2 * s;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (stage === 0) {
    // Two seed leaves poking out of the soil.
    leaf(ctx, -4 * s, 0, 10 * s, -0.5, crop.leaf);
    leaf(ctx, 4 * s, 0, 10 * s, 0.5, crop.leaf);
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath();
    ctx.arc(0, 1, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(2 * s, -10 * s, 0, -16 * s);
    ctx.stroke();
    leaf(ctx, -3 * s, -8 * s, 12 * s, -0.7, crop.leaf);
    leaf(ctx, 3 * s, -10 * s, 12 * s, 0.7, crop.leaf);
    leaf(ctx, 0, -14 * s, 10 * s, 0, crop.leaf);
  } else if (stage === 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3.5 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(3 * s, -16 * s, 0, -26 * s);
    ctx.stroke();
    leaf(ctx, -6 * s, -12 * s, 18 * s, -0.8, crop.leaf);
    leaf(ctx, 6 * s, -14 * s, 18 * s, 0.8, crop.leaf);
    leaf(ctx, -2 * s, -22 * s, 14 * s, -0.3, crop.leaf);
    leaf(ctx, 3 * s, -24 * s, 14 * s, 0.3, crop.leaf);
    if (crop.shape === 'head' || crop.shape === 'vine' || crop.shape === 'mound') {
      ctx.fillStyle = crop.fruit;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(0, -28 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  } else {
    // Mature: the full plant, unmistakable at a glance.
    if (crop.shape === 'bulb') {
      leaf(ctx, -8 * s, -16 * s, 22 * s, -0.7, crop.leaf);
      leaf(ctx, 8 * s, -16 * s, 22 * s, 0.7, crop.leaf);
      leaf(ctx, 0, -20 * s, 20 * s, 0, '#4cbb63');
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(0, -4 * s, 11 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(-4 * s, -8 * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.shape === 'root') {
      leaf(ctx, -9 * s, -18 * s, 24 * s, -0.8, crop.leaf);
      leaf(ctx, 9 * s, -18 * s, 24 * s, 0.8, crop.leaf);
      leaf(ctx, 0, -22 * s, 22 * s, 0, '#3fae5a');
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(-7 * s, -4 * s);
      ctx.lineTo(7 * s, -4 * s);
      ctx.lineTo(0, 12 * s);
      ctx.closePath();
      ctx.fill();
    } else if (crop.shape === 'head') {
      ctx.strokeStyle = '#3d8b40';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(4 * s, -24 * s, 0, -44 * s);
      ctx.stroke();
      leaf(ctx, -8 * s, -20 * s, 18 * s, -0.9, crop.leaf);
      leaf(ctx, 8 * s, -28 * s, 18 * s, 0.9, crop.leaf);
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(0, -50 * s, 13 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a5a33';
      ctx.beginPath();
      ctx.arc(0, -50 * s, 6 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.shape === 'pod') {
      ctx.strokeStyle = '#3d8b40';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-8 * s, -18 * s, -4 * s, -34 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(8 * s, -16 * s, 5 * s, -30 * s);
      ctx.stroke();
      leaf(ctx, -8 * s, -14 * s, 16 * s, -0.8, crop.leaf);
      leaf(ctx, 8 * s, -12 * s, 16 * s, 0.8, crop.leaf);
      ctx.fillStyle = crop.fruit;
      for (const [px, py, a] of [[-6, -26, -0.5], [6, -22, 0.5], [0, -34, 0]]) {
        ctx.save();
        ctx.translate(px * s, py * s);
        ctx.rotate(a);
        roundRect(ctx, -3 * s, -9 * s, 6 * s, 18 * s, 3 * s);
        ctx.fill();
        ctx.restore();
      }
    } else if (crop.shape === 'vine') {
      leaf(ctx, -12 * s, -14 * s, 22 * s, -0.9, crop.leaf);
      leaf(ctx, 12 * s, -14 * s, 22 * s, 0.9, crop.leaf);
      leaf(ctx, -4 * s, -24 * s, 20 * s, -0.3, '#2f9e4f');
      leaf(ctx, 5 * s, -26 * s, 20 * s, 0.3, '#2f9e4f');
      ctx.fillStyle = crop.fruit;
      for (const [px, py, r] of [[-10, -10, 7], [10, -12, 7], [0, -18, 8]]) {
        ctx.beginPath();
        ctx.arc(px * s, py * s, r * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.arc(-12 * s, -13 * s, 2 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // mound: pumpkin
      leaf(ctx, -14 * s, -10 * s, 22 * s, -0.9, crop.leaf);
      leaf(ctx, 14 * s, -10 * s, 22 * s, 0.9, crop.leaf);
      leaf(ctx, 0, -16 * s, 20 * s, 0, '#4cbb63');
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(0, -6 * s, 14 * s, 10 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d96f16';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.moveTo(0, -16 * s);
      ctx.lineTo(0, 4 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWateringCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4a90d9';
  roundRect(ctx, -14, -12, 26, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#3570ad';
  ctx.beginPath();
  ctx.moveTo(12, -6);
  ctx.lineTo(26, 2);
  ctx.lineTo(22, 8);
  ctx.lineTo(12, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7db8e8';
  ctx.beginPath();
  ctx.arc(28, 4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3570ad';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-4, -8, 9, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  function drawSky(season, weather, t) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, season.sky[0]);
    grad.addColorStop(1, season.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Sun.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(1210, 46, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,217,77,0.25)';
    ctx.beginPath();
    ctx.arc(1210, 46, 36 + Math.sin(t) * 3, 0, Math.PI * 2);
    ctx.fill();
    // Clouds drift.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((t * 6 + i * 420) % 1400) - 60;
      const cy = 30 + i * 22;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 30, cy + 4, 34, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (weather === 'rainy') {
      ctx.strokeStyle = 'rgba(90,140,200,0.5)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 40; i += 1) {
        const rx = (i * 97 + t * 300) % W;
        const ry = (i * 53 + t * 520) % H;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 12);
        ctx.stroke();
      }
    }
  }

  function drawHud(state, best) {
    const season = seasonOf(state);
    ctx.fillStyle = 'rgba(46,74,42,0.92)';
    ctx.fillRect(0, 0, W, HUD_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌻 Sunny Acres', 16, 26);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8c0';
    ctx.fillText('Grow. Water. Harvest. Get rich, one season at a time.', 16, 54);
    // Coins.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(430, 36, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6d00';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('¢', 430, 37);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${state.coins}`, 452, 37);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8c0';
    ctx.fillText(`best ${best}`, 452, 58);
    // Season calendar: 10 day cells.
    const calX = 560;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${season.name} — Day ${state.day}/${SEASON_DAYS}`, calX, 18);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`★ ${CROP_BY_ID[season.star].name} pays double`, calX, 36);
    for (let d = 1; d <= SEASON_DAYS; d += 1) {
      const x = calX + (d - 1) * 22;
      const y = 46;
      ctx.fillStyle = d < state.day ? '#5da24a' : d === state.day ? '#ffd94d' : 'rgba(255,255,255,0.25)';
      roundRect(ctx, x, y, 18, 16, 4);
      ctx.fill();
      ctx.fillStyle = d === state.day ? '#5a3d00' : '#fff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${d}`, x + 9, y + 9);
    }
    // Weather + forecast.
    const weatherText = state.weather === 'rainy' ? '🌧 Rain' : state.weather === 'cloudy' ? '☁️ Cloudy' : '☀️ Sunny';
    const nextText = state.forecast === 'rainy' ? 'Rainy' : state.forecast === 'cloudy' ? 'Cloudy' : 'Sunny';
    ctx.fillStyle = '#fff';
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Today: ${weatherText} · Next: ${nextText}`, 1248, 26);
    // Season goal bar.
    const goal = seasonGoal(state);
    const gx = 1010;
    const gw = 254;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, gx, 44, gw, 12, 6);
    ctx.fill();
    ctx.fillStyle = state.goalReached ? '#ffd94d' : '#7ed957';
    roundRect(ctx, gx, 44, gw * Math.min(1, state.seasonEarned / goal), 12, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(state.goalReached ? `★ Goal ${goal} reached!` : `Season goal ${state.seasonEarned}/${goal}`, 1248, 52);
  }

  function drawSidebar(state, tool, hover) {
    ctx.fillStyle = 'rgba(255,251,240,0.96)';
    ctx.fillRect(0, HUD_H, SIDEBAR_W, H - HUD_H);
    ctx.fillStyle = '#2e4a2a';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌱 SEEDS  (click to pick)', 12, HUD_H + 16);
    let y = HUD_H + 34;
    const season = seasonOf(state);
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const owned = state.seeds[crop.id] || 0;
      const selected = tool.kind === 'seed' && tool.crop === crop.id;
      const isStar = season.star === crop.id;
      ctx.fillStyle = selected ? '#ffe9a8' : owned > 0 ? '#fff' : '#f0e6d2';
      roundRect(ctx, 10, y, SIDEBAR_W - 20, 52, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? '#e8a100' : '#d8c9a8';
      ctx.lineWidth = selected ? 2.5 : 1;
      ctx.stroke();
      drawPlant(ctx, crop, 3, 34, y + 44, 0.55, 0);
      ctx.fillStyle = '#2e4a2a';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(`${crop.name}${isStar ? ' ★2×' : ''}`, 56, y + 14);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = '#6b7a5e';
      ctx.fillText(`${crop.days}d · sells ${sellPrice(state, crop.id)}¢`, 56, y + 32);
      ctx.fillStyle = owned > 0 ? '#2e7d32' : '#b3261e';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`×${owned}`, 152, y + 14);
      // Buy button.
      ctx.fillStyle = '#4a90d9';
      roundRect(ctx, 158, y + 26, 38, 20, 5);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`+${crop.seed}¢`, 177, y + 37);
      ctx.textAlign = 'left';
      y += 58;
    }
    // Tools.
    ctx.fillStyle = '#2e4a2a';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('🧰 TOOLS', 12, y + 8);
    y += 24;
    const tools = [
      { kind: 'water', label: 'Water Can (W)', icon: 'can' },
      { kind: 'harvest', label: 'Harvest (H)', icon: 'basket' },
      { kind: 'shovel', label: 'Shovel (X)', icon: 'shovel' },
    ];
    for (const tdef of tools) {
      const selected = tool.kind === tdef.kind;
      ctx.fillStyle = selected ? '#cfe8ff' : '#fff';
      roundRect(ctx, 10, y, SIDEBAR_W - 20, 34, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? '#2f7fc9' : '#d8c9a8';
      ctx.lineWidth = selected ? 2.5 : 1;
      ctx.stroke();
      if (tdef.icon === 'can') drawWateringCan(ctx, 30, y + 18, 0.8);
      else if (tdef.icon === 'basket') {
        ctx.fillStyle = '#b07a3f';
        roundRect(ctx, 20, y + 12, 20, 12, 3);
        ctx.fill();
        ctx.fillStyle = '#e23b2e';
        ctx.beginPath();
        ctx.arc(26, y + 10, 4, 0, Math.PI * 2);
        ctx.arc(34, y + 9, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#7a5a33';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(22, y + 26);
        ctx.lineTo(34, y + 10);
        ctx.stroke();
        ctx.fillStyle = '#9aa0a6';
        ctx.beginPath();
        ctx.moveTo(34, y + 6);
        ctx.lineTo(40, y + 12);
        ctx.lineTo(36, y + 16);
        ctx.lineTo(30, y + 10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#2e4a2a';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(tdef.label, 48, y + 18);
      if (tdef.kind === 'water' && selected) {
        ctx.fillStyle = '#2f7fc9';
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('in hand', SIDEBAR_W - 14, y + 18);
        ctx.textAlign = 'left';
      }
      y += 40;
    }
    // Harvest basket.
    ctx.fillStyle = '#2e4a2a';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('🧺 HARVEST BASKET', 12, y + 8);
    y += 26;
    ctx.fillStyle = '#fff';
    roundRect(ctx, 10, y, SIDEBAR_W - 20, 96, 8);
    ctx.fill();
    ctx.strokeStyle = '#d8c9a8';
    ctx.stroke();
    let by = y + 14;
    let any = false;
    for (const crop of CROPS) {
      const n = state.basket[crop.id] || 0;
      if (n > 0) {
        any = true;
        ctx.fillStyle = '#2e4a2a';
        ctx.font = '13px system-ui, sans-serif';
        ctx.fillText(`${crop.name} ×${n}`, 20, by);
        ctx.textAlign = 'right';
        ctx.fillText(`${n * sellPrice(state, crop.id)}¢`, SIDEBAR_W - 20, by);
        ctx.textAlign = 'left';
        by += 18;
      }
    }
    if (!any) {
      ctx.fillStyle = '#8a8a7a';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText('Empty — pick ripe crops!', 20, by);
      by += 18;
    }
    const value = basketValue(state);
    ctx.fillStyle = '#2e7d32';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`Total: ${value}¢  (S to sell)`, 20, y + 82);
  }

  function drawGarden(state, hover, t) {
    const g = GARDEN;
    // Grass.
    ctx.fillStyle = '#79b34a';
    ctx.fillRect(g.x - 8, g.y - 8, g.width + 16, g.height + 16);
    ctx.fillStyle = '#6aa83f';
    for (let i = 0; i < 60; i += 1) {
      const gx = g.x + ((i * 173) % g.width);
      const gy = g.y + ((i * 97) % g.height);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 3, gy - 6);
      ctx.lineTo(gx + 6, gy);
      ctx.fill();
    }
    for (let i = 0; i < state.plots.length; i += 1) {
      const plot = state.plots[i];
      const r = plotRect(i, g);
      const isHover = hover !== null && hover === i;
      // Wooden bed frame.
      ctx.fillStyle = '#8a5a33';
      roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 8);
      ctx.fill();
      // Soil: darker when moist.
      ctx.fillStyle = plot.moisture > 0 ? '#5d3a1e' : '#7a4a26';
      roundRect(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fill();
      if (plot.moisture > 0) {
        ctx.fillStyle = 'rgba(90,160,220,0.25)';
        roundRect(ctx, r.x, r.y + r.h - 10, r.w, 10, 5);
        ctx.fill();
      }
      // Soil speckles.
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      for (let s = 0; s < 5; s += 1) {
        ctx.beginPath();
        ctx.arc(r.x + 12 + ((i * 31 + s * 47) % (r.w - 24)), r.y + 10 + ((i * 17 + s * 29) % (r.h - 20)), 2, 0, Math.PI * 2);
        ctx.fill();
      }
      const cx = r.x + r.w / 2;
      const baseY = r.y + r.h - 14;
      if (plot.weed) {
        ctx.strokeStyle = '#4a7a2f';
        ctx.lineWidth = 2.5;
        for (const [dx, hgt] of [[-12, 26], [0, 34], [12, 24]]) {
          ctx.beginPath();
          ctx.moveTo(cx + dx, baseY);
          ctx.quadraticCurveTo(cx + dx + 4, baseY - hgt / 2, cx + dx - 2, baseY - hgt);
          ctx.stroke();
        }
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🌿 weed!', cx, r.y + 16);
      } else if (plot.withered) {
        ctx.strokeStyle = '#a8873a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 8, baseY);
        ctx.lineTo(cx - 2, baseY - 26);
        ctx.moveTo(cx + 6, baseY);
        ctx.lineTo(cx + 2, baseY - 20);
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🥀 withered', cx, r.y + 16);
      } else if (plot.crop) {
        const crop = CROP_BY_ID[plot.crop];
        const stage = plotStage(plot);
        drawPlant(ctx, crop, stage, cx, baseY, 1.0, t);
        if (stage === 3) {
          ctx.fillStyle = 'rgba(255,217,77,0.9)';
          ctx.font = 'bold 13px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('✦ READY ✦', cx, r.y + 16);
        } else {
          // Growth pips.
          for (let p = 0; p < crop.days; p += 1) {
            ctx.fillStyle = p < plot.progress ? '#7ed957' : 'rgba(255,255,255,0.45)';
            ctx.beginPath();
            ctx.arc(cx - (crop.days - 1) * 6 + p * 12, r.y + 14, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      // Water drops show how wet the bed is.
      if (plot.moisture > 0) {
        ctx.fillStyle = '#6db3f2';
        for (let d = 0; d < plot.moisture; d += 1) {
          ctx.beginPath();
          ctx.arc(r.x + r.w - 14 - d * 14, r.y + 14, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (isHover) {
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 8);
        ctx.stroke();
      }
    }
  }

  function drawBottom(state, tool) {
    ctx.fillStyle = 'rgba(46,74,42,0.92)';
    ctx.fillRect(SIDEBAR_W, BOTTOM_Y, W - SIDEBAR_W, H - BOTTOM_Y);
    ctx.fillStyle = '#fff';
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`💬 ${state.message}`, SIDEBAR_W + 16, BOTTOM_Y + 32);
    // Buttons.
    const sell = { x: 1000, y: BOTTOM_Y + 12, w: 120, h: 40 };
    const end = { x: 1136, y: BOTTOM_Y + 12, w: 120, h: 40 };
    ctx.fillStyle = basketCount(state) > 0 ? '#2e7d32' : '#7a8a7a';
    roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SELL (${basketValue(state)}¢)`, sell.x + sell.w / 2, sell.y + 21);
    ctx.fillStyle = '#e8a100';
    roundRect(ctx, end.x, end.y, end.w, end.h, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText('END DAY ⏰', end.x + end.w / 2, end.y + 21);
    ctx.textAlign = 'left';
    return { sell, end };
  }

  function drawBanner(banner, t) {
    if (!banner) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, banner.alpha));
    ctx.fillStyle = 'rgba(46,74,42,0.85)';
    const w = 560;
    roundRect(ctx, (W - w) / 2, 220, w, 76, 12);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(banner.title, W / 2, 252);
    ctx.fillStyle = '#fff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(banner.sub, W / 2, 280);
    ctx.restore();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(30,50,28,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌻 Sunny Acres', W / 2, 220);
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('A little garden, a big harvest.', W / 2, 262);
    ctx.fillStyle = 'rgba(255,251,240,0.95)';
    roundRect(ctx, W / 2 - 320, 300, 640, 190, 14);
    ctx.fill();
    ctx.fillStyle = '#2e4a2a';
    ctx.font = '16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const lines = [
      '🌱  Pick a seed, click a bed to plant it.',
      '💧  Water beds every day — dry crops wither.',
      '🧺  Pick ripe crops, sell the basket for coins.',
      '⭐  Each season a star crop pays DOUBLE.',
      '🌧  Rain waters every bed for free. Weeds sneak in overnight!',
    ];
    lines.forEach((line, i) => ctx.fillText(line, W / 2 - 290, 330 + i * 30));
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Click or press SPACE to start', W / 2, 540);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#d8ecd0';
    ctx.fillText(`Best haul: ${best} coins   ·   Keys: 1–6 seeds · W water · H harvest · X shovel · S sell · Space end day`, W / 2, 576);
  }

  function drawSeasonSummary(state) {
    ctx.fillStyle = 'rgba(30,50,28,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,251,240,0.97)';
    roundRect(ctx, W / 2 - 300, 150, 600, 380, 16);
    ctx.fill();
    ctx.fillStyle = '#2e4a2a';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🎉 ${seasonOf(state).name} is here!`, W / 2, 210);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(`Season ${state.seasonsDone} complete`, W / 2, 248);
    ctx.font = '16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const rows = [
      `🌱 Planted: ${state.stats.planted}`,
      `💧 Watered: ${state.stats.watered} times`,
      `🧺 Harvested: ${state.stats.harvested}`,
      `💰 Total earned: ${state.totalEarned} coins`,
      `⭐ New star crop: ${CROP_BY_ID[seasonOf(state).star].name} pays double!`,
    ];
    rows.forEach((row, i) => ctx.fillText(row, W / 2 - 240, 300 + i * 34));
    ctx.fillStyle = '#e8a100';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press SPACE to keep gardening →', W / 2, 500);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(30,50,28,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⏸ Paused', W / 2, 340);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press P or click to resume', W / 2, 380);
  }

  function draw(state, screen, tool, hover, mouse, best, banner, t, dt) {
    updateFx(dt);
    const season = seasonOf(state);
    drawSky(season, state.weather, t);
    let buttons;
    if (screen === SCREEN_TITLE) {
      // A lively garden behind the title: a demo world is passed in as state.
      drawGarden(state, null, t);
      drawHud(state, best);
      drawSidebar(state, tool, hover);
      buttons = drawBottom(state, tool);
      drawTitle(state, best);
    } else {
      drawGarden(state, hover, t);
      drawHud(state, best);
      drawSidebar(state, tool, hover);
      buttons = drawBottom(state, tool);
      if (screen === SCREEN_SEASON) drawSeasonSummary(state);
      else if (screen === SCREEN_PAUSED) drawPaused();
      drawBanner(banner, t);
      // Watering can follows the mouse when it is the tool in hand.
      if (screen === SCREEN_PLAY && tool.kind === 'water' && mouse) {
        drawWateringCan(ctx, mouse.x, mouse.y - 6, 1.1);
      }
    }
    // Particles and floating texts on top.
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const f of floats) {
      ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
      ctx.fillStyle = f.colour;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    return buttons;
  }

  return { draw, drawWateringCan };
}