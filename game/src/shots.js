// Staged screenshot scenes. Every scene plays the real rules forward from a
// fresh world with a deterministic autopilot, then forces only the details
// the shot needs. Never mocked: each shot is a real render of the game code.
import { CROPS, CROP_ORDER } from "./config.js";
import {
  stepWorld, plantSeed, waterBed, harvestBed, pullBed, buySeeds,
  bedCenter, stageOf,
} from "./world.js";

function blankInput() {
  return {
    moveX: 0, moveY: 0,
    plant: false, water: false, harvest: false, pull: false, buy: false,
    select: null, confirm: false, pause: false, mute: false,
    pointer: { x: 0, y: 0, hasTarget: false, clickedBed: null, clickedPacket: null, clickedBuy: false },
  };
}

function cheapestSeed(world) {
  const byPrice = [...CROP_ORDER].sort((a, b) => CROPS[a].price - CROPS[b].price);
  for (const key of byPrice) {
    if (world.seeds[key] > 0) return key;
  }
  return null;
}

// Play the real rules forward for n days: plant the cheapest seed on every
// empty bed, water every crop, harvest mature crops, pull weeds.
function runDays(world, days) {
  const targetDay = world.dayIndex + days;
  let guard = 0;
  while (world.dayIndex < targetDay && !world.over && guard < 300000) {
    guard += 1;
    for (let i = 0; i < world.beds.length; i++) {
      const bed = world.beds[i];
      if (!bed.crop && !bed.weed) {
        let seed = cheapestSeed(world);
        if (!seed) {
          world.selected = "carrot";
          buySeeds(world);
          seed = cheapestSeed(world);
        }
        if (seed) {
          world.selected = seed;
          plantSeed(world, i);
        }
      }
    }
    for (let i = 0; i < world.beds.length; i++) {
      if (world.beds[i].crop && !world.beds[i].watered) waterBed(world, i);
    }
    for (let i = 0; i < world.beds.length; i++) {
      if (world.beds[i].crop && stageOf(world.beds[i].crop) === 3) harvestBed(world, i);
    }
    for (let i = 0; i < world.beds.length; i++) {
      if (world.beds[i].weed) pullBed(world, i);
    }
    const startDay = world.dayIndex;
    while (world.dayIndex === startDay && !world.over && guard < 300000) {
      guard += 1;
      stepWorld(world, blankInput(), 1 / 60);
    }
  }
}

function forceMature(world, index, type) {
  const bed = world.beds[index];
  bed.crop = { type, growth: CROPS[type].days };
  bed.watered = false;
  bed.weed = false;
  bed.pest = false;
  bed.golden = false;
}

function forceGrowing(world, index, type, growth) {
  const bed = world.beds[index];
  bed.crop = { type, growth };
  bed.watered = true;
  bed.weed = false;
  bed.pest = false;
  bed.golden = false;
}

export function stageShot(name, world) {
  if (name === "start") {
    // Fresh world, Day 1, 0/12, 12 coins, empty beds. No autopilot days.
    world.gardener.x = 700;
    world.gardener.y = 260;
    world.time = 5;
    return "title";
  }

  if (name === "plant") {
    // Early play: one day in, gardener mid-watering a sprouting bed.
    runDays(world, 1);
    world.time = 5;
    let sprout = -1;
    for (let i = 0; i < world.beds.length; i++) {
      if (world.beds[i].crop && stageOf(world.beds[i].crop) === 1) {
        sprout = i;
        break;
      }
    }
    if (sprout < 0) {
      forceGrowing(world, 7, "tomato", 1);
      sprout = 7;
    }
    world.beds[sprout].watered = false;
    waterBed(world, sprout);
    world.watering = 0.6;
    const c = bedCenter(sprout);
    world.gardener.x = c.x;
    world.gardener.y = c.y + 62;
    // One golden mature crop on another bed.
    forceMature(world, 9, "tomato");
    world.beds[9].golden = true;
    world.greenThumb = 18;
    return "play";
  }

  if (name === "grow") {
    // Mid-game, Day 12 (Summer). Harvest count capped at 11, never more.
    world.harvestCap = 11;
    runDays(world, 11);
    world.allowHarvest = false;
    world.time = 5;
    // Several mature crops, one of them golden.
    let mature = 0;
    for (let i = 0; i < world.beds.length && mature < 4; i++) {
      const bed = world.beds[i];
      if (bed.crop && stageOf(bed.crop) < 3 && !bed.pest) {
        bed.crop.growth = CROPS[bed.crop.type].days;
        mature += 1;
      }
    }
    for (let i = 0; i < world.beds.length && mature < 4; i++) {
      if (!world.beds[i].crop && !world.beds[i].weed) {
        forceMature(world, i, "tomato");
        mature += 1;
      }
    }
    let goldenSet = false;
    for (let i = 0; i < world.beds.length; i++) {
      if (world.beds[i].crop && stageOf(world.beds[i].crop) === 3) {
        world.beds[i].golden = true;
        goldenSet = true;
        break;
      }
    }
    if (!goldenSet) {
      forceMature(world, 2, "tomato");
      world.beds[2].golden = true;
    }
    // One pested bed: a stage 1 or 2 crop with the pest tuft and pill.
    let pestSet = false;
    for (let i = 0; i < world.beds.length; i++) {
      const bed = world.beds[i];
      if (bed.pest) {
        pestSet = true;
        break;
      }
    }
    if (!pestSet) {
      for (let i = 0; i < world.beds.length; i++) {
        const bed = world.beds[i];
        if (bed.crop && !bed.golden) {
          const s = stageOf(bed.crop);
          if (s === 1 || s === 2) {
            bed.pest = true;
            pestSet = true;
            break;
          }
        }
      }
    }
    if (!pestSet) {
      forceGrowing(world, 12, "carrot", 1);
      world.beds[12].pest = true;
    }
    world.gardener.x = 640;
    world.gardener.y = 300;
    return "play";
  }

  if (name === "harvest") {
    // Late game, Day 21 (Autumn). Many READY beds, harvest at most 11/12.
    world.harvestCap = 11;
    runDays(world, 20);
    world.allowHarvest = false;
    world.time = 5;
    let ready = 0;
    for (let i = 0; i < world.beds.length; i++) {
      if (world.beds[i].crop && stageOf(world.beds[i].crop) === 3) ready += 1;
    }
    for (let i = 0; i < world.beds.length && ready < 8; i++) {
      const bed = world.beds[i];
      if (!bed.crop && !bed.weed) {
        forceMature(world, i, i % 2 === 0 ? "tomato" : "pumpkin");
        ready += 1;
      } else if (bed.crop && stageOf(bed.crop) < 3 && !bed.pest) {
        bed.crop.growth = CROPS[bed.crop.type].days;
        ready += 1;
      }
    }
    let goldenSet = false;
    for (let i = 0; i < world.beds.length; i++) {
      if (world.beds[i].crop && stageOf(world.beds[i].crop) === 3) {
        world.beds[i].golden = true;
        goldenSet = true;
        break;
      }
    }
    if (!goldenSet) {
      forceMature(world, 4, "sunflower");
      world.beds[4].golden = true;
    }
    // Gardener harvesting a mature crop.
    let target = -1;
    for (let i = 0; i < world.beds.length; i++) {
      if (world.beds[i].crop && stageOf(world.beds[i].crop) === 3) {
        target = i;
        break;
      }
    }
    if (target >= 0) {
      const c = bedCenter(target);
      world.gardener.x = c.x;
      world.gardener.y = c.y + 62;
    }
    world.harvesting = 0.4;
    return "play";
  }

  return "title";
}
