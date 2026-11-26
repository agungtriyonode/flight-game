// Sound for NUSA RUN: one job, every sound is synthesised with WebAudio.
// No audio files, no network: engine hum, wind, ring chimes, touchdown and crash.

/** A sound engine that starts silent and only wakes on a user gesture. */
export function newSoundEngine() {
  return {
    ctx: null,
    master: null,
    engineOsc: null,
    engineGain: null,
    windGain: null,
    muted: false,
    started: false,
  };
}

/** Create the AudioContext and the looping engine + wind voices. Call from a gesture. */
export function startSound(s) {
  if (s.started) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    s.ctx = new Ctx();
    s.master = s.ctx.createGain();
    s.master.gain.value = s.muted ? 0 : 0.5;
    s.master.connect(s.ctx.destination);
    // Engine: two detuned saws through a lowpass, pitch follows throttle.
    s.engineOsc = s.ctx.createOscillator();
    s.engineOsc.type = 'sawtooth';
    s.engineOsc.frequency.value = 55;
    const engineOsc2 = s.ctx.createOscillator();
    engineOsc2.type = 'sawtooth';
    engineOsc2.frequency.value = 55.7;
    const filter = s.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    s.engineGain = s.ctx.createGain();
    s.engineGain.gain.value = 0.0;
    s.engineOsc.connect(filter);
    engineOsc2.connect(filter);
    filter.connect(s.engineGain);
    s.engineGain.connect(s.master);
    s.engineOsc.start();
    engineOsc2.start();
    s.engineOsc2 = engineOsc2;
    // Wind: looped noise buffer through a bandpass, gain follows airspeed.
    const len = s.ctx.sampleRate;
    const buf = s.ctx.createBuffer(1, len, s.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = s.ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const band = s.ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 900;
    band.Q.value = 0.6;
    s.windGain = s.ctx.createGain();
    s.windGain.gain.value = 0;
    noise.connect(band);
    band.connect(s.windGain);
    s.windGain.connect(s.master);
    noise.start();
    s.started = true;
  } catch {
    // Audio is decoration; a game without sound still flies.
    s.started = false;
  }
}

/** Per-frame voice levels from throttle and airspeed. */
export function updateSound(s, throttle, speed, airborne) {
  if (!s.started || !s.ctx) return;
  const t = s.ctx.currentTime;
  const engineLevel = airborne ? 0.05 + throttle * 0.11 : 0.02 + throttle * 0.05;
  s.engineGain.gain.setTargetAtTime(engineLevel, t, 0.1);
  s.engineOsc.frequency.setTargetAtTime(52 + throttle * 95, t, 0.1);
  s.engineOsc2.frequency.setTargetAtTime(52.8 + throttle * 96, t, 0.1);
  s.windGain.gain.setTargetAtTime(Math.min(0.16, speed * 0.0004), t, 0.15);
}

function blip(s, freq, at, dur, type, vol) {
  if (!s.started || !s.ctx) return;
  const osc = s.ctx.createOscillator();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  const g = s.ctx.createGain();
  g.gain.setValueAtTime(0, s.ctx.currentTime + at);
  g.gain.linearRampToValueAtTime(vol || 0.25, s.ctx.currentTime + at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, s.ctx.currentTime + at + dur);
  osc.connect(g);
  g.connect(s.master);
  osc.start(s.ctx.currentTime + at);
  osc.stop(s.ctx.currentTime + at + dur + 0.05);
}

/** Two-note chime when the plane threads a ring. */
export function playRingChime(s) {
  blip(s, 880, 0, 0.35, 'sine', 0.3);
  blip(s, 1318, 0.09, 0.45, 'sine', 0.28);
}

/** Soft thud for a touchdown. */
export function playTouchdown(s) {
  blip(s, 140, 0, 0.25, 'sine', 0.4);
  blip(s, 70, 0, 0.3, 'triangle', 0.35);
}

/** Noise burst for a crash. */
export function playCrash(s) {
  if (!s.started || !s.ctx) return;
  const len = s.ctx.sampleRate * 0.5;
  const buf = s.ctx.createBuffer(1, len, s.ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = s.ctx.createBufferSource();
  src.buffer = buf;
  const g = s.ctx.createGain();
  g.gain.value = 0.5;
  src.connect(g);
  g.connect(s.master);
  src.start();
  blip(s, 90, 0, 0.5, 'sawtooth', 0.3);
}

/** Little fanfare when a sortie completes. */
export function playMissionComplete(s) {
  blip(s, 523, 0, 0.3, 'triangle', 0.3);
  blip(s, 659, 0.12, 0.3, 'triangle', 0.3);
  blip(s, 784, 0.24, 0.5, 'triangle', 0.32);
}

/** Mute / unmute the master gain. */
export function setMuted(s, muted) {
  s.muted = muted;
  if (s.master && s.ctx) s.master.gain.setTargetAtTime(muted ? 0 : 0.5, s.ctx.currentTime, 0.05);
}
