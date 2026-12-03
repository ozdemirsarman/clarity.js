/**
 * glTF and animation in @clarity-js/gl: a .glb written by hand (./glb-fixture.js) is read back
 * and everything in it is checked: the numbers however they were stored, the tree, the
 * materials, the skeleton, and the three ways a clip joins its keys. Drawing it with bones on a
 * real GPU is in tests/e2e (the glTF bench).
 */

import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';
import { makeGLB, faceGLB } from './glb-fixture.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, e = 1e-4) => Math.abs(a - b) <= e;
const close = (a, b, e = 1e-4) => a.length === b.length && Array.from(a).every((v, i) => near(v, b[i], e));
const picture = async () => ({ width: 2, height: 2, data: new Uint8Array(16).fill(255) });

let G = null;
const load = async (opts = {}, fixture = {}) => { G ||= (await glForTests()).G; return G.loadGLTF(makeGLB(fixture).glb, opts); };
/** Where the bones put a corner of a mesh, worked out here the way the vertex shader does. */
function skinned(mesh, corner) {
  const g = mesh.geometry.attributes, p = g.position.data.subarray(corner * 3, corner * 3 + 3), m = mesh.skin.matrices, out = [0, 0, 0];
  for (let k = 0; k < 4; k++) {
    const w = g.skinWeight.data[corner * 4 + k], o = g.skinIndex.data[corner * 4 + k] * 16;
    for (let r = 0; r < 3; r++) out[r] += w * (m[o + r] * p[0] + m[o + 4 + r] * p[1] + m[o + 8 + r] * p[2] + m[o + 12 + r]);
  }
  return out;
}

t('GL1: parseGLB splits a .glb into its JSON and its bytes, and says so when it is given something else', async () => {
  G ||= (await glForTests()).G;
  const { glb, json } = makeGLB(), parsed = G.parseGLB(glb);
  assertEqual(parsed.json.asset.version, '2.0'); assertEqual(parsed.json.nodes.length, 5);
  assertEqual(parsed.bin.byteLength >= json.buffers[0].byteLength, true, 'the bytes are all there');
  assertEqual(G.parseGLB(glb.buffer).json.meshes.length, 2, 'an ArrayBuffer is as good as bytes');
  let said = '';
  try { G.parseGLB(new Uint8Array(64)); } catch (e) { said = e.message; }
  assert(/not a \.glb/.test(said), 'garbage is refused: ' + said);
});

t('GL2: numbers come out right however they were stored: interleaved, normalised, sparse, a strip', async () => {
  const model = await load();
  const bar = model.find('Bar'), a = bar.geometry.attributes;
  assert(close(a.position.data, [-0.25, 0, 0, 0.25, 0, 0, -0.25, 1, 0, 0.25, 1, 0, -0.25, 2, 0, 0.25, 2, 0]), 'positions woven with normals are unwoven');
  assert(close(a.normal.data.subarray(0, 6), [0, 0, 1, 0, 0, 1]), 'and the normals');
  assert(a.uv.size === 2 && close(a.uv.data.subarray(0, 6), [0, 1, 1, 1, 0, 0.5], 1e-4), 'shorts become 0 … 1: ' + Array.from(a.uv.data.subarray(0, 6)));
  assert(a.color.data.length === 18 && close(a.color.data.subarray(0, 3), [1, 0, 0]) && close(a.color.data.subarray(12, 15), [0, 0, 1]), 'colours with alpha keep their three colours');
  assert(a.skinIndex.data instanceof Float32Array && a.skinIndex.size === 4 && a.skinIndex.data[9] === 1, 'bones are numbers the shader can read');
  for (let i = 0; i < 6; i++) assert(near(a.skinWeight.data[i * 4] + a.skinWeight.data[i * 4 + 1], 1, 1e-6), 'weights add up to one');
  assert(bar.geometry.index.data instanceof Uint16Array && bar.geometry.count === 12, 'four triangles by index');
  const flag = model.find('Flag').geometry;
  assert(close(flag.attributes.position.data.subarray(9, 12), [1, 1, 0]), 'the sparse value replaced the one underneath: ' + Array.from(flag.attributes.position.data.subarray(9, 12)));
  assertEqual(Array.from(flag.index.data).join(), '0,1,2,2,1,3', 'a strip becomes triangles that all face the same way');
  assert(!flag.attributes.normal && model.find('Flag').material.uniforms.uSurface.value[2] === 1, 'no normals: drawn faceted');
  model.dispose();
});

t('GL3: the tree, a node given as a matrix, the materials and how big the model is', async () => {
  const model = await load({ castShadow: true, receiveShadow: true, decodeImage: picture }, { png: new Uint8Array([1, 2, 3, 4]) });
  assertEqual(model.scene.children.map((n) => n.name).join(), 'Rig'); assertEqual(model.find('Rig').children.map((n) => n.name).join(), 'Bar,Root,Flag');
  assertEqual(model.find('Tip').parent.name, 'Root'); assertEqual(model.meshes.length, 2); assertEqual(model.names.join(), 'Bend,Hop,Sway');
  const flag = model.find('Flag');
  assert(close(flag.position, [4, 0.5, -1]) && close(flag.scale, [2, 2, 2]) && close(flag.quaternion, [0, 0, Math.SQRT1_2, Math.SQRT1_2]), 'a matrix is taken apart: ' + [flag.position, flag.scale, flag.quaternion].join(' | '));
  const cloth = model.find('Bar').material, u = cloth.uniforms;
  assert(close(u.uColor.value, [1, 0.5, 0.25]) && near(u.uSurface.value[0], 0.6) && u.uSurface.value[1] === 0 && u.uSurface.value[3] === 1, 'colour as light, roughness, metalness, shadows fall on it');
  assert(cloth.cull === 'none' && close(u.uEmissive.value, [0.1, 0, 0]), 'double-sided, and it glows a little');
  assert(u.tMap.value && u.tMap.value.format === 'srgb8' && u.tMap.value.width === 2 && u.tMap.value.filter === 'nearest' && u.tMap.value.wrap === 'clamp' && cloth.defines.MAP === 1, 'its picture is a texture of colours, sampled as the file asks');
  const net = flag.material;
  assert(net.defines.ALPHA_TEST === 1 && near(net.uniforms.uMaps.value[1], 0.4) && net.uniforms.uSurface.value[1] === 1 && !net.blend, 'a cut-out material, metal');
  assertEqual(model.find('Bar').layers & 2, 2, 'it casts shadows');
  const b = model.bounds;
  assert(close(b.min, [-0.25, 0, -1]) && close(b.max, [4, 2.5, 0]), 'bounds take every mesh where it stands: ' + b.min + ' … ' + b.max);
  const bare = await load();
  assert(!bare.find('Bar').material.uniforms.tMap && !bare.find('Bar').material.defines.MAP, 'no picture: the plain lit material'); assertEqual(bare.find('Bar').layers, 1);
  model.dispose(); bare.dispose();
});

t('GL4: a skeleton: at rest the bones leave the mesh where it is, and a bent joint carries its corners round', async () => {
  const model = await load(), bar = model.find('Bar'), skin = bar.skin;
  assertEqual(skin.joints.map((j) => j.name).join(), 'Root,Tip');
  model.scene.updateWorld(null); skin.update();
  assert(close(skin.matrices, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), 'bound and unmoved: every bone is the identity');
  const anim = G.createAnimator(model);
  anim.play('Bend', { loop: false, fade: 0 }); anim.update(1);
  model.scene.updateWorld(null); const v = skin.texture.version; skin.update();
  assert(skin.texture.version > v && skin.texture.format === 'rgba32f' && skin.texture.height === 2 && skin.texture.width === 4, 'the bones go to the shader as a float texture, a row each');
  assert(close(skinned(bar, 5), [-1, 1.25, 0]), 'the far corner swings a quarter turn about the joint: ' + skinned(bar, 5));
  assert(close(skinned(bar, 0), [-0.25, 0, 0]), 'the foot stays put');
  const mid = skinned(bar, 3);
  assert(mid[0] < 0.25 && mid[0] > -0.1 && mid[1] > 1, 'the corner at the joint is shared between the two bones: ' + mid);
  model.find('Rig').position = [5, 0, 0];
  model.scene.updateWorld(null); skin.update();
  assert(close(skinned(bar, 0), [4.75, 0, 0]), 'move the model and its skin goes with its bones');
  model.dispose();
});

