// Sunny Plot rules and state only. No drawing, no browser access here.
// step(dt, input) returns event bit flags the sound and UI layers read.
import {
  BED_COLS, BED_ROWS, CROPS, DAY_LENGTH, GOAL_HARVESTS, TOTAL_DAYS,
  WATER_COST, WATER_DAY_REFILL, WATER_MAX, WEED_CHANCE, seasonOf,
} from "./config.js";
import { mulberry32, pickIndex } from "./random.js";

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_DAY = 8;
export const EVENT_WIN = 16;
export const EVENT_OVER = 32;
export const EVENT_WEED = 64;
export const EVENT_DENY = 128;

export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_GROWING = 2;
export const STAGE_MATURE = 3;

export function bedCenter(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return { col, row };
}

export function createWorld(seed) {
  const rng = mulberry32(seed || 1);
  const beds = [];
  for (let i = 0; i < BED_COLS * BED_ROWS; i++) {
    beds.push({ crop: null, stage: 0, growth: 0, watered: false, weed: false, sparkle: 0 });
  }
  const seeds = {};
  const harvest = {};
  for (const c of CROPS) {
    seeds[c.id] = c.seedCount;
    harvest[c.id] = 0;
  }
  return {
    rng,
    seed: seed || 1,
    beds,
    seeds,
    harvest,
    coins: 12,
    water: WATER_MAX,
    dayIndex: 0,
    dayTime: 0,
    harvestedTotal: 0,
    selected: 0,
    gardener: { x: 640, y: 300, tx: 640, ty: 300, face: 1, walking: false, watering: 0, planting: 0, harvesting: 0 },
    daySummary: "",
    summaryTime: 0,
    over: false,
    won: false,
    staging: false,
    allowHarvest: true,
    harvestCap: Infinity,
    score: 0,
    started: false,
    paused: false,
  };
}

export function dayNumber(world) {
  return world.dayIndex + 1;
}

export function seasonIndex(world) {
  return seasonOf(world.dayIndex);
}

export function nearestBed(world, x, y) {
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < world.beds.length; i++) {
    const { col, row } = bedCenter(i);
    const cx = 130 + col * (148 + 34) + 74;
    const cy = 84 + row * (82 + 22) + 41;
    const dx = x - cx;
    const dy = y - cy;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

export function bedNearGardener(world) {
  const g = world.gardener;
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < world.beds.length; i++) {
    const { col, row } = bedCenter(i);
    const cx = 130 + col * (148 + 34) + 74;
    const cy = 84 + row * (82 + 22) + 41;
    const dx = g.x - cx;
    const dy = g.y - cy;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  if (bestD > 130 * 130) return -1;
  return best;
}

export function plantSeed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed || bed.crop || bed.weed) return false;
  const crop = CROPS[world.selected];
  if (world.seeds[crop.id] <= 0) return false;
  world.seeds[crop.id] -= 1;
  bed.crop = crop.id;
  bed.stage = STAGE_SEED;
  bed.growth = 0;
  bed.watered = false;
  world.gardener.planting = 0.35;
  return true;
}

export function waterBed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed || !bed.crop || bed.stage === STAGE_MATURE) return false;
  if (world.water < WATER_COST) return false;
  world.water -= WATER_COST;
  bed.watered = true;
  world.gardener.watering = 0.6;
  return true;
}

export function harvestBed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed || !bed.crop || bed.stage !== STAGE_MATURE) return false;
  const crop = CROPS.find((c) => c.id === bed.crop);
  world.harvest[bed.crop] += 1;
  world.harvestedTotal += 1;
  world.coins += crop.sellCoins;
  bed.crop = null;
  bed.stage = STAGE_SEED;
  bed.growth = 0;
  bed.watered = false;
  world.gardener.harvesting = 0.4;
  return true;
}

export function pullWeed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed || !bed.weed) return false;
  bed.weed = false;
  return true;
}

export function buySeeds(world, cropIndex) {
  const crop = CROPS[cropIndex];
  if (world.coins < crop.seedPrice) return false;
  world.coins -= crop.seedPrice;
  world.seeds[crop.id] += 1;
  return true;
}

