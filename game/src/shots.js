// Sunny Acres — the screenshot scenes behind ?shot=start|play|harvest|season.
// Each one plays the real rules forward from a fresh world with a fixed script of
// planting, watering and harvesting, so the frame is what a real game looks like
// and the same seed always gives the same frame.

import { STEP } from './config.js';
import { createWorld, plant, water, harvest, endDay, buySeed, sellBasket, isMature } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_SEASON } from './render.js';

// A staged scene is a showcase, not a fresh save: the gardener has bought seeds,
// so every planting in the script lands and the inventory still looks stocked.
const SHOW_SEEDS = { radish: 6, carrot: 5, sunflower: 4, snowpea: 4, tomato: 4, pumpkin: 3 };

function stockSeeds(world) {
  world.state.seeds = { ...SHOW_SEEDS };
}

function runDays(world, days, script) {
  for (let d = 0; d < days; d += 1) {
    if (script) script(world, d);
    endDay(world);
  }
}

/** A lively title backdrop: beds at every stage on day one. */
function stageStart(world) {
  stockSeeds(world);
  const plan = [
    ['radish', 0], ['radish', 1], ['carrot', 2], ['sunflower', 3],
    ['tomato', 6], ['pumpkin', 7], ['carrot', 8], ['radish', 12],
    ['sunflower', 13], ['tomato', 14], ['carrot', 18], ['pumpkin', 19],
  ];
  for (const [crop, i] of plan) plant(world, i, crop);
  for (const [, i] of plan) water(world, i);
  // One watered day so sprouts show, then water again for the shot.
  endDay(world);
  world.state.day = 1;
  for (const [, i] of plan) water(world, i);
  stockSeeds(world);
  world.state.message = 'Pick a seed, then click a bed to plant it.';
  return { screen: SCREEN_TITLE, tool: { kind: 'water' } };
}

/** Mid-game: beds at several stages, the watering can in hand, a full basket. */
function stagePlay(world) {
  stockSeeds(world);
  const s = world.state;
  const dayPlan = [
    { plant: [['radish', 0], ['carrot', 1], ['sunflower', 2], ['tomato', 3], ['pumpkin', 4], ['snowpea', 5]] },
    { plant: [['radish', 6], ['carrot', 7], ['tomato', 8], ['sunflower', 9]] },
    { plant: [['carrot', 12], ['radish', 13], ['pumpkin', 14]] },
  ];
  runDays(world, 3, (w, d) => {
    const step = dayPlan[d] || { plant: [] };
    for (const [crop, i] of step.plant) plant(w, i, crop);
    for (let i = 0; i < 24; i += 1) {
      if (w.state.plots[i].crop) water(w, i);
    }
  });
  // Day 4: a fresh round of planting so every stage shows at once.
  plant(world, 18, 'radish');
  plant(world, 19, 'carrot');
  water(world, 18);
  water(world, 19);
  // Pick a couple of ripe radishes into the basket.
  for (let i = 0; i < 24; i += 1) {
    if (s.plots[i].crop === 'radish' && s.plots[i].progress >= 2) harvest(world, i);
  }
  buySeed(world, 'tomato');
  world.state.message = 'Water the beds every day — dry crops wither!';
  return { screen: SCREEN_PLAY, tool: { kind: 'water' } };
}

/** Harvest time: ripe crops everywhere, a full basket, coins in hand. */
function stageHarvest(world) {
  stockSeeds(world);
  const s = world.state;
  runDays(world, 5, (w, d) => {
    if (d === 0) {
      const crops = ['radish', 'carrot', 'sunflower', 'tomato', 'pumpkin', 'snowpea'];
      crops.forEach((crop, k) => plant(w, k, crop));
      crops.forEach((crop, k) => plant(w, 6 + k, crop));
    }
    if (d === 1) {
      plant(w, 12, 'radish');
      plant(w, 13, 'carrot');
      plant(w, 14, 'sunflower');
      plant(w, 15, 'tomato');
    }
    if (d === 2) {
      plant(w, 18, 'radish');
      plant(w, 19, 'carrot');
    }
    for (let i = 0; i < 24; i += 1) {
      if (w.state.plots[i].crop) water(w, i);
    }
  });
  // Pick the fast crops into the basket; leave the slow ones shining READY.
  for (let i = 0; i < 24; i += 1) {
    const p = s.plots[i];
    if (p.crop && isMature(p) && (p.crop === 'radish' || p.crop === 'carrot' || p.crop === 'sunflower')) {
      harvest(world, i);
    }
  }
  world.state.message = 'Harvest time! Pick the ripe crops, then sell the basket (S).';
  return { screen: SCREEN_PLAY, tool: { kind: 'harvest' } };
}

/** Season complete: the summary screen with the season's numbers. */
function stageSeason(world) {
  stockSeeds(world);
  runDays(world, 10, (w, d) => {
    const crops = ['radish', 'carrot', 'sunflower', 'tomato'];
    if (d === 0) crops.forEach((crop, k) => plant(w, k, crop));
    if (d === 3) {
      plant(w, 6, 'radish');
      plant(w, 7, 'pumpkin');
    }
    for (let i = 0; i < 24; i += 1) {
      if (w.state.plots[i].crop) water(w, i);
    }
    if (d === 4) {
      for (let i = 0; i < 24; i += 1) {
        if (w.state.plots[i].crop && w.state.plots[i].progress >= 2) harvest(w, i);
      }
      sellBasket(w);
    }
  });
  return { screen: SCREEN_SEASON, tool: { kind: 'water' } };
}

/**
 * Set `world` to the named scene and return the screen to draw and the tool in hand.
 * Any other name stages the title scene.
 */
export function stageShot(name, world) {
  const fresh = createWorld(world.random);
  world.state = fresh.state;
  if (name === 'play') return stagePlay(world);
  if (name === 'harvest') return stageHarvest(world);
  if (name === 'season') return stageSeason(world);
  return stageStart(world);
}

export { STEP };
