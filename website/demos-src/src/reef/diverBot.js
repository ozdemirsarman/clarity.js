// reef/diverBot.js — the "AI diver": a small agent that plays Coral Light only through the
// component's AI contract (aiDiscover → read / act), exactly like an outside agent would.

import { aiDiscover } from '../clarity-runtime.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export function createDiverBot(component) {
  let lastDive = -10;
  const contract = () => aiDiscover().find((c) => c.component === component) ?? null;
  return {
    /** One decision; `now` is game time in seconds. Returns a log line or null. */
    decide(now) {
      const c = contract();
      if (!c) return null;
      const status = c.read('status');
      if (status !== 'playing') {
        if ((status === 'title' || status === 'lost') && now - lastDive > 1.5) {
          lastDive = now;
          c.act('dive');
          return `read("status") = "${status}" → act("dive")`;
        }
        return null;
      }
      const sonar = c.read('sonar');
      const shark = c.read('shark');
      const energy = c.read('energy');
      if (!sonar) return null;
      let turn = clamp(sonar.bearing * 1.8, -1, 1);
      let pitch = clamp(sonar.dy / Math.max(3, sonar.distance * 0.45), -1, 1);
      let boost = sonar.distance > 14 && energy > 0.45;
      let why = `pearl ${sonar.distance.toFixed(0)} m`;
      if (shark.hunting && shark.distance < 15) {
        // hide: dive to the coral and turn away from the shark
        pitch = -1;
        turn = shark.bearing > 0 ? -1 : 1;
        boost = energy > 0.1;
        why = `shark ${shark.distance.toFixed(0)} m — hiding`;
      }
      const r2 = (v) => Math.round(v * 100) / 100;
      c.act('swim', r2(turn), r2(pitch), boost);
      return `${why} → act("swim", ${r2(turn)}, ${r2(pitch)}, ${boost})`;
    },
  };
}
