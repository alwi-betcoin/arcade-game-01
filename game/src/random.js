// VOID SALVAGE — seeded random numbers.
// mulberry32 is a tiny, fast, deterministic PRNG: the same seed always
// produces the same sequence, which is what makes the screenshot states
// and the wave layouts reproducible. All in-game randomness flows from
// one rng instance owned by the world.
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

// Uniform float in [min, max).
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Uniform integer in [min, max] inclusive.
export function int(rng, min, max) {
  return Math.floor(range(rng, min, max + 1));
}

// Pick one element of an array, uniformly.
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// Chance roll: true with probability p (0..1).
export function chance(rng, p) {
  return rng() < p;
}

// Fisher-Yates shuffle, in place, driven by the seeded rng.
export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}
