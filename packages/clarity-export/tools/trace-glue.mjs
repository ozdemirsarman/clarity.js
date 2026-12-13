// What moves the picture each frame, run here for states the rules pass through, and written down:
// the rider's pose table, the shadow's strokes, the cloud banks, the roofs' places, the camera.
// The Godot side (skate_motion.gd) has to give the same numbers.   node --import ./tools/glue-register.mjs tools/trace-glue.mjs
import fs from 'node:fs';
const REPO = process.env.CLARITY_REPO || '/home/claude/clarity-dev', SKATE = REPO + '/website/demos-src/scenes/src/skate/';
globalThis.fetch = async () => ({ ok: true, blob: async () => ({}) });
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { newRide, pop, tickRide } = await import(SKATE + 'ride.js');
const { createRider } = await import(SKATE + 'rider.js');
const { createSky } = await import(SKATE + 'sky.js');
const { createRoofs } = await import(SKATE + 'roofs.js');
const rider = createRider(), sky = createSky(), roofs = createRoofs();
await sky.ready; await roofs.ready;
const [shadow, model, filings] = rider.root.children;
const banks = sky.root.children[1];

// the camera's sums, taken from the component as they are written there
const world = fs.readFileSync(SKATE + 'World.clarity', 'utf8');
const sums = world.slice(world.indexOf('const portrait='), world.indexOf('if(Math.abs(api.camera.aspect'));
const camera = new Function('ride', 'config', 'aspect', 'delta', 'memory', `let side=memory.side,crane=memory.crane;${sums};memory.side=side;memory.crane=crane;return {eye,look,fov}`);

const NUM = ['time', 'distance', 'x', 'lean', 'speed', 'ground', 'jump', 'air', 'push', 'land', 'grind', 'airTime', 'airLength', 'takeoff', 'steer', 'bail', 'bailAt', 'railFrom', 'score', 'cleared', 'grinds', 'eventId', 'eventTime', 'lastSeam'];
const samples = [];
function sample(s, config, aspect, memory) {
  const before = { ...memory };
  const cam = camera(s, config, aspect, 1 / 60, memory);
  const state = { ...s, camera: cam.eye, look: cam.look, aspect, fov: cam.fov, soft: config.soft };
  sky.update(state); roofs.update(state); rider.update(state);
  samples.push({
    state: Object.fromEntries([...NUM.map((k) => [k, s[k]]), ['trick', s.trick], ['auto', s.auto]]), config, aspect,
    pose: [...model.material.uniforms.tPose.value.data], wheelTurn: model.material.uniforms.wheelTurn.value, rider: [...rider.root.position],
    strokes: [...shadow.material.uniforms.strokes.value.data], course: shadow.material.uniforms.course.value, shadow: [...shadow.position],
    sparks: { visible: filings.visible, emission: [...filings.material.uniforms.emission.value], front: [...filings.material.uniforms.frontContact.value], rear: [...filings.material.uniforms.rearContact.value] },
    wind: [...banks.material.uniforms.wind.value], centers: [...banks.geometry.attributes.center.data], shapes: [...banks.geometry.attributes.shape.data],
    towers: roofs.root.children.map((g) => g.position[2]), tick: roofs.root.children[0].children[0].material.uniforms.tick.value, travel: roofs.root.children[0].children[0].material.uniforms.travel.value,
    before, eye: cam.eye, look: cam.look, fov: cam.fov,
  });
}
// the demonstration, then a ride by hand that bails, flips and grinds; three cameras, a wide and a tall window
for (const [auto, seconds, angle, aspect] of [[true, 24, 0, 1.6], [true, 12, 1, 1.6], [true, 12, 2, 0.6], [false, 30, 0, 1.78]]) {
  const s = newRide(auto), memory = { side: 0, crane: 0 }, config = { angle, soft: false, paused: false }; let done = '';
  for (let t = 1; t <= seconds * 120; t++) {
    if (!auto) { const p = s.distance % 72, lap = Math.floor(s.distance / 72); const target = p > 25 && p < 47.8 ? 1.42 : 0; s.steer = Math.abs(target - s.x) < 0.04 ? 0 : Math.sign(target - s.x); let which = '', style = 'ollie'; if (p > 18.2 && p < 20.8 && lap % 2 === 1) { which = 'a'; style = 'kickflip'; } if (p > 33.1 && p < 36.8) which = 'r'; if (p > 53.6 && p < 55.9) which = 'b'; if (which && done !== lap + which && pop(s, style)) done = lap + which; }
    tickRide(s, 1 / 120);
    if (t % 2 === 0) camera(s, config, aspect, 1 / 60, memory);           // the camera eases at the screen's pace
    if (t % 18 === 0) sample(s, config, aspect, memory);
  }
}
fs.writeFileSync(process.argv[2] || 'game/glue-trace.json', JSON.stringify({ samples }));
console.log(`${samples.length} frames written down: ${samples.filter((x) => x.sparks.visible).length} grinding, ${samples.filter((x) => x.state.bail > 0).length} bailing, ${samples.filter((x) => x.state.trick === 'kickflip').length} mid-kickflip`);
