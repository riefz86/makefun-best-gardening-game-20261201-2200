// Sunny Acres — the screenshot scenes behind ?shot=start|play|harvest|over.
// Each one plays the real rules forward from a fresh world with a fixed script of
// planting, watering, composting and harvesting, so the frame is what a real game
// looks like and the same seed always gives the same frame.

import { createWorld, plant, water, harvest, endDay, buySeed, sellBasket, isMature, applyCompost, clearPlot } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';

// A staged scene is a showcase, not a fresh save: the gardener has bought seeds,
// so every planting in the script lands and the inventory still looks stocked.
const SHOW_SEEDS = { radish: 6, carrot: 5, sunflower: 4, snowpea: 4, tomato: 4, pumpkin: 3 };

function stockSeeds(world) {
  world.state.seeds = { ...SHOW_SEEDS };
}

function waterAll(world) {
  for (let i = 0; i < 24; i += 1) {
    if (world.state.plots[i].crop) water(world, i);
  }
}

function runDays(world, days, script) {
  for (let d = 0; d < days; d += 1) {
    if (script) script(world, d);
    endDay(world);
  }
}

/** A lively title backdrop: beds at every stage on day one, one rich bed. */
function stageStart(world) {
  stockSeeds(world);
  const plan = [
    ['radish', 0], ['radish', 1], ['carrot', 2], ['sunflower', 3],
    ['tomato', 6], ['pumpkin', 7], ['carrot', 8], ['radish', 12],
    ['sunflower', 13], ['tomato', 14], ['carrot', 18], ['pumpkin', 19],
  ];
  for (const [crop, i] of plan) plant(world, i, crop);
  waterAll(world);
  // One watered day so sprouts show, then water again for the shot.
  endDay(world);
  world.state.day = 1;
  waterAll(world);
  // Compost on one bed so the golden soil shows behind the title.
  world.state.compost = 3;
  applyCompost(world, 5);
  stockSeeds(world);
  world.state.message = 'Pick a seed, then click a bed to plant it.';
  return { screen: SCREEN_TITLE, tool: { kind: 'water' } };
}

/** Mid-game: beds at several stages, aphids on one bed, a golden crop shining,
 * the watering can in hand and a basket with the first harvest. */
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
    waterAll(w);
  });
  // Day 4: a fresh round of planting so every stage shows at once, plus compost.
  plant(world, 18, 'radish');
  plant(world, 19, 'carrot');
  water(world, 18);
  water(world, 19);
  world.state.compost = 2;
  applyCompost(world, 20);
  plant(world, 20, 'sunflower');
  water(world, 20);
  // Aphids land on the pumpkin bed, for the shot.
  s.plots[14].pest = true;
  s.plots[14].pestDays = 1;
  // Pick a couple of ripe radishes into the basket.
  for (let i = 0; i < 24; i += 1) {
    if (s.plots[i].crop === 'radish' && s.plots[i].progress >= 2) harvest(world, i);
  }
  buySeed(world, 'tomato');
  world.state.message = 'Water the beds every day — dry crops wither!';
  return { screen: SCREEN_PLAY, tool: { kind: 'water' } };
}

/** Harvest time: ripe crops everywhere, golden ones shining, a full basket. */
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
    waterAll(w);
  });
  // Pick the fast crops into the basket; leave the slow ones shining READY,
  // golden where they were watered every day.
  for (let i = 0; i < 24; i += 1) {
    const p = s.plots[i];
    if (p.crop && isMature(p) && (p.crop === 'radish' || p.crop === 'carrot' || p.crop === 'sunflower')) {
      harvest(world, i);
    }
  }
  world.state.message = 'Harvest time! Pick the ripe crops, then sell the basket (S).';
  return { screen: SCREEN_PLAY, tool: { kind: 'harvest' } };
}

/** The end of the year: four seasons played, the final score on screen. */
function stageOver(world) {
  stockSeeds(world);
  const s = world.state;
  // Play a full year through the real rules: plant, water, harvest, sell.
  runDays(world, 40, (w, d) => {
    const crops = ['radish', 'carrot', 'sunflower', 'tomato', 'pumpkin', 'snowpea'];
    if (d % 4 === 0) {
      // Top the seed pouch up from the market before planting.
      for (const crop of crops) {
        while ((w.state.seeds[crop] || 0) < 3 && w.state.coins >= 14) buySeed(w, crop);
      }
      for (let i = 0; i < 24; i += 1) {
        if (!w.state.plots[i].crop && !w.state.plots[i].weed && !w.state.plots[i].withered) {
          plant(w, i, crops[(i + d) % crops.length]);
        }
      }
    }
    waterAll(w);
    if (d % 4 === 3) {
      for (let i = 0; i < 24; i += 1) {
        if (w.state.plots[i].crop && isMature(w.state.plots[i])) harvest(w, i);
      }
      sellBasket(w);
    }
    if (d % 5 === 2) {
      for (let i = 0; i < 24; i += 1) {
        if (w.state.plots[i].weed || w.state.plots[i].withered || w.state.plots[i].pest) clearPlot(w, i);
      }
    }
  });
  // The year is over by the rules; the garden behind the score still grows.
  stockSeeds(world);
  world.state.message = 'Four seasons done — the final harvest is counted.';
  return { screen: SCREEN_OVER, tool: { kind: 'water' } };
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
  if (name === 'over') return stageOver(world);
  return stageStart(world);
}
