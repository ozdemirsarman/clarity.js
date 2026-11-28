#!/usr/bin/env node
// playtest.mjs — play a game's rules on many seeds, with no browser, and say in words whether it
// is balanced against the targets you set. Copy it into a project made with
// `npm create clarity -- --game` (or any project whose rules are a createSim()).
//
//   node scripts/playtest.mjs src/rules.js --length 30..90 --score 10.. --seeds 48
//
//   --length a..b   a game should last between a and b seconds (either end may be left out)
//   --score a..b    and end with a score in this range
//   --measure key   what to judge as the score (default: score)
//   --seeds n       how many games (48)          --seconds n   give up on a game after this long (180)
//   --spread x      how many times longer the longest game may be than the shortest (6)
//
// The rules module exports its maker (createGame, createSim or a default function), and should
// export `advise(report)` (a player made of rules) and `done(report)`. Exit code 1 when a target
// is missed, so this can stand in CI.

import path from 'node:path';
import { pathToFileURL } from 'node:url';

const range = (text) => { const m = /^(-?[\d.]*)\.\.(-?[\d.]*)$/.exec(String(text ?? '')); return m ? [m[1] === '' ? -Infinity : Number(m[1]), m[2] === '' ? Infinity : Number(m[2])] : [-Infinity, Infinity]; };

/**
 * Judge a balance summary (what balance() from '@ozsarman/clarityjs/sim' returns) against targets.
 * → { ok, verdicts: [{ ok, text }] }: one line a target, each saying what was found.
 */
export function judge({ runs, summary }, { length = [-Infinity, Infinity], score = [-Infinity, Infinity], measure = 'score', spread = 6 } = {}) {
  const verdicts = [], say = (ok, text) => verdicts.push({ ok, text });
  const ended = runs.filter((r) => r.done), times = ended.map((r) => r.t), scores = runs.map((r) => r.numbers[measure]).filter((v) => typeof v === 'number');
  const seedsOf = (list) => list.map((r) => r.seed).slice(0, 8).join(', ') + (list.length > 8 ? ', …' : '');
  if (ended.length < runs.length) say(false, `${runs.length - ended.length} of ${runs.length} games never ended in the time given (seeds ${seedsOf(runs.filter((r) => !r.done))}): too long, or the player made of rules cannot lose`);
  else say(true, `all ${runs.length} games ended`);
  if (times.length) {
    const short = ended.filter((r) => r.t < length[0]), long = ended.filter((r) => r.t > length[1]);
    if (short.length > ended.length / 2) say(false, `too short: ${short.length} of ${ended.length} games ended before ${length[0]} s (median ${summary.time.median} s). The pressure starts too high`);
    else if (short.length) say(false, `unfair on some seeds: ${short.length} of ${ended.length} games ended before ${length[0]} s (seeds ${seedsOf(short)}; the shortest ${summary.time.min} s). Chance can end a game before the player has done anything`);
    if (long.length) say(false, `too long: ${long.length} of ${ended.length} games ran past ${length[1]} s (seeds ${seedsOf(long)}; the longest ${summary.time.max} s). The pressure stops growing`);
    if (!short.length && !long.length) say(true, `length ${summary.time.min} … ${summary.time.max} s (median ${summary.time.median})${Number.isFinite(length[0]) || Number.isFinite(length[1]) ? ', inside the target' : ''}`);
    if (summary.time.min > 0 && summary.time.max / summary.time.min > spread) say(false, `the longest game is ${(summary.time.max / summary.time.min).toFixed(1)} times the shortest (more than ${spread}): what the seed deals matters more than how it is played`);
  }
  if (scores.length) {
    const m = summary.measures[measure], low = runs.filter((r) => r.numbers[measure] < score[0]), high = runs.filter((r) => r.numbers[measure] > score[1]);
    if (low.length) say(false, `${measure} too low: ${low.length} of ${runs.length} games ended under ${score[0]} (seeds ${seedsOf(low)}; the lowest ${m.min})`);
    if (high.length) say(false, `${measure} too high: ${high.length} of ${runs.length} games ended over ${score[1]} (the highest ${m.max})`);
    if (!low.length && !high.length) say(true, `${measure} ${m.min} … ${m.max} (median ${m.median})`);
    if (m.min === m.max && runs.length > 3) say(false, `every game ends with the same ${measure} (${m.min}): chance changes nothing that matters`);
  } else say(false, `the report has no number called "${measure}" to judge (give --measure)`);
  return { ok: verdicts.every((v) => v.ok), verdicts };
}

async function main(argv) {
  const opt = (name, fallback) => { const i = argv.indexOf('--' + name); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : fallback; };
  const file = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
  if (!file) { console.error('Usage: node playtest.mjs <rules.js> [--length 30..90] [--score 10..] [--seeds 48] [--seconds 180] [--measure score] [--spread 6]'); process.exit(2); }
  const { balance } = await import('@ozsarman/clarityjs/sim');
  const mod = await import(pathToFileURL(path.resolve(file)).href);
  const make = mod.createGame ?? mod.createSim ?? (typeof mod.default === 'function' ? mod.default : null) ?? Object.entries(mod).find(([k, v]) => /^create/.test(k) && typeof v === 'function')?.[1];
  if (typeof make !== 'function') { console.error(`${file} exports no simulation maker (createGame, createSim or a default function)`); process.exit(2); }
  if (!mod.advise && !mod.policy) console.error('note: the rules export no advise(report): nobody is playing, so every game only runs out its time');
  const measure = opt('measure', 'score');
  const result = balance(make, { seeds: Number(opt('seeds', 48)), seconds: Number(opt('seconds', 180)), policy: mod.advise ?? mod.policy ?? null, until: mod.done ?? mod.until ?? null, measure: (r) => ({ [measure]: r[measure] }) });
  const { ok, verdicts } = judge(result, { length: range(opt('length')), score: range(opt('score')), measure, spread: Number(opt('spread', 6)) });
  console.log(`Playtest: ${file}, ${result.runs.length} games`);
  for (const v of verdicts) console.log(`  ${v.ok ? 'ok ' : 'NO '} ${v.text}`);
  console.log(ok ? 'Balanced, by these targets.' : 'Not balanced yet.');
  process.exit(ok ? 0 : 1);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
