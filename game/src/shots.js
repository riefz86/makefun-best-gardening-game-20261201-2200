// Sunny Acres — staged scenes for the four screenshots.
// Each scene arranges the world directly, then the normal renderer
// paints it, so every screenshot is a real render of the game code.

import { setMessage } from './world.js';

function putCrop(world, bedIndex, type, progress, opts = {}) {
  const bed = world.beds[bedIndex];
  bed.crop = {
    type,
    progress,
    wateredToday: opts.watered || false,
    missedWater: opts.missed || false,
    dryDays: opts.dry || 0,
    golden: opts.golden || false,
    withered: opts.withered || false,
  };
  if (opts.rich) bed.rich = true;
  if (opts.aphid) bed.aphid = true;
  if (opts.weed) bed.weed = true;
}

function clearGarden(world) {
  for (const bed of world.beds) {
    bed.crop = null;
    bed.weed = false;
    bed.aphid = false;
    bed.rich = false;
  }
  world.basket = [];
}

// 1 — the title screen over a lively starter garden.
function shotTitle(world) {
  world.phase = 'title';
  world.day = 4;
  world.season = 1;
  world.coins = 40;
  world.earned = 0;
  world.compost = 1;
  clearGarden(world);
  putCrop(world, 0, 'radish', 1, { watered: true });
  putCrop(world, 1, 'carrot', 2, { watered: true });
  putCrop(world, 2, 'sunflower', 4, { golden: true });
  putCrop(world, 3, 'tomato', 3);
  putCrop(world, 4, 'pumpkin', 4, { rich: true, watered: true });
  putCrop(world, 5, 'radish', 2, { golden: true });
  putCrop(world, 6, 'carrot', 3, { aphid: true });
  world.beds[8].weed = true;
  world.beds[9].rich = true;
  putCrop(world, 10, 'tomato', 5, { golden: true });
  setMessage(world, 'Welcome to Sunny Acres!');
}

// 2 — mid-play: the watering can in hand, a golden crop, an aphid,
// a rich bed, and the day's demand on screen.
function shotPlay(world) {
  world.phase = 'play';
  world.paused = false;
  world.day = 6;
  world.season = 2;
  world.coins = 86;
  world.earned = 54;
  world.compost = 3;
  world.demand = 'sunflower';
  world.weather = 'sunny';
  world.tool = 'water';
  clearGarden(world);
  putCrop(world, 0, 'radish', 2, { golden: true });
  putCrop(world, 1, 'carrot', 2, { watered: true });
  putCrop(world, 2, 'sunflower', 4, { golden: true });
  putCrop(world, 3, 'tomato', 4, { aphid: true });
  putCrop(world, 4, 'pumpkin', 5, { rich: true, watered: true });
  putCrop(world, 5, 'carrot', 3, { watered: true });
  putCrop(world, 6, 'radish', 1);
  putCrop(world, 7, 'sunflower', 2, { dry: 1 });
  world.beds[8].weed = true;
  world.beds[9].rich = true;
  putCrop(world, 10, 'tomato', 2);
  world.basket = [
    { type: 'radish', golden: false },
    { type: 'carrot', golden: true },
  ];
  // Park the watering-can cursor over the thirsty sunflower bed.
  world.mouse = { x: 256 + 2 * (236 + 16) + 118, y: 84 + 1 * (168 + 16) + 84 };
  world.hoverBed = 6;
  setMessage(world, 'Water every crop daily — golden crops pay 1.5×!');
}

// 3 — harvest time: ripe rows and a full basket.
function shotHarvest(world) {
  world.phase = 'play';
  world.paused = false;
  world.day = 8;
  world.season = 3;
  world.coins = 132;
  world.earned = 218;
  world.compost = 2;
  world.demand = 'pumpkin';
  world.weather = 'rain';
  world.tool = 'harvest';
  world.selectedSeed = 'pumpkin';
  clearGarden(world);
  putCrop(world, 0, 'radish', 2, { golden: true });
  putCrop(world, 1, 'carrot', 3);
  putCrop(world, 2, 'sunflower', 4, { golden: true });
  putCrop(world, 3, 'tomato', 5);
  putCrop(world, 4, 'pumpkin', 7, { golden: false });
  putCrop(world, 5, 'radish', 2);
  putCrop(world, 6, 'carrot', 3, { golden: true });
  putCrop(world, 7, 'tomato', 5, { golden: true });
  putCrop(world, 8, 'pumpkin', 6, { rich: true, watered: true });
  putCrop(world, 9, 'sunflower', 4);
  putCrop(world, 10, 'radish', 1, { watered: true });
  world.basket = [
    { type: 'radish', golden: true },
    { type: 'radish', golden: true },
    { type: 'radish', golden: false },
    { type: 'carrot', golden: false },
    { type: 'carrot', golden: true },
    { type: 'pumpkin', golden: true },
  ];
  world.mouse = { x: 256 + 118, y: 84 + 84 };
  world.hoverBed = 0;
  setMessage(world, 'A big harvest! Sell the basket with S.');
}

// 4 — the year is over: the final score, large.
function shotOver(world) {
  world.phase = 'over';
  world.overReason = 'year';
  world.day = 10;
  world.season = 4;
  world.coins = 210;
  world.earned = 486;
  world.compost = 4;
  world.demand = 'tomato';
  world.weather = 'sunny';
  world.stats = { planted: 58, harvested: 51, sold: 47, golden: 12, aphids: 9, weeds: 14, compostMade: 18 };
  clearGarden(world);
  putCrop(world, 0, 'radish', 2, { golden: true });
  putCrop(world, 2, 'sunflower', 4, { golden: true });
  putCrop(world, 5, 'pumpkin', 7);
  setMessage(world, 'The year is over — what a harvest!');
}

export function setupShot(world, n) {
  if (n === 1) shotTitle(world);
  else if (n === 2) shotPlay(world);
  else if (n === 3) shotHarvest(world);
  else if (n === 4) shotOver(world);
}
