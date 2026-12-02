// Sunny Plot rules and state only. No drawing, no browser access.
// stepWorld(world, input, dt) returns event bit flags for main.js to sound out.
import {
  BED_W, BED_H, BED_GAP_X, BED_GAP_Y, BED_COLS, BED_COUNT, GARDEN_X, GARDEN_Y,
  CROPS, CROP_ORDER, SEASONS, DAY_LENGTH, DAYS_PER_SEASON, TOTAL_DAYS,
  GOAL_HARVESTS, WATER_MAX, WATER_COST, WATER_DAY_REFILL, WATER_REGEN,
  WEED_CHANCE, PEST_CHANCE, PEST_MIN_DAY, RAIN_CHANCE, GOLDEN_CHANCE,
  GREEN_THUMB_MAX, GARDENER_SPEED, GARDENER_START_X, GARDENER_START_Y,
  PACKET_X0, PACKET_W, PACKET_GAP, PACKET_Y,
} from "./config.js";
import { createRng } from "./random.js";
import { createSoil, moistureOf, moistureSteps, moistureLabel, waterSoil, soakSoil, dryOneDay, MOISTURE_MAX } from "./soil.js";
import { createBee, pickBeeBed } from "./bees.js";

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_DAY = 8;
export const EVENT_WIN = 16;
export const EVENT_OVER = 32;
export const EVENT_WEED = 64;
export const EVENT_THUMB = 128;
export const EVENT_PEST = 256;
export const EVENT_DENY = 512;
export const EVENT_RAIN = 1024;
export const EVENT_BUY = 2048;

// Growth stages: 0 seed, 1 sprout, 2 growing, 3 mature.
export function stageOf(crop) {
  if (!crop) return -1;
  const def = CROPS[crop.type];
  if (crop.growth >= def.days) return 3;
  return Math.floor((crop.growth * 3) / def.days);
}

export function seasonIndexOf(world) {
  return Math.min(SEASONS.length - 1, Math.floor(world.dayIndex / DAYS_PER_SEASON));
}

export function dayNumberOf(world) {
  return world.dayIndex + 1;
}

