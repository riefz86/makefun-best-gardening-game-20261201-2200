// Sunny Acres — boot and the one loop: input is read every frame, the renderer
// paints what is there, and the game moves between title, play, paused, season
// and game-over screens. R restarts instantly from anywhere.
//
// ?seed=N fixes the weather, pests and market demand. ?shot=start|play|harvest|over
// (with &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { BEST_KEY, CROPS, CROP_BY_ID, STEP, GARDEN } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, resetWorld, plant, water, harvest, clearPlot, applyCompost,
  buySeed, sellBasket, endDay, plotRect, isMature, seasonOf, finalScore,
  EVENT_PLANT, EVENT_WATER, EVENT_HARVEST, EVENT_SELL, EVENT_DAY,
  EVENT_SEASON, EVENT_GOAL, EVENT_DENIED, EVENT_OVER, EVENT_COMPOST,
  EVENT_PEST,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_PAUSE, ACTION_SELL, ACTION_MUTE, ACTION_RESTART,
  createInput,
} from './input.js';
import {
  createRenderer,
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_SEASON, SCREEN_OVER,
  burst, floatText,
} from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.tool, null, null, readBest(), null, 1.2, 0.016);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let tool = { kind: 'seed', crop: 'radish' };
  let banner = null;
  let bannerUntil = 0;
  let t = 0;
  let last = performance.now();
  let buttons = null;

  // A demo garden behind the title screen, so it already looks alive.
  const demo = createWorld(createRandom(7));
  stageShot('start', demo);

  function announce(message) {
    status.textContent = message;
  }

  function showBanner(title, sub, seconds = 2.2) {
    banner = { title, sub, alpha: 1 };
    bannerUntil = t + seconds;
  }

  function refreshBest() {
    const score = finalScore(world.state);
    if (score > best) {
      best = score;
      saveBest(best);
    }
  }

  function startGame() {
    resetWorld(world);
    world.state.message = 'Pick a seed, then click a bed to plant it.';
    screen = SCREEN_PLAY;
    announce('Playing Sunny Acres. Plant seeds, water them, harvest and sell.');
  }

  function applyTool(plotIndex) {
    const s = world.state;
    const plot = s.plots[plotIndex];
    const r = plotRect(plotIndex, GARDEN);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    let events = EVENT_DENIED;
    if (tool.kind === 'seed') events = plant(world, plotIndex, tool.crop);
    else if (tool.kind === 'water') events = water(world, plotIndex);
    else if (tool.kind === 'harvest') events = harvest(world, plotIndex);
    else if (tool.kind === 'shovel') events = clearPlot(world, plotIndex);
    else if (tool.kind === 'compost') events = applyCompost(world, plotIndex);
    if (events & EVENT_PLANT) {
      audio.plant();
      burst(cx, cy - 10, '#7ed957', 10);
    } else if (events & EVENT_WATER) {
      audio.water();
      burst(cx, cy - 20, '#6db3f2', 14);
    } else if (events & EVENT_HARVEST) {
      if (plot.gold) {
        audio.golden();
        floatText(cx, r.y + 10, '★ GOLDEN +1 🧺', '#ffd94d');
      } else {
        audio.harvest();
        floatText(cx, r.y + 10, '+1 🧺', '#ffd94d');
      }
      burst(cx, cy - 10, '#ffd94d', 16);
    } else if (events & EVENT_COMPOST) {
      audio.compost();
      burst(cx, cy - 10, '#c9a86a', 12);
    } else if (events & EVENT_PEST) {
      audio.pest();
      burst(cx, cy - 10, '#8a8a8a', 8);
    } else if (events & EVENT_DENIED) {
      audio.denied();
      if (tool.kind === 'harvest' && plot.crop && !isMature(plot)) {
        world.state.message = `${CROP_BY_ID[plot.crop].name} is not ripe yet — keep watering!`;
      } else if (tool.kind === 'seed' && plot.crop) {
        world.state.message = 'That bed is already planted.';
      } else if (tool.kind === 'seed' && plot.weed) {
        world.state.message = 'A weed is in the way — clear it with the shovel (X).';
      } else if (tool.kind === 'seed' && plot.pest) {
        world.state.message = 'Aphids are on that crop — clear them with the shovel (X) first.';
      }
    }
    return events;
  }

  function doEndDay() {
    const events = endDay(world);
    audio.day();
    if (events & EVENT_OVER) {
      screen = SCREEN_OVER;
      refreshBest();
      audio.over();
      announce(`Game over. Final score ${finalScore(world.state)}. Press R to play again.`);
    } else if (events & EVENT_SEASON) {
      screen = SCREEN_SEASON;
      showBanner(`${seasonOf(world.state).name} begins!`, `${CROP_BY_ID[seasonOf(world.state).star].name} pays double this season`, 2.6);
      announce(`Season ${world.state.seasonsDone} complete. A new season begins.`);
    } else {
      showBanner(`Day ${world.state.day} — ${seasonOf(world.state).name}`, world.state.message, 1.8);
    }
    refreshBest();
    return events;
  }

  function doSell() {
    const events = sellBasket(world);
    if (events & EVENT_SELL) {
      audio.sell();
      floatText(1060, 690, `+${world.state.coins}¢`, '#ffd94d');
      if (events & EVENT_GOAL) {
        audio.goal();
        showBanner('⭐ Season goal reached!', `Bonus +50 coins!`, 2.4);
      }
    } else {
      audio.denied();
    }
    refreshBest();
  }

  function handleClick(click) {
    if (!click) return;
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_SEASON) {
      screen = SCREEN_PLAY;
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      return;
    }
    if (screen === SCREEN_OVER) return;
    // Sidebar: seeds, buy buttons, tools.
    const hit = input.sidebarHit(click.x, click.y);
    if (hit) {
      if (hit.type === 'seed') {
        tool = { kind: 'seed', crop: CROPS[hit.index].id };
        world.state.message = `${CROPS[hit.index].name} selected — click a bed to plant.`;
      } else if (hit.type === 'buy') {
        const events = buySeed(world, CROPS[hit.index].id);
        if (events & EVENT_PLANT) audio.plant();
        else audio.denied();
      } else if (hit.type === 'tool') {
        tool = { kind: hit.kind };
        world.state.message = hit.kind === 'water'
          ? 'Watering can in hand — click a bed to water it.'
          : hit.kind === 'harvest'
            ? 'Harvest mode — click a ripe crop to pick it.'
            : hit.kind === 'compost'
              ? 'Compost in hand — click a bed to make its soil rich.'
              : 'Shovel in hand — click a weed, aphids or a withered plant to clear it.';
      }
      return;
    }
    // Bottom buttons.
    if (buttons) {
      if (click.x >= buttons.sell.x && click.x <= buttons.sell.x + buttons.sell.w
        && click.y >= buttons.sell.y && click.y <= buttons.sell.y + buttons.sell.h) {
        doSell();
        return;
      }
      if (click.x >= buttons.end.x && click.x <= buttons.end.x + buttons.end.w
        && click.y >= buttons.end.y && click.y <= buttons.end.y + buttons.end.h) {
        doEndDay();
        return;
      }
    }
    // Garden beds.
    const plotIndex = input.hoverPlot();
    if (plotIndex !== null) applyTool(plotIndex);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      world.state.message = muted ? 'Sound off. (M to turn back on)' : 'Sound on.';
    }
    if (actions & ACTION_RESTART) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_SEASON) screen = SCREEN_PLAY;
    else if (actions & ACTION_CONFIRM && screen === SCREEN_OVER) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_PLAY) doEndDay();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_SELL && screen === SCREEN_PLAY) doSell();
    const toolKey = input.takeToolKey();
    if (toolKey) {
      if (toolKey === 'water' || toolKey === 'harvest' || toolKey === 'shovel' || toolKey === 'compost') {
        tool = { kind: toolKey };
      } else {
        tool = { kind: 'seed', crop: toolKey };
        world.state.message = `${CROP_BY_ID[toolKey].name} selected — click a bed to plant.`;
      }
    }
    if (input.takeBuyKey() && tool.kind === 'seed') {
      const events = buySeed(world, tool.crop);
      if (events & EVENT_PLANT) audio.plant();
      else audio.denied();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    t += dt;
    handleActions();
    handleClick(input.takeClick());
    if (banner && t > bannerUntil) banner = null;
    const state = screen === SCREEN_TITLE ? demo.state : world.state;
    buttons = renderer.draw(state, screen, tool, input.hoverPlot(), input.mouse, best, banner, t, dt);
  }

  // Leaving the tab pauses a running game rather than letting crops wither unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // A handle for play-testing: the live state, the tool in hand and the screen.
  window.__game = {
    get state() { return world.state; },
    get screen() { return screen; },
    get tool() { return tool; },
    get coins() { return world.state.coins; },
    get day() { return world.state.day; },
    get plots() { return world.state.plots; },
    get score() { return finalScore(world.state); },
    get over() { return world.state.over; },
    endDay: () => doEndDay(),
    sell: () => doSell(),
    restart: () => startGame(),
  };

  announce('Sunny Acres. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

export { STEP };
