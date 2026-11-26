// HUD for NUSA RUN: one job, every number and dial the pilot reads.
// Top bar: altitude, speed, heading, fuel, throttle, wind and score.
// Bottom panel: lit instruments — artificial horizon, airspeed, altimeter,
// compass tape, fuel gauge and throttle lever.

import { PALETTE } from './config.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function box(ctx, x, y, w, h, label, value, accent) {
  ctx.fillStyle = 'rgba(8, 18, 28, 0.72)';
  ctx.strokeStyle = 'rgba(125,255,176,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#9fc6dd';
  ctx.font = '10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + 14);
  ctx.fillStyle = accent || PALETTE.hudText;
  ctx.font = 'bold 20px monospace';
  ctx.fillText(value, x + 8, y + 36);
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(8, 18, 28, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, (w - 4) * clamp(frac, 0, 1));
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, fw, h - 4, 4);
  ctx.fill();
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 4);
}

/** Heading in degrees: east 090, west 270, from the pitch direction. */
export function headingOf(p) {
  const deg = p.speed < 5 ? 90 : (Math.cos(p.pitch) >= 0 ? 90 - (p.pitch * 180) / Math.PI : 270 + (p.pitch * 180) / Math.PI);
  return ((Math.round(deg) % 360) + 360) % 360;
}

/** The top HUD bar: ALT / SPD / HDG / FUEL / THR / SCORE / mission line. */
export function drawTopHud(ctx, w, p, score, objective, wind) {
  const altFt = Math.max(0, Math.round(p.y * 3.2));
  const spdKt = Math.round(p.speed * 0.55);
  const hdg = headingOf(p);
  box(ctx, 12, 10, 130, 48, 'ALT · FT', String(altFt));
  box(ctx, 150, 10, 130, 48, 'SPD · KT', String(spdKt));
  box(ctx, 288, 10, 130, 48, 'HDG', String(hdg).padStart(3, '0'));
  const fuelColor = p.fuel < 25 ? PALETTE.gaugeRed : p.fuel < 50 ? PALETTE.gaugeAmber : PALETTE.gaugeLit;
  bar(ctx, 426, 10, 150, 22, p.fuel / 100, fuelColor, `FUEL ${Math.round(p.fuel)}%`);
  bar(ctx, 426, 36, 150, 22, p.throttle, '#6db7ff', `THR ${Math.round(p.throttle * 100)}%`);
  box(ctx, 584, 10, 150, 48, 'SCORE', String(score), PALETTE.ring);
  ctx.fillStyle = 'rgba(8, 18, 28, 0.72)';
  ctx.beginPath();
  ctx.roundRect(742, 10, w - 754, 48, 6);
  ctx.fill();
  ctx.fillStyle = '#ffe98a';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(objective, 754, 29);
  const windDir = wind >= 0 ? '→' : '←';
  ctx.fillStyle = '#9fc6dd';
  ctx.font = '12px monospace';
  ctx.fillText(`WIND ${windDir} ${Math.abs(Math.round(wind * 0.4))} kt`, 754, 47);
}

function dial(ctx, cx, cy, r, label, valueText) {
  ctx.fillStyle = PALETTE.gaugeFace;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(125,255,176,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#9fc6dd';
  ctx.font = '9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + r - 8);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 13px monospace';
  ctx.fillText(valueText, cx, cy + 5);
}

/** Artificial horizon: sky/ground disc that rolls with pitch. */
export function drawHorizon(ctx, cx, cy, r, pitch, roll) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-roll);
  const offset = clamp(pitch, -0.6, 0.6) * r * 1.4;
  ctx.fillStyle = '#3f8fd2';
  ctx.fillRect(-r, -r + offset - r, r * 2, r * 2);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-r, offset, r * 2, r * 2);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r, offset);
  ctx.lineTo(r, offset);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1;
  for (const d of [-0.3, -0.15, 0.15, 0.3]) {
    const y = offset - d * r * 1.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, y);
    ctx.lineTo(r * 0.45, y);
    ctx.stroke();
  }
  ctx.restore();
  // Fixed wings + centre dot.
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - r - 6, cy);
  ctx.lineTo(cx - r * 0.35, cy);
  ctx.moveTo(cx + r * 0.35, cy);
  ctx.lineTo(cx + r + 6, cy);
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#9fc6dd';
  ctx.font = '9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', cx, cy + r + 13);
}

