// NUSA RUN — Island Courier: bootstrap, game loop and screen flow.
// States: title (pick a sortie) -> play -> paused / complete / crashed.
// One loop owns time, wind, banners and the transitions between those states.

import { VIEW, WORLD, MISSIONS, RUNWAYS } from './config.js';
import { newAircraft, stepAircraft } from './aircraft.js';
import { newMission, currentStep, objectiveLine, checkMissionStep, nextLandingRunway } from './missions.js';
import { newCamera, updateCamera, renderFrame } from './render.js';
import { newInput, attachInput, flightControls, wasPressed, endFrameInput, buttonHit, buttonHover } from './input.js';
import { newSoundEngine, startSound, updateSound, playRingChime, playTouchdown, playCrash, playMissionComplete, setMuted } from './audio.js';
import { runwayAt } from './terrain.js';
import { shotFromUrl, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const input = newInput();
attachInput(input, canvas);
const sound = newSoundEngine();

let game = null;
let frozen = false;
let completeTimer = 0;

function startSortie(missionIndex) {
  const mission = newMission(MISSIONS[missionIndex]);
  game = {
    mission,
    plane: newAircraft(),
    cam: newCamera(),
    score: 0,
    wind: mission.def.wind,
    objective: objectiveLine(mission),
    time: 0,
    state: 'play',
    banner: `SORTIE: ${mission.def.name} — ${mission.def.brief}`,
    bannerUntil: 4,
    elapsed: 0,
    selectedMission: missionIndex,
  };
  game.plane.fuel = mission.def.fuelStart;
  completeTimer = 0;
}

function showBanner(text, seconds) {
  game.banner = text;
  game.bannerUntil = seconds || 3;
}

function currentWind(mission, t) {
  const base = mission.def.wind;
  const swell = 0.75 + 0.25 * Math.sin(t * 0.31);
  const gust = mission.def.id === 'storm-courier' ? 26 * Math.sin(t * 1.3) * Math.sin(t * 0.7) : 0;
  return base * swell + gust;
}

function handleAircraftEvent(ev, plane) {
  if (!ev) return;
  if (ev === 'takeoff') {
    showBanner('Airborne — gear up, flaps when slow, mind the fuel.', 3);
    return;
  }
  if (ev === 'bounced') {
    game.cam.shake = 10;
    showBanner('Hard bounce — airframe damaged. Land gently on a runway.', 3);
    return;
  }
  if (ev === 'crashed') {
    game.state = 'crashed';
    game.cam.shake = 22;
    playCrash(sound);
    for (let i = 0; i < 9; i++) {
      plane.smoke.push({ x: plane.x + (Math.random() - 0.5) * 90, y: plane.y + 10 + Math.random() * 30, r: 10 + Math.random() * 14, life: 0.85 });
    }
    return;
  }
  if (ev === 'landed' || ev === 'landed-rough') {
    playTouchdown(sound);
    game.cam.shake = 4;
    const runway = runwayAt(plane.x);
    const quality = ev === 'landed' ? (plane.speed < 300 ? 'perfect' : 'good') : 'rough';
    const wanted = nextLandingRunway(game.mission);
    if (wanted && runway && runway.id === wanted) {
      const done = checkMissionStep(game.mission, plane, quality);
      if (done) {
        const label = quality === 'perfect' ? 'PERFECT LANDING' : quality === 'good' ? 'Good landing' : 'Rough landing';
        showBanner(`${label} at ${runway.name} — refuelled, airframe patched.`, 3.5);
        afterMissionStep();
      }
    } else if (runway) {
      const need = wanted ? ` — mission needs ${wanted === 'home' ? 'Tanjung Biru' : wanted === 'karang' ? 'Pulau Karang' : 'Pulau Api'}` : '';
      showBanner(`Down safe at ${runway.name} — fuel topped up${need}.`, 3.5);
    }
  }
}

function afterMissionStep() {
  game.objective = objectiveLine(game.mission);
  if (game.mission.complete) {
    playMissionComplete(sound);
    completeTimer = 1.6;
  }
}

function update(dt) {
  const { plane, mission } = game;
  game.time += dt;
  game.elapsed += dt;
  game.wind = currentWind(mission, game.time);
  if (game.bannerUntil > 0) game.bannerUntil -= dt;

  const ev = stepAircraft(plane, flightControls(input), game.wind, dt);
  handleAircraftEvent(ev, plane);

  // Rings are checked every frame while the current step is a ring.
  if (!plane.crashed && currentStep(mission)?.kind === 'ring') {
    const ringEv = checkMissionStep(mission, plane, null);
    if (ringEv === 'ring') {
      playRingChime(sound);
      showBanner(`Ring ${mission.ringsHit}/${mission.def.rings.length} — +250`, 2);
      afterMissionStep();
    }
  }
  game.score = mission.score;
  game.objective = objectiveLine(mission);

  // Smoke puffs rise and fade.
  for (const puff of plane.smoke) {
    puff.y += 26 * dt;
    puff.r += 12 * dt;
    puff.life -= dt * 0.45;
  }
  plane.smoke = plane.smoke.filter((p) => p.life > 0);

  if (plane.fuel <= 0 && !plane.onGround && !plane.crashed) {
    showBanner('FUEL EMPTY — engine out. Glide to a runway!', 2);
  }
  if (completeTimer > 0) {
    completeTimer -= dt;
    if (completeTimer <= 0) game.state = 'complete';
  }
  updateCamera(game.cam, plane, dt);
  updateSound(sound, plane.throttle, plane.speed, !plane.onGround);
}

function drawButton(x, y, w, h, label, sub, active) {
  const hover = buttonHover(input, x, y, w, h);
  ctx.fillStyle = active ? '#2f7a37' : hover ? '#274b63' : 'rgba(8,18,28,0.8)';
  ctx.strokeStyle = active ? '#7dffb0' : 'rgba(125,255,176,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 34);
  ctx.fillStyle = '#9fc6dd';
  ctx.font = '13px monospace';
  ctx.fillText(sub, x + w / 2, y + 58);
  return buttonHit(input, x, y, w, h);
}

function drawTitle() {
  ctx.fillStyle = 'rgba(6,14,22,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 64px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('NUSA RUN', VIEW.width / 2, 150);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('— ISLAND COURIER —', VIEW.width / 2, 188);
  ctx.fillStyle = '#cfe8f2';
  ctx.font = '16px monospace';
  ctx.fillText('Fly the little courier Si Kancil across the Nusa islands. Rings, runways, wind and fuel —', VIEW.width / 2, 226);
  ctx.fillText('bring the cargo home. Pick a sortie:', VIEW.width / 2, 250);
  const cards = [
    { x: 140, label: '1 · RING RUN', sub: '6 rings · steady throttle · $500 board' },
    { x: 490, label: '2 · ISLAND HOP', sub: 'Land Karang → Api → home' },
    { x: 840, label: '3 · STORM COURIER', sub: 'Cargo to Pulau Api · gusting wind' },
  ];
  cards.forEach((c, i) => {
    if (drawButton(c.x, 300, 300, 84, c.label, c.sub, game.selectedMission === i)) {
      startSortie(i);
    }
  });
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '15px monospace';
  ctx.fillText('W / ↑ throttle up · S / ↓ throttle down · A / D pitch · SPACE flaps · B brake', VIEW.width / 2, 440);
  ctx.fillText('P pause · M sound · R restart · Click a card or press 1 / 2 / 3, then ENTER', VIEW.width / 2, 466);
  ctx.fillStyle = '#9fc6dd';
  ctx.font = '13px monospace';
  ctx.fillText('A tiny original flight game — no network, no assets, everything drawn and sounded in code.', VIEW.width / 2, 520);
}

function drawBanner() {
  if (!game.banner || game.bannerUntil <= 0) return;
  ctx.fillStyle = 'rgba(8,18,28,0.78)';
  ctx.strokeStyle = 'rgba(255,217,77,0.6)';
  ctx.lineWidth = 1;
  const w = Math.min(900, ctx.measureText(game.banner).width + 48);
  const x = (VIEW.width - w) / 2;
  ctx.beginPath();
  ctx.roundRect(x, 74, w, 34, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe98a';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(game.banner, VIEW.width / 2, 96);
}

function drawPaused() {
  ctx.fillStyle = 'rgba(6,14,22,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 44px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.width / 2, 330);
  ctx.font = '16px monospace';
  ctx.fillText('P resume · R restart sortie · ESC back to menu', VIEW.width / 2, 372);
}

function drawComplete() {
  ctx.fillStyle = 'rgba(6,14,22,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 44px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SORTIE COMPLETE', VIEW.width / 2, 300);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`${game.mission.def.name} — SCORE ${game.score}`, VIEW.width / 2, 344);
  ctx.font = '16px monospace';
  const mins = Math.floor(game.elapsed / 60);
  const secs = Math.floor(game.elapsed % 60).toString().padStart(2, '0');
  ctx.fillText(`Rings ${game.mission.ringsHit} · Landings ${game.mission.landingsMade} · Time ${mins}:${secs} · Fuel left ${Math.round(game.plane.fuel)}%`, VIEW.width / 2, 380);
  ctx.fillText('R fly again · ESC back to menu', VIEW.width / 2, 420);
}

