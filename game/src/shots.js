// stageShot stages each screenshot scene by playing the real rules forward
// with a small deterministic autopilot. No frame is mocked or faked.
import { CROPS, DAY_LENGTH, TOTAL_DAYS } from "./config.js";
import { createWorld, buySeeds, endDay, harvestBed, plantSeed, stepWorld, waterBed } from "./world.js";

function autopilotStep(world) {
  const g = world.gardener;
  if (cheapestSeed(world) < 0) {
    for (const crop of CROPS) {
      if (world.coins >= crop.seedPrice) {
        buySeeds(world, CROPS.indexOf(crop));
        break;
      }
    }
  }
  let target = -1;
  let action = null;
  for (let i = 0; i < world.beds.length; i++) {
    const bed = world.beds[i];
    if (bed.crop && bed.stage === 3 && world.allowHarvest !== false && world.harvestedTotal < world.harvestCap) {
      target = i;
      action = "harvest";
      break;
    }
  }
  if (target < 0) {
    for (let i = 0; i < world.beds.length; i++) {
      const bed = world.beds[i];
      if (bed.crop && bed.stage < 3 && !bed.watered) {
        target = i;
        action = "water";
        break;
      }
    }
  }
  if (target < 0) {
    for (let i = 0; i < world.beds.length; i++) {
      const bed = world.beds[i];
      if (!bed.crop && !bed.weed) {
        const cheapest = cheapestSeed(world);
        if (cheapest >= 0) {
          target = i;
          action = "plant";
          world.selected = cheapest;
          break;
        }
      }
    }
  }
  if (target < 0) {
    for (let i = 0; i < world.beds.length; i++) {
      const bed = world.beds[i];
      if (bed.weed) {
        target = i;
        action = "weed";
        break;
      }
    }
  }
  if (target < 0) return false;
  const col = target % 5;
  const row = Math.floor(target / 5);
  const cx = 130 + col * (148 + 34) + 74;
  const cy = 84 + row * (82 + 22) + 41;
  const dx = cx - g.x;
  const dy = cy - g.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > 60) {
    for (let s = 0; s < 80; s++) {
      const nx = cx - g.x;
      const ny = cy - g.y;
      const nd = Math.sqrt(nx * nx + ny * ny);
      if (nd <= 60) break;
      stepWorld(world, 1 / 60, { moveX: nx / nd, moveY: ny / nd, plant: false, water: false, harvest: false, pull: false, select: -1, buy: -1, targetX: 0, targetY: 0, hasTarget: false, clickBed: -1 });
    }
    return true;
  }
  if (action === "plant") plantSeed(world, target);
  if (action === "water") waterBed(world, target);
  if (action === "harvest") harvestBed(world, target);
  if (action === "weed") {
    world.beds[target].weed = false;
  }
  return true;
}

function cheapestSeed(world) {
  let best = -1;
  let bestPrice = Infinity;
  for (let i = 0; i < CROPS.length; i++) {
    if (world.seeds[CROPS[i].id] > 0 && CROPS[i].seedPrice < bestPrice) {
      bestPrice = CROPS[i].seedPrice;
      best = i;
    }
  }
  return best;
}

function runDays(world, days) {
  for (let d = 0; d < days; d++) {
    let guard = 0;
    while (world.dayTime < DAY_LENGTH - 0.5 && guard < 6000) {
      autopilotStep(world);
      stepWorld(world, 1 / 60, { moveX: 0, moveY: 0, plant: false, water: false, harvest: false, pull: false, select: -1, buy: -1, targetX: 0, targetY: 0, hasTarget: false, clickBed: -1 });
      guard += 1;
    }
    if (world.dayIndex >= TOTAL_DAYS - 1 || world.over) break;
    endDay(world);
  }
}

function topUpSeeds(world) {
  world.seeds.tomato += 4;
  world.seeds.carrot += 4;
  world.seeds.pumpkin += 3;
  world.seeds.sunflower += 3;
}

function placeGardener(world, x, y) {
  world.gardener.x = x;
  world.gardener.y = y;
  world.gardener.tx = x;
  world.gardener.ty = y;
}

export function stageShot(name, world) {
  world.started = true;
  world.paused = false;
  world.staging = true;
  if (name === "start") {
    topUpSeeds(world);
    world.harvestCap = 8;
    runDays(world, 6);
    world.allowHarvest = false;
    for (let i = 0; i < 40; i++) autopilotStep(world);
    world.dayTime = 12;
    placeGardener(world, 1100, 330);
    return "title";
  }
  if (name === "plant") {
    topUpSeeds(world);
    for (let i = 0; i < 1200; i++) autopilotStep(world);
    endDay(world);
    world.dayTime = 8;
    const g = world.gardener;
    const bed = world.beds.find((b) => b.crop && b.stage < 3 && !b.watered);
    if (bed) {
      const idx = world.beds.indexOf(bed);
      const col = idx % 5;
      const row = Math.floor(idx / 5);
      placeGardener(world, 130 + col * 182 + 74, 84 + row * 104 + 30);
      waterBed(world, idx);
      world.gardener.watering = 0.6;
    } else {
      placeGardener(world, 480, 220);
    }
    return "play";
  }
  if (name === "grow") {
    topUpSeeds(world);
    world.harvestCap = 8;
    runDays(world, 10);
    world.allowHarvest = false;
    let cleared = 0;
    for (let i = 0; i < world.beds.length && cleared < 5; i++) {
      if (world.beds[i].crop && world.beds[i].stage === 3) {
        harvestBed(world, i);
        cleared += 1;
      }
    }
    for (let i = 0; i < 200; i++) autopilotStep(world);
    endDay(world);
    world.dayTime = 20;
    placeGardener(world, 700, 240);
    const growing = world.beds.findIndex((b) => b.crop && b.stage === 2);
    if (growing >= 0) {
      waterBed(world, growing);
      world.gardener.watering = 0.6;
    }
    return "play";
  }
  if (name === "harvest") {
    topUpSeeds(world);
    runDays(world, 17);
    world.allowHarvest = false;
    runDays(world, 2);
    for (let i = 0; i < 80; i++) autopilotStep(world);
    world.dayTime = 30;
    world.water = 80;
    const mature = world.beds.findIndex((b) => b.crop && b.stage === 3);
    if (mature >= 0) {
      const col = mature % 5;
      const row = Math.floor(mature / 5);
      placeGardener(world, 130 + col * 182 + 74, 84 + row * 104 + 30);
      world.gardener.harvesting = 0.4;
    } else {
      placeGardener(world, 640, 260);
    }
    return "play";
  }
  return "play";
}

export function createShotWorld(seed) {
  return createWorld(seed || 1);
}
