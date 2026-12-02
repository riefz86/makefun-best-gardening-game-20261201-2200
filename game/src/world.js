// Sunny Acres — the rules. No drawing here: this file owns the garden
// state and every action the player (or a test) can take on it.

import {
  CROPS, START_COINS, START_SEEDS, DAYS_PER_SEASON, SEASON_COUNT,
  GOLDEN_MULT, DEMAND_MULT, WITHER_DRY_DAYS, WEATHER_ODDS,
  cropById, bedCount, seasonName,
} from './config.js';
import { makeRng, weightedPick } from './random.js';

function emptyBed() {
  return { crop: null, weed: false, aphid: false, rich: false };
}

function freshBeds() {
  const beds = [];
  for (let i = 0; i < bedCount(); i++) beds.push(emptyBed());
  return beds;
}

export function createWorld(seed) {
  const world = {
    rng: makeRng(seed),
    phase: 'title', // 'title' | 'play' | 'over'
    paused: false,
    coins: START_COINS,
    earned: 0,
    day: 1,
    season: 1,
    weather: 'sunny',
    demand: 'radish',
    seeds: { ...START_SEEDS },
    basket: [], // { type, golden }
    compost: 0,
    tool: 'plant',
    selectedSeed: 'radish',
    beds: freshBeds(),
    mouse: { x: 640, y: 360 },
    hoverBed: -1,
    message: '',
    messageAt: 0,
    overReason: '',
    stats: { planted: 0, harvested: 0, sold: 0, golden: 0, aphids: 0, weeds: 0, compostMade: 0 },
  };
  world.weather = weightedPick(world.rng, WEATHER_ODDS);
  world.demand = world.rng.pick(CROPS).id;
  return world;
}

// Start a brand-new year in place (same object, so the loop keeps it).
export function resetWorld(world, seed) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  world.phase = 'play';
}

export function score(world) {
  return world.earned + world.coins;
}

export function totalDay(world) {
  return (world.season - 1) * DAYS_PER_SEASON + world.day;
}

export function totalDays() {
  return SEASON_COUNT * DAYS_PER_SEASON;
}

export function isRipe(bed) {
  if (!bed.crop || bed.crop.withered) return false;
  return bed.crop.progress >= cropById(bed.crop.type).grow;
}

export function livingCrop(bed) {
  return bed.crop !== null && !bed.crop.withered;
}

export function seedTotal(world) {
  return Object.values(world.seeds).reduce((n, v) => n + v, 0);
}

export function basketValue(world) {
  let total = 0;
  for (const item of world.basket) total += salePrice(world, item);
  return total;
}

export function salePrice(world, item) {
  const crop = cropById(item.type);
  let price = crop.sell;
  if (item.golden) price *= GOLDEN_MULT;
  if (world.demand === item.type) price *= DEMAND_MULT;
  return Math.round(price);
}

export function setMessage(world, text) {
  world.message = text;
  world.messageAt = Date.now();
}

// ---- player actions (each returns true when it did something) ----

export function selectSeed(world, id) {
  if (!cropById(id)) return false;
  world.selectedSeed = id;
  world.tool = 'plant';
  return true;
}

export function buySeed(world, id) {
  const crop = cropById(id);
  if (!crop) return false;
  if (world.coins < crop.seed) {
    setMessage(world, `Need ${crop.seed} coins for ${crop.name} seeds — you have ${world.coins}.`);
    return false;
  }
  world.coins -= crop.seed;
  world.seeds[id] = (world.seeds[id] || 0) + 1;
  world.selectedSeed = id;
  world.tool = 'plant';
  setMessage(world, `Bought 1 ${crop.name} seed for ${crop.seed} coins.`);
  checkBankrupt(world);
  return true;
}

