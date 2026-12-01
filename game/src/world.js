// Sunny Acres — the garden itself: plots, crops, water, weeds, weather, days and seasons.
// One job only: the rules. It knows nothing about the canvas, the mouse or sound.
// A plot: { crop, progress, moisture, dryDays, weed, withered }.
// crop is a crop id or null; progress counts watered days toward maturity.

import {
  COLS, ROWS, PLOT_COUNT, SEASONS, SEASON_DAYS, CROPS, CROP_BY_ID,
  START_COINS, START_SEEDS, SEASON_GOALS, GOAL_BONUS, WEED_CHANCE, MAX_WEEDS,
  DRY_DAYS_TO_WITHER, RAIN_CHANCE, CLOUD_CHANCE,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_DAY = 16;
export const EVENT_SEASON = 32;
export const EVENT_GOAL = 64;
export const EVENT_DENIED = 128;

export const WEATHER_SUNNY = 'sunny';
export const WEATHER_CLOUDY = 'cloudy';
export const WEATHER_RAINY = 'rainy';

function emptyPlot() {
  return { crop: null, progress: 0, moisture: 0, dryDays: 0, weed: false, withered: false };
}

function rollWeather(random) {
  const roll = random.next();
  if (roll < RAIN_CHANCE) return WEATHER_RAINY;
  if (roll < RAIN_CHANCE + CLOUD_CHANCE) return WEATHER_CLOUDY;
  return WEATHER_SUNNY;
}

/** Growth stage of a plot's crop: 0 seed, 1 sprout, 2 growing, 3 mature (ready to pick). */
export function plotStage(plot) {
  if (!plot.crop) return -1;
  const crop = CROP_BY_ID[plot.crop];
  if (plot.progress >= crop.days) return 3;
  if (plot.progress >= Math.ceil(crop.days * 0.66)) return 2;
  if (plot.progress >= 1) return 1;
  return 0;
}

export function isMature(plot) {
  return plot.crop !== null && plotStage(plot) === 3;
}

export function seasonOf(state) {
  return SEASONS[state.seasonIndex % SEASONS.length];
}

export function seasonGoal(state) {
  return SEASON_GOALS[state.seasonIndex % SEASON_GOALS.length];
}

export function sellPrice(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  return seasonOf(state).star === cropId ? crop.sell * 2 : crop.sell;
}

export function basketValue(state) {
  let total = 0;
  for (const crop of CROPS) total += (state.basket[crop.id] || 0) * sellPrice(state, crop.id);
  return total;
}

export function basketCount(state) {
  return CROPS.reduce((n, c) => n + (state.basket[c.id] || 0), 0);
}

export function createWorld(random) {
  const state = {
    day: 1,
    seasonIndex: 0,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    basket: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    weather: WEATHER_SUNNY,
    forecast: WEATHER_SUNNY,
    seasonEarned: 0,
    totalEarned: 0,
    goalReached: false,
    seasonsDone: 0,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0 },
    message: 'Pick a seed, then click a bed to plant it.',
  };
  state.weather = rollWeather(random);
  state.forecast = rollWeather(random);
  return { state, random };
}

export function resetWorld(world) {
  const fresh = createWorld(world.random);
  world.state = fresh.state;
}

/** Plant one seed of `cropId` in plot `i`. Returns an event mask. */
export function plant(world, i, cropId) {
  const s = world.state;
  const plot = s.plots[i];
  const crop = CROP_BY_ID[cropId];
  if (!crop || !plot || plot.crop || plot.weed || plot.withered) return EVENT_DENIED;
  if ((s.seeds[cropId] || 0) <= 0) {
    s.message = `No ${crop.name} seeds left — tap + to buy one for ${crop.seed} coins.`;
    return EVENT_DENIED;
  }
  s.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.progress = 0;
  plot.moisture = 0;
  plot.dryDays = 0;
  s.stats.planted += 1;
  s.message = `${crop.name} planted. Water it so it grows!`;
  return EVENT_PLANT;
}

/** Water plot `i`: one drink, up to two. Returns an event mask. */
export function water(world, i) {
  const s = world.state;
  const plot = s.plots[i];
  if (!plot || plot.moisture >= 2) return EVENT_DENIED;
  plot.moisture += 1;
  if (plot.crop) plot.dryDays = 0;
  s.stats.watered += 1;
  s.message = plot.crop ? 'Splish splash — watered!' : 'Soil watered. Plant something here!';
  return EVENT_WATER;
}

