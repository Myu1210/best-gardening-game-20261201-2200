// Drawing only. renderGame(ctx, world, screen) paints the 1280x480 field.
import {
  FIELD_W, FIELD_H, GARDEN_X, GARDEN_Y, BED_W, BED_H, BED_COLS, BED_COUNT,
  CROPS, CROP_ORDER, SEASONS, DAY_LENGTH, GOAL_HARVESTS, PALETTE, FONT,
  PACKET_X0, PACKET_W, PACKET_GAP, PACKET_Y, PACKET_H,
  BASKET_X, WATER_X, WATER_BAR_X, WATER_BAR_W, BUY_X, BUY_Y, BUY_W, BUY_H,
} from "./config.js";
import { bedRect, bedCenter, bedNearGardener, stageOf, seasonIndexOf, dayNumberOf } from "./world.js";
import { moistureOf } from "./soil.js";

// Harvest count as displayed: never above the goal.
export function harvestDisplayCount(world) {
  return Math.min(world.harvestedTotal, GOAL_HARVESTS);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hexMix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const out = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return "rgb(" + out[0] + "," + out[1] + "," + out[2] + ")";
}

function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawSunGlyph(ctx, x, y, r, color) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * r * 0.6, y + Math.sin(ang) * r * 0.6);
    ctx.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
    ctx.stroke();
  }
}

function drawDroplet(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r, y + r * 0.4, x, y + r);
  ctx.quadraticCurveTo(x - r, y + r * 0.4, x, y - r);
  ctx.fill();
}

