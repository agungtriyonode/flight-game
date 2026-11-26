// Renderer for NUSA RUN: one job, turning world state into a frame.
// Camera follows the plane; the draw order is sky, sea, terrain, rings,
// plane, particles, then HUD and instruments on top.

import { VIEW } from './config.js';
import { drawSky, drawSea, drawTerrain } from './terrain.js';
import { drawAircraft } from './aircraft.js';
import { drawRings } from './missions.js';
import { drawTopHud, drawInstrumentPanel } from './hud.js';

/** A camera that chases the plane smoothly and never leaves the world. */
export function newCamera() {
  return { x: 1200, y: 200, shake: 0 };
}

export function updateCamera(cam, plane, dt) {
  const tx = Math.max(VIEW.width / 2 - 60, Math.min(14400 - VIEW.width / 2 + 60, plane.x + 140));
  const ty = Math.max(120, Math.min(900, plane.y + 60));
  const k = 1 - Math.exp(-3.2 * dt);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - dt * 26);
}

/** World x -> screen x for this camera. */
export function makeProjectors(cam) {
  const shakeX = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake : 0;
  const shakeY = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake : 0;
  return {
    toScreenX: (wx) => wx - cam.x + VIEW.width / 2 + shakeX,
    // Screen y: the plane sits a little below centre so the sky ahead is visible.
    toScreenY: (wy) => VIEW.height * 0.58 - (wy - cam.y) + shakeY,
  };
}

/** One full frame: world first, then the plane, then HUD and panel. */
export function renderFrame(ctx, game, time) {
  const { plane, mission, cam, score, wind } = game;
  const { toScreenX, toScreenY } = makeProjectors(cam);
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, VIEW.width, VIEW.height, cam.x, time);
  drawSea(ctx, VIEW.width, VIEW.height, toScreenY, time);
  drawTerrain(ctx, VIEW.width, VIEW.height, cam.x, toScreenX, toScreenY, time);
  drawRings(ctx, mission, toScreenX, toScreenY, time);
  const px = toScreenX(plane.x);
  const py = toScreenY(plane.y);
  // Soft shadow on the ground when the plane is low.
  const groundY = toScreenY(0);
  if (py < groundY && py > groundY - 320) {
    const alpha = 0.28 * (1 - (groundY - py) / 320);
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.beginPath();
    ctx.ellipse(px, Math.min(groundY, VIEW.height - 122), 46, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawAircraft(ctx, px, py, plane.onGround ? 0 : plane.pitch, plane, time);
  // Crash smoke puffs.
  for (const puff of plane.smoke) {
    ctx.fillStyle = `rgba(60,60,60,${puff.life})`;
    ctx.beginPath();
    ctx.arc(toScreenX(puff.x), toScreenY(puff.y), puff.r, 0, Math.PI * 2);
    ctx.fill();
  }
  drawTopHud(ctx, VIEW.width, plane, score, game.objective, wind);
  drawInstrumentPanel(ctx, VIEW.width, VIEW.height, plane, time);
}