export function endDay(world) {
  let grew = 0;
  let weeds = 0;
  const season = seasonIndex(world);
  for (const bed of world.beds) {
    if (bed.crop && bed.stage < STAGE_MATURE && bed.watered) {
      const crop = CROPS.find((c) => c.id === bed.crop);
      let steps = 1;
      if (crop.season === season) steps += 1;
      bed.growth += steps;
      const need = crop.daysToMature;
      const stage = Math.min(STAGE_MATURE, Math.floor((bed.growth / need) * 4));
      if (stage > bed.stage) grew += 1;
      bed.stage = stage;
      if (bed.stage === STAGE_MATURE) bed.sparkle = 1;
    }
    bed.watered = false;
  }
  if (world.rng() < WEED_CHANCE) {
    const empty = [];
    for (let i = 0; i < world.beds.length; i++) {
      if (!world.beds[i].crop && !world.beds[i].weed) empty.push(i);
    }
    if (empty.length > 0) {
      const pick = empty[pickIndex(world.rng, empty.length)];
      world.beds[pick].weed = true;
      weeds += 1;
    }
  }
  world.water = Math.min(WATER_MAX, world.water + WATER_DAY_REFILL);
  world.dayIndex += 1;
  world.dayTime = 0;
  const parts = [];
  if (grew > 0) parts.push(grew + (grew === 1 ? " crop grew" : " crops grew"));
  if (weeds > 0) parts.push(weeds + " weed sprouted");
  world.daySummary = parts.length > 0
    ? "Day " + dayNumber(world) + ": " + parts.join(", ")
    : "Day " + dayNumber(world) + " begins";
  world.summaryTime = 3;
  if (world.harvestedTotal >= GOAL_HARVESTS && !world.staging) {
    world.won = true;
    world.over = true;
    world.score = world.coins + world.harvestedTotal * 10;
    return EVENT_DAY | EVENT_WIN;
  }
  if (world.dayIndex >= TOTAL_DAYS && !world.staging) {
    world.over = true;
    world.score = world.coins + world.harvestedTotal * 10;
    return EVENT_DAY | EVENT_OVER;
  }
  return EVENT_DAY;
}

// input: { moveX, moveY, plant, water, harvest, pull, select, buy, targetX, targetY, hasTarget, clickBed }
export function stepWorld(world, dt, input) {
  let events = 0;
  if (!world.started || world.paused || world.over) return events;
  const g = world.gardener;
  if (g.planting > 0) g.planting -= dt;
  if (g.watering > 0) g.watering -= dt;
  if (g.harvesting > 0) g.harvesting -= dt;
  if (world.summaryTime > 0) world.summaryTime -= dt;
  for (const bed of world.beds) {
    if (bed.sparkle > 0) bed.sparkle = Math.max(0, bed.sparkle - dt * 0.5);
  }
  world.water = Math.min(WATER_MAX, world.water + dt * 0.55);

  let mx = input.moveX || 0;
  let my = input.moveY || 0;
  if (input.hasTarget) {
    const dx = input.targetX - g.x;
    const dy = input.targetY - g.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 6) {
      mx = dx / dist;
      my = dy / dist;
    } else {
      mx = 0;
      my = 0;
    }
  }
  const len = Math.sqrt(mx * mx + my * my);
  if (len > 0.01) {
    const speed = 175;
    g.x = Math.max(96, Math.min(1184, g.x + (mx / Math.max(1, len)) * speed * dt));
    g.y = Math.max(96, Math.min(384, g.y + (my / Math.max(1, len)) * speed * dt));
    if (Math.abs(mx) > 0.05) g.face = mx > 0 ? 1 : -1;
    g.walking = true;
  } else {
    g.walking = false;
  }

  let bedIndex = -1;
  if (typeof input.clickBed === "number" && input.clickBed >= 0) {
    bedIndex = input.clickBed;
  } else {
    bedIndex = bedNearGardener(world);
  }

  if (input.select >= 0 && input.select < CROPS.length) {
    world.selected = input.select;
  }
  if (input.buy >= 0) buySeeds(world, input.buy);

  if (bedIndex >= 0) {
    const bed = world.beds[bedIndex];
    if (input.plant) {
      if (plantSeed(world, bedIndex)) events |= EVENT_PLANT;
      else events |= EVENT_DENY;
    }
    if (input.water) {
      if (waterBed(world, bedIndex)) events |= EVENT_WATER;
      else if (bed.crop && bed.stage < STAGE_MATURE) events |= EVENT_DENY;
    }
    if (input.harvest) {
      if (harvestBed(world, bedIndex)) events |= EVENT_HARVEST;
      else if (bed.weed) {
        if (pullWeed(world, bedIndex)) events |= EVENT_WEED;
      } else if (bed.crop) events |= EVENT_DENY;
    }
    if (input.pull) {
      if (pullWeed(world, bedIndex)) events |= EVENT_WEED;
      else if (bed.crop && bed.stage === STAGE_MATURE) {
        if (harvestBed(world, bedIndex)) events |= EVENT_HARVEST;
      }
    }
  }

  world.dayTime += dt;
  if (world.dayTime >= DAY_LENGTH) {
    events |= endDay(world);
  }
  return events;
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed || world.seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  world.started = true;
}