function drawCrashed() {
  ctx.fillStyle = 'rgba(20,6,6,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ff5a4e';
  ctx.font = 'bold 44px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('DOWN', VIEW.width / 2, 320);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '17px monospace';
  ctx.fillText(game.plane.crashReason, VIEW.width / 2, 360);
  ctx.fillText(`Score ${game.score} · R try again · ESC back to menu`, VIEW.width / 2, 396);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;

  // First gesture wakes the sound engine.
  if (input.keys.size > 0 || input.mouse.clicked) startSound(sound);

  if (frozen) {
    game.time += dt;
    game.plane.propAngle += dt * 22;
    renderFrame(ctx, game, game.time);
    if (game.state === 'title') drawTitle();
    if (game.state === 'complete') drawComplete();
    endFrameInput(input);
    return;
  }

  if (wasPressed(input, 'mute')) setMuted(sound, !sound.muted);

  if (game.state === 'title') {
    renderFrame(ctx, game, game.time);
    game.time += dt;
    if (wasPressed(input, 'confirm')) startSortie(game.selectedMission);
    if (input.keys.has('Digit1')) game.selectedMission = 0;
    if (input.keys.has('Digit2')) game.selectedMission = 1;
    if (input.keys.has('Digit3')) game.selectedMission = 2;
    drawTitle();
  } else if (game.state === 'play') {
    if (wasPressed(input, 'pause')) {
      game.state = 'paused';
    } else if (wasPressed(input, 'restart')) {
      startSortie(game.selectedMission);
    } else if (wasPressed(input, 'menu')) {
      startSortie(game.selectedMission);
      game.state = 'title';
    } else {
      update(dt);
    }
    renderFrame(ctx, game, game.time);
    drawBanner();
  } else if (game.state === 'paused') {
    renderFrame(ctx, game, game.time);
    drawPaused();
    if (wasPressed(input, 'pause')) game.state = 'play';
    if (wasPressed(input, 'restart')) startSortie(game.selectedMission);
    if (wasPressed(input, 'menu')) game.state = 'title';
  } else if (game.state === 'complete') {
    renderFrame(ctx, game, game.time);
    drawComplete();
    if (wasPressed(input, 'restart')) startSortie(game.selectedMission);
    if (wasPressed(input, 'menu')) game.state = 'title';
  } else if (game.state === 'crashed') {
    game.time += dt;
    for (const puff of game.plane.smoke) {
      puff.y += 26 * dt;
      puff.r += 12 * dt;
      puff.life -= dt * 0.45;
    }
    game.plane.smoke = game.plane.smoke.filter((p) => p.life > 0);
    renderFrame(ctx, game, game.time);
    drawCrashed();
    if (wasPressed(input, 'restart')) startSortie(game.selectedMission);
    if (wasPressed(input, 'menu')) game.state = 'title';
  }
  endFrameInput(input);
}

// Boot: a staged shot jumps straight to its scene; otherwise the title screen.
const shot = shotFromUrl();
if (shot) {
  const staged = applyShot(shot);
  game = staged.game;
  frozen = staged.frozen;
  game.objective = objectiveLine(game.mission);
} else {
  startSortie(0);
  game.state = 'title';
  game.selectedMission = 0;
  game.plane = newAircraft();
}
requestAnimationFrame(frame);
