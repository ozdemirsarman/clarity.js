#!/usr/bin/env node
// The two tapes the lab is checked with (tests/gpu-check/tapes). Run again if the lab's rules change.
//   slide.page.json   a page tape: three seconds of frames, the right arrow held from frame 10 to 70, a note at 90
//   slide.sim.json    a simulation tape of rules.js: two pushes, three seconds
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { recordSim } from '../../src/replay.js';
import { createSlide } from './app/rules.js';

const here = path.dirname(fileURLToPath(import.meta.url)), dt = 1 / 60;
const page = { v: 1, kind: 'page', seed: 1, start: 0, frames: [dt, 180], events: [[10, 'key', 'ArrowRight', 1], [70, 'key', 'ArrowRight', 0], [90, 'nudge', -5]], end: { frames: 180, t: 3 } };
fs.writeFileSync(path.join(here, 'tapes/slide.page.json'), JSON.stringify(page) + '\n');

const sim = createSlide({ seed: 1 }), rec = recordSim(sim);
for (let i = 0; i < 180; i++) { if (i === 10) sim.act('push', 2.4); if (i === 90) sim.act('push', -5); sim.step(dt); }
fs.writeFileSync(path.join(here, 'tapes/slide.sim.json'), JSON.stringify(rec.stop()) + '\n');
console.log('wrote tapes/slide.page.json and tapes/slide.sim.json; the simulation ends at', JSON.stringify(sim.report()));
