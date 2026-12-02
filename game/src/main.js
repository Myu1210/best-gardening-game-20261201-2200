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
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    const snap = pollInput(input);
    if (snap.mute) {
      sound.toggleMute();
      world.muted = sound.muted;
      setStatus(sound.muted ? "Muted." : "Sound on.");
    }
    if (screen === "title") {
      if (snap.confirm) {
        startFresh();
        screen = "play";
      }
    } else if (screen === "play") {
      if (snap.pause) {
        screen = "paused";
        clearQueues(input);
        setStatus("Paused.");
      } else {
        acc += dt;
        while (acc >= STEP) {
          acc -= STEP;
          const events = stepWorld(world, snap, STEP);
          world.muted = sound.muted;
          world.bestScore = bestScore;
          handleEvents(events);
          if (world.over) {
            screen = "over";
            clearQueues(input);
            break;
          }
        }
      }
    } else if (screen === "paused") {
      if (snap.pause || snap.confirm) {
        screen = "play";
        clearQueues(input);
        setStatus("Resumed.");
      }
    } else if (screen === "over") {
      if (snap.confirm) {
        startFresh();
        screen = "play";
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
