// Sunny Acres — the numbers that make the garden a game: every crop, every season,
// and the tuning that turns planting into a choice (fast cash now or a big payday later).
// One job only: data. No drawing, no input, no state lives here.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const STEP = 1 / 60;

export const COLS = 6;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;

export const SEASON_DAYS = 10;
export const SEASONS = [
  { name: 'Spring', star: 'radish', colour: '#7ec850', sky: ['#bfe8ff', '#e8f7d9'] },
  { name: 'Summer', star: 'tomato', colour: '#f2a541', sky: ['#aee3ff', '#fff3c4'] },
  { name: 'Autumn', star: 'pumpkin', colour: '#e07b39', sky: ['#ffd9a0', '#ffeecf'] },
  { name: 'Winter', star: 'snowpea', colour: '#7fb2e5', sky: ['#cfe4f7', '#eef6ff'] },
];

// id, name, days to mature, seed price, sell price, leaf colour, fruit colour, draw key.
export const CROPS = [
  { id: 'radish',    name: 'Radish',    days: 2, seed: 4,  sell: 10, leaf: '#3fae5a', fruit: '#e14b6a', shape: 'bulb' },
  { id: 'carrot',    name: 'Carrot',    days: 3, seed: 6,  sell: 16, leaf: '#2f9e4f', fruit: '#f08a24', shape: 'root' },
  { id: 'sunflower', name: 'Sunflower', days: 3, seed: 8,  sell: 22, leaf: '#3d9b4f', fruit: '#f7c948', shape: 'head' },
  { id: 'snowpea',   name: 'Snow Pea',  days: 3, seed: 8,  sell: 20, leaf: '#57b368', fruit: '#7ed957', shape: 'pod' },
  { id: 'tomato',    name: 'Tomato',    days: 4, seed: 10, sell: 30, leaf: '#2e8b57', fruit: '#e23b2e', shape: 'vine' },
  { id: 'pumpkin',   name: 'Pumpkin',   days: 5, seed: 14, sell: 45, leaf: '#3d8b40', fruit: '#f5821f', shape: 'mound' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const START_COINS = 40;
export const START_SEEDS = { radish: 4, carrot: 3, sunflower: 2, snowpea: 2, tomato: 2, pumpkin: 1 };
export const SEASON_GOALS = [120, 160, 200, 240];
export const GOAL_BONUS = 50;
export const WEED_CHANCE = 0.12;
export const MAX_WEEDS = 4;
export const DRY_DAYS_TO_WITHER = 2;
export const RAIN_CHANCE = 0.18;
export const CLOUD_CHANCE = 0.25;

export const BEST_KEY = 'sunny-acres-best';
