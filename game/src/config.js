// Sunny Plot tuning numbers and colours, all in one place.
export const FIELD_W = 1280;
export const FIELD_H = 480;
export const STEP = 1 / 60;
export const DAY_LENGTH = 45;
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const GOAL_HARVESTS = 12;
export const WATER_MAX = 100;
export const WATER_COST = 10;
export const WATER_DAY_REFILL = 40;
export const WEED_CHANCE = 0.35;

export const SEASONS = [
  { name: "Spring", sky: "#bfe8c9", grass: "#7ec850", grassDark: "#6ab544", tint: "#dff3d8" },
  { name: "Summer", sky: "#ffe9a8", grass: "#8fce4e", grassDark: "#7cbd40", tint: "#fff3c4" },
  { name: "Autumn", sky: "#ffd9a0", grass: "#a8b84a", grassDark: "#96a53e", tint: "#ffe3b3" },
  { name: "Winter", sky: "#d7e8f5", grass: "#8fb8a0", grassDark: "#7da890", tint: "#e8f2f8" },
];

export const CROPS = [
  { id: "tomato", name: "Tomato", seedPrice: 4, sellCoins: 8, daysToMature: 3, season: 1, seedCount: 3, leaf: "#2f9e44", fruit: "#e03131", fruitDark: "#b02525" },
  { id: "carrot", name: "Carrot", seedPrice: 3, sellCoins: 5, daysToMature: 2, season: 0, seedCount: 3, leaf: "#37b24d", fruit: "#f76707", fruitDark: "#d9480f" },
  { id: "pumpkin", name: "Pumpkin", seedPrice: 6, sellCoins: 12, daysToMature: 4, season: 2, seedCount: 2, leaf: "#2b8a3e", fruit: "#f08c00", fruitDark: "#e8590c" },
  { id: "sunflower", name: "Sunflower", seedPrice: 5, sellCoins: 7, daysToMature: 3, season: 1, seedCount: 2, leaf: "#2f9e44", fruit: "#ffd43b", fruitDark: "#fab005" },
];

export const BED_COLS = 5;
export const BED_ROWS = 3;
export const BED_W = 148;
export const BED_H = 82;
export const BED_GAP_X = 34;
export const BED_GAP_Y = 22;
export const GARDEN_X = 130;
export const GARDEN_Y = 84;

export const PALETTE = {
  hud: "#3d2b1f",
  hudBand: "rgba(61, 43, 31, 0.88)",
  panel: "#fff8e7",
  panelEdge: "#8a6d3b",
  textDark: "#3d2b1f",
  textLight: "#fff8e7",
  soilDry: "#a9744f",
  soilDryEdge: "#8a5a36",
  soilWet: "#6b4226",
  soilWetEdge: "#54331c",
  gold: "#ffd43b",
  coin: "#ffd43b",
  water: "#4dabf7",
  accent: "#2f9e44",
  danger: "#e03131",
};

export const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif";
export const FONT_BOLD = "bold 20px system-ui, -apple-system, 'Segoe UI', sans-serif";
export const FONT_SMALL = "13px system-ui, -apple-system, 'Segoe UI', sans-serif";
export const FONT_TINY = "11px system-ui, -apple-system, 'Segoe UI', sans-serif";

export function seasonOf(dayIndex) {
  return Math.min(3, Math.floor(dayIndex / DAYS_PER_SEASON));
}

export function seasonName(dayIndex) {
  return SEASONS[seasonOf(dayIndex)].name;
}

export function cropById(id) {
  for (let i = 0; i < CROPS.length; i++) if (CROPS[i].id === id) return CROPS[i];
  return CROPS[0];
}
