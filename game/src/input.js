// Keyboard + pointer input in one place. Held keys give a move direction;
// one-shot presses are queued as flags and taken once by poll().
// Click-to-move target + click-a-bed action live on the pointer object.
import {
  FIELD_W, FIELD_H, PACKET_X0, PACKET_W, PACKET_GAP, PACKET_Y, PACKET_H,
  BUY_X, BUY_Y, BUY_W, BUY_H, CROP_ORDER,
} from "./config.js";
import { bedAtPoint } from "./world.js";

function packetIndexAt(x, y) {
  if (y < PACKET_Y || y > PACKET_Y + PACKET_H) return -1;
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const px = PACKET_X0 + i * (PACKET_W + PACKET_GAP);
    if (x >= px && x <= px + PACKET_W) return i;
  }
  return -1;
}

function buyHit(x, y) {
  return x >= BUY_X && x <= BUY_X + BUY_W && y >= BUY_Y && y <= BUY_Y + BUY_H;
}

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    queued: {
      plant: false, water: false, harvest: false, pull: false,
      buy: false, select: null, confirm: false, pause: false, mute: false,
    },
    pointer: { x: 0, y: 0, hasTarget: false, clickedBed: null, clickedPacket: null, clickedBuy: false },
  };

  function fieldCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * FIELD_W,
      y: ((e.clientY - rect.top) / rect.height) * FIELD_H,
    };
  }

  function onKeyDown(e) {
    const gameKeys = ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "KeyE", "KeyQ", "KeyB", "KeyP", "KeyM", "Escape", "Enter", "Digit1", "Digit2", "Digit3", "Digit4", "Digit5"];
    if (gameKeys.includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    input.keys.add(e.code);
    if (e.code === "Space" || e.code === "Enter") {
      input.queued.plant = true;
      input.queued.confirm = true;
    } else if (e.code === "KeyW") {
      input.queued.water = true;
    } else if (e.code === "KeyE") {
      input.queued.harvest = true;
    } else if (e.code === "KeyQ") {
      input.queued.pull = true;
    } else if (e.code === "KeyB") {
      input.queued.buy = true;
    } else if (e.code === "KeyP" || e.code === "Escape") {
      input.queued.pause = true;
    } else if (e.code === "KeyM") {
      input.queued.mute = true;
    } else if (e.code === "Digit1" || e.code === "Digit2" || e.code === "Digit3" || e.code === "Digit4" || e.code === "Digit5") {
      input.queued.select = CROP_ORDER[Number(e.code.slice(5)) - 1];
    }
  }

  function onKeyUp(e) {
    input.keys.delete(e.code);
  }

  function onPointerDown(e) {
    const p = fieldCoords(e);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
    const packet = packetIndexAt(p.x, p.y);
    if (packet >= 0) {
      input.pointer.clickedPacket = packet;
      input.queued.select = CROP_ORDER[packet];
      return;
    }
    if (buyHit(p.x, p.y)) {
      input.pointer.clickedBuy = true;
      input.queued.buy = true;
      return;
    }
    const bed = bedAtPoint(p.x, p.y);
    if (bed >= 0) {
      input.pointer.clickedBed = bed;
      input.pointer.hasTarget = true;
      return;
    }
    input.pointer.hasTarget = true;
  }

  function clearPointerTarget() {
    input.pointer.hasTarget = false;
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointercancel", clearPointerTarget);
  canvas.addEventListener("lostpointercapture", clearPointerTarget);
  return input;
}

// Take the current input snapshot for one step and clear the one-shot queues.
// The click-to-move target survives until the gardener arrives or it is cleared.
export function pollInput(input) {
  let mx = 0;
  let my = 0;
  const k = input.keys;
  if (k.has("ArrowLeft") || k.has("KeyA")) mx -= 1;
  if (k.has("ArrowRight") || k.has("KeyD")) mx += 1;
  if (k.has("ArrowUp")) my -= 1;
  if (k.has("ArrowDown") || k.has("KeyS")) my += 1;
  const snap = {
    moveX: mx,
    moveY: my,
    plant: input.queued.plant,
    water: input.queued.water,
    harvest: input.queued.harvest,
    pull: input.queued.pull,
    buy: input.queued.buy,
    select: input.queued.select,
    confirm: input.queued.confirm,
    pause: input.queued.pause,
    mute: input.queued.mute,
    pointer: {
      x: input.pointer.x,
      y: input.pointer.y,
      hasTarget: input.pointer.hasTarget,
      clickedBed: input.pointer.clickedBed,
      clickedPacket: input.pointer.clickedPacket,
      clickedBuy: input.pointer.clickedBuy,
    },
  };
  input.queued.plant = false;
  input.queued.water = false;
  input.queued.harvest = false;
  input.queued.pull = false;
  input.queued.buy = false;
  input.queued.select = null;
  input.queued.confirm = false;
  input.queued.pause = false;
  input.queued.mute = false;
  input.pointer.clickedBed = null;
  input.pointer.clickedPacket = null;
  input.pointer.clickedBuy = false;
  return snap;
}

// Clear ALL queued input: one-shots and the pointer target. Called on every
// screen change so a key pressed to leave one screen never acts on the next
// (Space-to-start must not plant a seed).
export function clearQueues(input) {
  input.queued.plant = false;
  input.queued.water = false;
  input.queued.harvest = false;
  input.queued.pull = false;
  input.queued.buy = false;
  input.queued.select = null;
  input.queued.confirm = false;
  input.queued.pause = false;
  input.queued.mute = false;
  input.pointer.clickedBed = null;
  input.pointer.clickedPacket = null;
  input.pointer.clickedBuy = false;
  input.pointer.hasTarget = false;
}
