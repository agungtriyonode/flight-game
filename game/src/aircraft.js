// Aircraft for NUSA RUN: one job, how the courier plane flies and how it looks.
// Arcade flight model: throttle sets thrust, pitch steers, speed buys lift, and
// turning, climbing and flaps all cost speed — throttle and turn discipline matter.

import { WORLD, PALETTE } from './config.js';
import { terrainHeightAt, runwayAt, isSeaAt } from './terrain.js';

/** A fresh plane sitting on the home runway, engine idling. */
export function newAircraft() {
  return {
    x: 1200,
    y: 62,
    speed: 0,
    pitch: 0,
    throttle: 0,
    fuel: WORLD.fuelMax,
    damage: 0,
    onGround: true,
    gearDown: true,
    flaps: false,
    crashed: false,
    crashReason: '',
    landed: false,
    propAngle: 0,
    smoke: [],
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * Step the plane one frame. `input` is {throttleUp, throttleDown, pitchUp, pitchDown,
 * flaps, brake} booleans; `wind` is the current crosswind in px/s; returns events
 * the game should announce: 'takeoff' | 'landed' | 'crashed' | 'refuelled' | null.
 */
export function stepAircraft(p, input, wind, dt) {
  if (p.crashed) return null;
  p.propAngle += (2 + p.throttle * 26) * dt;

  // Throttle lever.
  if (input.throttleUp) p.throttle = clamp(p.throttle + 0.55 * dt, 0, 1);
  if (input.throttleDown) p.throttle = clamp(p.throttle - 0.7 * dt, 0, 1);
  p.flaps = !!input.flaps;
  if (p.fuel <= 0) p.throttle = 0;
  p.fuel = Math.max(0, p.fuel - (WORLD.fuelDrainIdle + p.throttle * WORLD.fuelDrainFull) * dt);

  const stall = p.flaps ? WORLD.flapStallSpeed : WORLD.stallSpeed;
  const authority = 0.35 + 0.65 * clamp(p.speed / 220, 0, 1);

  if (p.onGround) {
    // Rolling: thrust accelerates, brakes and drag slow, pitch-up lifts off.
    p.speed += (p.throttle * WORLD.engineAccel * 0.85 - WORLD.drag * p.speed * 0.4) * dt;
    if (input.brake) p.speed = Math.max(0, p.speed - 320 * dt);
    p.speed = clamp(p.speed, 0, 700);
    p.x += p.speed * dt;
    p.y = terrainHeightAt(p.x);
    p.pitch = 0;
    if (p.speed > WORLD.takeoffSpeed && input.pitchUp) {
      p.onGround = false;
      p.pitch = 0.12;
      return 'takeoff';
    }
    if (p.x > 14400 - 60) {
      p.x = 14400 - 60;
      p.speed = 0;
    }
    return null;
  }

  // Airborne: pitch steering, thrust vs drag, climb cost, turn bleed, stall sink.
  const pitchInput = (input.pitchUp ? 1 : 0) - (input.pitchDown ? 1 : 0);
  p.pitch = clamp(p.pitch + pitchInput * WORLD.pitchRate * authority * dt, -0.9, 0.9);
  const climb = Math.sin(p.pitch);
  let accel = p.throttle * WORLD.engineAccel - WORLD.drag * p.speed - WORLD.climbCost * climb;
  if (pitchInput !== 0) accel -= WORLD.turnBleed * Math.abs(pitchInput);
  if (p.flaps) accel -= 55;
  p.speed = Math.max(0, p.speed + accel * dt);

  const sink = p.speed < stall ? (stall - p.speed) * WORLD.sinkFactor : 0;
  if (p.speed < stall * 0.6) p.pitch -= WORLD.noseDrop * dt;
  const vx = Math.cos(p.pitch) * p.speed + wind;
  const vy = Math.sin(p.pitch) * p.speed - sink;
  p.x += vx * dt;
  p.y += vy * dt;
  p.x = clamp(p.x, 40, WORLD.width - 40);

  // Ground / sea contact.
  const ground = terrainHeightAt(p.x);
  if (p.y <= ground) {
    const runway = runwayAt(p.x);
    const gentle = vy > -150 && Math.abs(p.pitch) < 0.3 && p.speed < 420;
    if (runway && gentle && p.gearDown) {
      p.y = ground;
      p.onGround = true;
      p.landed = true;
      p.pitch = 0;
      p.fuel = WORLD.fuelMax;
      p.damage = 0;
      return vy < -90 ? 'landed-rough' : 'landed';
    }
    if (isSeaAt(p.x)) {
      p.crashed = true;
      p.crashReason = 'Ditched in the sea — the courier never made the islands.';
      return 'crashed';
    }
    if (vy < -190 || p.speed > 430) {
      p.crashed = true;
      p.crashReason = 'Hit the hillside too hard — the Kancil is scrap metal.';
      return 'crashed';
    }
    // Hard bounce: survives, but it costs airframe.
    p.y = ground;
    p.damage += 30;
    p.speed *= 0.55;
    if (p.damage >= WORLD.damageMax) {
      p.crashed = true;
      p.crashReason = 'Airframe gave out after too many hard knocks.';
      return 'crashed';
    }
    return 'bounced';
  }
  if (p.y > 1500) {
    p.y = 1500;
    p.pitch = Math.min(p.pitch, 0);
  }
  return null;
}

/** Draw the "Si Kancil" courier plane at screen position, pitched by `angle`. */
export function drawAircraft(ctx, sx, sy, angle, p, time) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(-angle);
  const s = 1;
  ctx.scale(s, s);
  // Shadow under the plane on the ground when low.
  // Fuselage: a built little high-wing courier, orange with navy trim.
  ctx.fillStyle = PALETTE.planeBody;
  ctx.beginPath();
  ctx.moveTo(-52, 2);
  ctx.quadraticCurveTo(-52, -12, -30, -14);
  ctx.lineTo(28, -14);
  ctx.quadraticCurveTo(52, -12, 54, 0);
  ctx.quadraticCurveTo(50, 8, 30, 9);
  ctx.lineTo(-34, 9);
  ctx.quadraticCurveTo(-50, 8, -52, 2);
  ctx.closePath();
  ctx.fill();
  // Belly stripe.
  ctx.fillStyle = PALETTE.planeTrim;
  ctx.fillRect(-46, 4, 92, 4);
  // Cockpit glass, lit from inside.
  ctx.fillStyle = '#bfe8ff';
  ctx.beginPath();
  ctx.moveTo(6, -13);
  ctx.quadraticCurveTo(22, -13, 30, -6);
  ctx.lineTo(30, -2);
  ctx.lineTo(6, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(10, -12);
  ctx.lineTo(18, -12);
  ctx.lineTo(14, -3);
  ctx.lineTo(8, -3);
  ctx.closePath();
  ctx.fill();
  // High wing with strut.
  ctx.fillStyle = PALETTE.planeWing;
  ctx.beginPath();
  ctx.moveTo(-18, -14);
  ctx.lineTo(6, -14);
  ctx.lineTo(2, -30);
  ctx.lineTo(-24, -30);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.planeTrim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -14);
  ctx.lineTo(-4, -28);
  ctx.stroke();
  // Tail fin + stabiliser.
  ctx.fillStyle = PALETTE.planeTrim;
  ctx.beginPath();
  ctx.moveTo(-52, -2);
  ctx.lineTo(-62, -26);
  ctx.lineTo(-50, -26);
  ctx.lineTo(-42, -6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.planeWing;
  ctx.fillRect(-62, -4, 22, 5);
  // Registration + name.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PK-NRA', -8, 7);
  // Landing gear.
  if (p.gearDown) {
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-28, 9);
    ctx.lineTo(-30, 20);
    ctx.moveTo(26, 9);
    ctx.lineTo(28, 20);
    ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(-30, 22, 5, 0, Math.PI * 2);
    ctx.arc(28, 22, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Spinning prop at the nose.
  ctx.save();
  ctx.translate(56, -2);
  ctx.rotate(p.propAngle);
  ctx.fillStyle = 'rgba(40,40,40,0.55)';
  ctx.beginPath();
  ctx.ellipse(0, -16, 4, 17, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 16, 4, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(56, -2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Navigation lights.
  const blink = Math.sin(time * 6) > 0;
  if (blink) {
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(-60, -6, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#39ff6a';
    ctx.beginPath();
    ctx.arc(2, -30, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