export function plant(world, index) {
  const bed = world.beds[index];
  if (!bed) return false;
  if (bed.crop) {
    setMessage(world, 'That bed is already planted.');
    return false;
  }
  if (bed.weed) {
    setMessage(world, 'Weeds! Clear them with the shovel first.');
    return false;
  }
  const id = world.selectedSeed;
  if ((world.seeds[id] || 0) <= 0) {
    setMessage(world, `No ${cropById(id).name} seeds — tap + on its card to buy one.`);
    return false;
  }
  world.seeds[id] -= 1;
  bed.crop = { type: id, progress: 0, wateredToday: false, missedWater: false, dryDays: 0, golden: false, withered: false };
  world.stats.planted += 1;
  setMessage(world, `Planted ${cropById(id).name}. Water it every day for a golden crop!`);
  return true;
}

export function water(world, index) {
  const bed = world.beds[index];
  if (!bed || !livingCrop(bed)) {
    setMessage(world, 'Nothing thirsty in that bed.');
    return false;
  }
  if (bed.crop.wateredToday) {
    setMessage(world, 'Already watered today.');
    return false;
  }
  bed.crop.wateredToday = true;
  bed.crop.dryDays = 0;
  setMessage(world, `Watered the ${cropById(bed.crop.type).name}.`);
  return true;
}

export function harvest(world, index) {
  const bed = world.beds[index];
  if (!bed || !bed.crop) {
    setMessage(world, 'Nothing to harvest here.');
    return false;
  }
  if (bed.crop.withered) {
    setMessage(world, 'It withered — shovel it away for compost.');
    return false;
  }
  if (!isRipe(bed)) {
    setMessage(world, 'Not ripe yet — keep watering it.');
    return false;
  }
  const crop = bed.crop;
  world.basket.push({ type: crop.type, golden: crop.golden });
  if (crop.golden) world.stats.golden += 1;
  world.stats.harvested += 1;
  bed.crop = null;
  setMessage(world, `Harvested a ${crop.golden ? 'GOLDEN ' : ''}${cropById(crop.type).name}! Sell it with S.`);
  return true;
}

export function shovel(world, index) {
  const bed = world.beds[index];
  if (!bed) return false;
  if (bed.weed) {
    bed.weed = false;
    world.compost += 1;
    world.stats.weeds += 1;
    world.stats.compostMade += 1;
    setMessage(world, 'Cleared weeds — +1 compost.');
    checkBankrupt(world);
    return true;
  }
  if (bed.crop && bed.crop.withered) {
    bed.crop = null;
    world.compost += 1;
    world.stats.compostMade += 1;
    setMessage(world, 'Cleared a withered plant — +1 compost.');
    checkBankrupt(world);
    return true;
  }
  if (bed.aphid) {
    bed.aphid = false;
    world.stats.aphids += 1;
    setMessage(world, 'Brushed the aphids off — the plant is safe.');
    return true;
  }
  if (bed.crop) {
    setMessage(world, 'That crop is healthy — the shovel stays away.');
    return false;
  }
  setMessage(world, 'Nothing to clear in that bed.');
  return false;
}

export function applyCompost(world, index) {
  const bed = world.beds[index];
  if (!bed) return false;
  if (bed.crop) {
    setMessage(world, 'Compost goes on an empty bed, before planting.');
    return false;
  }
  if (bed.weed) {
    setMessage(world, 'Clear the weeds first.');
    return false;
  }
  if (bed.rich) {
    setMessage(world, 'This bed is already rich soil.');
    return false;
  }
  if (world.compost <= 0) {
    setMessage(world, 'No compost — clear weeds or withered plants to make some.');
    return false;
  }
  world.compost -= 1;
  bed.rich = true;
  setMessage(world, 'Rich soil! Crops here grow twice as fast when watered (but never golden).');
  return true;
}

export function sellBasket(world) {
  if (world.basket.length === 0) {
    setMessage(world, 'Basket is empty — harvest something first.');
    return false;
  }
  const total = basketValue(world);
  const count = world.basket.length;
  world.coins += total;
  world.earned += total;
  world.stats.sold += count;
  world.basket = [];
  setMessage(world, `Sold ${count} crops for ${total} coins!`);
  return true;
}