function drawCropIcon(ctx, type, x, y, s) {
  const def = CROPS[type];
  if (type === "tomato") {
    ctx.fillStyle = def.colour;
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.leaf;
    ctx.beginPath();
    ctx.arc(x, y - s, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === "carrot") {
    ctx.fillStyle = def.colour;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.7, y - s);
    ctx.lineTo(x + s * 0.7, y - s);
    ctx.lineTo(x, y + s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.lineTo(x, y - s - 4);
    ctx.stroke();
  } else if (type === "pumpkin") {
    ctx.fillStyle = def.colour;
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#a83c00";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, s * 0.5, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  } else if (type === "sunflower") {
    ctx.fillStyle = def.colour;
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a4a12";
    ctx.beginPath();
    ctx.arc(x, y, s * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Berry: a small cluster of purple berries.
    ctx.fillStyle = def.colour;
    for (const [dx, dy] of [[-4, -3], [4, -3], [0, 4]]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, s * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = def.leaf;
    ctx.beginPath();
    ctx.arc(x, y - s, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Distinct stage-2 silhouette per crop, plus the other stages.
function drawCropStage(ctx, crop, cx, cy, time) {
  const def = CROPS[crop.type];
  const stage = stageOf(crop);
  const leaf = def.leaf;
  if (stage === 0) {
    ctx.fillStyle = "#4a2c14";
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 10, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.lineTo(cx, cy - 6);
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(cx - 5, cy - 2, 5, 3, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 5, cy - 4, 5, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (stage === 2) {
    if (crop.type === "tomato") {
      // Bushy round leaves: five overlapping circles.
      ctx.fillStyle = "#3d9950";
      for (const [dx, dy] of [[-10, 2], [10, 2], [0, -6], [-5, 8], [5, 8]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.type === "carrot") {
      // Tall feathery fronds: three thin strokes with side barbs.
      ctx.strokeStyle = leaf;
      ctx.lineWidth = 2;
      for (const dx of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx, cy + 12);
        ctx.lineTo(cx + dx, cy - 12);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + dx, cy - 4);
        ctx.lineTo(cx + dx + 4, cy - 8);
        ctx.moveTo(cx + dx, cy + 2);
        ctx.lineTo(cx + dx - 4, cy - 2);
        ctx.stroke();
      }
    } else if (crop.type === "pumpkin") {
      // Broad flat leaves: three wide ellipses.
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 20, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 8, cy - 2, 14, 6, -0.2, 0, Math.PI * 2);
      ctx.ellipse(cx + 8, cy - 2, 14, 6, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.type === "berry") {
      // Berry: leafy bush with tiny purple buds.
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 18, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 8, cy - 2, 12, 6, -0.2, 0, Math.PI * 2);
      ctx.ellipse(cx + 8, cy - 2, 12, 6, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.colour;
      for (const [dx, dy] of [[-6, -6], [6, -6], [0, -10]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Sunflower: tall stem with a small bud disc at top.
      ctx.strokeStyle = leaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 12);
      ctx.lineTo(cx, cy - 14);
      ctx.stroke();
      ctx.fillStyle = def.colour;
      ctx.beginPath();
      ctx.arc(cx, cy - 18, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#7a4a12";
      ctx.beginPath();
      ctx.arc(cx, cy - 18, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stage 3: mature, fruit or vegetable visible.
  if (crop.type === "tomato") {
    ctx.fillStyle = "#3d9950";
    for (const [dx, dy] of [[-10, 2], [10, 2], [0, -6]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = def.colour;
    for (const [dx, dy] of [[-8, 0], [6, -4], [0, 8]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.type === "carrot") {
    ctx.fillStyle = def.colour;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 5, cy + 12);
      ctx.lineTo(cx + dx + 5, cy + 12);
      ctx.lineTo(cx + dx, cy - 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 2;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy - 2);
      ctx.lineTo(cx + dx, cy - 10);
      ctx.stroke();
    }
  } else if (crop.type === "pumpkin") {
    ctx.fillStyle = def.colour;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#a83c00";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 8, -Math.PI / 2, Math.PI / 2);
    ctx.arc(cx, cy + 2, 8, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
  } else if (crop.type === "berry") {
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.colour;
    for (const [dx, dy] of [[-10, -4], [0, -10], [10, -4], [-5, 6], [5, 6]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#d0bfff";
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.lineTo(cx, cy - 12);
    ctx.stroke();
    ctx.fillStyle = def.colour;
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * 10, cy - 20 + Math.sin(ang) * 10, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#7a4a12";
    ctx.beginPath();
    ctx.arc(cx, cy - 20, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWeedTuft(ctx, cx, cy, thick) {
  ctx.strokeStyle = PALETTE.red;
  ctx.lineWidth = thick ? 4 : 3;
  ctx.lineCap = "round";
  for (const ang of [-1.2, -0.6, 0, 0.6, 1.2]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 6);
    ctx.lineTo(cx + Math.sin(ang) * 13, cy + 6 - Math.cos(ang) * 13);
    ctx.stroke();
  }
  ctx.fillStyle = "#7f1d1d";
  ctx.beginPath();
  ctx.arc(cx, cy + 6, thick ? 4 : 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawPill(ctx, cx, baselineY, text, color) {
  ctx.font = "bold 11px " + FONT;
  const tw = ctx.measureText(text).width;
  const w = tw + 12;
  const h = 17;
  const x = cx - w / 2;
  const y = baselineY - 13;
  ctx.fillStyle = PALETTE.pill;
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, cx, baselineY);
}

function drawBed(ctx, world, index, isTarget) {
  const r = bedRect(index);
  const bed = world.beds[index];
  const yOff = isTarget ? -2 : 0;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 + yOff;
  if (isTarget) {
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(cx, r.y + r.h + 3, r.w / 2, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = bed.watered ? PALETTE.soilWet : PALETTE.soilDry;
  roundRect(ctx, r.x, r.y + yOff, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.soilEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  // Soil moisture dots, top left of the bed: filled droplets are the
  // moisture that carries into the next days, empty dots are dry soil.
  const moist = moistureOf(world.soil, index);
  for (let d = 0; d < 3; d++) {
    const dx = r.x + 11 + d * 9;
    const dy = r.y + 11 + yOff;
    if (d < moist) {
      drawDroplet(ctx, dx, dy, 3.5, PALETTE.water);
    } else {
      ctx.strokeStyle = "rgba(255,248,231,0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(dx, dy, 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (isTarget) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    roundRect(ctx, r.x, r.y + yOff, r.w, r.h, 10);
    ctx.stroke();
  }

  if (bed.crop) {
    const stage = stageOf(bed.crop);
    if (stage === 3) {
      // Soft radial gold glow, no hard edge.
      const g = ctx.createRadialGradient(cx, cy - 4, 4, cx, cy - 4, 44);
      g.addColorStop(0, "rgba(255,212,59,0.55)");
      g.addColorStop(1, "rgba(255,212,59,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy - 4, 44, 0, Math.PI * 2);
      ctx.fill();
      if (world.reducedMotion) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy - 4, 30, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#ffffff";
        for (let i = 0; i < 3; i++) {
          const ang = world.time * 2 + i * 2.09;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ang) * 30, cy - 4 + Math.sin(ang) * 18, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    drawCropStage(ctx, bed.crop, cx, cy, world.time);
    if (bed.golden && stage === 3) {
      drawStar(ctx, cx, cy - 38, 7, PALETTE.gold);
    }
    if (CROPS[bed.crop.type].season === seasonIndexOf(world)) {
      // Sun mark: drawn sun glyph in a dark chip at the bed corner.
      ctx.fillStyle = PALETTE.pill;
      ctx.beginPath();
      ctx.arc(r.x + r.w - 12, r.y + 12 + yOff, 9, 0, Math.PI * 2);
      ctx.fill();
      drawSunGlyph(ctx, r.x + r.w - 12, r.y + 12 + yOff, 6, PALETTE.gold);
    }
  }
  if (bed.pest) {
    drawWeedTuft(ctx, cx, cy - 2, true);
  } else if (bed.weed) {
    drawWeedTuft(ctx, cx, cy - 2, false);
  }

  const pillY = r.y + r.h - 6 + yOff;
  if (bed.pest) {
    drawPill(ctx, cx, pillY, "PESTS! Press Q", PALETTE.redLight);
  } else if (bed.weed) {
    drawPill(ctx, cx, pillY, "WEED! Press Q", PALETTE.redLight);
  } else if (bed.crop && stageOf(bed.crop) === 3) {
    drawPill(ctx, cx, pillY, "READY", PALETTE.gold);
  } else if (!bed.crop) {
    drawPill(ctx, cx, pillY, "empty bed", PALETTE.hudText);
  }
}

function drawGardener(ctx, world) {
  const g = world.gardener;
  const bob = world.reducedMotion ? 0 : Math.sin(world.time * 8) * 1.5;
  const gx = g.x;
  const gy = g.y + bob;
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.beginPath();
  ctx.ellipse(gx, g.y + 16, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.fillStyle = "#5c4a2f";
  ctx.fillRect(gx - 7, gy + 8, 5, 8);
  ctx.fillRect(gx + 2, gy + 8, 5, 8);
  // Green apron body.
  ctx.fillStyle = "#2f9e44";
  roundRect(ctx, gx - 9, gy - 6, 18, 20, 5);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = "#ffdbac";
  ctx.beginPath();
  ctx.arc(gx, gy - 14, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2c94c";
  ctx.beginPath();
  ctx.ellipse(gx, gy - 19, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(gx, gy - 20, 7, Math.PI, 0);
  ctx.fill();
  // Watering can in hand, tilting when watering.
  ctx.save();
  ctx.translate(gx + 12, gy - 2);
  if (world.watering > 0) ctx.rotate(-0.45);
  ctx.fillStyle = "#74c0fc";
  roundRect(ctx, 0, -5, 12, 9, 2);
  ctx.fill();
  ctx.strokeStyle = "#4a90d9";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(12, -2);
  ctx.lineTo(19, -6);
  ctx.stroke();
  ctx.restore();
  if (world.watering > 0) {
    // Droplets under the spout. Static when reduced motion is on.
    ctx.fillStyle = PALETTE.water;
    for (let k = 0; k < 3; k++) {
      const fall = world.reducedMotion ? 0 : (world.time * 140 + k * 40) % 24;
      ctx.beginPath();
      ctx.arc(gx + 30 + k * 2, gy + 6 + k * 7 + fall, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (world.harvesting > 0) {
    ctx.fillStyle = "#8a5a33";
    ctx.beginPath();
    ctx.arc(gx - 16, gy + 8, 6, Math.PI, 0);
    ctx.fill();
  }
}

function drawBee(ctx, world) {
  const bee = world.bee;
  if (!bee || bee.bed < 0 || !world.beds[bee.bed] || !world.beds[bee.bed].crop) return;
  const r = bedRect(bee.bed);
  const wob = world.reducedMotion ? 0 : Math.sin(world.time * 3) * 4;
  const bx = r.x + r.w / 2 + 34 + wob;
  const by = r.y + 14 + (world.reducedMotion ? 0 : Math.cos(world.time * 2.4) * 3);
  // Wings.
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.ellipse(bx - 3, by - 5, 5, 3, -0.5, 0, Math.PI * 2);
  ctx.ellipse(bx + 3, by - 5, 5, 3, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Striped body.
  ctx.fillStyle = "#ffd43b";
  ctx.beginPath();
  ctx.ellipse(bx, by, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3d2b1f";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(bx - 2, by - 4);
  ctx.lineTo(bx - 2, by + 4);
  ctx.moveTo(bx + 2, by - 4);
  ctx.lineTo(bx + 2, by + 4);
  ctx.stroke();
}

function drawCloud(ctx, x, y) {
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.ellipse(x, y, 16, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 14, y + 2, 12, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 14, y + 2, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawAmbient(ctx, world, season) {
  if (world.reducedMotion) return;
  const t = world.time;
  if (season === 0) {
    // Spring petals drifting across the garden.
    ctx.fillStyle = "rgba(247,168,196,0.85)";
    for (let i = 0; i < 5; i++) {
      const x = 220 + ((i * 173 + t * 14) % 860);
      const y = 120 + i * 44 + Math.sin(t * 0.6 + i) * 5;
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 3.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (season === 2) {
    // Autumn leaves falling slowly.
    ctx.fillStyle = "rgba(232,89,12,0.8)";
    for (let i = 0; i < 4; i++) {
      const x = 280 + i * 210 + Math.sin(t * 0.7 + i * 2) * 12;
      const y = 100 + ((i * 97 + t * 16) % 260);
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 4, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (season === 3) {
    // Winter snowflakes drifting down.
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (let i = 0; i < 12; i++) {
      const x = 220 + ((i * 211) % 840);
      const y = 92 + ((i * 53 + t * 22) % 280);
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRain(ctx, world) {
  if (!world.rainy || world.reducedMotion) return;
  ctx.strokeStyle = PALETTE.rainDrop;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 40; i++) {
    const x = 100 + ((i * 137) % 1080);
    const y = 90 + ((i * 89 + world.time * 260) % 280);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3, y + 12);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, cx, cy, text, color) {
  ctx.font = "13px " + FONT;
  const tw = ctx.measureText(text).width;
  const w = tw + 24;
  ctx.fillStyle = PALETTE.pill;
  roundRect(ctx, cx - w / 2, cy - 12, w, 24, 8);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, cx, cy + 5);
}

function drawPopups(ctx, world) {
  for (const p of world.popups) {
    const progress = 1 - p.life / p.maxLife;
    const y = p.y - progress * p.rise;
    const alpha = p.life < 0.3 ? Math.max(0, p.life / 0.3) : 1;
    ctx.globalAlpha = alpha;
    ctx.font = "bold " + p.size + "px " + FONT;
    if (p.pill) {
      const tw = ctx.measureText(p.text).width;
      ctx.fillStyle = PALETTE.pill;
      roundRect(ctx, p.x - tw / 2 - 6, y - p.size - 2, tw + 12, p.size + 8, 6);
      ctx.fill();
    }
    ctx.fillStyle = p.color;
    ctx.textAlign = "center";
    ctx.fillText(p.text, p.x, y);
    ctx.globalAlpha = 1;
  }
}

function drawHUD(ctx, world, screen) {
  const season = seasonIndexOf(world);
  const dayNum = dayNumberOf(world);
  // Title, coins, mute.
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = "bold 22px " + FONT;
  ctx.textAlign = "left";
  ctx.fillText("Sunny Plot", 16, 31);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(172, 24, 9, 0, Math.PI * 2);
  ctx.fill();
  drawStar(ctx, 172, 24, 5, PALETTE.goldDark);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = "bold 16px " + FONT;
  ctx.fillText(String(world.coins), 188, 31);
  if (world.muted) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = "bold 11px " + FONT;
    ctx.fillText("MUTED", 250, 31);
  }
  // Season and day line, bottom left of the band.
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = "12px " + FONT;
  ctx.fillText(SEASONS[season].name + " · Day " + dayNum + " of " + 28, 16, 46);

  // Calendar: 28 numbered cells, season dividers after cells 7, 14, 21.
  const cellW = 18;
  const cellGap = 2;
  const cellH = 20;
  const cellY = 8;
  const x0 = 640 - (28 * (cellW + cellGap) - cellGap) / 2;
  for (let i = 0; i < 28; i++) {
    const cx = x0 + i * (cellW + cellGap);
    const inSeason = Math.floor(i / 7) === season;
    if (i === world.dayIndex) {
      ctx.fillStyle = PALETTE.gold;
    } else if (inSeason) {
      ctx.fillStyle = "rgba(255,255,255,0.12)";
    } else {
      ctx.fillStyle = "rgba(0,0,0,0.25)";
    }
    roundRect(ctx, cx, cellY, cellW, cellH, 3);
    ctx.fill();
    if (i === world.dayIndex) ctx.fillStyle = PALETTE.ink;
    else if (i < world.dayIndex) ctx.fillStyle = "rgba(255,248,231,0.6)";
    else if (inSeason) ctx.fillStyle = "rgba(255,248,231,0.85)";
    else ctx.fillStyle = "rgba(255,248,231,0.35)";
    ctx.font = "7px " + FONT;
    ctx.textAlign = "center";
    ctx.fillText(String(i + 1), cx + cellW / 2, cellY + 14);
  }
  ctx.fillStyle = "rgba(255,212,59,0.6)";
  for (const after of [7, 14, 21]) {
    const dx = x0 + after * (cellW + cellGap) - 1;
    ctx.fillRect(dx, cellY, 1, cellH);
  }

  // Day countdown, centred under the calendar.
  if (screen === "play" || screen === "paused") {
    const remain = Math.max(0, Math.ceil(DAY_LENGTH - world.dayTime));
    ctx.textAlign = "center";
    if (remain <= 10) {
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(world.time * 6);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = "bold 13px " + FONT;
      ctx.fillText("Day ends soon!", 640, 48);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = "13px " + FONT;
      ctx.fillText("Day ends in " + remain + "s", 640, 48);
    }
  }

  // Top-right column: harvest label + bar, Green Thumb bar + label.
  const shown = harvestDisplayCount(world);
  ctx.textAlign = "right";
  if (world.harvestedTotal >= GOAL_HARVESTS) {
    ctx.font = "bold 12px " + FONT;
    ctx.fillStyle = PALETTE.gold;
    const gw = ctx.measureText("GOAL MET").width;
    ctx.fillText("GOAL MET", 1264, 20);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = "bold 13px " + FONT;
    ctx.fillText("Harvest " + shown + "/12", 1264 - gw - 8, 20);
  } else {
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = "bold 13px " + FONT;
    ctx.fillText("Harvest " + shown + "/12", 1264, 20);
  }
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(1096, 28, 168, 8);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(1096, 28, 168 * Math.min(1, shown / GOAL_HARVESTS), 8);
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(1096, 40, 168, 4);
  if (world.thumbActive) {
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(1096, 40, 168, 4);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = "bold 11px " + FONT;
    ctx.fillText("GREEN THUMB x2", 1264, 48);
  } else {
    ctx.fillStyle = PALETTE.green;
    ctx.fillRect(1096, 40, 168 * (world.greenThumb / 40), 4);
    ctx.fillStyle = "rgba(255,248,231,0.55)";
    ctx.font = "10px " + FONT;
    ctx.fillText("Green Thumb", 1264, 48);
  }
}

function drawInventory(ctx, world) {
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(0, 392, FIELD_W, 88);
  ctx.fillStyle = "#d9c9a3";
  ctx.fillRect(0, 392, FIELD_W, 1);
  // Hint line and buy-more hint at the top of the band.
  ctx.fillStyle = PALETTE.hint;
  ctx.font = "11px " + FONT;
  ctx.textAlign = "left";
  ctx.fillText("click a packet to buy more", 16, 410);
  ctx.textAlign = "center";
  ctx.fillText("Arrows move   Space plant   W water   E harvest   Q weed   B buy   1-5 select   P pause   M mute", 640, 410);
  if (world.bestScore > 0) {
    ctx.textAlign = "right";
    ctx.fillText("Best: " + world.bestScore + " pts", 1264, 410);
  }
  // Seed packets.
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const key = CROP_ORDER[i];
    const def = CROPS[key];
    const x = PACKET_X0 + i * (PACKET_W + PACKET_GAP);
    const y = PACKET_Y;
    const selected = world.selected === key;
    ctx.fillStyle = "#fffdf5";
    roundRect(ctx, x, y, PACKET_W, PACKET_H, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : "#d9c9a3";
    ctx.lineWidth = selected ? 3 : 1;
    roundRect(ctx, x, y, PACKET_W, PACKET_H, 8);
    ctx.stroke();
    drawCropIcon(ctx, key, x + 14, y + 18, 7);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "bold 12px " + FONT;
    ctx.textAlign = "left";
    ctx.fillText(def.name, x + 28, y + 22);
    ctx.fillStyle = PALETTE.hint;
    ctx.font = "10px " + FONT;
    ctx.textAlign = "right";
    ctx.fillText("[" + (i + 1) + "]", x + PACKET_W - 8, y + 16);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "10px " + FONT;
    ctx.textAlign = "left";
    ctx.fillText("x" + world.seeds[key] + " · " + def.price + "c · " + def.sell + "c · " + def.days + "d", x + 8, y + 40);
    ctx.fillStyle = PALETTE.hint;
    ctx.font = "10px " + FONT;
    ctx.fillText(SEASONS[def.season].name, x + 10, y + 52);
  }
  // Harvest basket.
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 12px " + FONT;
  ctx.textAlign = "left";
  ctx.fillText("Basket", BASKET_X, 432);
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const key = CROP_ORDER[i];
    const bx = BASKET_X + i * 48;
    drawCropIcon(ctx, key, bx + 8, 452, 6);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "12px " + FONT;
    ctx.fillText("x" + world.harvested[key], bx + 18, 456);
  }
  // Water meter with a droplet glyph.
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 12px " + FONT;
  ctx.fillText("Water", WATER_X, 432);
  ctx.textAlign = "right";
  ctx.fillText(String(Math.floor(world.water)), WATER_BAR_X + WATER_BAR_W, 432);
  drawDroplet(ctx, WATER_X + 6, 448, 6, PALETTE.water);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(WATER_BAR_X, 440, WATER_BAR_W, 14);
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(WATER_BAR_X, 440, WATER_BAR_W * (world.water / 100), 14);
  // Buy button.
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, BUY_X, BUY_Y, BUY_W, BUY_H, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 15px " + FONT;
  ctx.textAlign = "center";
  ctx.fillText("BUY", BUY_X + BUY_W / 2, BUY_Y + 26);
  ctx.font = "10px " + FONT;
  ctx.fillText("[B]", BUY_X + BUY_W / 2, BUY_Y + 44);
}

function panelShadow(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.restore();
}

function drawTitlePanel(ctx) {
  // Top banner, so the garden and gardener stay visible behind it.
  panelShadow(ctx, 330, 56, 620, 154);
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = "center";
  ctx.font = "bold 36px " + FONT;
  ctx.fillText("Sunny Plot", 640, 102);
  ctx.font = "15px " + FONT;
  ctx.fillText("A cozy gardening game", 640, 128);
  ctx.font = "13px " + FONT;
  ctx.fillText("Plant seeds, water them, harvest 12 crops in 28 days.", 640, 152);
  ctx.fillText("Sun mark: in season, grows an extra stage. Berries grow in Winter only.", 640, 172);
  ctx.fillText("Arrows or click to move. Space plant, W water, E harvest, Q weed.", 640, 192);
  // Start pill floating over the garden, below the banner.
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, 510, 339, 260, 34, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 16px " + FONT;
  ctx.fillText("Press Space to start", 640, 361);
}

function drawPausePanel(ctx) {
  panelShadow(ctx, 300, 150, 680, 140);
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = "center";
  ctx.font = "bold 32px " + FONT;
  ctx.fillText("Paused", 640, 200);
  ctx.fillStyle = PALETTE.hint;
  ctx.font = "16px " + FONT;
  ctx.fillText("Arrows / Click move, Space plant, W water, E harvest, Q weed, P resume, M mute", 640, 240);
}

function drawOverPanel(ctx, world) {
  panelShadow(ctx, 330, 90, 620, 250);
  const score = world.coins + world.harvestedTotal * 10;
  ctx.textAlign = "center";
  if (world.won) {
    // Confetti: 40 gold and green pieces falling from the top of the panel.
    for (let i = 0; i < 40; i++) {
      const progress = ((world.time % 2) / 2 + i * 0.025) % 1;
      const x = 350 + ((i * 97) % 580);
      const y = 90 + progress * 230;
      ctx.fillStyle = i % 2 === 0 ? PALETTE.gold : PALETTE.green;
      ctx.fillRect(x, y, 5, 3);
    }
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 32px " + FONT;
  ctx.fillText(world.won ? "You win!" : "Season over", 640, 140);
  let y = 178;
  if (world.newBest) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = "bold 28px " + FONT;
    ctx.fillText("NEW BEST!", 640, y);
    y += 34;
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "20px " + FONT;
  ctx.fillText("Score: " + score + " pts", 640, y);
  y += 28;
  ctx.font = "14px " + FONT;
  ctx.fillText("Score = coins + harvests x 10.", 640, y);
  y += 24;
  ctx.fillStyle = PALETTE.hint;
  ctx.fillText("Best: " + world.bestScore + " pts", 640, y);
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, 490, 286, 300, 34, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 16px " + FONT;
  ctx.fillText("Press Space to play again", 640, 308);
}

export function renderGame(ctx, world, screen) {
  const season = seasonIndexOf(world);
  const seasonDef = SEASONS[season];

  // Top HUD band.
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, FIELD_W, 52);

  // Sky strip y 52..84. Rainy days mix the sky toward gray-blue.
  ctx.fillStyle = world.rainy ? hexMix(seasonDef.sky, PALETTE.rain, 0.5) : seasonDef.sky;
  ctx.fillRect(0, 52, FIELD_W, 32);
  // Sun with a harsh glare in Summer.
  if (season === 1) {
    const g = ctx.createRadialGradient(1188, 66, 6, 1188, 66, 60);
    g.addColorStop(0, "rgba(255,220,100,0.25)");
    g.addColorStop(1, "rgba(255,220,100,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(1188, 66, 60, 0, Math.PI * 2);
    ctx.fill();
  }
  drawSunGlyph(ctx, 1188, 66, 14, "#e9a800");
  // Clouds only in y 58..72, fully above the fence rail.
  drawCloud(ctx, 250, 65);
  drawCloud(ctx, 580, 63);
  // Fence: rail y 80..84, posts y 78..84.
  ctx.fillStyle = PALETTE.fence;
  ctx.fillRect(0, 80, FIELD_W, 4);
  for (let x = 60; x < FIELD_W; x += 110) {
    ctx.fillRect(x, 78, 6, 6);
  }

  // Grass.
  ctx.fillStyle = seasonDef.grass;
  ctx.fillRect(0, 84, FIELD_W, 308);
  // Small flowers at the edges.
  const flowerCols = ["#f7a8c4", "#ffd43b", "#ffffff"];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = flowerCols[i];
    ctx.beginPath();
    ctx.arc(50 + i * 26, 378, 3, 0, Math.PI * 2);
    ctx.arc(1204 + i * 26, 378, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Beds and gardener.
  const target = screen === "play" ? bedNearGardener(world) : -1;
  for (let i = 0; i < BED_COUNT; i++) {
    drawBed(ctx, world, i, i === target);
  }
  drawGardener(ctx, world);
  drawBee(ctx, world);
  // Ambient particles drift across the garden, over the beds, so they read.
  drawAmbient(ctx, world, season);
  drawRain(ctx, world);

  // Warm tint while Green Thumb is active.
  if (world.thumbActive) {
    ctx.fillStyle = "rgba(255,212,59,0.06)";
    ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  }

  // Banners.
  if (world.daySummaryTime > 0 && world.daySummary) {
    drawBanner(ctx, 640, 70, world.daySummary, PALETTE.hudText);
  }
  if (world.seasonBannerTime > 0 && world.seasonBanner) {
    drawBanner(ctx, 640, 94, world.seasonBanner, PALETTE.gold);
  }

  drawPopups(ctx, world);
  drawHUD(ctx, world, screen);
  drawInventory(ctx, world);

  if (screen === "title") drawTitlePanel(ctx);
  else if (screen === "paused") drawPausePanel(ctx);
  else if (screen === "over") drawOverPanel(ctx, world);
}