t('GL5: a track is read between its keys in steps, along straight lines, and along a curve', async () => {
  const model = await load(), out = [0, 0, 0, 0];
  const [bend, hop, sway] = model.clips.map((c) => c.tracks[0]);
  assertEqual(model.clips[2].tracks.length, 1, 'a channel for morph weights is left out');
  assert(close(G.sample(bend, 0.5, out), [0, 0, Math.sin(Math.PI / 8), Math.cos(Math.PI / 8)]), 'half way through a quarter turn is an eighth');
  assert(close(G.sample(bend, 9, out), [0, 0, Math.SQRT1_2, Math.SQRT1_2]) && close(G.sample(bend, -1, out), [0, 0, 0, 1]), 'before the first key and after the last it holds them');
  assert(close(G.sample(hop, 0.49, out).slice(0, 3), [0, 0, 0]) && close(G.sample(hop, 0.5, out).slice(0, 3), [0, 1, 0]) && close(G.sample(hop, 0.99, out).slice(0, 3), [0, 1, 0]), 'steps hold a key until the next');
  // from 0 to 2 over two seconds, leaving at speed 2 and arriving at speed 4: Hermite gives 0.5 at the middle
  assert(near(G.sample(sway, 1, out)[0], 0.5) && near(G.sample(sway, 0, out)[0], 0) && near(G.sample(sway, 2, out)[0], 2), 'a curve through its keys with their slopes: ' + G.sample(sway, 1, out)[0]);
  const flip = { times: new Float32Array([0, 1]), values: new Float32Array([0, 0, 0, 1, 0, 0, -0.1, -0.995]), size: 4, mode: 'LINEAR' };
  assert(G.sample(flip, 0.5, out)[3] > 0.99, 'rotations take the short way round');
  model.dispose();
});

t('GL6: the animator plays, loops, ends, fades one clip into the next, and stands still again', async () => {
  const model = await load(), anim = G.createAnimator(model), tip = model.find('Tip'), root = model.find('Root'), done = [];
  anim.onFinish = (name) => done.push(name);
  assertEqual(anim.names.join(), 'Bend,Hop,Sway'); assertEqual(anim.play('Fly'), false, 'no such clip'); assertEqual(anim.current, null);
  assert(anim.play('Bend', { fade: 0 }) && anim.current === 'Bend' && anim.duration === 1);
  anim.update(0.5); assert(near(tip.quaternion[2], Math.sin(Math.PI / 8)));
  anim.update(0.75); assert(near(anim.time, 0.25) && anim.playing, 'it loops: ' + anim.time);
  anim.play('Bend', { loop: false, fade: 0 }); anim.update(2);
  assert(near(tip.quaternion[2], Math.SQRT1_2) && !anim.playing && done.join() === 'Bend', 'a clip that does not loop stops on its last key and says so');
  anim.update(1); assertEqual(done.length, 1, 'once');
  // fade to another clip: half way, the joint is between its bent pose and the rest it has in the new clip
  anim.play('Hop', { fade: 1 }); anim.update(0.5);
  assert(anim.fading && tip.quaternion[2] > 0.3 && tip.quaternion[2] < 0.45 && near(root.position[1], 0.5), 'half way through the fade: ' + tip.quaternion[2] + ', ' + root.position[1]);
  anim.update(0.6); assert(!anim.fading && near(tip.quaternion[2], 0) && near(root.position[1], 0), 'then the new clip alone (a hop is back on the ground at 1.1 s)');
  anim.speed = 2; anim.seek(0.2); anim.update(0.2); assert(near(anim.time, 0.6) && near(root.position[1], 1), 'speed, and seek');
  anim.stop(0); anim.update(0.1);
  assert(close(root.position, [0, 0, 0]) && close(tip.quaternion, [0, 0, 0, 1]) && anim.current === null, 'stopped: everything is where the file left it');
  // clips made by hand play the same way
  const node = new G.Node(), spin = G.createAnimator({ clips: [{ name: 'Rise', duration: 2, tracks: [{ node, path: 'position', times: [0, 2], values: [0, 0, 0, 0, 4, 0], mode: 'LINEAR', size: 3 }] }] });
  spin.play('Rise'); spin.update(0.5);
  assert(near(node.position[1], 1) && node.rest && node.quaternion, 'a clip written in code moves any node');
  model.dispose();
});