export function useToolOnBed(world, index) {
  if (world.phase !== 'play' || world.paused) return false;
  switch (world.tool) {
    case 'plant': return plant(world, index);
    case 'water': return water(world, index);
    case 'harvest': return harvest(world, index);
    case 'shovel': return shovel(world, index);
    case 'compost': return applyCompost(world, index);
    default: return false;
  }
}

// ---- the day cycle ----

function growOneBed(world, bed, tonight) {
  const crop = bed.crop;
  if (!crop || crop.withered) return;
  // Tonight's weather rewrites today's watering before growth is counted.
  if (tonight === 'rain') {
    crop.wateredToday = true;
    crop.dryDays = 0;
  } else if (tonight === 'heatwave') {
    crop.wateredToday = false;
  }
  if (bed.aphid) {
    // Aphids block growth and chew yesterday's progress away.
    crop.progress = Math.max(0, crop.progress - 1);
  } else if (crop.wateredToday) {
    crop.progress += bed.rich ? 2 : 1;
    crop.dryDays = 0;
  } else {
    crop.dryDays += 1;
    crop.missedWater = true;
    if (crop.dryDays >= WITHER_DRY_DAYS) {
      crop.withered = true;
      crop.progress = 0;
    }
  }
  if (!crop.withered && crop.progress >= cropById(crop.type).grow) {
    crop.progress = cropById(crop.type).grow;
    // Golden only for a plant watered every single day of its life,
    // and never on rich soil — speed trades against quality.
    if (!crop.missedWater && !bed.rich) crop.golden = true;
  }
  crop.wateredToday = false;
}

function overnightPests(world) {
  const rng = world.rng;
  const cropBeds = world.beds
    .map((bed, i) => ({ bed, i }))
    .filter(({ bed }) => livingCrop(bed) && !bed.aphid);
  for (const { bed } of rng.shuffle(cropBeds).slice(0, 2)) {
    if (rng.chance(0.45)) bed.aphid = true;
  }
  const emptyBeds = world.beds
    .map((bed, i) => ({ bed, i }))
    .filter(({ bed }) => !bed.crop && !bed.weed);
  for (const { bed } of rng.shuffle(emptyBeds).slice(0, 2)) {
    if (rng.chance(0.35)) bed.weed = true;
  }
}

export function endDay(world) {
  if (world.phase !== 'play' || world.paused) return false;
  const tonight = world.weather;
  for (const bed of world.beds) growOneBed(world, bed, tonight);
  overnightPests(world);
  // Calendar moves on; a fresh demand and a fresh forecast arrive.
  world.day += 1;
  if (world.day > DAYS_PER_SEASON) {
    world.day = 1;
    world.season += 1;
  }
  world.demand = world.rng.pick(CROPS).id;
  world.weather = weightedPick(world.rng, WEATHER_ODDS);
  if (world.season > SEASON_COUNT) {
    world.phase = 'over';
    world.overReason = 'year';
    setMessage(world, 'The year is over — what a harvest!');
    return true;
  }
  const label = tonight === 'rain' ? 'Rain watered every bed tonight.'
    : tonight === 'heatwave' ? 'Heatwave! Every bed baked dry overnight.'
    : 'A calm sunny night.';
  setMessage(world, `${label} Day ${world.day} of ${seasonName(world.season)}.`);
  checkBankrupt(world);
  return true;
}

export function checkBankrupt(world) {
  if (world.phase !== 'play') return false;
  const anyCrop = world.beds.some((bed) => livingCrop(bed));
  if (world.coins <= 0 && seedTotal(world) === 0 && world.basket.length === 0 && !anyCrop) {
    world.phase = 'over';
    world.overReason = 'bankrupt';
    setMessage(world, 'Broke — no coins, no seeds, no crops left.');
    return true;
  }
  return false;
}

export function startGame(world) {
  if (world.phase === 'title') {
    world.phase = 'play';
    setMessage(world, 'Pick a seed, plant it, and water it every day!');
  }
}
