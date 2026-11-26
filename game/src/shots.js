// Staged screenshot states for NUSA RUN: one job, repeatable scenes for ?shot=.
// The game reads ?shot=title|fly|landing|complete from the page URL and jumps
// straight to that scene with the physics frozen, so a screenshot always shows
// the same composition. Live play never uses a shot.

import { MISSIONS } from './config.js';
import { newMission } from './missions.js';
import { newAircraft } from './aircraft.js';

/** The shot named in the URL (?shot=...), or null for normal play. */
export function shotFromUrl() {
  try {
    const shot = new URLSearchParams(window.location.search).get('shot');
    return ['title', 'fly', 'landing', 'complete'].includes(shot) ? shot : null;
  } catch {
    return null;
  }
}

/**
 * Build a frozen game state for the named shot. Returns {game, frozen}.
 * The plane never moves in a shot; clouds and the prop still animate a little.
 */
export function applyShot(shot) {
  const mission = newMission(MISSIONS[0]);
  const plane = newAircraft();
  const base = {
    mission,
    plane,
    cam: { x: plane.x, y: 220, shake: 0 },
    score: 0,
    wind: 12,
    objective: '',
    time: 0,
    state: 'play',
    banner: null,
    bannerUntil: 0,
    elapsed: 0,
  };
  if (shot === 'title') {
    base.state = 'title';
    base.selectedMission = 0;
    return { game: base, frozen: true };
  }
  if (shot === 'fly') {
    // Mid-course: threading ring 3 over the sea between the islands.
    plane.x = 5450;
    plane.y = 520;
    plane.speed = 345;
    plane.pitch = 0.1;
    plane.throttle = 0.72;
    plane.fuel = 78;
    plane.onGround = false;
    mission.steps[0].done = true;
    mission.steps[1].done = true;
    mission.stepIndex = 2;
    mission.ringsHit = 2;
    mission.score = 500;
    base.score = 500;
    base.cam = { x: 5600, y: 560, shake: 0 };
    base.wind = 12;
    return { game: base, frozen: true };
  }
  if (shot === 'landing') {
    // Final approach to Tanjung Biru, gear down, flaps out, slow and low.
    plane.x = 620;
    plane.y = 240;
    plane.speed = 195;
    plane.pitch = -0.06;
    plane.throttle = 0.34;
    plane.fuel = 61;
    plane.flaps = true;
    plane.onGround = false;
    mission.steps[0].done = true;
    mission.steps[1].done = true;
    mission.steps[2].done = true;
    mission.steps[3].done = true;
    mission.steps[4].done = true;
    mission.steps[5].done = true;
    mission.stepIndex = 6;
    mission.score = 1500;
    base.score = 1500;
    base.cam = { x: 800, y: 200, shake: 0 };
    base.wind = 12;
    return { game: base, frozen: true };
  }
  // complete: the sortie-complete screen over the home runway.
  plane.x = 1300;
  plane.y = 62;
  plane.speed = 0;
  plane.throttle = 0;
  plane.fuel = 44;
  plane.onGround = true;
  mission.steps.forEach((s) => {
    s.done = true;
  });
  mission.stepIndex = mission.steps.length;
  mission.complete = true;
  mission.score = 2850;
  base.score = 2850;
  base.state = 'complete';
  base.cam = { x: 1350, y: 180, shake: 0 };
  base.wind = 12;
  return { game: base, frozen: true };
}