export function bedRect(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return {
    x: GARDEN_X + col * (BED_W + BED_GAP_X),
    y: GARDEN_Y + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

export function bedCenter(index) {
  const r = bedRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function bedAtPoint(x, y) {
  for (let i = 0; i < BED_COUNT; i++) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function nearestBed(x, y, maxDist) {
  let best = -1;
  let bestDist = maxDist;
  for (let i = 0; i < BED_COUNT; i++) {
    const c = bedCenter(i);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

export function bedNearGardener(world) {
  return nearestBed(world.gardener.x, world.gardener.y, 130);
}

function emptyBed() {
  return { crop: null, watered: false, weed: false, pest: false, golden: false };
}

export function createWorld(seed) {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) beds.push(emptyBed());
  const seeds = {};
  for (const key of CROP_ORDER) seeds[key] = CROPS[key].seeds;
  return {
    seed,
    rng: createRng(seed),
    dayIndex: 0,
    dayTime: 0,
    time: 0,
    coins: 12,
    seeds,
    selected: "tomato",
    harvested: { tomato: 0, carrot: 0, pumpkin: 0, sunflower: 0, berry: 0 },
    harvestedTotal: 0,
    harvestCap: 999,
    allowHarvest: true,
    water: WATER_MAX,
    beds,
    soil: createSoil(BED_COUNT),
    bee: createBee(),
    gardener: { x: GARDENER_START_X, y: GARDENER_START_Y },
    watering: 0,
    harvesting: 0,
    planting: 0,
    daySummary: "",
    daySummaryTime: 0,
    seasonBanner: "",
    seasonBannerTime: 0,
    rainy: false,
    greenThumb: 0,
    thumbActive: false,
    muted: false,
    reducedMotion: false,
    bestScore: 0,
    popups: [],
    popupCounter: 0,
    denyReason: "",
    lastPestText: "",
    newBest: false,
    won: false,
    over: false,
  };
}

// Floating text. x is staggered by +/-10 px from creation order (deterministic).
export function addPopup(world, x, y, text, color, size, life, pill, rise) {
  world.popupCounter += 1;
  const offset = ((world.popupCounter % 3) - 1) * 10;
  world.popups.push({
    x: x + offset,
    y,
    text,
    color,
    size,
    life,
    maxLife: life,
    pill: !!pill,
    rise: rise || 16,
  });
}

function deny(world, bedIndex, reason) {
  world.denyReason = reason;
  const c = bedIndex >= 0 ? bedCenter(bedIndex) : { x: 640, y: 240 };
  addPopup(world, c.x, c.y - 10, reason, "#fff8e7", 13, 1.2, true, 12);
  return EVENT_DENY;
}

// Green Thumb meter. Returns EVENT_THUMB when the meter fills up.
function addMeter(world, n) {
  if (world.thumbActive) return 0;
  world.greenThumb = Math.min(GREEN_THUMB_MAX, world.greenThumb + n);
  if (world.greenThumb >= GREEN_THUMB_MAX) {
    world.greenThumb = 0;
    world.thumbActive = true;
    addPopup(world, 640, 200, "GREEN THUMB!", "#ffd43b", 26, 1.6, false, 0);
    return EVENT_THUMB;
  }
  return 0;
}

export function plantSeed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed) return 0;
  if (bed.crop) return deny(world, bedIndex, "Bed is full");
  if (bed.weed) return deny(world, bedIndex, "Pull the weed first");
  if (world.selected === "berry" && seasonIndexOf(world) !== CROPS.berry.season) {
    return deny(world, bedIndex, "Berries grow in Winter only");
  }
  const daysLeft = TOTAL_DAYS - world.dayIndex;
  if (daysLeft < CROPS[world.selected].days) {
    return deny(world, bedIndex, "Not enough days left for " + CROPS[world.selected].name);
  }
  if (world.seeds[world.selected] <= 0) return deny(world, bedIndex, "No seeds left");
  world.seeds[world.selected] -= 1;
  bed.crop = { type: world.selected, growth: 0 };
  bed.watered = false;
  bed.golden = false;
  world.soil.levels[bedIndex] = 0;
  world.planting = 0.6;
  const c = bedCenter(bedIndex);
  addPopup(world, c.x, c.y - 14, "Planted " + CROPS[world.selected].name, "#fff8e7", 14, 1.0, false, 16);
  return EVENT_PLANT | addMeter(world, 1);
}

export function waterBed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed) return 0;
  if (!bed.crop) return deny(world, bedIndex, "Nothing to water");
  if (moistureOf(world.soil, bedIndex) >= MOISTURE_MAX) return deny(world, bedIndex, "Already soaked");
  if (world.water < WATER_COST) return deny(world, bedIndex, "Need 10 water");
  world.water -= WATER_COST;
  bed.watered = true;
  waterSoil(world.soil, bedIndex);
  world.watering = 1;
  const c = bedCenter(bedIndex);
  addPopup(world, c.x, c.y - 14, "Watered: " + moistureLabel(world.soil, bedIndex), "#a5d8ff", 13, 1.0, false, 16);
  return EVENT_WATER | addMeter(world, 1);
}

export function harvestBed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed || !world.allowHarvest) return 0;
  const crop = bed.crop;
  if (!crop || stageOf(crop) < 3) return deny(world, bedIndex, "Nothing to harvest");
  const def = CROPS[crop.type];
  let pay = def.sell;
  if (bed.golden) pay *= 3;
  if (world.thumbActive) pay *= 2;
  world.coins += pay;
  if (world.harvestedTotal < world.harvestCap) {
    world.harvested[crop.type] += 1;
    world.harvestedTotal += 1;
  }
  const c = bedCenter(bedIndex);
  if (bed.golden) {
    addPopup(world, c.x, c.y - 14, "GOLDEN +" + pay + "c", "#ffd43b", 20, 1.0, false, 16);
  } else {
    addPopup(world, c.x, c.y - 14, "+" + pay + "c", "#ffd43b", 16, 1.0, false, 16);
  }
  bed.crop = null;
  bed.golden = false;
  bed.watered = false;
  world.soil.levels[bedIndex] = 0;
  if (world.bee.bed === bedIndex) {
    world.bee.bed = -1;
    world.bee.crop = "";
  }
  world.harvesting = 0.6;
  return EVENT_HARVEST | addMeter(world, 2);
}

