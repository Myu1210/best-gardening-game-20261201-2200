// Keyboard and pointer input in one place. Held keys give a move direction,
// one-shot presses are queued as flags and taken once by takeInput().
import { BED_COLS, BED_ROWS, BED_GAP_X, BED_GAP_Y, BED_H, BED_W, GARDEN_X, GARDEN_Y } from "./config.js";
import { nearestBed } from "./world.js";

export function createInput() {
  return {
    keys: {},
    queued: { plant: false, water: false, harvest: false, pull: false, select: -1, buy: -1, confirm: false, pause: false, mute: false },
    pointer: { x: 0, y: 0, down: false, clickedBed: -1, clickedPacket: -1, clickedBuy: -1, hasTarget: false, targetX: 0, targetY: 0 },
    clickAction: null,
  };
}

export function bedAtPoint(x, y) {
  for (let row = 0; row < BED_ROWS; row++) {
    for (let col = 0; col < BED_COLS; col++) {
      const bx = GARDEN_X + col * (BED_W + BED_GAP_X);
      const by = GARDEN_Y + row * (BED_H + BED_GAP_Y);
      if (x >= bx && x <= bx + BED_W && y >= by && y <= by + BED_H) {
        return row * BED_COLS + col;
      }
    }
  }
  return -1;
}

export function packetAtPoint(x, y) {
  if (y < 400 || y > 472) return -1;
  for (let i = 0; i < 4; i++) {
    const px = 16 + i * 128;
    if (x >= px && x <= px + 118) return i;
  }
  return -1;
}

export function attachInput(input, canvas, toField) {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (event.repeat) {
      input.keys[key] = true;
      return;
    }
    input.keys[key] = true;
    if (key === " " || key === "enter") input.queued.confirm = true;
    if (key === " ") input.queued.plant = true;
    if (key === "w") input.queued.water = true;
    if (key === "e") input.queued.harvest = true;
    if (key === "q") input.queued.pull = true;
    if (key === "p" || key === "escape") input.queued.pause = true;
    if (key === "m") input.queued.mute = true;
    if (key >= "1" && key <= "4") input.queued.select = Number(key) - 1;
    if (key === "b") input.queued.buy = -2;
  });
  window.addEventListener("keyup", (event) => {
    input.keys[event.key.toLowerCase()] = false;
  });
  canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    const p = toField(event.clientX - rect.left, event.clientY - rect.top);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
    input.pointer.down = true;
    const bed = bedAtPoint(p.x, p.y);
    const packet = packetAtPoint(p.x, p.y);
    if (packet >= 0) {
      input.pointer.clickedPacket = packet;
      if (event.shiftKey) input.pointer.clickedBuy = packet;
    } else if (bed >= 0) {
      input.pointer.clickedBed = bed;
      input.clickAction = "bed";
    } else if (p.y > 52 && p.y < 392) {
      input.pointer.hasTarget = true;
      input.pointer.targetX = p.x;
      input.pointer.targetY = p.y;
    }
  });
  canvas.addEventListener("pointerup", () => {
    input.pointer.down = false;
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!input.pointer.down) return;
    const rect = canvas.getBoundingClientRect();
    const p = toField(event.clientX - rect.left, event.clientY - rect.top);
    if (input.pointer.clickedBed >= 0) input.queued.water = true;
    if (input.pointer.hasTarget) {
      input.pointer.targetX = p.x;
      input.pointer.targetY = p.y;
    }
  });
}

export function takeInput(input, world) {
  const k = input.keys;
  let mx = 0;
  let my = 0;
  if (k["a"] || k["arrowleft"]) mx -= 1;
  if (k["d"] || k["arrowright"]) mx += 1;
  if (k["s"] || k["arrowdown"]) my += 1;
  if (k["arrowup"]) my -= 1;
  const out = {
    moveX: mx,
    moveY: my,
    plant: input.queued.plant,
    water: input.queued.water || (input.pointer.down && input.pointer.clickedBed >= 0),
    harvest: input.queued.harvest,
    pull: input.queued.pull,
    select: input.queued.select,
    buy: input.queued.buy,
    targetX: input.pointer.targetX,
    targetY: input.pointer.targetY,
    hasTarget: input.pointer.hasTarget,
    clickBed: -1,
  };
  if (input.pointer.clickedPacket >= 0) {
    out.select = input.pointer.clickedPacket;
    if (input.pointer.clickedBuy >= 0) out.buy = input.pointer.clickedBuy;
    input.pointer.clickedPacket = -1;
    input.pointer.clickedBuy = -1;
  }
  if (input.pointer.clickedBed >= 0) {
    out.clickBed = input.pointer.clickedBed;
    if (input.clickAction === "bed") {
      const bed = world.beds[out.clickBed];
      if (bed) {
        if (bed.weed) out.pull = true;
        else if (bed.crop && bed.stage === 3) out.harvest = true;
        else if (!bed.crop) out.plant = true;
        else out.water = true;
      }
    }
    input.pointer.clickedBed = -1;
    input.clickAction = null;
  }
  if (input.queued.buy === -2) {
    out.buy = world.selected;
  }
  input.queued.plant = false;
  input.queued.water = false;
  input.queued.harvest = false;
  input.queued.pull = false;
  input.queued.select = -1;
  input.queued.buy = -1;
  return out;
}

export function takeMeta(input) {
  const meta = {
    confirm: input.queued.confirm,
    pause: input.queued.pause,
    mute: input.queued.mute,
  };
  input.queued.confirm = false;
  input.queued.pause = false;
  input.queued.mute = false;
  return meta;
}

export function clearPointerTarget(input) {
  input.pointer.hasTarget = false;
}
