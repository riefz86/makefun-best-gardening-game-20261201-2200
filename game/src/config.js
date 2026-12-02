// Sunny Acres v2 — the numbers that make the garden a game.
// One job only: data. No drawing, no input, no state lives here.
// v2 adds: compost (rich soil), golden crops for perfect watering, aphid pests,
// a daily market demand, heatwaves, and a real ending after four seasons.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const STEP = 1 / 60;

export const COLS = 6;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;

// The garden runs four seasons of ten days; after the fourth, the harvest is
// counted and the game ends with a final score.
export const SEASON_DAYS = 10;
export const GAME_SEASONS = 4;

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
  { id: 'sunflower', name: 'Sunflower', days: 3, seed: 8,  sell: 24, leaf: '#3d9b4f', fruit: '#f7c948', shape: 'head' },
  { id: 'snowpea',   name: 'Snow Pea',  days: 3, seed: 8,  sell: 20, leaf: '#57b368', fruit: '#7ed957', shape: 'pod' },
  { id: 'tomato',    name: 'Tomato',    days: 4, seed: 10, sell: 32, leaf: '#2e8b57', fruit: '#e23b2e', shape: 'vine' },
  { id: 'pumpkin',   name: 'Pumpkin',   days: 5, seed: 14, sell: 48, leaf: '#3d8b40', fruit: '#f5821f', shape: 'mound' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const START_COINS = 40;
export const START_SEEDS = { radish: 4, carrot: 3, sunflower: 2, snowpea: 2, tomato: 2, pumpkin: 1 };
export const SEASON_GOALS = [120, 160, 200, 240];
export const GOAL_BONUS = 50;

// Weeds sneak into empty beds overnight; clearing one earns a compost.
export const WEED_CHANCE = 0.12;
export const MAX_WEEDS = 4;

// Aphids land on planted beds: a pestered bed does not grow, and after two days
// with aphids it loses a day of growth. The shovel clears them.
export const PEST_CHANCE = 0.10;
export const MAX_PESTS = 3;
export const PEST_EAT_DAYS = 2;

// A crop left dry for this many days withers and must be cleared.
export const DRY_DAYS_TO_WITHER = 2;

// Weather rolls: rain waters every bed for free, clouds are plain, heatwaves
// bake the moisture out of the soil by nightfall.
export const RAIN_CHANCE = 0.16;
export const CLOUD_CHANCE = 0.25;
export const HEAT_CHANCE = 0.12;

// A crop watered on every day of its life ripens golden and sells for half more.
// The market wants one crop extra each day; it pays half more too.
export const GOLD_MULT = 1.5;
export const DEMAND_MULT = 1.5;

// Compost on a bed makes it rich soil: a watered day there grows two days'
// worth, but the crop ripens too fast to turn golden. Speed or quality: choose.
export const COMPOST_PER_CLEAR = 1;

export const BEST_KEY = 'sunny-acres-best';

// ---- Layout: one source of truth, shared by the renderer and the mouse. ----
export const HUD_H = 72;
export const SIDEBAR_W = 216;
export const BOTTOM_Y = 656;
export const GARDEN = { x: 232, y: 88, width: 1032, height: 556, gap: 10 };

export const SEED_LIST_Y = 104;
export const SEED_CARD_H = 48;
export const SEED_CARD_STEP = 54;
export const TOOL_LIST_Y = 452;
export const TOOL_ROW_H = 34;
export const TOOL_ROW_STEP = 38;
export const BASKET_BOX_Y = 628;
export const BASKET_BOX_H = 84;
