// Sunny Plot boot and the one game loop. Fixed 1/60 s steps.
import { FIELD_H, FIELD_W, STEP } from "./config.js";
import { attachInput, clearPointerTarget, createInput, takeInput, takeMeta } from "./input.js";
import { renderGame } from "./render.js";
import { createSound, playCoin, playDay, playDeny, playHarvest, playPlant, playWater, playWeed, toggleMute, unlockSound } from "./sound.js";
import { createShotWorld, stageShot } from "./shots.js";
import { createWorld, resetWorld, stepWorld, EVENT_DAY, EVENT_DENY, EVENT_HARVEST, EVENT_PLANT, EVENT_WATER, EVENT_WEED, EVENT_WIN, EVENT_OVER } from "./world.js";

const canvas = document.getElementById("game");
const statusLine = document.getElementById("status");
const ctx = canvas.getContext("2d");

function parseSeed() {
  const params = new URLSearchParams(window.location.search);
  const raw = Number(params.get("seed"));
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 1;
}

const seed = parseSeed();
const params = new URLSearchParams(window.location.search);
const shotName = params.get("shot");

let world = shotName ? createShotWorld(seed) : createWorld(seed);
let screen = "title";
if (shotName) {
  screen = stageShot(shotName, world);
  world.started = true;
}
world.bestScore = Number(window.localStorage.getItem("sunny-plot-best") || 0) || 0;

const input = createInput();
const sound = createSound();
let time = 0;
let last = performance.now();
let acc = 0;

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(FIELD_W * dpr);
  canvas.height = Math.round(FIELD_H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function toField(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = FIELD_W / rect.width;
  const scaleY = FIELD_H / rect.height;
  return { x: clientX * scaleX, y: clientY * scaleY };
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);
attachInput(input, canvas, toField);

function setStatus(text) {
  if (statusLine) statusLine.textContent = text;
}

function handleEvents(events) {
  if (events & EVENT_PLANT) {
    playPlant(sound);
    setStatus("Planted a seed.");
  }
  if (events & EVENT_WATER) playWater(sound);
  if (events & EVENT_HARVEST) {
    playHarvest(sound);
    playCoin(sound);
    setStatus("Harvested! " + world.harvestedTotal + " of 12.");
  }
  if (events & EVENT_WEED) playWeed(sound);
  if (events & EVENT_DAY) {
    playDay(sound);
    setStatus(world.daySummary);
  }
  if (events & EVENT_DENY) playDeny(sound);
  if (events & (EVENT_WIN | EVENT_OVER)) {
    const best = Math.max(world.bestScore, world.score);
    world.bestScore = best;
    try {
      window.localStorage.setItem("sunny-plot-best", String(best));
    } catch (err) {
      // Best score is a nicety, never a blocker.
    }
    screen = "over";
    setStatus(world.won ? "Harvest complete! You win." : "Season over. Score " + world.score + ".");
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  time += dt;
  const meta = takeMeta(input);
  if (meta.mute) {
    const muted = toggleMute(sound);
    setStatus(muted ? "Sound muted." : "Sound on.");
  }
  if (meta.pause && screen === "play") {
    screen = "paused";
    world.paused = true;
    setStatus("Paused.");
  } else if (meta.pause && screen === "paused") {
    screen = "play";
    world.paused = false;
    setStatus("Playing.");
  }
  if (meta.confirm) {
    unlockSound(sound);
    if (screen === "title") {
      screen = "play";
      world.started = true;
      setStatus("Playing. Plant seeds with Space.");
    } else if (screen === "over") {
      resetWorld(world, seed);
      world.bestScore = Number(window.localStorage.getItem("sunny-plot-best") || 0) || 0;
      screen = "play";
      setStatus("Playing. Plant seeds with Space.");
    }
  }
  if (screen === "play") {
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      const gameInput = takeInput(input, world);
      const events = stepWorld(world, STEP, gameInput);
      handleEvents(events);
      acc -= STEP;
      steps += 1;
    }
    if (steps >= 5) acc = 0;
    if (!input.pointer.down) clearPointerTarget(input);
  }
  renderGame(ctx, world, screen, time);
  if (shotName && !window.__shotReady) {
    renderGame(ctx, world, screen, time);
    window.__shotReady = true;
  }
}

setStatus("Sunny Plot. Press Space to start.");
window.__sunny = { world, get screen() { return screen; } };
requestAnimationFrame(frame);

document.addEventListener("visibilitychange", () => {
  if (document.hidden && screen === "play") {
    screen = "paused";
    world.paused = true;
    setStatus("Paused.");
  }
});