// Pull clears a pest first, then a weed.
export function pullBed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed) return 0;
  if (bed.pest) {
    bed.pest = false;
    return EVENT_WEED | addMeter(world, 1);
  }
  if (bed.weed) {
    bed.weed = false;
    return EVENT_WEED | addMeter(world, 1);
  }
  return deny(world, bedIndex, "No weed here");
}

export function buySeeds(world) {
  const def = CROPS[world.selected];
  if (world.coins < def.price) {
    world.denyReason = "Not enough coins for " + def.name + " seeds";
    const idx = CROP_ORDER.indexOf(world.selected);
    const px = PACKET_X0 + idx * (PACKET_W + PACKET_GAP) + PACKET_W / 2;
    addPopup(world, px, PACKET_Y + 28, world.denyReason, "#fff8e7", 13, 1.2, true, 12);
    return EVENT_DENY;
  }
  world.coins -= def.price;
  world.seeds[world.selected] += 1;
  return EVENT_BUY;
}

function hitsBed(world, x, y) {
  for (let i = 0; i < BED_COUNT; i++) {
    const r = bedRect(i);
    if (x >= r.x - 8 && x <= r.x + r.w + 8 && y >= r.y - 8 && y <= r.y + r.h + 8) return true;
  }
  return false;
}

