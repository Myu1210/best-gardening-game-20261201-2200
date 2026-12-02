// bees.js - the garden bee: one pollinator that visits a growing bed
// each day and helps that crop grow one extra step.
// One job only: pick the bed the bee visits. The world applies the bonus.
export function createBee() {
  return { bed: -1, crop: "" };
}
// Pick a bed from the growing candidates (stage 1 or 2, no pest).
// Returns the bed index, or -1 when no bed is growing.
export function pickBeeBed(rng, candidates) {
  if (!candidates || candidates.length === 0) return -1;
  return rng.pick(candidates);
}
export function beeCropName(bee) {
  return bee.crop || "";
}
