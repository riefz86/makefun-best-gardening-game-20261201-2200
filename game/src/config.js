// Sunny Acres — tuning, crop table and screen layout.
// One place for every number the rest of the game reads.

export const VIEW = { w: 1280, h: 720 };

export const DAYS_PER_SEASON = 10;
export const SEASON_COUNT = 4;
export const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLORS = ['#7ec850', '#f2b234', '#d97b2f', '#7fb2d9'];

export const START_COINS = 40;
export const GOLDEN_MULT = 1.5;
export const DEMAND_MULT = 1.5;
export const WITHER_DRY_DAYS = 2;

// Crop table: seed price, days of watered growth to ripen, sale price,
// and the colours the renderer uses for the ripe plant.
export const CROPS = [
  { id: 'radish', name: 'Radish', seed: 4, grow: 2, sell: 9, body: '#d94f6a', leaf: '#3f9e4d', accent: '#ffffff' },
  { id: 'carrot', name: 'Carrot', seed: 6, grow: 3, sell: 14, body: '#e8862e', leaf: '#4da34d', accent: '#ffd27a' },
  { id: 'sunflower', name: 'Sunflower', seed: 8, grow: 4, sell: 20, body: '#f2c230', leaf: '#3f8f3a', accent: '#7a4a12' },
  { id: 'tomato', name: 'Tomato', seed: 12, grow: 5, sell: 30, body: '#d9382b', leaf: '#2f7d32', accent: '#8fce5f' },
  { id: 'pumpkin', name: 'Pumpkin', seed: 18, grow: 7, sell: 48, body: '#e07b1f', leaf: '#2e7d32', accent: '#f7c873' },
];

export const START_SEEDS = { radish: 3, carrot: 2, sunflower: 1, tomato: 0, pumpkin: 0 };

// Overnight weather odds (rolled each evening for the coming night).
export const WEATHER_ODDS = [
  { id: 'sunny', weight: 60, label: 'Sunny' },
  { id: 'rain', weight: 25, label: 'Rain' },
  { id: 'heatwave', weight: 15, label: 'Heatwave' },
];

// Geometry of the garden grid: 4 columns x 3 rows of beds.
export const GARDEN = {
  x: 256, y: 84, cols: 4, rows: 3, bedW: 236, bedH: 168, gapX: 16, gapY: 16,
};

// Left panel with the seed cards and tool buttons.
export const PANEL = {
  x: 16, w: 224, cardH: 84, cardGap: 8, cardsY: 92,
};

// Tools the player can hold. `key` is the keyboard shortcut.
export const TOOLS = [
  { id: 'plant', name: 'Plant', key: '1' },
  { id: 'water', name: 'Water', key: 'W' },
  { id: 'harvest', name: 'Harvest', key: 'H' },
  { id: 'shovel', name: 'Shovel', key: 'X' },
  { id: 'compost', name: 'Compost', key: 'C' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function seasonName(n) {
  return SEASON_NAMES[(n - 1) % SEASON_NAMES.length];
}

export function bedRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.bedW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.bedH + GARDEN.gapY),
    w: GARDEN.bedW,
    h: GARDEN.bedH,
  };
}

export function bedCount() {
  return GARDEN.cols * GARDEN.rows;
}
