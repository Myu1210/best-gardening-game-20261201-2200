// soil.js - per-bed soil moisture that carries across days.
// One job only: track moisture per bed (0 dry .. 3 soaked), water it,
// dry it one step at day end, and say how many growth steps it gives.
export const MOISTURE_MAX = 3;
export const MOISTURE_LABELS = ["Dry", "Damp", "Moist", "Soaked"];

export function createSoil(bedCount) {
  return { levels: new Array(bedCount).fill(1) };
}
export function moistureOf(soil, bed) {
  return soil.levels[bed] ?? 0;
}
export function moistureLabel(soil, bed) {
  return MOISTURE_LABELS[moistureOf(soil, bed)];
}
// Watering soaks the bed two steps, never above soaked.
export function waterSoil(soil, bed) {
  soil.levels[bed] = Math.min(MOISTURE_MAX, moistureOf(soil, bed) + 2);
  return soil.levels[bed];
}
export function soakSoil(soil, bed) {
  soil.levels[bed] = MOISTURE_MAX;
  return soil.levels[bed];
}
// End of day: every bed dries by one step. Moisture carries across days,
// so one good watering keeps a bed growing for up to three days.
export function dryOneDay(soil) {
  for (let i = 0; i < soil.levels.length; i++) {
    soil.levels[i] = Math.max(0, soil.levels[i] - 1);
  }
  return soil;
}
// Growth steps the moisture alone gives: soaked 2, damp or moist 1, dry 0.
export function moistureSteps(soil, bed) {
  const m = moistureOf(soil, bed);
  if (m >= 3) return 2;
  if (m >= 1) return 1;
  return 0;
}
export function isDry(soil, bed) {
  return moistureOf(soil, bed) === 0;
}
