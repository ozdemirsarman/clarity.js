// The scene's component (World.clarity, as component-of.mjs lifts it out) run here as the page runs it, and written
// down: every call it makes on the camera, everything it tells the page (onStatus, onLoad), over a timeline of frames
// of uneven length with a player's controls, pausing, camera angles, a window turned upright and starting again.
// The component as js2gd carried it to Godot (world_auto.gd) has to do the same, frame for frame.
//   node --import ./tools/glue-register.mjs tools/trace-world.mjs <world.js lifted out> <skate source dir> <out.json>
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { pathToFileURL } from 'node:url';
const [worldFile, skate, out = 'game/world-trace.json'] = process.argv.slice(2);
globalThis.fetch = async () => ({ ok: true, blob: async () => ({}) });
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
globalThis.document = { hidden: false };
const resizers = [];
globalThis.ResizeObserver = class { constructor(f) { this.f = f; resizers.push(this); } observe() {} disconnect() { this.f = null; } };
const timers = [];
globalThis.setTimeout = (f, ms) => { const h = { f, ms, cleared: false }; timers.push(h); return h; };
globalThis.clearTimeout = (h) => { if (h) h.cleared = true; };
// the frame loop: callbacks the test drives, dt held under 0.1 s as in @ozsarman/clarityjs/game-loop
const frames = []; let elapsed = 0;
globalThis.__frame = (fn) => { const sub = { fn, dead: false }; frames.push(sub); return () => { sub.dead = true; }; };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-world-trace-'));
const src = fs.readFileSync(worldFile, 'utf8')
  .replace(/import\s*\{\s*frame\s*\}\s*from\s*['"]@ozsarman\/clarityjs\/game-loop['"]/, 'const frame=globalThis.__frame')
  .replace(/from\s*'\.\/([^']+)'/g, (m, f) => `from ${JSON.stringify(pathToFileURL(path.join(skate, f)).href)}`);
fs.writeFileSync(path.join(tmp, 'world.mjs'), src);
const { World } = await import(pathToFileURL(path.join(tmp, 'world.mjs')).href);

const W = 1280, H = 800;
const calls = [], statuses = [], loads = [];
let frameNo = 0;
const api = {
  canvas: { clientWidth: W, clientHeight: H },
  camera: { aspect: 1, fov: 50, perspective(fov, aspect, near, far) { this.fov = fov; this.aspect = aspect; calls.push([frameNo, 'perspective', fov, aspect, near, far]); }, place(eye, look) { calls.push([frameNo, 'place', ...eye, ...look]); } },
  invalidate() {}, render() {},
};
let controller = null, settings = { paused: false, soft: false, angle: 0 };
const sound = { update() {} };
const world = World(settings, (v) => loads.push([frameNo, v]), (c) => { controller = c; }, (v) => statuses.push([frameNo, v]), sound);
world.mount();
world.created(api);
await new Promise((r) => setImmediate(r));        // the parts are ready: what waited on them has run
// the timeline: frames of uneven length, and what a person does at some of them
const lengths = [1 / 60, 1 / 60, 1 / 144, 1 / 30, 1 / 60, 0.25, 1 / 90, 1 / 60, 1 / 120, 0.045];
const actions = {
  60: ['trick', 'ollie'], 100: ['steer', 1], 160: ['release'], 200: ['steer', -1], 240: ['release'], 260: ['trick', 'kickflip'],
  330: ['settings', { angle: 1 }], 420: ['settings', { angle: 2 }], 500: ['settings', { paused: true }], 540: ['same settings'],
  580: ['settings', { paused: false }], 620: ['resize', 800, 1200], 700: ['settings', { soft: true }], 760: ['settings', { soft: false, angle: 0 }],
  800: ['reset', true], 900: ['reset', false], 950: ['trick', 'ollie'], 1000: ['resize', 1920, 1080], 1100: ['read'],
};
const FRAMES = 1200, reads = [];
for (frameNo = 1; frameNo <= FRAMES; frameNo++) {
  const a = actions[frameNo];
  if (a) {
    if (a[0] === 'trick') controller.trick(a[1]);
    else if (a[0] === 'steer') controller.steer(a[1]);
    else if (a[0] === 'release') controller.release();
    else if (a[0] === 'reset') controller.reset(a[1]);
    else if (a[0] === 'read') reads.push([frameNo, controller.read()]);
    else if (a[0] === 'settings') { settings = { ...settings, ...a[1] }; world.props({ settings }); }
    else if (a[0] === 'resize') { api.canvas.clientWidth = a[1]; api.canvas.clientHeight = a[2]; for (const r of resizers) r.f?.([]); }
  }
  const dt = Math.min(Math.max(lengths[frameNo % lengths.length], 0), 0.1);
  elapsed += dt;
  for (const sub of [...frames]) if (!sub.dead) sub.fn(dt, elapsed);
}
world.cleanup();
fs.writeFileSync(out, JSON.stringify({ frames: FRAMES, lengths, actions, canvas: [W, H], calls, statuses, loads, reads }));
console.log(`world: ${FRAMES} frames, ${calls.filter((c) => c[1] === 'place').length} camera places, ${calls.filter((c) => c[1] === 'perspective').length} lens changes, ${statuses.length} notices to the page, loads ${JSON.stringify(loads.map((l) => l[1]))}`);
fs.rmSync(tmp, { recursive: true });