t('GL6b: any number of clips mixed by weight, kept in step or not, with what is left over standing still; a state machine walks, runs and jumps', async () => {
  const n = new G.Node(), line = (path, to, duration, size = 3) => ({ node: n, path, times: [0, duration], values: [...(size === 4 ? [0, 0, 0, 1] : path === 'scale' ? [1, 1, 1] : [0, 0, 0]), ...to], mode: 'LINEAR', size });
  const clips = [
    { name: 'Idle', duration: 1, tracks: [{ node: n, path: 'position', times: [0, 1], values: [0, 1, 0, 0, 1, 0], mode: 'LINEAR', size: 3 }] },      // stands a unit up
    { name: 'Walk', duration: 1, tracks: [line('position', [1, 0, 0], 1)] },                    // a unit along x in a second
    { name: 'Run', duration: 0.5, tracks: [line('position', [0, 0, 2], 0.5)] },                 // two along z in half a second
    { name: 'Jump', duration: 0.4, tracks: [line('scale', [1, 3, 1], 0.4)] },                   // stretches
    { name: 'Turn', duration: 1, tracks: [line('quaternion', [0, Math.SQRT1_2, 0, Math.SQRT1_2], 1, 4)] },   // a quarter turn
  ];
  const anim = G.createAnimator({ clips }), at = () => Array.from(n.position), weights = () => Object.entries(anim.weights).map(([k, v]) => k + ' ' + v.toFixed(3)).sort().join(', ');
  // two clips by weight
  assert(anim.mix({ Walk: 0.25, Run: 0.75 }, { fade: 0 }) && anim.current === 'Run', 'the heaviest is the one it speaks of');
  anim.update(0.25);
  assert(close(at(), [0.25 * 0.25, 0, 0.75 * 1]), 'a quarter of the walk and three quarters of the run: ' + at());
  assertEqual(weights(), 'Run 0.750, Walk 0.250');
  assertEqual(anim.mix({ Fly: 1 }), false, 'no such clip: nothing changes');
  // weights that leave room: the rest is the node standing still
  anim.mix({ Idle: 0.5 }, { fade: 0 }); anim.update(0);
  assert(close(at(), [0, 0.5, 0]), 'half a pose, half at rest: ' + at());
  // weights that add up to more than one share the pose
  anim.mix({ Idle: 2, Turn: 2 }, { fade: 0 }); anim.update(1 / 3);
  assert(close(at(), [0, 0.5, 0]) && near(n.quaternion[1], Math.sin(Math.PI / 12 / 2)), 'two at half each (a turn only half given is half as far): ' + n.quaternion[1]);
  // three at once
  anim.mix({ Idle: 0.2, Walk: 0.3, Run: 0.5 }, { fade: 0 }); anim.update(0.25);
  assert(close(at(), [0.3 * 0.25, 0.2, 0.5 * 1]), 'three clips: ' + at());
  // kept in step: a walk of one second and a run of half a second come round together, in the time their mix takes
  anim.stop(0); anim.update(0);
  anim.mix({ Walk: 0.5, Run: 0.5 }, { fade: 0, sync: true }); anim.update(0.375);
  assert(close(at(), [0.5 * 0.5, 0, 0.5 * 1]), 'half a beat of 0.75 s: both are half way through: ' + at());
  anim.stop(0); anim.update(0);
  anim.mix({ Walk: 0.5, Run: 0.5 }, { fade: 0 }); anim.update(0.375);
  assert(close(at(), [0.5 * 0.375, 0, 0.5 * 1.5]), 'not in step: each at its own speed: ' + at());
  // a fade between mixes, and weights moved on the way without starting over
  anim.stop(0); anim.update(0); anim.play('Idle', { fade: 0 }); anim.update(0);
  anim.mix({ Walk: 1 }, { fade: 1 }); anim.update(0.5);
  assertEqual(weights(), 'Idle 0.500, Walk 0.500', 'half way');
  anim.mix({ Walk: 0.5, Run: 0.5 }); anim.update(0);
  assertEqual(weights(), 'Idle 0.500, Walk 0.500', 'new ends, and nothing jumps');
  assert(anim.fading, 'still on the way');
  anim.update(0.5);
  assertEqual(weights(), 'Run 0.500, Walk 0.500', 'they arrive when the fade would have');
  anim.mix({ Run: 1 }); anim.update(0);
  assertEqual(weights(), 'Run 1.000', 'when nothing is on the way, they are where you say at once');
  anim.play('Idle', { fade: 0.2 }); anim.update(0.1); anim.play('Turn', { fade: 0.2 }); anim.update(0);
  assert(near(anim.weights.Run, 0.5) && near(anim.weights.Idle, 0.5), 'a third clip asked for in the middle of a fade: nothing jumps: ' + weights());
  anim.update(0.2);
  assertEqual(weights(), 'Turn 1.000', 'and it ends on the last one');

  // a state machine: idle, a mix of walk and run that follows speed, and a jump that goes back
  const body = new G.Node(), track = (name, y, duration) => ({ name, duration, tracks: [{ node: body, path: 'position', times: [0, duration], values: [0, y, 0, 0, y, 0], mode: 'LINEAR', size: 3 }] });
  const animator = G.createAnimator({ clips: [track('Idle', 1, 1), track('Walk', 2, 1), track('Run', 4, 0.5), track('Jump', 8, 0.4)] }), log = [];
  const gait = G.createStateMachine(animator, {
    start: 'idle',
    states: { idle: 'Idle', move: { mix: (p) => ({ Walk: 1 - p.speed, Run: p.speed }), fade: 0.2 }, jump: { clip: 'Jump', loop: false, then: 'move', fade: 0.1 } },
    moves: [
      { from: 'idle', to: 'move', when: (p) => p.speed > 0.05 },
      { from: 'move', to: 'idle', when: (p) => p.speed <= 0.05 },
      { from: ['idle', 'move'], to: 'jump', when: (p) => p.jump, fade: 0.1 },
    ],
    params: { speed: 0, jump: false },
  });
  gait.onChange = (to, from) => log.push(from + '>' + to);
  gait.update(0.1);
  assert(gait.state === 'idle' && near(body.position[1], 1) && animator.current === 'Idle', 'it starts where it is told to, at once');
  gait.set({ speed: 0.5 }); gait.update(0.1);
  assert(gait.state === 'move' && animator.fading && body.position[1] > 1 && body.position[1] < 3, 'a walk begins, fading in: ' + body.position[1]);
  gait.update(0.1); gait.update(0);
  assert(!animator.fading && near(body.position[1], 0.5 * 2 + 0.5 * 4), 'half walk, half run: ' + body.position[1]);
  gait.params.speed = 1; gait.update(0.05);
  assert(near(body.position[1], 4) && near(animator.weights.Run, 1), 'the weights follow the speed: ' + body.position[1]);
  gait.params.speed = 0.25; gait.update(0.05);
  assert(near(body.position[1], 0.75 * 2 + 0.25 * 4), 'down again: ' + body.position[1]);
  gait.params.jump = true; gait.update(0.05); gait.params.jump = false;
  assert(gait.state === 'jump' && gait.time < 0.06, 'a jump from a walk');
  gait.update(0.1);
  assert(near(body.position[1], 8) && animator.current === 'Jump' && animator.playing, 'in the air: ' + body.position[1]);
  gait.update(0.3); gait.update(0.01);
  assert(gait.state === 'move', 'the jump ended and it went on to where the state said: ' + gait.state);
  gait.update(0.2); gait.update(0);
  assert(near(body.position[1], 0.75 * 2 + 0.25 * 4), 'walking as before: ' + body.position[1]);
  gait.set({ speed: 0 }); gait.update(0.01);
  assertEqual(gait.state, 'idle', 'standing again');
  assert(gait.go('jump', 0) && gait.state === 'jump' && !gait.go('fly'), 'go(): by hand, whatever the moves say; a state that is not there is refused');
  assertEqual(log.join(' '), 'null>idle idle>move move>jump jump>move move>idle idle>jump', 'every change was told');
});

