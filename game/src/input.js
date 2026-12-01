// Sunny Acres — mouse and keyboard, turned into game actions.
// One job only: reading the player's hands. It never changes the world itself.

import { CROPS } from './config.js';
import { GARDEN, SIDEBAR_W, BOTTOM_Y } from './render.js';
import { plotRect } from './world.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_SELL = 8;
export const ACTION_MUTE = 16;

/** A tool is { kind: 'seed'|'water'|'harvest'|'shovel', crop?: string }. */
export function createInput(canvas) {
  let mouse = { x: 0, y: 0, inside: false };
  let clicked = null;
  let actions = 0;
  let toolKey = null;
  let buyKey = null;

  function pos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    mouse = { ...pos(event), inside: true };
  });
  canvas.addEventListener('mouseleave', () => {
    mouse = { ...mouse, inside: false };
  });
  canvas.addEventListener('mousedown', (event) => {
    clicked = pos(event);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'p' || key === 'escape') actions |= ACTION_PAUSE;
    else if (key === 's') actions |= ACTION_SELL;
    else if (key === 'm') actions |= ACTION_MUTE;
    else if (key >= '1' && key <= String(CROPS.length)) {
      toolKey = CROPS[Number(key) - 1].id;
    } else if (key === 'w') toolKey = 'water';
    else if (key === 'h') toolKey = 'harvest';
    else if (key === 'x') toolKey = 'shovel';
    else if (key === 'b') buyKey = true;
  });

  return {
    get mouse() {
      return mouse.inside ? mouse : null;
    },
    /** Plot index under the mouse, or null. */
    hoverPlot() {
      if (!mouse.inside) return null;
      for (let i = 0; i < 24; i += 1) {
        const r = plotRect(i, GARDEN);
        if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) return i;
      }
      return null;
    },
    /** The click since the last call, or null. */
    takeClick() {
      const c = clicked;
      clicked = null;
      return c;
    },
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    takeToolKey() {
      const k = toolKey;
      toolKey = null;
      return k;
    },
    takeBuyKey() {
      const b = buyKey;
      buyKey = null;
      return b;
    },
    /** Which sidebar seed card (index) or tool the point hits, or null. */
    sidebarHit(x, y) {
      if (x > SIDEBAR_W || y < 72) return null;
      // Seed cards start at y=106, each 58 tall.
      let cy = 106;
      for (let i = 0; i < CROPS.length; i += 1) {
        if (y >= cy && y < cy + 52) {
          // The +buy button sits at the card's right end.
          if (x >= 168 && x <= 206) return { type: 'buy', index: i };
          return { type: 'seed', index: i };
        }
        cy += 58;
      }
      // Tool buttons start after the seeds.
      let ty = 106 + CROPS.length * 58 + 24;
      for (const kind of ['water', 'harvest', 'shovel']) {
        if (y >= ty && y < ty + 34) return { type: 'tool', kind };
        ty += 40;
      }
      return null;
    },
    inBottom(x, y) {
      return y >= BOTTOM_Y;
    },
  };
}
