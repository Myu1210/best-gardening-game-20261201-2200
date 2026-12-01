// Drawing only. Every pixel of Sunny Plot is drawn here from world state.
import {
  BED_COLS, BED_ROWS, BED_GAP_X, BED_GAP_Y, BED_H, BED_W, CROPS, FIELD_H, FIELD_W,
  FONT, FONT_BOLD, FONT_SMALL, FONT_TINY, GARDEN_X, GARDEN_Y, GOAL_HARVESTS,
  PALETTE, SEASONS, WATER_MAX, cropById, seasonName,
} from "./config.js";
import { dayNumber, seasonIndex } from "./world.js";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = PALETTE.coin;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b58900";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#b58900";
  ctx.font = "bold " + Math.round(r * 1.1) + "px " + FONT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("C", x, y + 0.5);
}

function drawCropIcon(ctx, crop, x, y, s) {
  if (crop.id === "tomato") {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x, y, s * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(x, y - s * 0.55, s * 0.3, s * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === "carrot") {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(x - s * 0.2, y - s * 0.5, s * 0.16, s * 0.3, -0.4, 0, Math.PI * 2);
    ctx.ellipse(x + s * 0.2, y - s * 0.5, s * 0.16, s * 0.3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.4, y - s * 0.25);
    ctx.lineTo(x + s * 0.4, y - s * 0.25);
    ctx.lineTo(x, y + s * 0.6);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === "pumpkin") {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x, y, s * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.fruitDark;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, s * 0.55, -1.2, 1.2);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.fillRect(x - 1, y - s * 0.75, 2, s * 0.3);
  } else {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * s * 0.45, y + Math.sin(a) * s * 0.45, s * 0.28, s * 0.16, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#8a5a2b";
    ctx.beginPath();
    ctx.arc(x, y, s * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCropStage(ctx, crop, stage, cx, cy, mature, sparkle) {
  if (stage === 0) {
    ctx.fillStyle = "#5c3a1e";
    for (const [dx, dy] of [[-14, 4], [0, -4], [14, 4]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.quadraticCurveTo(cx, cy - 2, cx - 2, cy - 10);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(cx - 9, cy - 6, 9, 4.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 9, cy - 6, 9, 4.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (stage === 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 14);
    ctx.lineTo(cx, cy - 6);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-12, 2, 9], [0, -10, 10], [12, 2, 9], [-6, -2, 8], [6, -2, 8]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (mature && sparkle > 0) {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.35 * sparkle;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 16);
  ctx.lineTo(cx, cy - 2);
  ctx.stroke();
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.ellipse(cx - 12, cy + 2, 12, 6, -0.4, 0, Math.PI * 2);
  ctx.ellipse(cx + 12, cy + 2, 12, 6, 0.4, 0, Math.PI * 2);
  ctx.fill();
  if (crop.id === "sunflower") {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    ctx.lineTo(cx, cy - 18);
    ctx.stroke();
    drawCropIcon(ctx, crop, cx, cy - 22, 26);
  } else if (crop.id === "carrot") {
    drawCropIcon(ctx, crop, cx, cy - 2, 26);
    drawCropIcon(ctx, crop, cx - 18, cy + 6, 18);
    drawCropIcon(ctx, crop, cx + 18, cy + 6, 18);
  } else if (crop.id === "pumpkin") {
    drawCropIcon(ctx, crop, cx, cy + 2, 34);
  } else {
    drawCropIcon(ctx, crop, cx - 14, cy - 4, 24);
    drawCropIcon(ctx, crop, cx + 14, cy - 4, 24);
    drawCropIcon(ctx, crop, cx, cy - 14, 22);
  }
  if (mature) {
    ctx.fillStyle = "#fff";
    const t = Date.now() / 300;
    for (let i = 0; i < 3; i++) {
      const a = t + (i * Math.PI * 2) / 3;
      const sx = cx + Math.cos(a) * 26;
      const sy = cy - 8 + Math.sin(a) * 14;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawBed(ctx, world, index, season) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  const x = GARDEN_X + col * (BED_W + BED_GAP_X);
  const y = GARDEN_Y + row * (BED_H + BED_GAP_Y);
  const bed = world.beds[index];
  const wet = bed.watered;
  ctx.fillStyle = wet ? PALETTE.soilWet : PALETTE.soilDry;
  roundRect(ctx, x, y, BED_W, BED_H, 12);
  ctx.fill();
  ctx.strokeStyle = wet ? PALETTE.soilWetEdge : PALETTE.soilDryEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = wet ? "rgba(0,0,0,0.25)" : "rgba(0,0,0,0.18)";
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    const fy = y + (BED_H / 4) * i;
    ctx.beginPath();
    ctx.moveTo(x + 10, fy);
    ctx.lineTo(x + BED_W - 10, fy);
    ctx.stroke();
  }
  const cx = x + BED_W / 2;
  const cy = y + BED_H / 2 + 4;
  if (bed.weed) {
    ctx.strokeStyle = "#2b8a3e";
    ctx.lineWidth = 3;
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + 12);
      ctx.quadraticCurveTo(cx + dx - 4, cy - 6, cx + dx + 2, cy - 16);
      ctx.stroke();
    }
    ctx.fillStyle = "#2b8a3e";
    ctx.font = FONT_TINY;
    ctx.textAlign = "center";
    ctx.fillText("WEED! Press Q", cx, y + BED_H - 6);
    return;
  }
  if (bed.crop) {
    const crop = cropById(bed.crop);
    drawCropStage(ctx, crop, bed.stage, cx, cy, bed.stage === 3, bed.sparkle);
    if (bed.stage === 3) {
      ctx.fillStyle = "#7a4d00";
      ctx.font = "bold 11px " + FONT;
      ctx.textAlign = "center";
      ctx.fillText("READY", cx, y + BED_H - 6);
    } else if (crop.season === season) {
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(x + BED_W - 14, y + 14, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#b58900";
      ctx.font = "bold 9px " + FONT;
      ctx.textAlign = "center";
      ctx.fillText("S", x + BED_W - 14, y + 17);
    }
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.font = FONT_TINY;
    ctx.textAlign = "center";
    ctx.fillText("empty bed", cx, cy + 4);
  }
}

function drawGardener(ctx, world, time) {
  const g = world.gardener;
  const bob = g.walking ? Math.sin(time * 10) * 2 : Math.sin(time * 2) * 0.8;
  const x = g.x;
  const y = g.y + bob;
  const face = g.face;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath();
  ctx.ellipse(0, 26, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5b4636";
  ctx.beginPath();
  ctx.ellipse(-3, 22, 6, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(5, 22, 6, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2f9e44";
  roundRect(ctx, -13, -2, 26, 24, 8);
  ctx.fill();
  ctx.fillStyle = "#fff8e7";
  roundRect(ctx, -9, 2, 18, 16, 5);
  ctx.fill();
  ctx.fillStyle = "#ffd8a8";
  ctx.beginPath();
  ctx.arc(0, -12, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3d2b1f";
  ctx.beginPath();
  ctx.arc(3 * face, -13, 1.4, 0, Math.PI * 2);
  ctx.arc(7 * face, -13, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3d2b1f";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(4 * face, -8, 3, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath();
  ctx.ellipse(0, -20, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -24, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e03131";
  ctx.fillRect(-10, -21, 20, 2.5);
  const tilt = g.watering > 0 ? -0.7 : -0.15;
  const canX = 16 * face;
  ctx.save();
  ctx.translate(canX, 6);
  ctx.rotate(tilt * face);
  ctx.fillStyle = "#4dabf7";
  roundRect(ctx, -9, -8, 18, 14, 4);
  ctx.fill();
  ctx.strokeStyle = "#1971c2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-9, -6);
  ctx.lineTo(-20, -14);
  ctx.lineTo(-24, -10);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(9, -4, 6, -1.2, 1.2);
  ctx.stroke();
  ctx.fillStyle = "#1971c2";
  ctx.fillRect(-4, -11, 8, 3);
  ctx.restore();
  ctx.strokeStyle = "#ffd8a8";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10 * face, 2);
  ctx.lineTo(canX, 4);
  ctx.stroke();
  if (g.watering > 0) {
    ctx.fillStyle = "#74c0fc";
    const dropN = 5;
    for (let i = 0; i < dropN; i++) {
      const fall = ((time * 90 + i * 14) % 34);
      const dx = canX + face * (-22 - fall * 0.4);
      ctx.beginPath();
      ctx.arc(dx, 2 + fall, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCalendar(ctx, world) {
  const season = seasonIndex(world);
  const label = seasonName(world.dayIndex) + ", Day " + dayNumber(world) + " of 28";
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = FONT_BOLD;
  ctx.textAlign = "center";
  ctx.fillText(label, 640, 17);
  const cellW = 15;
  const cellH = 16;
  const gap = 2;
  const totalW = 28 * cellW + 27 * gap;
  const startX = 640 - totalW / 2;
  const y = 24;
  for (let d = 0; d < 28; d++) {
    const x = startX + d * (cellW + gap);
    const s = Math.floor(d / 7);
    if (d === world.dayIndex) {
      ctx.fillStyle = PALETTE.gold;
      roundRect(ctx, x - 1, y - 1, cellW + 2, cellH + 2, 3);
      ctx.fill();
      ctx.fillStyle = "#3d2b1f";
    } else if (d < world.dayIndex) {
      ctx.fillStyle = "rgba(255,255,255,0.45)";
    } else {
      ctx.fillStyle = s === season ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.35)";
    }
    roundRect(ctx, x, y, cellW, cellH, 3);
    ctx.fill();
  }
}

function drawHud(ctx, world) {
  ctx.fillStyle = PALETTE.hudBand;
  ctx.fillRect(0, 0, FIELD_W, 52);
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = "bold 24px " + FONT;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("Sunny Plot", 16, 32);
  drawCoin(ctx, 168, 24, 11);
  ctx.font = FONT_BOLD;
  ctx.textAlign = "left";
  ctx.fillText(String(world.coins), 184, 31);
  drawCalendar(ctx, world);
  ctx.textAlign = "right";
  ctx.font = FONT_BOLD;
  ctx.fillStyle = PALETTE.textLight;
  ctx.fillText("Harvest " + world.harvestedTotal + "/" + GOAL_HARVESTS, 1264, 20);
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  roundRect(ctx, 1096, 28, 168, 8, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  const frac = 1 - world.dayTime / 45;
  roundRect(ctx, 1096, 28, Math.max(4, 168 * frac), 8, 4);
  ctx.fill();
  ctx.font = FONT_TINY;
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText("day ends soon", 1264, 48);
}

function drawInventory(ctx, world) {
  ctx.fillStyle = PALETTE.hudBand;
  ctx.fillRect(0, 392, FIELD_W, 88);
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = FONT_BOLD;
  ctx.textAlign = "left";
  ctx.fillText("Seeds", 16, 412);
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const x = 16 + i * 128;
    const y = 420;
    const selected = world.selected === i;
    ctx.fillStyle = selected ? "#fff3bf" : PALETTE.panel;
    roundRect(ctx, x, y, 118, 52, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawCropIcon(ctx, crop, x + 20, y + 22, 22);
    ctx.fillStyle = PALETTE.textDark;
    ctx.font = "bold 13px " + FONT;
    ctx.textAlign = "left";
    ctx.fillText(crop.name, x + 38, y + 18);
    ctx.font = FONT_SMALL;
    ctx.fillText("x" + world.seeds[crop.id] + "  " + crop.seedPrice + "c", x + 38, y + 36);
    ctx.fillStyle = "#868e96";
    ctx.font = FONT_TINY;
    ctx.fillText("[" + (i + 1) + "]", x + 38, y + 48);
  }
  const bx = 540;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, bx, 420, 300, 52, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.textDark;
  ctx.font = FONT_BOLD;
  ctx.textAlign = "left";
  ctx.fillText("Basket", bx + 12, 440);
  let hx = bx + 86;
  for (const crop of CROPS) {
    drawCropIcon(ctx, crop, hx, 446, 20);
    ctx.fillStyle = PALETTE.textDark;
    ctx.font = "bold 14px " + FONT;
    ctx.textAlign = "left";
    ctx.fillText("x" + world.harvest[crop.id], hx + 14, 451);
    hx += 56;
  }
  ctx.fillStyle = "#868e96";
  ctx.font = FONT_TINY;
  ctx.fillText("click a packet to buy more (Shift+click)", bx + 12, 466);
  const wx = 864;
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = FONT_BOLD;
  ctx.textAlign = "left";
  ctx.fillText("Water", wx, 412);
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  roundRect(ctx, wx, 420, 150, 18, 9);
  ctx.fill();
  ctx.fillStyle = PALETTE.water;
  roundRect(ctx, wx, 420, Math.max(6, 150 * (world.water / WATER_MAX)), 18, 9);
  ctx.fill();
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = FONT_SMALL;
  ctx.fillText(Math.round(world.water) + "/100", wx + 158, 434);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = FONT_TINY;
  ctx.fillText("Arrows move  Space plant  W water  E harvest  Q weed  P pause  M mute", 1264, 452);
  ctx.fillText("Best: " + (world.bestScore || 0) + " pts", 1264, 470);
}

function drawGarden(ctx, world, time) {
  const season = SEASONS[seasonIndex(world)];
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 52, FIELD_W, 340);
  ctx.fillStyle = season.grassDark;
  for (let i = 0; i < 40; i++) {
    const gx = (i * 97) % 1280;
    const gy = 60 + ((i * 53) % 320);
    ctx.fillRect(gx, gy, 14, 3);
  }
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 52, FIELD_W, 26);
  ctx.fillStyle = "#8a6d3b";
  ctx.fillRect(0, 74, FIELD_W, 6);
  for (let x = 8; x < FIELD_W; x += 64) {
    ctx.fillRect(x, 58, 8, 22);
  }
  ctx.fillStyle = "#ffd43b";
  ctx.beginPath();
  ctx.arc(1180, 66, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.ellipse(240, 66, 34, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(262, 62, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(760, 64, 30, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  const flowers = [[40, 360], [70, 150], [1210, 340], [1240, 200], [90, 380], [1190, 120]];
  for (const [fx, fy] of flowers) {
    ctx.fillStyle = "#ff6b9d";
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(fx, fy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < world.beds.length; i++) drawBed(ctx, world, i, seasonIndex(world));
  drawGardener(ctx, world, time);
}

function drawTitleScreen(ctx) {
  ctx.fillStyle = "rgba(30, 20, 10, 0.45)";
  ctx.fillRect(0, 52, FIELD_W, 340);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 290, 58, 700, 112, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = PALETTE.textDark;
  ctx.font = "bold 34px " + FONT;
  ctx.textAlign = "center";
  ctx.fillText("Sunny Plot", 640, 102);
  ctx.font = "15px " + FONT;
  ctx.fillText("Plant seeds, water them, harvest 12 crops before Day 28.", 640, 130);
  ctx.fillText("Arrows move, Space plants, W waters, E harvests, Q pulls weeds.", 640, 152);
  ctx.fillStyle = "rgba(61, 43, 31, 0.92)";
  roundRect(ctx, 490, 336, 300, 40, 12);
  ctx.fill();
  ctx.fillStyle = "#fff8e7";
  ctx.font = FONT_BOLD;
  ctx.fillText("Press Space to start", 640, 362);
}

function drawPanel(ctx, title, lines, accent) {
  ctx.fillStyle = "rgba(30, 20, 10, 0.55)";
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 340, 110, 600, 260, 16);
  ctx.fill();
  ctx.strokeStyle = accent || PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = PALETTE.textDark;
  ctx.font = "bold 34px " + FONT;
  ctx.textAlign = "center";
  ctx.fillText(title, 640, 168);
  ctx.font = "17px " + FONT;
  let y = 208;
  for (const line of lines) {
    ctx.fillText(line, 640, y);
    y += 30;
  }
}

export function renderGame(ctx, world, screen, time) {
  ctx.clearRect(0, 0, FIELD_W, FIELD_H);
  ctx.fillStyle = "#7ec850";
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  drawGarden(ctx, world, time);
  drawHud(ctx, world);
  drawInventory(ctx, world);
  if (world.summaryTime > 0 && screen === "play" && world.daySummary) {
    ctx.fillStyle = "rgba(61,43,31,0.9)";
    roundRect(ctx, 440, 56, 400, 30, 8);
    ctx.fill();
    ctx.fillStyle = "#fff8e7";
    ctx.font = FONT_BOLD;
    ctx.textAlign = "center";
    ctx.fillText(world.daySummary, 640, 76);
  }
  if (screen === "title") {
    drawTitleScreen(ctx);
  } else if (screen === "paused") {
    drawPanel(ctx, "Paused", ["Take a breath. The garden waits.", "", "Press P to keep playing"], PALETTE.accent);
  } else if (screen === "over") {
    const title = world.won ? "Harvest Complete!" : "Season Over";
    drawPanel(ctx, title, [
      "Harvested " + world.harvestedTotal + " crops, earned " + world.coins + " coins.",
      "Score: " + world.score + " points. Best: " + (world.bestScore || world.score) + " points.",
      "",
      "Press Space to play again",
    ], world.won ? PALETTE.gold : PALETTE.danger);
  }
}
