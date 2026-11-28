// random.js — chance you can replay. A game that calls Math.random() cannot be tested, replayed or
// handed to an agent twice; a game that takes its chance from a seed plays the same game every
// time it is given the same seed and the same inputs.
//
//   const rand = seeded(7)
//   rand()                 // 0 … 1, like Math.random()
//   rand.range(2, 5)       // a number between
//   rand.int(6)            // 0 … 5
//   rand.pick(['a', 'b'])  // one of them
//   rand.sign()            // −1 or 1
//   rand.fork()            // a second stream of its own, taken once at the start (for looks, not rules: sparks, wobble)

/** mulberry32: small, fast, and good enough for any game. */
export function seeded(seed = 1) {
  let a = seed >>> 0;
  const rand = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  rand.range = (min, max) => min + (max - min) * rand();
  rand.int = (n) => Math.floor(rand() * n);
  rand.pick = (list) => list[Math.floor(rand() * list.length)];
  rand.sign = () => (rand() < 0.5 ? -1 : 1);
  rand.fork = () => seeded((rand() * 4294967296) >>> 0);
  return rand;
}