/** The bottom instrument panel, lit like a real cockpit at dusk. */
export function drawInstrumentPanel(ctx, w, h, p, time) {
  const panelH = 118;
  const y0 = h - panelH;
  const g = ctx.createLinearGradient(0, y0, 0, h);
  g.addColorStop(0, '#1a2634');
  g.addColorStop(1, PALETTE.panel);
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, w, panelH);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, y0);
  ctx.lineTo(w, y0);
  ctx.stroke();
  // Soft green panel glow.
  ctx.fillStyle = 'rgba(125,255,176,0.05)';
  ctx.fillRect(0, y0, w, panelH);

  const cy = y0 + 52;
  drawHorizon(ctx, 120, cy, 42, p.pitch, 0);
  dial(ctx, 250, cy, 42, 'AIRSPEED', `${Math.round(p.speed * 0.55)}`);
  dial(ctx, 380, cy, 42, 'ALTITUDE', `${Math.max(0, Math.round(p.y * 3.2))}`);
  // Compass tape.
  ctx.fillStyle = PALETTE.gaugeFace;
  ctx.beginPath();
  ctx.roundRect(450, y0 + 14, 300, 76, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  const hdg = headingOf(p);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(450, y0 + 14, 300, 76, 8);
  ctx.clip();
  ctx.fillStyle = '#9fc6dd';
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  for (let d = -120; d <= 120; d += 15) {
    const deg = ((hdg + d) % 360 + 360) % 360;
    const x = 600 + d * 1.1;
    ctx.fillText(deg % 30 === 0 ? String(deg).padStart(3, '0') : '·', x, y0 + 52);
    ctx.fillRect(x, y0 + 62, 1, 8);
  }
  ctx.restore();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(600, y0 + 14);
  ctx.lineTo(594, y0 + 24);
  ctx.lineTo(606, y0 + 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9fc6dd';
  ctx.font = '9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HEADING', 600, y0 + 84);
  // Fuel gauge.
  ctx.fillStyle = PALETTE.gaugeFace;
  ctx.beginPath();
  ctx.roundRect(780, y0 + 14, 120, 76, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  const fuelColor = p.fuel < 25 ? PALETTE.gaugeRed : PALETTE.gaugeLit;
  ctx.fillStyle = fuelColor;
  ctx.fillRect(792, y0 + 66 - 44 * (p.fuel / 100), 96, 44 * (p.fuel / 100));
  ctx.fillStyle = '#9fc6dd';
  ctx.font = '9px monospace';
  ctx.fillText('FUEL', 840, y0 + 84);
  // Throttle lever.
  ctx.fillStyle = PALETTE.gaugeFace;
  ctx.beginPath();
  ctx.roundRect(930, y0 + 14, 60, 76, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(957, y0 + 22, 6, 60);
  const leverY = y0 + 76 - p.throttle * 56;
  ctx.fillStyle = '#6db7ff';
  ctx.fillRect(946, leverY, 28, 8);
  ctx.fillStyle = '#9fc6dd';
  ctx.font = '9px monospace';
  ctx.fillText('THR', 960, y0 + 84);
  // Damage + flaps + gear lamps.
  const lamp = (x, label, on, color) => {
    ctx.fillStyle = on ? color : '#233240';
    ctx.beginPath();
    ctx.arc(x, y0 + 30, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9fc6dd';
    ctx.font = '9px monospace';
    ctx.fillText(label, x, y0 + 52);
  };
  lamp(1030, 'FLAPS', p.flaps, PALETTE.gaugeAmber);
  lamp(1075, 'GEAR', p.gearDown, PALETTE.gaugeLit);
  lamp(1120, 'DMG', p.damage > 0, PALETTE.gaugeRed);
  ctx.fillStyle = '#9fc6dd';
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`NUSA RUN · ${p.damage > 0 ? `DMG ${Math.round(p.damage)}%` : 'AIRFRAME OK'}`, 1160, y0 + 34);
  ctx.fillText('W/S throttle · A/D pitch · SPACE flaps', 1160, y0 + 56);
  ctx.fillText('P pause · M sound · R restart', 1160, y0 + 76);
  void time;
}
