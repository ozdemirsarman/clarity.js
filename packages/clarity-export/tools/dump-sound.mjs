// Clarity → Godot, the sounds: a scene's own sound code is run here, without a browser, with the rules of the
// game driving it, and every clip it makes (they are made from numbers, not files) is written out as a WAV.
//   node tools/dump-sound.mjs <sound.js> <factory> <rules.js> <outDir> [seconds]
// The rules module gives newRide(auto) and tickRide(state, dt); the factory's object has set(on) and update(state, paused).
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { pathToFileURL } from 'node:url';
const CLARITY = process.env.CLARITY_REPO || '/home/claude/clarity-dev';
const [soundFile, factory, rulesFile, outDir, seconds = '40'] = process.argv.slice(2);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-sound-'));
const synth = pathToFileURL(path.join(CLARITY, 'packages/clarity-audio/src/synth.js')).href;
fs.writeFileSync(path.join(tmp, 'audio.mjs'), `export { renderSound, soundLength, tune, sfx, noteToHz } from ${JSON.stringify(synth)};
export const made = new Map();
export const audio = { state: 'running', async unlock() {}, sound(pcm, o = {}) { const rec = { name: o.name, sampleRate: o.sampleRate ?? 44100, pcm, loop: false, starts: 0 }; made.set(o.name, rec);
  return { play(p = {}) { if (p.loop) rec.loop = true; rec.starts++; return { volume: p.volume ?? 1, rate: 1, pan: p.pan ?? 0, stop() {}, ended: new Promise(() => {}) }; } }; } };`);
fs.writeFileSync(path.join(tmp, 'sound.mjs'), fs.readFileSync(soundFile, 'utf8').replace(/from\s+['"]@clarity-js\/audio['"]/, `from './audio.mjs'`));
fs.writeFileSync(path.join(tmp, 'rules.mjs'), fs.readFileSync(rulesFile, 'utf8'));
globalThis.document = { hidden: false };
const { made } = await import(pathToFileURL(path.join(tmp, 'audio.mjs')).href);
const sound = (await import(pathToFileURL(path.join(tmp, 'sound.mjs')).href))[factory]();
const rules = await import(pathToFileURL(path.join(tmp, 'rules.mjs')).href);
await sound.set(true);
const state = rules.newRide(true), events = new Set();
for (let i = 0; i < Number(seconds) * 120; i++) { rules.tickRide(state, 1 / 120); if (state.event) events.add(state.event); sound.update(state, false); }
fs.mkdirSync(path.join(outDir, 'sound'), { recursive: true });
const list = [];
for (const rec of made.values()) {
  const slug = rec.name.replace(/^.*\/\s*/, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'), n = rec.pcm.length;
  const wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rec.sampleRate, 24); wav.writeUInt32LE(rec.sampleRate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, rec.pcm[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(path.join(outDir, 'sound', slug + '.wav'), wav);
  list.push({ name: rec.name, file: slug + '.wav', loop: rec.loop, frames: n, rate: rec.sampleRate, seconds: +(n / rec.sampleRate).toFixed(3), starts: rec.starts });
}
fs.writeFileSync(path.join(outDir, 'sound', 'sounds.json'), JSON.stringify(list, null, 1));
console.log(`sounds: ${list.length} clips from ${path.basename(soundFile)} over ${seconds} s of the ride (events heard: ${[...events].join(', ')})\n` + list.map(l => `  ${l.file}  ${l.seconds} s${l.loop ? '  loops' : ''}  started ${l.starts}×`).join('\n'));
fs.rmSync(tmp, { recursive: true });
