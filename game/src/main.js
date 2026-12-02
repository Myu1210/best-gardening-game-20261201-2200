// Sunny Plot boot and the one loop: fixed 1/60 s steps, screens,
// ?shot= staging, best score in localStorage, pause on tab hide.
import { FIELD_W, FIELD_H, STEP, CROPS, GOAL_HARVESTS } from "./config.js";
import {
  createWorld, stepWorld,
  EVENT_PLANT, EVENT_WATER, EVENT_HARVEST, EVENT_DAY, EVENT_WIN, EVENT_OVER,
  EVENT_WEED, EVENT_THUMB, EVENT_PEST, EVENT_DENY, EVENT_RAIN, EVENT_BUY,
} from "./world.js";
import { createInput, pollInput, clearQueues } from "./input.js";
import { renderGame, harvestDisplayCount } from "./render.js";
import { sound } from "./sound.js";
import { stageShot } from "./shots.js";

const BEST_KEY = "sunnyPlotBest";
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");

// Boot read of the best score, guarded: a broken localStorage must not kill boot.
let bestScore = 0;
try {
  bestScore = Number(localStorage.getItem(BEST_KEY)) || 0;
} catch (e) {
  bestScore = 0;
}

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get("seed"));
const seed = Number.isFinite(seedParam) && seedParam !== 0 ? seedParam : (Date.now() % 2147483647);
const shotName = params.get("shot");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let world = createWorld(seed);
world.reducedMotion = reducedMotion;
world.bestScore = bestScore;
let screen = "title";
let input = createInput(canvas);

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function saveBest() {
  try {
    localStorage.setItem(BEST_KEY, String(bestScore));
  } catch (e) {
    // Best score is nice to have; a failed write must not block play.
  }
}

function finishGame() {
  const score = world.coins + world.harvestedTotal * 10;
  world.newBest = score > bestScore;
  if (world.newBest) {
    bestScore = score;
    saveBest();
  }
  world.bestScore = bestScore;
  setStatus(world.won ? "You win! Score " + score + " points." : "Season over. Score " + score + " points.");
}

function startFresh() {
  world = createWorld(seed);
  world.reducedMotion = reducedMotion;
  // Reset read of the best score, guarded, so a fresh run picks up the latest value.
  try {
    bestScore = Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch (e) {
    bestScore = 0;
  }
  world.bestScore = bestScore;
  clearQueues(input);
  setStatus("Day 1. Plant seeds, water them, harvest 12 crops.");
}

function handleEvents(events) {
  if (events & EVENT_PLANT) sound.plant();
  if (events & EVENT_WATER) sound.water();
  if (events & EVENT_HARVEST) {
    sound.harvest();
    sound.coin();
    setStatus("Harvested! " + harvestDisplayCount(world) + " of 12.");
  }
  if (events & EVENT_WEED) sound.weed();
  if (events & EVENT_BUY) sound.coin();
  if (events & EVENT_THUMB) {
    sound.thumb();
    setStatus("Green Thumb! Double harvests today.");
  }
  if (events & EVENT_PEST) {
    sound.pest();
    setStatus(world.lastPestText || "Pests appeared!");
  }
  if (events & EVENT_DAY) {
    sound.day();
    setStatus(world.daySummary);
  }
  if (events & EVENT_RAIN) {
    setStatus("Rainy day, free watering");
  }
  if (events & EVENT_DENY) {
    sound.deny();
    setStatus(world.denyReason);
  }
  if (events & (EVENT_WIN | EVENT_OVER)) {
    finishGame();
  }
}

function fitCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const scale = Math.min(window.innerWidth / FIELD_W, window.innerHeight / FIELD_H, 1.5);
  canvas.width = Math.round(FIELD_W * dpr);
  canvas.height = Math.round(FIELD_H * dpr);
  canvas.style.width = Math.round(FIELD_W * scale) + "px";
  canvas.style.height = Math.round(FIELD_H * scale) + "px";
}