t('GL7: files in pieces, files that cannot be read, and a model drawn through the renderer', async () => {
  const { json, bin } = makeGLB();
  // a .gltf: JSON with its bytes in a data URI, or beside it
  const b64 = Buffer.from(bin).toString('base64');
  const inline = await G.loadGLTF({ ...json, buffers: [{ byteLength: bin.byteLength, uri: 'data:application/octet-stream;base64,' + b64 }] });
  assertEqual(inline.meshes.length, 2);
  const asked = [];
  const beside = await G.loadGLTF(new TextEncoder().encode(JSON.stringify({ ...json, buffers: [{ byteLength: bin.byteLength, uri: 'fixture.bin' }] })), {
    baseUrl: 'https://example.test/models/fixture.gltf', fetch: async (url) => { asked.push(url); return { ok: true, arrayBuffer: async () => bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) }; },
  });
  assertEqual(asked.join(), 'https://example.test/models/fixture.bin', 'other files are looked for beside the model'); assertEqual(beside.clips.length, 3);
  let said = '';
  // a mesh packed by Draco is opened: the same triangles, with the same numbers at their corners, as the same model unpacked
  {
    const { squaresModel } = await import('./draco-fixture.js'), { tinyGLB } = await import('./glb-fixture.js');
    for (const walk of ['standard', 'valence']) {
      const plain = await G.loadGLTF(squaresModel(tinyGLB).glb), packed = await G.loadGLTF(squaresModel(tinyGLB, { packed: true, walk }).glb);
      const A = plain.find('squares').geometry, B = packed.find('squares').geometry;
      // a corner is known by where it lies on the sheet and by its colour; a triangle by its three corners, from the least on
      const read = (g) => { const tris = new Map(), at = new Map(), a = g.attributes, ix = g.index.data; for (let f = 0; f < ix.length; f += 3) { const tri = [0, 1, 2].map((k) => { const p = ix[f + k], key = [Math.round(a.position.data[p * 3] * 100), Math.round(a.position.data[p * 3 + 1] * 100), ...Array.from(a.color.data.subarray(p * 3, p * 3 + 3)).map((x) => Math.round(x * 1000))].join(); at.set(key, [a.position.data[p * 3 + 2], ...a.normal.data.subarray(p * 3, p * 3 + 3)]); return key; }), first = tri.indexOf(tri.slice().sort()[0]); tris.set([tri[first], tri[(first + 1) % 3], tri[(first + 2) % 3]].join(' → '), 1); } return { tris, at }; };
      const want = read(A), got = read(B);
      assertEqual(B.attributes.position.data.length, A.attributes.position.data.length, `${walk}: as many points as the plain model has`); assertEqual(B.index.data.length, A.index.data.length);
      assert(want.tris.size === A.index.data.length / 3 && got.tris.size === want.tris.size && [...got.tris.keys()].every((k) => want.tris.has(k)), `${walk}: every triangle of the packed model is a triangle of the plain one, wound the same way, with its colours: ${[...got.tris.keys()].find((k) => !want.tris.has(k))}`);
      for (const [key, v] of got.at) assert(close(v, want.at.get(key), 2e-3), `${walk}: the height and the normal at ${key}: ${v} for ${want.at.get(key)}`);
      assert(B.attributes.position.data.some((x) => x !== 0) && packed.bounds && Math.abs(packed.bounds.radius - plain.bounds.radius) < 1e-3, 'and its bounds are the plain model\'s');
      plain.dispose(); packed.dispose();
    }
    const old = squaresModel(tinyGLB, { packed: true }).glb, at = old.findIndex((b, i) => b === 68 && old[i + 1] === 82 && old[i + 2] === 65 && old[i + 3] === 67 && old[i + 4] === 79);
    old[at + 5] = 1;                                 // the mesh says it is of Draco's version 1.2
    try { said = ''; await G.loadGLTF(old); } catch (e) { said = e.message; }
    assert(/decodeDraco: a file of Draco's version 1\.2: only 2\.2 is read/.test(said), 'a model whose packed mesh is of an old version says so: ' + said);
  }
  try { said = ''; await G.loadGLTF({ nodes: [] }); } catch (e) { said = e.message; }
  assert(/not glTF/.test(said)); 
  try { said = ''; await G.loadGLTF('missing.glb', { fetch: async () => ({ ok: false, status: 404 }) }); } catch (e) { said = e.message; }
  assert(/404/.test(said), 'a missing file: ' + said);
  // drawn: the stand-in context has no shaders, so this is the path, not the picture (tests/e2e draws it for real)
  const kit = await glForTests(), canvas = { width: 64, height: 64, addEventListener() {}, getContext() { return kit.fakeGL(canvas); } };
  const renderer = G.createRenderer(canvas), camera = new G.Camera();
  camera.perspective(50, 1, 0.1, 100); camera.place([0, 1, 5], [0, 1, 0]);
  const before = renderer.stats.calls;
  renderer.render(inline.scene, camera);
  assertEqual(renderer.stats.calls - before, 2, 'both meshes are drawn');
  inline.dispose(); beside.dispose();
});

t('GL8: a lost context that comes back: programs, geometry, textures and targets are made again, in place', async () => {
  const kit = await glForTests(), GL = kit.G;
  const listeners = {}, made = {};
  const canvas = { width: 64, height: 64, addEventListener(type, fn) { listeners[type] = fn; }, getContext() { return gl; } };
  const inner = kit.fakeGL(canvas);
  const gl = new Proxy(inner, { get(target, k) { const v = target[k]; if (typeof k === 'string' && k.startsWith('create') && typeof v === 'function') return (...a) => { made[k] = (made[k] ?? 0) + 1; return v(...a); }; return v; } });
  const renderer = GL.createRenderer(canvas), lights = GL.createLights(), camera = new GL.Camera();
  const mesh = new GL.Node(new GL.Geometry({ attributes: { position: { data: new Float32Array(GL.box(1, 1, 1)) } } }), GL.standard(lights, {}));
  const picture = renderer.texture({ width: 2, height: 2, data: new Uint8Array(16) });
  const target = renderer.target(8, 8, { depth: true });
  renderer.render(mesh, camera);
  const first = { ...made }, handles = { picture: picture.tex, fbo: target.fbo, colour: target.texture.tex };
  assert(first.createProgram === 1 && first.createVertexArray === 1 && first.createTexture === 2 && first.createFramebuffer === 1, 'made once: ' + JSON.stringify(first));

  let prevented = false, told = 0;
  const stop = renderer.onRestore(() => { told++; });
  listeners.webglcontextlost({ preventDefault() { prevented = true; } });
  assert(prevented, 'the loss is accepted (preventDefault), or the browser would never give the context back');
  assertEqual(renderer.lost, true);
  const draws = inner.log.draws;
  renderer.render(mesh, camera);
  assertEqual(inner.log.draws, draws, 'nothing is drawn while there is no context');

  listeners.webglcontextrestored();
  assertEqual(renderer.lost, false); assertEqual(renderer.stats.restored, 1); assertEqual(told, 1, 'onRestore is told');
  assert(made.createTexture === 4 && made.createFramebuffer === 2 && made.createRenderbuffer === 2, 'textures and the target are made again at once: ' + JSON.stringify(made));
  assert(picture.tex !== handles.picture && target.fbo !== handles.fbo && target.texture.tex !== handles.colour, 'the same objects hold the new handles, so whoever kept them keeps working');
  renderer.render(mesh, camera);
  assert(made.createProgram === 2 && made.createVertexArray === 2, 'the program and the geometry are made again when next drawn: ' + JSON.stringify(made));
  assertEqual(inner.log.draws, draws + 1, 'and the mesh is drawn');
  stop(); listeners.webglcontextlost({ preventDefault() {} }); listeners.webglcontextrestored();
  assertEqual(told, 1, 'onRestore returns the way to stop listening');
});

