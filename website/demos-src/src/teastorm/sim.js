// teastorm/sim.js — the weather in the glass, as numbers. No DOM and no drawing in here: the same
// code runs in the page, behind the AI contract and in Node (the unit tests brew every weather
// in a few milliseconds).
//
// There are four kinds of weather, and each has a second face that only shows when the tea is
// stirred hard: steam becomes a whirlpool, a thunderstorm a waterspout, a flambé a fire whirl,
// and frost (the tea is ice by then, so the spoon stirs the air) a blizzard.

import { seeded } from '../../../../skills/clarity-gl-game/recipes/random.js';

export const WEATHERS = ['calm', 'storm', 'frost', 'fire'];
/** weather → [what it is at rest, what it becomes when stirred] */
export const ALMANAC = { calm: ['steam', 'whirlpool'], storm: ['thunder', 'waterspout'], frost: ['frost', 'blizzard'], fire: ['flambe', 'firewhirl'] };
export const PHENOMENA = WEATHERS.flatMap((w) => ALMANAC[w]);

export const LEVEL = 0.86;          // how high the tea stands in a glass one unit tall
export const SURFACE = 0.262;       // the radius of its surface
export const CLOUD = 1.62;          // where the cloud's flat underside hangs
export const SPOON_TIP = [0.2, 1.24, -0.06];
export const MAX_SPIN = 9;          // radians a second: as fast as a spoon can go

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TEMP = { calm: 0.62, storm: 0.5, frost: 0, fire: 1 };