function endDay(world) {
  let events = EVENT_DAY;
  const oldSeason = seasonIndexOf(world);
  let grown = 0;
  let weeds = 0;
  let pestText = "";

  for (let i = 0; i < world.beds.length; i++) {
    const bed = world.beds[i];
    if (!bed.crop) continue;
    if (bed.pest) {
      // A pested bed does not grow and loses one growth step.
      bed.crop.growth = Math.max(0, bed.crop.growth - 1);
      continue;
    }
    // Growth follows soil moisture, which carries across days: soaked
    // soil grows two steps, damp or moist soil one, dry soil none.
    const steps0 = moistureSteps(world.soil, i);
    if (steps0 === 0) continue;
    const oldStage = stageOf(bed.crop);
    let steps = steps0;
    if (CROPS[bed.crop.type].season === oldSeason) steps += 1;
    if (world.thumbActive) steps += 1;
    bed.crop.growth += steps;
    grown += 1;
    if (oldStage < 3 && stageOf(bed.crop) === 3 && world.rng.chance(GOLDEN_CHANCE)) {
      bed.golden = true;
    }
  }
  // Soil dries one step overnight; a bed stays watered while it is moist.
  dryOneDay(world.soil);
  for (let i = 0; i < world.beds.length; i++) {
    world.beds[i].watered = !!world.beds[i].crop && moistureOf(world.soil, i) > 0;
  }

  // Weeds: one random empty bed.
  if (world.rng.chance(WEED_CHANCE)) {
    const empty = [];
    for (let i = 0; i < world.beds.length; i++) {
      if (!world.beds[i].crop && !world.beds[i].weed) empty.push(i);
    }
    if (empty.length > 0) {
      world.beds[world.rng.pick(empty)].weed = true;
      weeds = 1;
    }
  }

  // Pests: from day 4 onwards, one random growing (stage 1 or 2) crop.
  const nextDayIndex = world.dayIndex + 1;
  if (nextDayIndex >= PEST_MIN_DAY && world.rng.chance(PEST_CHANCE)) {
    const candidates = [];
    for (let i = 0; i < world.beds.length; i++) {
      const bed = world.beds[i];
      if (!bed.crop || bed.weed || bed.pest) continue;
      const s = stageOf(bed.crop);
      if (s === 1 || s === 2) candidates.push(i);
    }
    if (candidates.length > 0) {
      const pick = world.rng.pick(candidates);
      world.beds[pick].pest = true;
      pestText = "Pests on the " + CROPS[world.beds[pick].crop.type].plural + "!";
      world.lastPestText = pestText;
      events |= EVENT_PEST;
    }
  }

  // Rain: the next day is rainy (day 1 is never rainy; dayIndex only grows).
  world.rainy = false;
  if (world.rng.chance(RAIN_CHANCE)) {
    world.rainy = true;
    events |= EVENT_RAIN;
  }
  if (world.rainy) {
    for (let i = 0; i < world.beds.length; i++) {
      if (world.beds[i].crop) {
        world.beds[i].watered = true;
        soakSoil(world.soil, i);
      }
    }
    world.water = WATER_MAX;
  }

  // Green Thumb lasts until the current day ends.
  world.thumbActive = false;
  world.water = Math.min(WATER_MAX, world.water + WATER_DAY_REFILL);
  world.dayIndex = nextDayIndex;
  world.dayTime = 0;

  const newSeason = seasonIndexOf(world);
  if (newSeason !== oldSeason) {
    world.seasonBanner = SEASONS[newSeason].name + " has arrived";
    world.seasonBannerTime = 4;
  }

  // The bee visits one growing bed and helps it grow one extra step.
  // It runs BEFORE the summary is built, so a crop the bee matures
  // counts as ready, can go golden, and counts towards crops grown.
  // A dry bed gets no visit: the bee needs moisture to work with.
  const beeCandidates = [];
  for (let i = 0; i < world.beds.length; i++) {
    const bed = world.beds[i];
    if (!bed.crop || bed.weed || bed.pest) continue;
    if (moistureOf(world.soil, i) === 0) continue;
    const s = stageOf(bed.crop);
    if (s === 1 || s === 2) beeCandidates.push(i);
  }
  const beeBed = pickBeeBed(world.rng, beeCandidates);
  let beeText = "";
  if (beeBed >= 0) {
    const bed = world.beds[beeBed];
    world.bee.bed = beeBed;
    world.bee.crop = bed.crop.type;
    if (stageOf(bed.crop) < 3) {
      const oldStage = stageOf(bed.crop);
      bed.crop.growth += 1;
      grown += 1;
      if (oldStage < 3 && stageOf(bed.crop) === 3 && world.rng.chance(GOLDEN_CHANCE)) {
        bed.golden = true;
      }
      const c = bedCenter(beeBed);
      addPopup(world, c.x, c.y - 14, "Bee helped the " + CROPS[bed.crop.type].plural + "!", "#ffd43b", 13, 1.4, false, 16);
    }
    beeText = ", bee visited the " + CROPS[bed.crop.type].plural;
  } else {
    world.bee.bed = -1;
    world.bee.crop = "";
  }

  let summary = "Day " + world.dayIndex + ": " + grown + " crop" + (grown === 1 ? "" : "s") + " grew";
  let ready = 0;
  for (const bed of world.beds) {
    if (bed.crop && stageOf(bed.crop) === 3) ready += 1;
  }
  if (ready > 0) summary += ", " + ready + " ready to harvest";
  summary += beeText;
  if (weeds > 0) summary += ", 1 weed sprouted";
  if (pestText) summary += ". " + pestText;
  if (world.rainy) summary = "Rainy day: free watering! " + summary;
  world.daySummary = summary;
  world.daySummaryTime = 4;

  if (world.harvestedTotal >= GOAL_HARVESTS) {
    world.won = true;
    world.over = true;
    events |= EVENT_WIN;
  } else if (world.dayIndex >= TOTAL_DAYS) {
    world.over = true;
    events |= EVENT_OVER;
  }
  return events;
}

