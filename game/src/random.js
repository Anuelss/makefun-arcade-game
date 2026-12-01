// ASTRO ANGLER — seeded randomness. Every random choice in the game goes
// through one of these, so a fixed seed replays the same sky. The only
// unseeded draw in the game is the default seed itself (main.js).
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

// Float in [min, max).
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Integer in [min, max] inclusive.
export function intRange(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// One element of an array.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

// True with probability p.
export function chance(rng, p) {
  return rng() < p;
}
