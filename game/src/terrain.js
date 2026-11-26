// Terrain for NUSA RUN: one job, the islands, sea, sky and runway the plane flies over.
// The heightfield is a pure function of x (island bumps + seeded noise, runways
// carved flat), so physics, rendering and screenshots all agree on the ground.

import { WORLD, ISLANDS, RUNWAYS, PALETTE } from './config.js';
import { makeNoise, mulberry32, spread } from './random.js';

const noise = makeNoise(20261126);
const cloudRand = mulberry32(7711);

// Clouds drift slowly; their layout is fixed by seed so screenshots are stable.
export const CLOUDS = spread(cloudRand, 26, 0, WORLD.width).map((x, i) => ({
  x,
  y: 620 + ((i * 137) % 420),
  scale: 0.7 + ((i * 53) % 100) / 100,
  speed: 6 + ((i * 29) % 14),
}));

/** The ground height (above sea level) at world x. 0 means open sea. */
export function terrainHeightAt(x) {
  // Runways are carved flat first.
  for (const r of RUNWAYS) {
    if (x >= r.x0 && x <= r.x1) return r.y;
  }
  let h = 0;
  for (const isle of ISLANDS) {
    const d = (x - isle.cx) / isle.width;
    if (Math.abs(d) > 1.4) continue;
    const bump = Math.exp(-d * d * 2.2) * isle.height;
    h += bump * (0.75 + 0.45 * noise(x * 0.0016 + isle.cx));
  }
  // Gentle rolling between islands, never above the beach line offshore.
  h += (noise(x * 0.0009) - 0.5) * 26;
  return Math.max(0, h);
}

/** The runway under world x, or null when the ground there is not a runway. */
export function runwayAt(x) {
  for (const r of RUNWAYS) {
    if (x >= r.x0 && x <= r.x1) return r;
  }
  return null;
}

/** Is world x open sea (ground at sea level)? */
export function isSeaAt(x) {
  return terrainHeightAt(x) <= 0.5;
}

function drawCloud(ctx, c, camX, parallax) {
  const sx = c.x - camX * parallax;
  const wrapped = ((sx % (WORLD.width + 600)) + WORLD.width + 600) % (WORLD.width + 600) - 300;
  const sy = c.y * 0.32;
  ctx.fillStyle = PALETTE.cloudShade;
  ctx.beginPath();
  ctx.ellipse(wrapped, sy + 10, 92 * c.scale, 26 * c.scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.cloud;
  ctx.beginPath();
  ctx.ellipse(wrapped, sy, 88 * c.scale, 30 * c.scale, 0, 0, Math.PI * 2);
  ctx.ellipse(wrapped - 52 * c.scale, sy + 8, 46 * c.scale, 20 * c.scale, 0, 0, Math.PI * 2);
  ctx.ellipse(wrapped + 54 * c.scale, sy + 8, 48 * c.scale, 20 * c.scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Draw the sky, sun and drifting clouds behind everything else. */
export function drawSky(ctx, w, h, camX, time) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Low sun, late-afternoon light over the islands.
  const sunX = w * 0.82;
  const sunY = h * 0.2;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, PALETTE.sunGlow);
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  for (const c of CLOUDS) {
    const drift = (time * c.speed) % 200;
    drawCloud(ctx, { ...c, x: c.x + drift }, camX, 0.25);
  }
}

/** Draw the sea with animated wave lines. */
export function drawSea(ctx, w, h, toScreenY, time) {
  const seaY = toScreenY(0);
  if (seaY >= h) return;
  const g = ctx.createLinearGradient(0, seaY, 0, h);
  g.addColorStop(0, PALETTE.seaShallow);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, Math.max(0, seaY), w, h - Math.max(0, seaY));
  ctx.strokeStyle = PALETTE.seaFoam;
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 3; row++) {
    const y = seaY + 26 + row * 34;
    if (y > h) continue;
    ctx.globalAlpha = 0.5 - row * 0.12;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const wave = Math.sin((x + time * 40 + row * 90) * 0.02) * 3;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Draw the island terrain, beaches, volcano smoke and runway strips. */
export function drawTerrain(ctx, w, h, camX, toScreenX, toScreenY, time) {
  const step = 14;
  const x0 = Math.max(0, camX - w / 2 - 40);
  const x1 = Math.min(WORLD.width, camX + w / 2 + 40);
  ctx.beginPath();
  ctx.moveTo(toScreenX(x0), h + 4);
  for (let x = x0; x <= x1; x += step) {
    ctx.lineTo(toScreenX(x), toScreenY(terrainHeightAt(x)));
  }
  ctx.lineTo(toScreenX(x1), h + 4);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, toScreenY(320), 0, h);
  g.addColorStop(0, PALETTE.grass);
  g.addColorStop(0.55, PALETTE.grassDark);
  g.addColorStop(1, PALETTE.rock);
  ctx.fillStyle = g;
  ctx.fill();
  // Sand fringe where the land meets the sea.
  ctx.strokeStyle = PALETTE.sand;
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = x0; x <= x1; x += step) {
    const y = terrainHeightAt(x);
    if (y > 2 && y < 26) {
      const sx = toScreenX(x);
      const sy = toScreenY(y);
      if (x === x0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
  }
  ctx.stroke();
  // Volcano smoke column over Pulau Api.
  const vx = toScreenX(13050);
  const vy = toScreenY(640);
  if (vx > -80 && vx < w + 80) {
    for (let i = 0; i < 5; i++) {
      const age = ((time * 0.35 + i * 0.2) % 1);
      const px = vx + Math.sin(age * 9) * 14 + age * 46;
      const py = vy - age * 190;
      ctx.fillStyle = `rgba(230,230,230,${0.5 * (1 - age)})`;
      ctx.beginPath();
      ctx.arc(px, py, 12 + age * 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.lava;
    ctx.beginPath();
    ctx.moveTo(vx - 16, vy + 4);
    ctx.lineTo(vx, vy - 22);
    ctx.lineTo(vx + 16, vy + 4);
    ctx.closePath();
    ctx.fill();
  }
  // Runways: dark strip, centre line, edge lights, windsock.
  for (const r of RUNWAYS) {
    const rx0 = toScreenX(r.x0);
    const rx1 = toScreenX(r.x1);
    if (rx1 < -20 || rx0 > w + 20) continue;
    const ry = toScreenY(r.y);
    ctx.fillStyle = '#33383d';
    ctx.fillRect(rx0, ry - 10, rx1 - rx0, 10);
    ctx.fillStyle = '#f5f5f5';
    for (let x = r.x0 + 60; x < r.x1 - 40; x += 120) {
      ctx.fillRect(toScreenX(x), ry - 6, 54, 3);
    }
    ctx.fillStyle = '#ffd94d';
    for (let x = r.x0 + 30; x <= r.x1; x += 110) {
      ctx.beginPath();
      ctx.arc(toScreenX(x), ry - 13, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8e8e8';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${r.name} · RWY ${r.heading}`, (rx0 + rx1) / 2, ry - 24);
  }
}