function paint() {
  fitCanvas();
  const dpr = window.devicePixelRatio || 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  renderGame(ctx, world, screen);
}

// Shot mode: stage the scene, paint once, signal readiness.
if (shotName) {
  screen = stageShot(shotName, world);
  world.bestScore = bestScore;
  world.muted = sound.muted;
  paint();
  window.__shotReady = true;
} else {
  window.__sunnyPlot = {
    getWorld: () => world,
    getScreen: () => screen,
  };
  let last = performance.now();
  let acc = 0;
  // One-shot input is held here until a fixed step consumes it. Without this,
  // a frame that runs faster than the 1/60 s step would poll the input and
  // throw the snapshot away, silently losing a Space or W press.
  function freshPending() {
    return {
      plant: false, water: false, harvest: false, pull: false, buy: false,
      select: null, confirm: false, pause: false, mute: false, clickedBed: null,
    };
  }
  let pending = freshPending();
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    const snap = pollInput(input);
    pending.plant = pending.plant || snap.plant;
    pending.water = pending.water || snap.water;
    pending.harvest = pending.harvest || snap.harvest;
    pending.pull = pending.pull || snap.pull;
    pending.buy = pending.buy || snap.buy;
    pending.select = snap.select || pending.select;
    pending.confirm = pending.confirm || snap.confirm;
    pending.pause = pending.pause || snap.pause;
    pending.mute = pending.mute || snap.mute;
    if (snap.pointer.clickedBed !== null && snap.pointer.clickedBed !== undefined) {
      pending.clickedBed = snap.pointer.clickedBed;
    }
    if (pending.mute) {
      pending.mute = false;
      sound.toggleMute();
      world.muted = sound.muted;
      setStatus(sound.muted ? "Muted." : "Sound on.");
    }
    if (screen === "title") {
      if (pending.confirm) {
        startFresh();
        screen = "play";
        pending = freshPending();
      }
    } else if (screen === "play") {
      if (pending.pause) {
        screen = "paused";
        pending = freshPending();
        clearQueues(input);
        setStatus("Paused.");
      } else {
        acc += dt;
        let stepped = false;
        while (acc >= STEP) {
          acc -= STEP;
          const stepIn = {
            moveX: snap.moveX,
            moveY: snap.moveY,
            plant: pending.plant,
            water: pending.water,
            harvest: pending.harvest,
            pull: pending.pull,
            buy: pending.buy,
            select: pending.select,
            confirm: false,
            pause: false,
            mute: false,
            pointer: {
              x: snap.pointer.x,
              y: snap.pointer.y,
              hasTarget: snap.pointer.hasTarget,
              clickedBed: pending.clickedBed,
              clickedPacket: null,
              clickedBuy: false,
            },
          };
          const events = stepWorld(world, stepIn, STEP);
          // stepWorld may clear the click-to-move target (arrived or blocked);
          // write that back to the live input so it sticks.
          input.pointer.hasTarget = stepIn.pointer.hasTarget;
          world.muted = sound.muted;
          world.bestScore = bestScore;
          handleEvents(events);
          if (!stepped) {
            pending = freshPending();
            stepped = true;
          }
          if (world.over) {
            screen = "over";
            pending = freshPending();
            clearQueues(input);
            break;
          }
        }
      }
    } else if (screen === "paused") {
      if (pending.pause || pending.confirm) {
        screen = "play";
        pending = freshPending();
        clearQueues(input);
        setStatus("Resumed.");
      }
    } else if (screen === "over") {
      if (pending.confirm) {
        startFresh();
        screen = "play";
        pending = freshPending();
      }
    }
    paint();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && screen === "play") {
      screen = "paused";
      clearQueues(input);
      setStatus("Paused.");
    }
  });
  window.addEventListener("resize", paint);
  setStatus("Sunny Plot. Press Space to start.");
  requestAnimationFrame(frame);
}
