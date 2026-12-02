// Sunny Acres — the garden itself: plots, crops, water, weeds, aphids, compost,
// weather, market demand, days, seasons and the end of the game.
// One job only: the rules. It knows nothing about the canvas, the mouse or sound.
//
// A plot: { crop, progress, moisture, dryDays, weed, withered, pest, pestDays,
//   fertile, wateredDays, gold }.
// crop is a crop id or null; progress counts watered days toward maturity.
// wateredDays counts the days the crop was watered while growing: water it on
// every day of its life and it ripens golden.

import {
  COLS, ROWS, PLOT_COUNT, SEASONS, SEASON_DAYS, GAME_SEASONS, CROPS, CROP_BY_ID,
  START_COINS, START_SEEDS, SEASON_GOALS, GOAL_BONUS, WEED_CHANCE, MAX_WEEDS,
  PEST_CHANCE, MAX_PESTS, PEST_EAT_DAYS, DRY_DAYS_TO_WITHER,
  RAIN_CHANCE, CLOUD_CHANCE, HEAT_CHANCE,
  GOLD_MULT, DEMAND_MULT, COMPOST_PER_CLEAR,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_DAY = 16;
export const EVENT_SEASON = 32;
export const EVENT_GOAL = 64;
export const EVENT_DENIED = 128;
export const EVENT_OVER = 256;
export const EVENT_COMPOST = 512;
export const EVENT_PEST = 1024;

export const WEATHER_SUNNY = 'sunny';
export const WEATHER_CLOUDY = 'cloudy';
export const WEATHER_RAINY = 'rainy';
export const WEATHER_HEAT = 'heat';

export const OVER_SEASONS = 'seasons';
export const OVER_BROKE = 'broke';

function emptyPlot() {
  return {
    crop: null, progress: 0, moisture: 0, dryDays: 0,
    weed: false, withered: false, pest: false, pestDays: 0,
    fertile: false, wateredDays: 0, gold: false,
  };
}

function rollWeather(random) {
  const roll = random.next();
  if (roll < RAIN_CHANCE) return WEATHER_RAINY;
  if (roll < RAIN_CHANCE + CLOUD_CHANCE) return WEATHER_CLOUDY;
  if (roll < RAIN_CHANCE + CLOUD_CHANCE + HEAT_CHANCE) return WEATHER_HEAT;
  return WEATHER_SUNNY;
}

function rollDemand(random) {
  return random.pick(CROPS).id;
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

/** True when a crop is one dry day from withering — the player should water it now. */
export function isThirsty(plot) {
  return plot.crop !== null && !plot.withered && plot.moisture === 0
    && plot.dryDays >= DRY_DAYS_TO_WITHER - 1;
}

export function seasonOf(state) {
  return SEASONS[state.seasonIndex % SEASONS.length];
}

export function seasonGoal(state) {
  return SEASON_GOALS[state.seasonIndex % SEASON_GOALS.length];
}

/** What one crop sells for today: star crop doubles, golden pays half more, and
 * the crop the market demands today pays half more too. Multipliers stack. */
export function sellPrice(state, cropId, gold = false) {
  const crop = CROP_BY_ID[cropId];
  let price = crop.sell;
  if (seasonOf(state).star === cropId) price *= 2;
  if (gold) price = Math.round(price * GOLD_MULT);
  if (state.demand === cropId) price = Math.round(price * DEMAND_MULT);
  return price;
}

/** The basket holds, per crop, how many were picked and how many of them golden. */
export function basketValue(state) {
  let total = 0;
  for (const crop of CROPS) {
    const entry = state.basket[crop.id] || { n: 0, gold: 0 };
    total += (entry.n - entry.gold) * sellPrice(state, crop.id, false);
    total += entry.gold * sellPrice(state, crop.id, true);
  }
  return total;
}

export function basketCount(state) {
  return CROPS.reduce((n, c) => n + ((state.basket[c.id] || { n: 0 }).n), 0);
}

export function basketGoldCount(state) {
  return CROPS.reduce((n, c) => n + ((state.basket[c.id] || { gold: 0 }).gold), 0);
}

/** The final score: everything ever earned, plus the coins still in hand. */
export function finalScore(state) {
  return state.totalEarned + state.coins;
}

/** True when the gardener has nothing left to grow with: no coins, no seeds,
 * an empty basket and no crop in any bed. */
export function isBroke(state) {
  if (state.coins > 0) return false;
  if (basketCount(state) > 0) return false;
  if (CROPS.some((c) => (state.seeds[c.id] || 0) > 0)) return false;
  if (state.plots.some((p) => p.crop)) return false;
  return true;
}

export function createWorld(random) {
  const state = {
    day: 1,
    seasonIndex: 0,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    basket: Object.fromEntries(CROPS.map((c) => [c.id, { n: 0, gold: 0 }])),
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    weather: WEATHER_SUNNY,
    forecast: WEATHER_SUNNY,
    demand: 'radish',
    compost: 0,
    seasonEarned: 0,
    totalEarned: 0,
    goalReached: false,
    seasonsDone: 0,
    over: null,
    stats: { planted: 0, watered: 0, harvested: 0, gold: 0, sold: 0, pestsCleared: 0, weedsCleared: 0 },
    message: 'Pick a seed, then click a bed to plant it.',
  };
  state.weather = rollWeather(random);
  state.forecast = rollWeather(random);
  state.demand = rollDemand(random);
  return { state, random };
}

export function resetWorld(world) {
  const fresh = createWorld(world.random);
  world.state = fresh.state;
}

function markOver(world, reason) {
  const s = world.state;
  if (s.over) return;
  if (reason === OVER_SEASONS) {
    s.over = {
      reason,
      title: 'Four seasons done!',
      detail: 'The year is over — the final harvest is counted.',
    };
  } else {
    s.over = {
      reason,
      title: 'Out of coins!',
      detail: 'No coins, no seeds, no crops and an empty basket — the garden is done.',
    };
  }
  s.message = `${s.over.title} ${s.over.detail}`;
}

/** Plant one seed of `cropId` in plot `i`. Returns an event mask. */
export function plant(world, i, cropId) {
  const s = world.state;
  if (s.over) return EVENT_DENIED;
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
  plot.wateredDays = 0;
  plot.gold = false;
  s.stats.planted += 1;
  s.message = `${crop.name} planted. Water it every day for a golden crop!`;
  return EVENT_PLANT;
}

/** Water plot `i`: one drink, up to two. Returns an event mask. */
export function water(world, i) {
  const s = world.state;
  if (s.over) return EVENT_DENIED;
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
  if (s.over) return EVENT_DENIED;
  const plot = s.plots[i];
  if (!plot || !isMature(plot)) return EVENT_DENIED;
  const crop = CROP_BY_ID[plot.crop];
  const entry = s.basket[plot.crop];
  entry.n += 1;
  if (plot.gold) {
    entry.gold += 1;
    s.stats.gold += 1;
  }
  s.stats.harvested += 1;
  s.message = plot.gold
    ? `Golden ${crop.name} harvested! It sells for ${sellPrice(s, plot.crop, true)} coins.`
    : `${crop.name} harvested! Sell it from the basket (S).`;
  const wasFertile = plot.fertile;
  s.plots[i] = emptyPlot();
  s.plots[i].fertile = wasFertile;
  return EVENT_HARVEST;
}

/** Clear a weed, a withered plant or aphids from plot `i`. Returns an event mask. */
export function clearPlot(world, i) {
  const s = world.state;
  if (s.over) return EVENT_DENIED;
  const plot = s.plots[i];
  if (!plot || (!plot.weed && !plot.withered && !plot.pest)) return EVENT_DENIED;
  const hadWeed = plot.weed;
  const hadWithered = plot.withered;
  const hadPest = plot.pest;
  if (hadPest && !hadWeed && !hadWithered) {
    // Aphids live on the crop: clear the bugs, keep the plant.
    plot.pest = false;
    plot.pestDays = 0;
    s.stats.pestsCleared += 1;
    s.message = 'Aphids cleared — the crop can grow again.';
    return EVENT_PLANT | EVENT_PEST;
  }
  const wasFertile = plot.fertile;
  s.plots[i] = emptyPlot();
  s.plots[i].fertile = wasFertile;
  s.compost += COMPOST_PER_CLEAR;
  if (hadWeed) s.stats.weedsCleared += 1;
  s.message = hadWeed
    ? `Weed pulled out. +${COMPOST_PER_CLEAR} compost!`
    : `Withered plant cleared. +${COMPOST_PER_CLEAR} compost!`;
  return EVENT_PLANT;
}

/** Spread one compost on plot `i`: rich soil grows twice as fast while watered. */
export function applyCompost(world, i) {
  const s = world.state;
  if (s.over) return EVENT_DENIED;
  const plot = s.plots[i];
  if (!plot || s.compost <= 0) {
    if (s.compost <= 0) s.message = 'No compost yet — clear weeds or withered plants to earn some.';
    return EVENT_DENIED;
  }
  if (plot.fertile) {
    s.message = 'This bed is already rich soil.';
    return EVENT_DENIED;
  }
  s.compost -= 1;
  plot.fertile = true;
  s.message = 'Rich soil! This bed grows twice as fast while watered.';
  return EVENT_COMPOST;
}

/** Buy one seed of `cropId` with coins. Returns an event mask. */
export function buySeed(world, cropId) {
  const s = world.state;
  if (s.over) return EVENT_DENIED;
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
  if (s.over) return EVENT_DENIED;
  const value = basketValue(s);
  if (value <= 0) {
    s.message = 'Basket is empty — harvest something first!';
    return EVENT_DENIED;
  }
  const count = basketCount(s);
  const golds = basketGoldCount(s);
  s.coins += value;
  s.totalEarned += value;
  s.seasonEarned += value;
  s.stats.sold += count;
  for (const crop of CROPS) s.basket[crop.id] = { n: 0, gold: 0 };
  s.message = golds > 0
    ? `Sold ${count} harvest (incl. ${golds} golden!) for ${value} coins!`
    : `Sold ${count} harvest for ${value} coins!`;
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
 * End the day: watered crops grow (twice on rich soil), dry crops stall and may
 * wither, rain waters everything, a heatwave bakes the beds dry, aphids land and
 * nibble, weeds sprout, and the calendar moves on. After the fourth season the
 * game ends; a gardener with nothing left ends broke.
 * Returns an event mask.
 */
export function endDay(world) {
  const s = world.state;
  if (s.over) return EVENT_DENIED;
  const raining = s.weather === WEATHER_RAINY;
  const baking = s.weather === WEATHER_HEAT;
  for (const plot of s.plots) {
    if (plot.crop && !plot.withered) {
      if (plot.pest) {
        // Aphids eat: no growth today, and every second day they cost a day.
        plot.pestDays += 1;
        if (plot.pestDays >= PEST_EAT_DAYS) {
          plot.progress = Math.max(0, plot.progress - 1);
          plot.pestDays = 0;
        }
      } else if (raining || plot.moisture > 0) {
        const grown = plot.fertile ? 2 : 1;
        plot.progress += grown;
        plot.wateredDays += 1;
        plot.dryDays = 0;
        if (plot.progress >= CROP_BY_ID[plot.crop].days) {
          plot.progress = CROP_BY_ID[plot.crop].days;
          plot.gold = plot.wateredDays >= CROP_BY_ID[plot.crop].days && !plot.fertile;
        }
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= DRY_DAYS_TO_WITHER) plot.withered = true;
      }
      if (raining) plot.moisture = 2;
      else if (baking) plot.moisture = 0;
      else if (plot.moisture > 0) plot.moisture -= 1;
    } else if (raining) {
      plot.moisture = 2;
    } else if (baking) {
      plot.moisture = 0;
    }
  }
  // Aphids land on planted beds overnight.
  let pests = s.plots.filter((p) => p.pest).length;
  for (const plot of s.plots) {
    if (pests >= MAX_PESTS) break;
    if (plot.crop && !plot.withered && !plot.pest && world.random.next() < PEST_CHANCE) {
      plot.pest = true;
      plot.pestDays = 0;
      pests += 1;
    }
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
  s.demand = rollDemand(world.random);
  let events = EVENT_DAY;
  if (s.day > SEASON_DAYS) {
    s.day = 1;
    s.seasonIndex += 1;
    s.seasonsDone += 1;
    s.seasonEarned = 0;
    s.goalReached = false;
    events |= EVENT_SEASON;
    if (s.seasonsDone >= GAME_SEASONS) {
      markOver(world, OVER_SEASONS);
      events |= EVENT_OVER;
      return events;
    }
    s.message = `A new season begins: ${seasonOf(s).name}! ${CROP_BY_ID[seasonOf(s).star].name} pays double now.`;
  } else {
    s.message = raining
      ? `Day ${s.day} — rain watered every bed for free!`
      : baking
        ? `Day ${s.day} — heatwave! The beds baked dry overnight.`
        : `Day ${s.day} of ${seasonOf(s).name}. ${s.weather === WEATHER_CLOUDY ? 'Cloudy — crops still thirsty.' : 'Sunny day — keep the beds watered!'}`;
  }
  if (isBroke(s)) {
    markOver(world, OVER_BROKE);
    events |= EVENT_OVER;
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
