// Missions for NUSA RUN: one job, rings, landings, objectives and scoring.
// A sortie is a list of steps; each step is a ring to fly through or a runway
// to land on. Completing a step pays points and advances the objective line.

import { SCORE } from './config.js';

/** A fresh mission state for the given mission definition. */
export function newMission(mission) {
  const steps = [];
  let ringNo = 0;
  for (const ring of mission.rings) {
    ringNo++;
    steps.push({ kind: 'ring', ring, no: ringNo, done: false });
  }
  for (const runwayId of mission.landings) {
    steps.push({ kind: 'land', runwayId, done: false });
  }
  // Rings and landings interleave by design of each mission's lists; keep the
  // author's order: rings first, then landings (each mission lists them so).
  return { def: mission, steps, stepIndex: 0, score: 0, ringsHit: 0, landingsMade: 0, complete: false };
}

/** The step the pilot is working on now, or null when the sortie is done. */
export function currentStep(m) {
  return m.steps[m.stepIndex] ?? null;
}

/** Human-readable objective line for the HUD. */
export function objectiveLine(m) {
  const step = currentStep(m);
  if (!step) return `${m.def.name} — SORTIE COMPLETE`;
  if (step.kind === 'ring') return `${m.def.name} — Ring ${step.no}/${m.def.rings.length} ahead`;
  const names = { home: 'Tanjung Biru', karang: 'Pulau Karang', api: 'Pulau Api' };
  return `${m.def.name} — Land at ${names[step.runwayId] ?? step.runwayId}`;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/**
 * Check the plane against the current step. Returns an event for the game to
 * announce: 'ring' | 'landed-perfect' | 'landed-good' | 'landed-rough' | null.
 * `landingQuality` is 'perfect' | 'good' | 'rough' from the touchdown.
 */
export function checkMissionStep(m, plane, landingQuality) {
  const step = currentStep(m);
  if (!step) return null;
  if (step.kind === 'ring') {
    if (dist(plane.x, plane.y, step.ring.x, step.ring.y) < step.ring.r) {
      step.done = true;
      m.stepIndex++;
      m.ringsHit++;
      m.score += SCORE.ring;
      if (m.stepIndex >= m.steps.length) m.complete = true;
      return 'ring';
    }
    return null;
  }
  // Landing steps are completed by the aircraft module's 'landed' event.
  if (step.kind === 'land' && landingQuality) {
    step.done = true;
    m.stepIndex++;
    m.landingsMade++;
    const gained =
      landingQuality === 'perfect'
        ? SCORE.landingPerfect
        : landingQuality === 'good'
          ? SCORE.landingGood
          : SCORE.landingRough;
    m.score += gained;
    if (m.stepIndex >= m.steps.length) {
      m.complete = true;
      m.score += SCORE.missionComplete;
    }
    return `landed-${landingQuality}`;
  }
  return null;
}

/** The next ring to fly through, or null when the current step is a landing. */
export function nextRing(m) {
  const step = currentStep(m);
  return step && step.kind === 'ring' ? step.ring : null;
}

/** The runway id the pilot must land on now, or null. */
export function nextLandingRunway(m) {
  const step = currentStep(m);
  return step && step.kind === 'land' ? step.runwayId : null;
}

/** Draw the mission's rings: the next one glows gold, later ones are dim. */
export function drawRings(ctx, mission, toScreenX, toScreenY, time) {
  mission.steps.forEach((step, i) => {
    if (step.kind !== 'ring') return;
    const { x, y, r } = step.ring;
    const sx = toScreenX(x);
    const sy = toScreenY(y);
    if (sx < -160 || sx > 1440) return;
    const isNext = i === mission.stepIndex;
    const done = step.done;
    ctx.save();
    ctx.globalAlpha = done ? 0.25 : isNext ? 1 : 0.45;
    const pulse = isNext ? 1 + Math.sin(time * 4) * 0.06 : 1;
    ctx.strokeStyle = isNext ? '#ffe98a' : '#ffd94d';
    ctx.lineWidth = isNext ? 7 : 4;
    ctx.shadowColor = '#ffd94d';
    ctx.shadowBlur = isNext ? 22 : 6;
    ctx.beginPath();
    ctx.arc(sx, sy, r * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = isNext ? '#fff6c8' : '#ffe98a';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(done ? '✓' : String(step.no), sx, sy + 6);
    ctx.restore();
  });
}