t('GL10: other shapes of a mesh (morph targets): two nodes wear one mesh at different weights, a name sets a shape, a clip moves the weights, and four weights are not taken for a rotation', async () => {
  G ||= (await glForTests()).G;
  const model = await G.loadGLTF(faceGLB()), face = model.find('Face'), twin = model.find('Twin'), four = model.find('Four');
  const P = (n) => n.geometry.attributes.position.data, N = (n) => n.geometry.attributes.normal.data;
  assertEqual(model.morphs.join(), 'smile,blink,morph 1,morph 2,morph 3,morph 4', 'the shapes by name; a mesh that names none has them numbered');
  assert(face.geometry !== twin.geometry && face.geometry.morph && twin.geometry.morph.position.length === 2, 'each node has the mesh to itself: their shapes differ');
  assert(close(face.weights, [0, 0.5]) && close(twin.weights, [1, 0]), 'the mesh\'s own weights, or the node\'s where it has them');
  assert(close(P(face), [-1.5, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 'half a blink: the first corner is pulled half way: ' + Array.from(P(face)));
  assert(close(P(twin), [-1, 0, 0, 1, 0, 0, -1, 1.5, 0, 1, 1.5, 0]) && close(N(twin).subarray(0, 3), [0, 0.2, 1]), 'a whole smile: the top corners are lifted and the normals lean');
  assert(near(twin.geometry.bounds.max[1], 1.5) && near(face.geometry.bounds.min[0], -1.5), 'the box it fits in follows');

  // by name: every mesh that has the shape
  const v0 = face.geometry.attributes.position.version;
  assert(model.morph('smile', 0.5) === model && model.morph('smile') === 0.5 && model.morph('frown') === 0, 'morph(name, value), and morph(name) to read');
  assert(close(face.weights, [0.5, 0.5]) && close(twin.weights, [0.5, 0]) && close(P(face), [-1.5, 0, 0, 1, 0, 0, -1, 1.25, 0, 1, 1.25, 0]) && close(P(twin).subarray(6, 9), [-1, 1.25, 0]), 'both faces smile half way');
  assert(face.geometry.attributes.position.version > v0 && face.geometry.attributes.position.dynamic, 'and the corners are sent to the GPU again');
  const v1 = face.geometry.attributes.position.version; face.blend();
  assertEqual(face.geometry.attributes.position.version, v1, 'weights that have not changed move nothing');
  // without a model: any geometry that has shapes
  G.blendShapes(four.geometry, [0, 0, 1, 0]);
  assert(near(P(four)[8], 1) && near(P(four)[2], 0), 'blendShapes(geometry, weights)');

  // a clip moves the weights; what it does not move stays as it was set
  const anim = G.createAnimator(model);
  assertEqual(anim.names.join(), 'Grin,Count');
  anim.play('Grin', { fade: 0 }); anim.update(0.5);
  assert(close(face.weights, [0.5, 0.125]) && close(P(face), [-1.125, 0, 0, 1, 0, 0, -1, 1.25, 0, 1, 1.25, 0]), 'half way through the grin: ' + Array.from(face.weights));
  assert(close(twin.weights, [0.5, 0]), 'the twin is not in the clip');
  anim.play('Count', { fade: 0 }); anim.update(0.5);
  assert(close(four.weights, [0.5, 0, 0, 0]) && near(P(four)[2], 0.5) && near(P(four)[8], 0), 'four weights go along a straight line, not round a sphere: ' + Array.from(four.weights));
  assert(close(face.weights, [0.5, 0.5]) && near(P(face)[0], -1.5), 'and the face, no longer in a clip, is back as it was set');
  model.dispose();
});

t('GL11: the cameras and the lights kept in a file are given with their nodes and their numbers', async () => {
  G ||= (await glForTests()).G;
  const model = await G.loadGLTF(faceGLB());
  const eye = model.cameras[0];
  assert(model.cameras.length === 1 && eye.node === model.find('Eye') && eye.type === 'perspective' && near(eye.fov, 60) && eye.aspect === 1.5 && eye.near === 0.1 && eye.far === 50, 'a camera: its node says where it is, and the field of view is in degrees: ' + JSON.stringify({ ...eye, node: 0 }));
  assert(near(eye.node.position[2], 5), 'where it stands');
  const [lamp, sun] = model.lights;
  assert(model.lights.length === 2 && lamp.node === model.find('Lamp') && lamp.type === 'spot' && lamp.name === 'spot' && close(lamp.color, [1, 0.5, 0.25]) && lamp.intensity === 40 && lamp.range === 9 && lamp.inner === 0.2 && lamp.outer === 0.5, 'a spot light: ' + JSON.stringify({ ...lamp, node: 0 }));
  assert(sun.type === 'directional' && close(sun.color, [1, 1, 1]) && sun.intensity === 3 && sun.range === 0 && sun.node === model.find('Sun'), 'a sun, with what the file leaves out filled in');
  const plain = await load();
  assert(plain.cameras.length === 0 && plain.lights.length === 0 && plain.morphs.length === 0 && plain.morph('smile') === 0, 'a file with none of these has empty lists');
  model.dispose(); plain.dispose();
});

t('GL12: a picture can ask for more looks along a slope (anisotropy), and a model\'s occlusion picture is read with its strength', async () => {
  const kit = await glForTests(); G ||= kit.G;
  // by hand, on the fake context: the extension is asked for and given no more than the GPU has
  const canvas = { width: 4, height: 4, addEventListener() {}, getContext: () => gl }, calls = [];
  const gl = new Proxy({ canvas, TEXTURE_2D: 1, getExtension: (n) => (n === 'EXT_texture_filter_anisotropic' ? { TEXTURE_MAX_ANISOTROPY_EXT: 77, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 78 } : {}), getParameter: (p) => (p === 78 ? 4 : 0),
    texParameterf: (target, name, value) => calls.push([name, value].join()), createTexture: () => ({}), getShaderPrecisionFormat: () => ({ precision: 23 }) }, { get: (o, k) => (k in o ? o[k] : typeof k === 'string' && k === k.toUpperCase() ? 0 : () => null) });
  const renderer = G.createRenderer(canvas);
  renderer.texture({ width: 2, height: 2, data: new Uint8Array(16), mipmap: true, anisotropy: 16 });
  assertEqual(calls.join(' '), '77,4', 'sixteen were asked for; this GPU has four');
  calls.length = 0;
  renderer.texture({ width: 2, height: 2, data: new Uint8Array(16), mipmap: true });
  renderer.texture({ width: 2, height: 2, data: new Uint8Array(16), anisotropy: 8 });
  renderer.texture({ width: 2, height: 2, data: new Uint8Array(16), mipmap: true, filter: 'nearest', anisotropy: 8 });
  assertEqual(calls.length, 0, 'none by default, and none without smaller copies or for a picture that is not smoothed');
  assertEqual(new G.Texture({ width: 1, data: null }).anisotropy + ' ' + new G.Texture({ width: 1, data: null, anisotropy: 8 }).anisotropy, '1 8');
  // a model: the occlusion picture and its strength reach the material; loadGLTF's anisotropy reaches its pictures
  const png = new Uint8Array([1, 2, 3]);
  const base = makeGLB({ png }), json = JSON.parse(JSON.stringify(base.json));
  const mat = json.materials.find((m) => m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorTexture) || json.materials[0];
  mat.pbrMetallicRoughness ||= {}; mat.pbrMetallicRoughness.baseColorTexture ||= { index: 0 };
  mat.occlusionTexture = { index: 0, strength: 0.4 };
  const model = await G.loadGLTF({ json, bin: base.bin }, { decodeImage: picture, anisotropy: 8 });
  const worn = model.materials.find((m) => m.uniforms.tOcclusionMap && m.uniforms.tOcclusionMap.value);
  assert(worn && worn.defines.OCCLUSION_MAP === 1 && Math.abs(worn.uniforms.uOcclusion.value - 0.4) < 1e-6, 'the occlusion picture and how much of it');
  assert(worn.uniforms.tMap.value.anisotropy === 8 && worn.uniforms.tOcclusionMap.value.anisotropy === 8 && worn.uniforms.tOcclusionMap.value.format === 'rgba8', 'its pictures ask for the looks the page asked for; occlusion is numbers, not colours');
  const plain = await load({}, { png });
  assert(plain.materials.every((m) => !m.defines || !m.defines.OCCLUSION_MAP), 'a model without one has none');
  model.dispose(); plain.dispose();
});

t('GL13: richer surfaces: a coat and a sheen on top of the pictured shader, a model\'s own, a cartoon, a ball lit by a picture, and a shape as its wires', async () => {
  const kit = await glForTests(); G ||= kit.G;
  const lights = G.createLights();
  // a coat and a sheen: the pictured shader with more in the three places it leaves
  const car = G.physical(lights, { color: '#b00020', roughness: 0.6, clearcoat: 1, clearcoatRoughness: 0.03, sheen: '#ffffff', sheenRoughness: 0.4 });
  assert(car.fragment.includes('coatGlint') && car.fragment.includes('vec3 Ng = N;') && !car.fragment.includes('/*more-'), 'the shader has the coat, off the shape\'s own normal');
  assert(close(car.uniforms.uCoat.value, [1, 0.03, 0.4, 0]) && close(car.uniforms.uSheen.value, [1, 1, 1]) && close(car.uniforms.uSurface.value.slice(0, 2), [0.6, 0]), 'its numbers, and standard\'s still');
  car.set({ clearcoat: 0.5, sheen: '#000000', roughness: 0.2 });
  assert(close(car.uniforms.uCoat.value, [0.5, 0.03, 0.4, 0]) && close(car.uniforms.uSheen.value, [0, 0, 0]) && near(car.uniforms.uSurface.value[0], 0.2), 'set() changes them');
  assert(!G.textured(lights, {}).fragment.includes('coatGlint') && G.textured(lights, {}).fragment.includes('/*more-use*/'), 'a pictured surface without them carries none of it');
  // with surroundings, the coat mirrors them: the shader is told they are there
  const lit = G.createLights(), before = G.physical(lit, { clearcoat: 1 });
  G.useEnvironment(lit, G.createEnvironment(() => [1, 1, 1], { size: 8, levels: 2, samples: 2 }));
  const after = G.physical(lit, { clearcoat: 1 });
  assert(before.defines.ENV === 1 && after.defines.ENV === 1 && after.fragment.includes('envMirror(reflect(-V, N), rough)'), 'both the one made before the surroundings and the one made after');
  after.set({ map: new G.Texture({ width: 1, data: new Uint8Array(4) }) });
  assert(after.defines.ENV === 1 && after.defines.MAP === 1, 'and it stays told when its pictures change');
  // a model with KHR_materials_clearcoat and KHR_materials_sheen
  const base = makeGLB(), json = JSON.parse(JSON.stringify(base.json));
  json.materials[0].extensions = { ...(json.materials[0].extensions || {}), KHR_materials_clearcoat: { clearcoatFactor: 0.8, clearcoatRoughnessFactor: 0.1 }, KHR_materials_sheen: { sheenColorFactor: [0.2, 0.4, 0.6], sheenRoughnessFactor: 0.7 } };
  if (json.materials[0].extensions.KHR_materials_unlit) delete json.materials[0].extensions.KHR_materials_unlit;
  const model = await G.loadGLTF({ json, bin: base.bin }, { decodeImage: picture });
  const worn = model.materials.find((m) => m.uniforms.uCoat);
  assert(worn && close(worn.uniforms.uCoat.value, [0.8, 0.1, 0.7, 0]) && close(worn.uniforms.uSheen.value, [0.2, 0.4, 0.6]), 'a model\'s coat and sheen are read: ' + (worn && Array.from(worn.uniforms.uCoat.value)));
  assertEqual(model.materials.filter((m) => m.uniforms.uCoat).length, 1, 'only the material that has them');
  model.dispose();
  // and one with KHR_materials_iridescence and KHR_materials_anisotropy
  const json2 = JSON.parse(JSON.stringify(base.json));
  json2.materials[0].extensions = { KHR_materials_iridescence: { iridescenceFactor: 0.9, iridescenceIor: 1.45, iridescenceThicknessMinimum: 120, iridescenceThicknessMaximum: 380 }, KHR_materials_anisotropy: { anisotropyStrength: 0.6, anisotropyRotation: Math.PI / 2 } };
  const filmed = await G.loadGLTF({ json: json2, bin: base.bin }, { decodeImage: picture }), oily = filmed.materials.find((m) => m.uniforms.uFilm);
  assert(oily && close(oily.uniforms.uFilm.value, [0.9, 1.45, 380, 0]) && close(oily.uniforms.uBrush.value, [0.6, 0, 1, 0]) && oily.defines.IRIDESCENCE === 1 && oily.defines.ANISOTROPY === 1, 'a model\'s film and brushing are read: ' + (oily && [Array.from(oily.uniforms.uFilm.value), Array.from(oily.uniforms.uBrush.value)].join(' · ')));
  filmed.dispose();
  // light goes through it: KHR_materials_transmission, with _ior and _volume, makes the material glass, as glass() does
  const json3 = JSON.parse(JSON.stringify(base.json));
  json3.materials[0].extensions = { KHR_materials_transmission: { transmissionFactor: 1 }, KHR_materials_ior: { ior: 1.33 }, KHR_materials_volume: { thicknessFactor: 0.4, attenuationColor: [0.5, 1, 1] } };
  json3.materials[0].pbrMetallicRoughness = { ...(json3.materials[0].pbrMetallicRoughness || {}), baseColorFactor: [0.8, 1, 1, 1], roughnessFactor: 0.2 };
  const wet = await G.loadGLTF({ json: json3, bin: base.bin }, { decodeImage: picture }), water = wet.materials.find((m) => m.glass);
  assert(water && water.glass.ior === 1.33 && water.glass.thickness === 0.4 && close(water.glass.tint, [0.4, 1, 1]) && Math.abs(water.glass.frost - 0.2) < 1e-6 && water.blend === 'alpha' && Math.abs(water.uniforms.uOpacity.value - 0.15) < 1e-6, 'a model\'s water: bent by its ior over its thickness, in its colour, blurred by its roughness; its own surface keeps a little of itself: ' + JSON.stringify(water && water.glass));
  assertEqual(wet.materials.filter((m) => m.glass).length, 1, 'only the material that lets light through');
  wet.dispose();
  {
  // the colours part in it (KHR_materials_dispersion)
  const json3b = JSON.parse(JSON.stringify(json3)); json3b.materials[0].extensions.KHR_materials_dispersion = { dispersion: 0.4 };
  const prism = await G.loadGLTF({ json: json3b, bin: base.bin }, { decodeImage: picture });
  assertEqual(prism.materials.find((m) => m.glass).glass.dispersion + ' ' + water.glass.dispersion, '0.4 0', 'a model\'s glass parts its colours as the file says; another does not');
  prism.dispose();
  // how strongly what is not a metal throws light back (KHR_materials_specular, KHR_materials_ior), and physical()'s own words for it
  const f0 = (m) => Array.from(m.uniforms.uF0More.value).map((v) => +(v + 0.04).toFixed(5));
  assertEqual(f0(G.physical(lights, {})).join(), '0.04,0.04,0.04', 'by itself a surface throws back a twenty-fifth, as every other does');
  assertEqual(G.createLights().uniforms.uF0More.value.join(), '0,0,0', 'and every other surface is told nothing more than that');
  assert(close(f0(G.physical(lights, { ior: 2.4 })), [0.16955, 0.16955, 0.16955], 1e-4) && close(f0(G.physical(lights, { ior: 1.33 })), [0.02006, 0.02006, 0.02006], 1e-4), 'ior: a diamond throws back a sixth, water a fiftieth');
  assert(close(f0(G.physical(lights, { specular: 0.5, specularColor: [1, 0.5, 0] })), [0.02, 0.01, 0]) && close(f0(G.physical(lights, { specular: 0 })), [0, 0, 0]), 'specular: weaker, and coloured; none at all');
  const json4 = JSON.parse(JSON.stringify(base.json));
  json4.materials[0].extensions = { KHR_materials_specular: { specularFactor: 0.25, specularColorFactor: [1, 1, 0.5] }, KHR_materials_ior: { ior: 1.8 } };
  const dull = await G.loadGLTF({ json: json4, bin: base.bin }, { decodeImage: picture }), satin = dull.materials.find((m) => m.uniforms.uCoat);
  const back = ((1.8 - 1) / (1.8 + 1)) ** 2 * 0.25;
  assert(satin && !satin.glass && close(f0(satin), [back, back, back * 0.5], 1e-4), 'a model\'s: its ior, weakened and coloured as it says: ' + (satin && f0(satin)));
  dull.dispose();
  // pictures of the coat and of the film
  const pic = new G.Texture({ width: 1, data: new Uint8Array(4) }), pic2 = new G.Texture({ width: 1, data: new Uint8Array(4) });
  const lacquer = G.physical(lights, { clearcoat: 1, clearcoatMap: pic, iridescence: 1, iridescenceThickness: 600, iridescenceThicknessMinimum: 150, iridescenceThicknessMap: pic2 });
  assert(lacquer.defines.COAT_MAP === 1 && lacquer.defines.FILM_MAP === 1 && lacquer.uniforms.tCoatMap.value === pic && lacquer.uniforms.tFilmMap.value === pic2, 'the pictures are the shader\'s');
  assertEqual(Array.from(lacquer.uniforms.uCoatMap.value).join() + ' ' + Array.from(lacquer.uniforms.uFilmMap.value).join(), '1,0 0,1,150', 'the coat\'s picture says how much and not how rough; the film\'s how thick, from 150 nanometres, and not how much');
  lacquer.set({ clearcoatRoughnessMap: pic, clearcoatMap: null, iridescenceMap: pic2 });
  assertEqual(Array.from(lacquer.uniforms.uCoatMap.value).join() + ' ' + Array.from(lacquer.uniforms.uFilmMap.value).join(), '0,1 1,1,150', 'set(): the other of each pair');
  lacquer.set({ clearcoatRoughnessMap: null, iridescence: 0 });
  assert(!lacquer.defines.COAT_MAP && !lacquer.defines.FILM_MAP && !lacquer.defines.IRIDESCENCE, 'taken away, and with no film its picture is no lines in the shader: ' + Object.keys(lacquer.defines));
  for (const m of [G.physical(lights, { clearcoat: 1, clearcoatMap: pic, clearcoatRoughnessMap: pic, iridescence: 1, iridescenceMap: pic, iridescenceThicknessMap: pic, anisotropy: 0.4 })]) {
    const wgsl = (await import('../../packages/clarity-gl/src/wgsl.js')).translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines });
    assert(wgsl.fragment.length > 500 && wgsl.samplers.some((x) => x.name === 'tCoatMap') && wgsl.samplers.some((x) => x.name === 'tFilmMap'), 'both renderers\' compilers take the shader with every picture in it');
  }
  // a model's: one picture for how much coat and how rough (as files keep them), one for the film's thickness
  const json5 = JSON.parse(JSON.stringify(base.json)), tex = json5.materials[0].pbrMetallicRoughness?.baseColorTexture;
  if (tex) {
    json5.materials[0].extensions = { KHR_materials_clearcoat: { clearcoatFactor: 1, clearcoatTexture: { index: tex.index }, clearcoatRoughnessTexture: { index: tex.index } }, KHR_materials_iridescence: { iridescenceFactor: 1, iridescenceThicknessMinimum: 200, iridescenceThicknessMaximum: 500, iridescenceThicknessTexture: { index: tex.index } } };
    const shell = await G.loadGLTF({ json: json5, bin: base.bin }, { decodeImage: picture }), pearl = shell.materials.find((m) => m.uniforms.uCoat);
    assert(pearl && pearl.defines.COAT_MAP === 1 && pearl.defines.FILM_MAP === 1 && pearl.uniforms.tCoatMap.value && pearl.uniforms.tCoatMap.value.format === 'rgba8', 'a model\'s pictures of its coat and its film are read, as numbers: ' + (pearl && Object.keys(pearl.defines)));
    assertEqual(Array.from(pearl.uniforms.uCoatMap.value).join() + ' ' + Array.from(pearl.uniforms.uFilmMap.value).join() + ' ' + pearl.uniforms.uFilm.value[2], '1,1 0,1,200 500');
    shell.dispose();
  }
  // other finishes of the same thing (KHR_materials_variants)
  const json6 = JSON.parse(JSON.stringify(base.json));
  json6.materials.push({ name: 'blue', pbrMetallicRoughness: { baseColorFactor: [0, 0, 1, 1] } }, { name: 'gold', pbrMetallicRoughness: { baseColorFactor: [1, 0.8, 0.2, 1], metallicFactor: 1, roughnessFactor: 0.3 } });
  const nb = json6.materials.length - 2, prim = json6.meshes[0].primitives[0];
  json6.extensions = { ...(json6.extensions || {}), KHR_materials_variants: { variants: [{ name: 'midnight blue' }, { name: 'gold' }, { name: 'left as it is' }] } };
  prim.extensions = { ...(prim.extensions || {}), KHR_materials_variants: { mappings: [{ material: nb, variants: [0] }, { material: nb + 1, variants: [1] }] } };
  const shoe = await G.loadGLTF({ json: json6, bin: base.bin }, { decodeImage: picture }), part = shoe.meshes[0], own = part.material;
  assertEqual(shoe.variants.join() + ' ' + shoe.variant(), 'midnight blue,gold,left as it is null', 'the names of its finishes; it wears its own to begin with');
  shoe.variant('midnight blue');
  assert(part.material !== own && part.material.name === 'blue' && close(part.material.uniforms.uColor.value, [0, 0, 1]) && shoe.variant() === 'midnight blue', 'a finish is worn: the part takes the material the file names for it');
  shoe.variant('gold'); assertEqual(part.material.name, 'gold');
  shoe.variant('left as it is'); assert(part.material === own, 'a finish that names nothing for a part leaves it its own');
  shoe.variant('gold').variant(null); assert(part.material === own && shoe.variant() === null, 'null: its own again');
  let no = ''; try { shoe.variant('pink'); } catch (e) { no = e.message; }
  assert(/has no variant called "pink" \(it has: midnight blue, gold, left as it is\)/.test(no), 'a finish it has not is refused, with those it has: ' + no);
  assertEqual((await G.loadGLTF({ json: base.json, bin: base.bin }, { decodeImage: picture })).variants.length, 0, 'a model with none has none');
  shoe.dispose();
  }
  // a picture kept in a KTX2 file (KHR_texture_basisu): UASTC is opened to pixels; a kind that is not read leaves the model without that picture, and says so
  const withKtx = (file) => {
    const j = JSON.parse(JSON.stringify(base.json)), gap = (4 - (base.bin.length % 4)) % 4, bin = new Uint8Array(base.bin.length + gap + file.length);
    bin.set(base.bin); bin.set(file, base.bin.length + gap); j.buffers[0].byteLength = bin.length;
    j.bufferViews.push({ buffer: 0, byteOffset: base.bin.length + gap, byteLength: file.length });
    j.images = [...(j.images || []), { bufferView: j.bufferViews.length - 1, mimeType: 'image/ktx2' }];
    j.textures = [...(j.textures || []), { extensions: { KHR_texture_basisu: { source: j.images.length - 1 } } }];
    j.materials[0] = { ...j.materials[0], extensions: {}, pbrMetallicRoughness: { ...(j.materials[0].pbrMetallicRoughness || {}), baseColorTexture: { index: j.textures.length - 1 } } };
    j.extensionsUsed = ['KHR_texture_basisu']; j.extensionsRequired = ['KHR_texture_basisu'];
    return { json: j, bin };
  };
  const { makeKTX2, fourSquaresUASTC } = await import('./ktx2-fixture.js');
  const told = [], say = console.warn; console.warn = (...a) => told.push(a.join(' '));
  const unread = await G.loadGLTF(withKtx(makeKTX2({ vkFormat: 0, model: 166, transfer: 2, sample: 0, width: 8, height: 8, levels: [fourSquaresUASTC()] })), { decodeImage: picture });
  console.warn = say;
  assert(unread.meshes.length > 0 && told.some((w) => /call useKTX2\(\) once/.test(w)), 'before useKTX2(): the model comes without the picture, and is told how to have it read: ' + told.join(' | '));
  unread.dispose();
  G.useKTX2();
  const packedModel = await G.loadGLTF(withKtx(makeKTX2({ vkFormat: 0, model: 166, transfer: 2, sample: 0, width: 8, height: 8, levels: [fourSquaresUASTC()] })), { decodeImage: picture });
  const painted = packedModel.materials.find((m) => m.uniforms.tMap?.value && m.uniforms.tMap.value.width === 8), map = painted?.uniforms.tMap.value;
  assert(map && map.format === 'srgb8' && close(map.data.subarray(0, 4), [255, 0, 0, 255]) && close(map.data.subarray(16, 20), [0, 255, 0, 255]) && close(map.data.subarray(8 * 4 * 4, 8 * 4 * 4 + 4), [0, 0, 255, 255]), 'a model whose picture is UASTC in a KTX2 file: opened to its pixels, as colours for a base colour: ' + (map && Array.from(map.data.subarray(0, 4))));
  packedModel.dispose();
  const { encodeETC1S, globalETC1S } = await import('./etc1s-fixture.js');
  const book = encodeETC1S({ endpoints: [[31, 0, 0, 0], [0, 31, 0, 0]], selectors: [new Array(16).fill(2)], slices: [{ e: [0, 1, 1, 0], s: [0, 0, 0, 0] }], bw: 2, bh: 2 });
  const smallModel = await G.loadGLTF(withKtx(makeKTX2({ vkFormat: 0, model: 163, scheme: 1, transfer: 2, sample: 0, width: 8, height: 8, levels: [book.slices[0]], global: globalETC1S(book.books, [{ colour: book.slices[0].length }]) })), { decodeImage: picture });
  const smallMap = smallModel.materials.find((m) => m.uniforms.tMap?.value && m.uniforms.tMap.value.width === 8)?.uniforms.tMap.value;
  assert(smallMap && close(smallMap.data.subarray(0, 4), [255, 2, 2, 255]) && close(smallMap.data.subarray(16, 20), [2, 255, 2, 255]), 'a model whose picture is ETC1S in a KTX2 file: opened to its pixels too: ' + (smallMap && Array.from(smallMap.data.subarray(0, 4))));
  smallModel.dispose();
  const warned = [], warn = console.warn; console.warn = (...a) => warned.push(a.join(' '));
  const small = await G.loadGLTF(withKtx(makeKTX2({ vkFormat: 144, width: 8, height: 8, levels: [new Uint8Array(64)] })), { decodeImage: picture });
  console.warn = warn;
  assert(small.meshes.length > 0 && !small.materials.some((m) => m.uniforms.tMap?.value?.width === 8) && warned.some((w) => /BC6H picture, which is not read/.test(w)), 'a model whose picture is of a kind that is not read: the model comes without that picture, and a warning says which kind it was: ' + warned.join(' | '));
  small.dispose();
  // the same mesh many times: EXT_mesh_gpu_instancing gives where each copy stands, turned and sized
  const json4 = JSON.parse(JSON.stringify(base.json)), pad = (4 - (base.bin.length % 4)) % 4, more = new Float32Array([0, 0, 0, 5, 0, 0, 0, 0, 0, 1, 0, Math.SQRT1_2, 0, Math.SQRT1_2, 1, 1, 1, 2, 2, 2]);
  const bin4 = new Uint8Array(base.bin.length + pad + more.byteLength); bin4.set(base.bin); bin4.set(new Uint8Array(more.buffer), base.bin.length + pad);
  json4.buffers[0].byteLength = bin4.length;
  const start = base.bin.length + pad, views = json4.bufferViews.length, first = json4.accessors.length;
  json4.bufferViews.push({ buffer: 0, byteOffset: start, byteLength: 24 }, { buffer: 0, byteOffset: start + 24, byteLength: 32 }, { buffer: 0, byteOffset: start + 56, byteLength: 24 });
  json4.accessors.push({ bufferView: views, componentType: 5126, type: 'VEC3', count: 2 }, { bufferView: views + 1, componentType: 5126, type: 'VEC4', count: 2 }, { bufferView: views + 2, componentType: 5126, type: 'VEC3', count: 2 });
  const which = json4.nodes.findIndex((n) => n.mesh != null && n.skin == null);
  json4.nodes[which].extensions = { EXT_mesh_gpu_instancing: { attributes: { TRANSLATION: first, ROTATION: first + 1, SCALE: first + 2 } } };
  const crowd = await G.loadGLTF({ json: json4, bin: bin4 }, { decodeImage: picture }), copied = crowd.meshes.filter((m) => m.geometry.attributes.instanceMatrix);
  assert(copied.length >= 1 && copied.every((m) => m.geometry.instances === 2 && m.geometry.attributes.instanceMatrix.instanced), 'that node\'s meshes are drawn twice: ' + copied.length);
  const im = copied[0].geometry.attributes.instanceMatrix.data;
  assert(close(im.slice(0, 16), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) && close(im.slice(16, 32), [0, 0, -2, 0, 0, 2, 0, 0, 2, 0, 0, 0, 5, 0, 0, 1]), 'the first where the mesh is; the second five along x, a quarter turn about y, twice the size: ' + Array.from(im.slice(16, 32)).map((v) => +v.toFixed(3)));
  const cb = copied[0].geometry.bounds, alone = crowd.meshes.find((m) => !m.geometry.attributes.instanceMatrix)?.geometry.bounds;
  assert(cb && cb.max[0] > 5 && cb.min[0] < 0.3 && cb.radius > 2.5 && (!alone || cb.radius > alone.radius), 'its bounds hold every copy: ' + JSON.stringify(cb));
  assert(crowd.meshes.filter((m) => !m.geometry.attributes.instanceMatrix).every((m) => !m.geometry.instances || m.geometry.instances === 1), 'the other meshes once');
  crowd.dispose();

  // a cartoon, a ball lit by a picture, normals
  const drawn = G.toon(lights, { color: '#ff8800', steps: 4, rim: 0.5 });
  assert(close(drawn.uniforms.uToon.value, [4, 0.5, 0.25]) && drawn.fragment.includes('bands(') && drawn.set({ steps: 0 }).uniforms.uToon.value[0] === 1, 'toon: bands and a rim; never fewer than one band');
  const clay = G.matcap(lights, { matcap: new G.Texture({ width: 1, data: new Uint8Array(4), format: 'srgb8' }), color: '#808080' });
  assert(clay.uniforms.tMatcap.value && clay.fragment.includes('tMatcap') && G.normalMaterial(lights).fragment.includes('n * 0.5 + 0.5'), 'matcap and normals');

  // a shape as its wires
  const boxOf = G.box(2, 2, 2), all = G.wires(boxOf), outline = G.wires(boxOf, 1);
  assertEqual(all.mode + ' ' + all.count / 2 + ' ' + outline.count / 2, 'lines 18 12', 'a box: twelve edges, and one more across each of its six sides');
  const p = outline.attributes.position.data;
  assert(Array.from(p).every((v) => Math.abs(Math.abs(v) - 1) < 1e-6), 'every end of an outline\'s line is a corner of the box');
  const indexed = new G.Geometry({ attributes: { position: { data: new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]) } }, index: new Uint16Array([0, 1, 2, 0, 2, 3]) });
  assertEqual(G.wires(indexed).count / 2 + ' ' + G.wires(indexed, 1).count / 2, '5 4', 'a square by index: five edges, four round it (an edge with one face is always kept)');
  assertEqual(G.wires(new Float32Array([0, 0, 0, 1, 0, 0, 2, 0, 0])).count, 0, 'a triangle with no area has no edges');
});

t('GL9: index.d.ts declares every export of the package, and nothing that is not there', async () => {
  const fs = await import('node:fs');
  const read = (rel) => fs.readFileSync(new URL('../../packages/clarity-gl/' + rel, import.meta.url), 'utf8');
  const exported = new Set(), typed = new Set();
  for (const m of read('src/index.js').matchAll(/export\s*\{([^}]*)\}/g)) for (const n of m[1].split(',')) exported.add(n.trim());
  for (const m of read('index.d.ts').matchAll(/^export (?:function|const|class)\s+([A-Za-z_$][\w$]*)/gm)) typed.add(m[1]);
  assertEqual([...exported].filter((n) => !typed.has(n)).join(), '', 'exported but not typed');
  assertEqual([...typed].filter((n) => !exported.has(n)).join(), '', 'typed but not exported');
  const pkg = JSON.parse(read('package.json'));
  assert(pkg.types === './index.d.ts' && pkg.exports['.'].types === './index.d.ts' && pkg.files.includes('index.d.ts'), 'the package points at its types and ships them');
});