/** Pick a mature crop from plot `i` into the harvest basket. Returns an event mask. */
export function harvest(world, i) {
  const s = world.state;
  const plot = s.plots[i];
  if (!plot || !isMature(plot)) return EVENT_DENIED;
  const crop = CROP_BY_ID[plot.crop];
  s.basket[plot.crop] = (s.basket[plot.crop] || 0) + 1;
  s.stats.harvested += 1;
  s.message = `${crop.name} harvested! Sell it from the basket (S).`;
  s.plots[i] = emptyPlot();
  return EVENT_HARVEST;
}

/** Clear a weed or a withered plant from plot `i`. Returns an event mask. */
export function clearPlot(world, i) {
  const s = world.state;
  const plot = s.plots[i];
  if (!plot || (!plot.weed && !plot.withered)) return EVENT_DENIED;
  s.plots[i] = emptyPlot();
  s.message = plot.weed ? 'Weed pulled out.' : 'Withered plant cleared.';
  return EVENT_PLANT;
}

/** Buy one seed of `cropId` with coins. Returns an event mask. */
export function buySeed(world, cropId) {
  const s = world.state;
  const crop = CROP_BY_ID[cropId];
  if (!crop || s.coins < crop.seed) {
    s.message = `Not enough coins for a ${crop ? crop.name : ''} seed.`;
    return EVENT_DENIED;
  }
  s.coins -= crop.seed;
  s.seeds[cropId] = (s.seeds[cropId] || 0) + 1;
  s.message = `Bought 1 ${crop.name} seed.`;
  return EVENT_PLANT;
}

/** Sell everything in the harvest basket. Returns an event mask. */
export function sellBasket(world) {
  const s = world.state;
  const value = basketValue(s);
  if (value <= 0) {
    s.message = 'Basket is empty — harvest something first!';
    return EVENT_DENIED;
  }
  const count = basketCount(s);
  s.coins += value;
  s.totalEarned += value;
  s.seasonEarned += value;
  s.stats.sold += count;
  for (const crop of CROPS) s.basket[crop.id] = 0;
  s.message = `Sold ${count} harvest for ${value} coins!`;
  if (!s.goalReached && s.seasonEarned >= seasonGoal(s)) {
    s.goalReached = true;
    s.coins += GOAL_BONUS;
    s.totalEarned += GOAL_BONUS;
    s.seasonEarned += GOAL_BONUS;
    s.message += ` Season goal reached! Bonus +${GOAL_BONUS} coins!`;
    return EVENT_SELL | EVENT_GOAL;
  }
  return EVENT_SELL;
}

/**
 * End the day: watered crops grow, dry crops stall and may wither, rain waters
 * everything, weeds sprout, and the calendar moves on (a new season every 10 days).
 * Returns an event mask.
 */
export function endDay(world) {
  const s = world.state;
  const raining = s.weather === WEATHER_RAINY;
  for (const plot of s.plots) {
    if (plot.crop && !plot.withered) {
      if (raining || plot.moisture > 0) {
        plot.progress += 1;
        plot.dryDays = 0;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= DRY_DAYS_TO_WITHER) plot.withered = true;
      }
      if (!raining && plot.moisture > 0) plot.moisture -= 1;
    }
    if (raining) plot.moisture = 2;
  }
  // Weeds sprout in empty beds overnight.
  const empties = s.plots.filter((p) => !p.crop && !p.weed && !p.withered);
  let weeds = s.plots.filter((p) => p.weed).length;
  for (const plot of empties) {
    if (weeds >= MAX_WEEDS) break;
    if (world.random.next() < WEED_CHANCE) {
      plot.weed = true;
      weeds += 1;
    }
  }
  s.day += 1;
  s.weather = s.forecast;
  s.forecast = rollWeather(world.random);
  let events = EVENT_DAY;
  if (s.day > SEASON_DAYS) {
    s.day = 1;
    s.seasonIndex += 1;
    s.seasonsDone += 1;
    s.seasonEarned = 0;
    s.goalReached = false;
    events |= EVENT_SEASON;
    s.message = `A new season begins: ${seasonOf(s).name}! ${CROP_BY_ID[seasonOf(s).star].name} pays double now.`;
  } else {
    s.message = raining
      ? `Day ${s.day} — rain watered every bed for free!`
      : `Day ${s.day} of ${seasonOf(s).name}. ${s.weather === WEATHER_CLOUDY ? 'Cloudy — crops still thirsty.' : 'Sunny day — keep the beds watered!'}`;
  }
  return events;
}

/** Plot rectangle (in canvas pixels) for plot `i`, given the garden's layout. */
export function plotRect(i, garden) {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  const w = (garden.width - (COLS - 1) * garden.gap) / COLS;
  const h = (garden.height - (ROWS - 1) * garden.gap) / ROWS;
  return {
    x: garden.x + col * (w + garden.gap),
    y: garden.y + row * (h + garden.gap),
    w,
    h,
  };
}