export function stepWorld(world, input, dt) {
  let events = 0;
  world.time += dt;
  world.water = Math.min(WATER_MAX, world.water + WATER_REGEN * dt);
  if (world.watering > 0) world.watering = Math.max(0, world.watering - dt);
  if (world.harvesting > 0) world.harvesting = Math.max(0, world.harvesting - dt);
  if (world.planting > 0) world.planting = Math.max(0, world.planting - dt);
  if (world.daySummaryTime > 0) world.daySummaryTime = Math.max(0, world.daySummaryTime - dt);
  if (world.seasonBannerTime > 0) world.seasonBannerTime = Math.max(0, world.seasonBannerTime - dt);
  for (let i = world.popups.length - 1; i >= 0; i--) {
    world.popups[i].life -= dt;
    if (world.popups[i].life <= 0) world.popups.splice(i, 1);
  }

  // Gardener movement, axis separated, beds are obstacles (rects expanded by 8).
  const speed = GARDENER_SPEED;
  let mx = input.moveX || 0;
  let my = input.moveY || 0;
  const keyMove = mx !== 0 || my !== 0;
  if (!keyMove && input.pointer && input.pointer.hasTarget) {
    const dx = input.pointer.x - world.gardener.x;
    const dy = input.pointer.y - world.gardener.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      input.pointer.hasTarget = false;
    } else {
      mx = dx / dist;
      my = dy / dist;
    }
  }
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    mx /= len;
    my /= len;
  }
  const beforeX = world.gardener.x;
  const beforeY = world.gardener.y;
  if (mx !== 0) {
    const nx = world.gardener.x + mx * speed * dt;
    if (!hitsBed(world, nx, world.gardener.y)) world.gardener.x = nx;
  }
  if (my !== 0) {
    const ny = world.gardener.y + my * speed * dt;
    if (!hitsBed(world, world.gardener.x, ny)) world.gardener.y = ny;
  }
  // A click-to-move target the gardener cannot reach (blocked by a bed edge)
  // is dropped once the gardener stops making progress toward it.
  if (!keyMove && input.pointer && input.pointer.hasTarget
    && world.gardener.x === beforeX && world.gardener.y === beforeY) {
    input.pointer.hasTarget = false;
  }
  world.gardener.x = Math.max(16, Math.min(1264, world.gardener.x));
  world.gardener.y = Math.max(96, Math.min(384, world.gardener.y));

  // Actions. A clicked bed wins over the bed near the gardener.
  const clicked = input.pointer ? input.pointer.clickedBed : null;
  const near = bedNearGardener(world);
  const target = clicked !== null && clicked !== undefined && clicked >= 0 ? clicked : near;
  // Click-a-bed acts at once: pull a pest or weed, harvest a mature crop,
  // water a thirsty crop, plant in an empty bed.
  let clickedActed = false;
  if (clicked !== null && clicked !== undefined && clicked >= 0) {
    const bed = world.beds[clicked];
    if (bed.pest || bed.weed) events |= pullBed(world, clicked);
    else if (bed.crop && stageOf(bed.crop) === 3) events |= harvestBed(world, clicked);
    else if (bed.crop && !bed.watered) events |= waterBed(world, clicked);
    else if (!bed.crop) events |= plantSeed(world, clicked);
    clickedActed = true;
  }
  if (input.select) world.selected = input.select;
  if (!clickedActed) {
    if (input.plant && target !== null && target >= 0) events |= plantSeed(world, target);
    if (input.water && target !== null && target >= 0) events |= waterBed(world, target);
    if (input.harvest && target !== null && target >= 0) events |= harvestBed(world, target);
    if (input.pull && target !== null && target >= 0) events |= pullBed(world, target);
  }
  if (input.buy) events |= buySeeds(world);

  // Day clock.
  world.dayTime += dt;
  if (world.dayTime >= DAY_LENGTH && !world.over) {
    events |= endDay(world);
  }
  return events;
}
