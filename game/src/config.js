// Sunny Plot configuration: every tuning number and colour in one place.
export const FIELD_W = 1280;
export const FIELD_H = 480;
export const STEP = 1 / 60;

// Garden grid (v2: centred, GARDEN_X 202, margins 202 left and right).
export const GARDEN_X = 202;
export const GARDEN_Y = 84;
export const BED_W = 148;
export const BED_H = 82;
export const BED_GAP_X = 34;
export const BED_GAP_Y = 22;
export const BED_COLS = 5;
export const BED_ROWS = 3;
export const BED_COUNT = 15;

export const GARDEN_TOP = 52;
export const GARDEN_BOTTOM = 392;
export const HUD_H = 52;
export const INV_Y = 392;
export const INV_H = 88;

// Clock and goal.
export const DAY_LENGTH = 45;
export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = 28;
export const GOAL_HARVESTS = 12;

// Water.
export const WATER_MAX = 100;
export const WATER_COST = 10;
export const WATER_DAY_REFILL = 40;
export const WATER_REGEN = 0.55;

// Chances.
export const WEED_CHANCE = 0.35;
export const PEST_CHANCE = 0.25;
export const PEST_MIN_DAY = 3; // dayIndex >= 3, day 4 onwards
export const RAIN_CHANCE = 0.2;
export const GOLDEN_CHANCE = 0.06;

// Green Thumb meter.
export const GREEN_THUMB_MAX = 40;

// Gardener.
export const GARDENER_SPEED = 175;
// Start in the gap between bed rows (row 1 ends y 272, row 2 starts y 296;
// with 8 px collision expansion the free corridor is y 281..283).
export const GARDENER_START_X = 640;
export const GARDENER_START_Y = 282;

// Crops: price, sell value, days to mature, favourite season, starting seeds.
// Harvest schedules are spread on purpose: carrot fast (2d), tomato and
// berry medium (3d), sunflower slow-medium (4d), pumpkin slow (6d). Berry
// is the seasonal crop: it only grows in Winter.
export const CROPS = {
  tomato: { key: "tomato", name: "Tomato", plural: "tomatoes", price: 4, sell: 8, days: 3, season: 1, seeds: 3, colour: "#e03131", leaf: "#2f9e44" },
  carrot: { key: "carrot", name: "Carrot", plural: "carrots", price: 3, sell: 5, days: 2, season: 0, seeds: 3, colour: "#f08c00", leaf: "#2f9e44" },
  pumpkin: { key: "pumpkin", name: "Pumpkin", plural: "pumpkins", price: 6, sell: 12, days: 6, season: 2, seeds: 2, colour: "#e8590c", leaf: "#2f9e44" },
  sunflower: { key: "sunflower", name: "Sunflower", plural: "sunflowers", price: 5, sell: 7, days: 4, season: 1, seeds: 2, colour: "#ffd43b", leaf: "#2f9e44" },
  berry: { key: "berry", name: "Berry", plural: "berries", price: 7, sell: 14, days: 3, season: 3, seeds: 2, colour: "#7b2fbe", leaf: "#2f9e44" },
};
export const CROP_ORDER = ["tomato", "carrot", "pumpkin", "sunflower", "berry"];

// Seasons: name, grass and sky. Palettes are pushed apart in v2.
export const SEASONS = [
  { name: "Spring", grass: "#7ec850", sky: "#bfe8c9" },
  { name: "Summer", grass: "#9dbb3f", sky: "#ffe9a8" },
  { name: "Autumn", grass: "#b08d3e", sky: "#ffd9a0" },
  { name: "Winter", grass: "#7fa88f", sky: "#d7e8f5" },
];

export const PALETTE = {
  soilDry: "#8a5a33",
  soilWet: "#5e3a1e",
  soilEdge: "#6b4423",
  hud: "#2b2118",
  hudText: "#fff8e7",
  gold: "#ffd43b",
  goldDark: "#b58900",
  green: "#40c057",
  cream: "#fff3d6",
  panel: "#fff8e7",
  ink: "#3d2b1f",
  hint: "#5c4a2f",
  pill: "#3d2b1f",
  red: "#c92a2a",
  redLight: "#ff8a8a",
  water: "#4dabf7",
  rain: "#a8c4d4",
  rainDrop: "#a5d8ff",
  fence: "#8a5a33",
};

export const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif";

// Inventory layout: packets y 418..474 inside the band y 392..480.
// Five packets at 118 px fit beside the basket, water meter and BUY button.
export const PACKET_X0 = 16;
export const PACKET_W = 118;
export const PACKET_GAP = 6;
export const PACKET_Y = 418;
export const PACKET_H = 56;
export const BASKET_X = 648;
export const WATER_X = 900;
export const WATER_BAR_X = 920;
export const WATER_BAR_W = 180;
export const BUY_X = 1150;
export const BUY_Y = 418;
export const BUY_W = 114;
export const BUY_H = 56;
