// Seeded randomness for NUSA RUN: one job, deterministic numbers from a seed.
// The terrain, clouds and gusts all come from here so every run looks the same
// for the same seed, while the game itself stays fully offline and local.

/** Mulberry32: a small fast seeded PRNG. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic 1D value noise: smooth bumps in [0, 1] from a seed. */
export function makeNoise(seed) {
  const rand = mulberry32(seed);
  const table = new Float32Array(512);
  for (let i = 0; i < 512; i++) table[i] = rand();
  const hash = (i) => table[((i % 512) + 512) % 512];
  const smooth = (t) => t * t * (3 - 2 * t);
  return function noise(x) {
    const xi = Math.floor(x);
    const xf = x - xi;
    const a = hash(xi);
    const b = hash(xi + 1);
    return a + (b - a) * smooth(xf);
  };
}

/** Pick `count` values from `rand` in [min, max). */
export function spread(rand, count, min, max) {
  const out = [];
  for (let i = 0; i < count; i++) out.push(min + rand() * (max - min));
  return out;
}