export function createSim({ seed = 7 } = {}) {
  const rand = seeded(seed);
  const sim = {
    t: 0, weather: 'calm', random: rand,
    mix: { calm: 1, storm: 0, frost: 0, fire: 0 },   // how much of each weather is in the air right now, 0 … 1
    temp: TEMP.calm,       // 0 frozen … 1 boiling
    ice: 0,                // how much of the surface is ice
    spin: 0,               // how fast the tea turns, radians a second
    gust: 0,               // how fast the air above it turns: follows the spoon at once, and over ice it is all there is to stir
    phase: 0,              // how far the tea has turned
    funnel: 0,             // how deep the whirlpool is, in glass heights
    spout: 0,              // 0 … 1: the column between tea and cloud (water in a storm, fire over a flambé)
    charge: 0,             // builds in a storm; at 1 it strikes
    strikes: 0, lastStrike: '',   // how many times lightning has struck, and what it hit last: 'tea', 'spoon' or 'spout'
    drops: 0, cracks: 0,
    wave: 0,               // how rough the surface is, 0 … 1 (for the sound, and for an agent to read)
    seen: [],              // the phenomena met so far, in order
    events: [],            // what just happened: the page drains this every frame
  };
  let goal = 0, hold = 0, rain = 0, bubbles = 0, steamed = 0;

  const meet = (name) => { if (!sim.seen.includes(name)) { sim.seen.push(name); sim.events.push({ type: 'seen', name, count: sim.seen.length }); } };
  const onTea = (r = SURFACE * 0.8) => { const a = rand() * 6.2832, d = Math.sqrt(rand()) * r; return [Math.cos(a) * d, Math.sin(a) * d]; };

  /** Change the weather. It takes a couple of seconds to turn. */
  sim.setWeather = (name) => {
    if (!WEATHERS.includes(name) || name === sim.weather) return false;
    sim.weather = name; sim.events.push({ type: 'weather', name });
    return true;
  };
  /** Stir: amount −1 … 1 (the sign is the direction), kept up for `seconds`. A thumb going round calls this every frame. */
  sim.stir = (amount, seconds = 0.25) => { goal = clamp(Number(amount) || 0, -1, 1) * MAX_SPIN; hold = Math.max(0.05, Math.min(12, Number(seconds) || 0.25)); };
  /** A drop falls on the tea at (x, z), measured from the middle of the glass. On ice it cracks the ice instead. */
  sim.tap = (x = 0, z = 0) => {
    const d = Math.hypot(x, z), k = d > SURFACE * 0.9 ? (SURFACE * 0.9) / d : 1;
    x *= k; z *= k;
    if (sim.ice > 0.5) { sim.cracks = Math.min(1, sim.cracks + 0.34); sim.events.push({ type: 'crack', x, z, cracks: sim.cracks }); }
    else { sim.drops++; sim.wave = Math.min(1, sim.wave + 0.25); sim.events.push({ type: 'drop', x, z, size: 1 }); }
    return true;
  };

  sim.step = (dt) => {
    dt = Math.min(dt, 0.05);
    if (!(dt > 0)) return;
    sim.t += dt;
    const m = sim.mix;
    for (const w of WEATHERS) m[w] += ((w === sim.weather ? 1 : 0) - m[w]) * (1 - Math.exp(-1.1 * dt));
    sim.temp += (TEMP[sim.weather] - sim.temp) * (1 - Math.exp(-0.55 * dt));
    sim.ice = smooth(0.2, 0.06, sim.temp);
    if (sim.ice < 0.3) sim.cracks = Math.max(0, sim.cracks - dt * 0.5);

    // the spoon: the air follows it at once, the tea takes a moment, ice does not move at all
    if (hold > 0) { hold -= dt; sim.gust += (goal - sim.gust) * (1 - Math.exp(-4 * dt)); sim.spin += (goal - sim.spin) * (1 - Math.exp(-2.4 * dt)) * (1 - sim.ice); }
    else { goal = 0; sim.gust *= Math.exp(-1.3 * dt); }
    sim.spin *= Math.exp(-(0.4 + 8 * sim.ice) * dt);
    sim.phase += sim.spin * dt;
    const fast = Math.abs(sim.spin);
    sim.funnel = Math.min(0.46, 0.0068 * fast * fast) * (1 - sim.ice);
    const column = smooth(4.2, 7, fast) * Math.max(smooth(0.55, 0.9, m.storm), smooth(0.55, 0.9, m.fire));
    sim.spout += (column - sim.spout) * (1 - Math.exp(-(column > sim.spout ? 1.6 : 2.6) * dt));

    // a storm: rain on the tea, and lightning whenever enough charge has built up (stirring builds it faster)
    if (m.storm > 0.25) {
      rain += dt * 30 * m.storm * m.storm;
      while (rain >= 1) { rain -= 1; const [x, z] = onTea(SURFACE * 0.95); sim.events.push({ type: 'drop', x, z, size: 0.3 }); sim.wave = Math.min(1, sim.wave + 0.012); }
      sim.charge += dt * (0.3 + 0.045 * fast) * m.storm * m.storm;
      if (sim.charge >= 1) {
        sim.charge = -rand() * 0.35;
        const a = rand() * 6.2832, d = rand() * 0.3, from = [Math.cos(a) * d, CLOUD + 0.14, Math.sin(a) * d];
        let to, hit;
        if (sim.spout > 0.5) { to = [0, LEVEL - sim.funnel * 0.5, 0]; hit = 'spout'; }
        else if (rand() < 0.25) { to = SPOON_TIP.slice(); hit = 'spoon'; }
        else { const [x, z] = onTea(SURFACE * 0.7); to = [x, LEVEL, z]; hit = 'tea'; }
        sim.strikes++; sim.lastStrike = hit; sim.wave = Math.min(1, sim.wave + 0.55);
        sim.events.push({ type: 'strike', from, to, hit, seed: Math.floor(rand() * 1e9) });
        if (hit !== 'spoon') sim.events.push({ type: 'drop', x: to[0], z: to[2], size: 2.4 });
        meet('thunder');
      }
    } else sim.charge = Math.max(0, sim.charge - dt * 0.5);

    // a flambé: the tea boils
    if (m.fire > 0.4 && sim.ice < 0.1) {
      bubbles += dt * 18 * m.fire * sim.temp;
      while (bubbles >= 1) { bubbles -= 1; const [x, z] = onTea(SURFACE * 0.9); sim.events.push({ type: 'drop', x, z, size: 0.22 }); sim.wave = Math.min(1, sim.wave + 0.008); }
    }
    sim.wave = Math.max(sim.wave * Math.exp(-1.1 * dt), Math.min(1, fast / MAX_SPIN) * 0.5);

    // what has been met
    if (m.calm > 0.9 && sim.temp > 0.5) { steamed += dt; if (steamed > 1.5) meet('steam'); } else steamed = 0;
    if (m.calm > 0.6 && fast > 4.2) meet('whirlpool');
    if (m.storm > 0.6 && sim.spout > 0.6) meet('waterspout');
    if (m.frost > 0.8 && sim.ice > 0.9) meet('frost');
    if (m.frost > 0.6 && sim.ice > 0.8 && Math.abs(sim.gust) > 4.2) meet('blizzard');
    if (m.fire > 0.9 && sim.temp > 0.9) meet('flambe');
    if (m.fire > 0.6 && sim.spout > 0.6) meet('firewhirl');
  };

  /** What an agent sees of it: plain numbers, rounded. */
  sim.report = () => ({
    weather: sim.weather, temperature: +sim.temp.toFixed(2), ice: +sim.ice.toFixed(2), spin: +sim.spin.toFixed(2), gust: +sim.gust.toFixed(2),
    funnel: +sim.funnel.toFixed(3), spout: +sim.spout.toFixed(2), charge: +Math.max(0, sim.charge).toFixed(2), strikes: sim.strikes, struck: sim.lastStrike, waves: +sim.wave.toFixed(2),
  });
  return sim;
}
