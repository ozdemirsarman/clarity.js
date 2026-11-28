/**
 * glTF and animation in @clarity-js/gl: a .glb written by hand (./glb-fixture.js) is read back
 * and everything in it is checked: the numbers however they were stored, the tree, the
 * materials, the skeleton, and the three ways a clip joins its keys. Drawing it with bones on a
 * real GPU is in tests/e2e (the glTF bench).
 */

import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';
import { makeGLB } from './glb-fixture.js';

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
  try { await G.loadGLTF(makeGLB({ required: ['KHR_draco_mesh_compression'] }).glb); } catch (e) { said = e.message; }
  assert(/KHR_draco_mesh_compression/.test(said) && /without compression/.test(said), 'a compressed model says what to do: ' + said);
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
