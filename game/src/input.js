// Sunny Acres — mouse and keyboard, turned into game actions.
// One job only: reading the player's hands. It never changes the world itself.
// Hit areas come from the layout constants in config.js, so the mouse and the
// painter can never disagree about where a button is.

import {
  CROPS, HUD_H, SIDEBAR_W, BOTTOM_Y, GARDEN,
  SEED_LIST_Y, SEED_CARD_H, SEED_CARD_STEP,
  TOOL_LIST_Y, TOOL_ROW_H, TOOL_ROW_STEP,
} from './config.js';
import { plotRect } from './world.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_SELL = 8;
export const ACTION_MUTE = 16;
export const ACTION_RESTART = 32;

const TOOL_ORDER = ['water', 'harvest', 'shovel', 'compost'];

/** A tool is { kind: 'seed'|'water'|'harvest'|'shovel'|'compost', crop?: string }. */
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
    else if (key === 'r') actions |= ACTION_RESTART;
    else if (key >= '1' && key <= String(CROPS.length)) {
      toolKey = CROPS[Number(key) - 1].id;
    } else if (key === 'w') toolKey = 'water';
    else if (key === 'h') toolKey = 'harvest';
    else if (key === 'x') toolKey = 'shovel';
    else if (key === 'c') toolKey = 'compost';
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
      if (x > SIDEBAR_W || y < HUD_H) return null;
      // Seed cards: SEED_LIST_Y, each SEED_CARD_STEP apart, SEED_CARD_H tall.
      for (let i = 0; i < CROPS.length; i += 1) {
        const cy = SEED_LIST_Y + i * SEED_CARD_STEP;
        if (y >= cy && y < cy + SEED_CARD_H) {
          // The +buy button sits at the card's right end.
          if (x >= 168 && x <= 206) return { type: 'buy', index: i };
          return { type: 'seed', index: i };
        }
      }
      // Tool rows: TOOL_LIST_Y, each TOOL_ROW_STEP apart, TOOL_ROW_H tall.
      for (let k = 0; k < TOOL_ORDER.length; k += 1) {
        const ty = TOOL_LIST_Y + k * TOOL_ROW_STEP;
        if (y >= ty && y < ty + TOOL_ROW_H) return { type: 'tool', kind: TOOL_ORDER[k] };
      }
      return null;
    },
    inBottom(x, y) {
      return y >= BOTTOM_Y;
    },
  };
}
