// Sunny Acres — mouse and keyboard. Hit-tests the beds and the panel
// buttons, then calls the world rules and plays the matching sound.

import { CROPS, bedRect } from './config.js';
import {
  resetWorld, startGame, selectSeed, buySeed, useToolOnBed,
  sellBasket, endDay, setMessage,
} from './world.js';
import {
  seedCardRect, seedBuyRect, toolButtonRect, endDayRect, sellRect, inRect,
} from './render.js';
import { sfx, toggleMute } from './audio.js';
import { TOOLS } from './config.js';

function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) * canvas.width) / rect.width,
    y: ((event.clientY - rect.top) * canvas.height) / rect.height,
  };
}

function bedAt(world, x, y) {
  for (let i = 0; i < world.beds.length; i++) {
    if (inRect(bedRect(i), x, y)) return i;
  }
  return -1;
}

function playResultSound(kind, ok) {
  if (!ok) {
    sfx.error();
    return;
  }
  if (kind === 'plant') sfx.plant();
  else if (kind === 'water') sfx.water();
  else if (kind === 'harvest') sfx.harvest();
  else if (kind === 'shovel') sfx.shovel();
  else if (kind === 'sell') sfx.coin();
  else if (kind === 'day') sfx.day();
}

export function attachInput(canvas, world) {
  function onMove(event) {
    const p = canvasPos(canvas, event);
    world.mouse = p;
    world.hoverBed = bedAt(world, p.x, p.y);
  }

  function onClick(event) {
    const p = canvasPos(canvas, event);
    world.mouse = p;
    if (world.phase === 'title') {
      startGame(world);
      sfx.day();
      return;
    }
    if (world.phase !== 'play' || world.paused) return;
    // Seed card buy buttons first (they sit on top of the cards).
    for (let i = 0; i < CROPS.length; i++) {
      if (inRect(seedBuyRect(i), p.x, p.y)) {
        playResultSound('sell', buySeed(world, CROPS[i].id));
        return;
      }
    }
    for (let i = 0; i < CROPS.length; i++) {
      if (inRect(seedCardRect(i), p.x, p.y)) {
        selectSeed(world, CROPS[i].id);
        setMessage(world, `${CROPS[i].name} selected — click a bed to plant it.`);
        return;
      }
    }
    for (let i = 0; i < TOOLS.length; i++) {
      if (inRect(toolButtonRect(i), p.x, p.y)) {
        world.tool = TOOLS[i].id;
        setMessage(world, `${TOOLS[i].name} tool ready.`);
        return;
      }
    }
    if (inRect(endDayRect(), p.x, p.y)) {
      playResultSound('day', endDay(world));
      if (world.phase === 'over') sfx.over();
      return;
    }
    if (inRect(sellRect(), p.x, p.y)) {
      playResultSound('sell', sellBasket(world));
      return;
    }
    const bed = bedAt(world, p.x, p.y);
    if (bed >= 0) {
      const kind = world.tool;
      playResultSound(kind, useToolOnBed(world, bed));
    }
  }

  function onKey(event) {
    const key = event.key.toLowerCase();
    if (key === ' ') event.preventDefault();
    if (key === 'r') {
      resetWorld(world, (Math.random() * 2147483647) | 0);
      setMessage(world, 'A fresh year begins — good luck!');
      sfx.day();
      return;
    }
    if (key === 'm') {
      const nowMuted = toggleMute();
      setMessage(world, nowMuted ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (world.phase === 'title') {
      if (key === ' ' || key === 'enter') {
        startGame(world);
        sfx.day();
      }
      return;
    }
    if (world.phase === 'over') return;
    if (key === 'p') {
      world.paused = !world.paused;
      return;
    }
    if (world.paused) return;
    if (key >= '1' && key <= '5') {
      const crop = CROPS[Number(key) - 1];
      if (crop) selectSeed(world, crop.id);
      return;
    }
    if (key === 'w') { world.tool = 'water'; return; }
    if (key === 'h') { world.tool = 'harvest'; return; }
    if (key === 'x') { world.tool = 'shovel'; return; }
    if (key === 'c') { world.tool = 'compost'; return; }
    if (key === 's') {
      playResultSound('sell', sellBasket(world));
      return;
    }
    if (key === ' ') {
      const wasOver = world.phase === 'over';
      playResultSound('day', endDay(world));
      if (!wasOver && world.phase === 'over') sfx.over();
      return;
    }
    if (key === 'escape') world.tool = 'plant';
  }

  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
  return () => {
    canvas.removeEventListener('mousemove', onMove);
    canvas.removeEventListener('click', onClick);
    window.removeEventListener('keydown', onKey);
  };
}
