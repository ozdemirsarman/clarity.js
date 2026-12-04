/**
 * The flat world in @clarity-js/gl: sheets and the clips that play them, one sprite and many,
 * tile maps (their meshes, what blocks, the Tiled editor's files), the 2D camera and backdrops.
 * No GPU is needed for any of it; what it looks like drawn is in tests/e2e (FlatBench).
 */

import zlib from 'node:zlib';
import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';
import { translate } from '../../packages/clarity-gl/src/wgsl.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const nearAll = (a, b, e = 1e-6) => a.length === b.length && Array.from(a).every((v, i) => near(v, b[i], e));
const throws = (fn) => { try { fn(); } catch (e) { return e.message; } return ''; };

t('2D1: a sheet cuts a picture into frames: a grid with a margin and gaps, rectangles by name, and where each sits in the picture', async () => {
  const { G } = await glForTests();
  const s = G.sheet(null, { width: 128, height: 64, frame: [32, 32], ppu: 16 });
  assertEqual(s.frames.length, 8); assertEqual(s.columns + 'x' + s.rows, '4x2');
  assertEqual(s.uv(5).join(), '0.25,0.5,0.5,1', 'frame 5 is the second of the second row; the first row of the picture is v = 0');
  assertEqual(s.place(5).join(), '2,2,0.5,0.5', '32 pixels at 16 to the unit stand two units high, held by their middle');
  assertEqual(s.place(5, 3).join(), '3,3,0.5,0.5', 'a size given is the height in units, whatever the pixels');
  assertEqual(s.place(5, [4, 1], [0.5, 0]).join(), '4,1,0.5,0', 'or a width and a height, and a pivot of your own');
  // a margin round the picture and a gap between frames
  const g = G.sheet(null, { width: 71, height: 37, frame: [16, 16], margin: 2, spacing: 1 });
  assertEqual(g.frames.length, 8, 'four across, two down'); assertEqual([g.frames[5].x, g.frames[5].y].join(), '19,19');
  assertEqual(G.sheet(null, { width: 71, height: 37, frame: [16, 16], margin: 2, spacing: 1, count: 6 }).frames.length, 6);
  assertEqual(G.sheet(null, { width: 70, height: 36, frame: [16, 16], margin: 2, spacing: 1 }).frames.length, 3, 'a picture a pixel too small holds one frame fewer each way');
  // rectangles by name, with a pivot of their own
  const n = G.sheet(null, { width: 100, height: 50, pivot: [0.5, 0], frames: { idle: [0, 0, 20, 40], jump: { x: 20, y: 0, w: 30, h: 50, pivot: [0.5, 0.2] } } });
  assertEqual(n.frame('jump').index, 1); assertEqual(n.uv('idle').join(), '0,0,0.2,0.8');
  assertEqual(n.place('idle').join(), '0.5,1,0.5,0', 'no ppu: one unit high, as wide as its shape, standing on its lower edge');
  assert(near(n.place('jump')[3], 0.2));
  assert(/no frame "run".*idle, jump/.test(throws(() => n.frame('run'))), 'an unknown name says which there are');
  assert(/no frame 9 \(it has 8\)/.test(throws(() => s.frame(9))));
  assert(/no size/.test(throws(() => G.sheet(null, { frame: [8, 8] }))), 'a picture without a size is told');
  // inset: half a pixel kept back from each edge
  const i = G.sheet(null, { width: 64, height: 64, frame: [32, 32], inset: 0.5 });
  assert(nearAll(i.uv(0), [0.5 / 64, 0.5 / 64, 31.5 / 64, 31.5 / 64]));
});

t('2D2: clips play on time: a loop wraps, there-and-back does not show an end twice, one that does not loop stops and says so', async () => {
  const { G } = await glForTests();
  const s = G.sheet(null, { width: 128, height: 64, frame: [32, 32] });
  s.clip('run', { frames: { from: 4, to: 7 }, fps: 10 }).clip('sway', { frames: [0, 1, 2, 3], fps: 10, loop: 'pingpong' }).clip('die', { frames: [0, 1, 2], fps: 10, loop: false }).clip('back', { frames: { from: 3, to: 1 } });
  assertEqual(s.clips.back.frames.join(), '3,2,1', 'from above to below runs backwards');
  const run = (name, steps, dt = 0.05) => { const ended = [], p = s.player({ clip: name, onEnd: (n) => ended.push(n) }), seen = []; for (let i = 0; i < steps; i++) { seen.push(p.frame); p.update(dt); } return { seen: seen.join(' '), ended, p }; };
  assertEqual(run('run', 12).seen, '4 4 5 5 6 6 7 7 4 4 5 5', 'a time that lands on the line between two frames is the later one\'s');
  assertEqual(run('sway', 16).seen, '0 0 1 1 2 2 3 3 2 2 1 1 0 0 1 1');
  const die = run('die', 10);
  assertEqual(die.seen, '0 0 1 1 2 2 2 2 2 2'); assertEqual(die.ended.join(), 'die', 'onEnd is called once'); assert(die.p.done && !die.p.playing);
  // the same clip asked for again carries on; restart begins it again; a clip that is done starts over
  const p = s.player({ clip: 'run' });
  p.update(0.25); assertEqual(p.frame, 6);
  p.play('run'); assertEqual(p.frame, 6, 'it carries on');
  p.play('run', { restart: true }); assertEqual(p.frame, 4);
  p.play('die'); p.update(1); assert(p.done); p.play('die'); assert(!p.done && p.frame === 0, 'a finished clip plays again when asked');
  p.speed = 2; p.play('run', { restart: true }); p.update(0.05); assertEqual(p.frame, 5, 'twice as fast');
  const changes = []; const q = s.player({ onFrame: (f, n) => changes.push(n + f) });
  q.play('run'); q.update(0.1); q.update(0.01); q.update(0.1);
  assertEqual(changes.join(), 'run4,run5,run6', 'onFrame hears each new frame once');
  // frames by the start of their names, counted the way a person counts
  const n = G.sheet(null, { width: 64, height: 16, frames: { 'walk_10.png': [0, 0, 8, 8], 'walk_2.png': [8, 0, 8, 8], 'walk_1.png': [16, 0, 8, 8], 'walker.png': [24, 0, 8, 8], idle: [32, 0, 8, 8] } });
  n.clip('walk_');
  assertEqual(n.clips['walk_'].frames.map((i) => n.frames[i].name).join(), 'walk_1.png,walk_2.png,walk_10.png', '1, 2, 10 — and "walker" is another word');
  assertEqual(n.player({ clip: 'idle' }).frame, 4, 'a player names a clip by itself when frames are called that');
  assert(/no clip "fly".*walk_/.test(throws(() => n.player().play('fly'))));
  // durations of their own
  s.clip('slow', { frames: [0, 1], durations: [0.3, 0.1] });
  const sl = s.player({ clip: 'slow' }); sl.update(0.25); assertEqual(sl.frame, 0); sl.update(0.1); assertEqual(sl.frame, 1); sl.update(0.1); assertEqual(sl.frame, 0);
});

t('2D3: what a packer wrote is read: TexturePacker\'s trimmed, turned and pivoted frames, Aseprite\'s durations and tags', async () => {
  const { G } = await glForTests();
  const tp = { frames: {
    'hero.png': { frame: { x: 2, y: 2, w: 20, h: 30 }, rotated: false, trimmed: true, spriteSourceSize: { x: 6, y: 2, w: 20, h: 30 }, sourceSize: { w: 32, h: 32 }, pivot: { x: 0.5, y: 1 } },
    'sword.png': { frame: { x: 30, y: 2, w: 8, h: 24 }, rotated: true, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: 8, h: 24 }, sourceSize: { w: 8, h: 24 } },
  }, meta: { image: 'atlas.png', size: { w: 64, h: 32 }, scale: '1' } };
  const s = G.parseSheet(JSON.stringify(tp), null, { ppu: 16 });
  assertEqual(s.image, 'atlas.png'); assertEqual(s.width + 'x' + s.height, '64x32');
  const hero = s.frame('hero.png'), box = s.place(hero);
  assertEqual([hero.sw, hero.sh, hero.ox, hero.oy].join(), '32,32,6,2', 'the drawing was 32 × 32 before its empty edge was cut');
  assertEqual(hero.pivot.join(), '0.5,0', 'a pivot at the foot: files count down, sprites count up');
  // the drawn part is 20 × 30 of a 32 × 32 drawing two units high; the foot (16, 0 from the lower left) is 10 pixels into the part and on its lower edge
  assert(nearAll(box, [20 / 16, 30 / 16, 10 / 20, 0]), 'the cut part, and the pivot inside it: ' + box);
  const sword = s.frame('sword.png');
  assert(sword.rotated && nearAll(s.uv(sword), [30 / 64, 2 / 32, 54 / 64, 10 / 32]), 'a turned frame takes h × w of the picture: ' + s.uv(sword));
  assert(nearAll(s.place(sword), [0.5, 1.5, 0.5, 0.5]), 'and is drawn upright, 8 × 24');
  // the array form, and Aseprite's: a duration for each frame and tags that become clips
  const ase = { frames: [0, 1, 2, 3].map((i) => ({ filename: 'cat ' + i + '.aseprite', frame: { x: i * 16, y: 0, w: 16, h: 16 }, duration: i === 3 ? 300 : 100 })), meta: { size: { w: 64, h: 16 }, frameTags: [{ name: 'walk', from: 0, to: 2, direction: 'forward' }, { name: 'turn', from: 1, to: 3, direction: 'pingpong' }, { name: 'undo', from: 0, to: 3, direction: 'reverse' }] } };
  const a = G.parseSheet(ase);
  assertEqual(a.frames.length, 4); assert(near(a.frames[3].duration, 0.3));
  assertEqual(a.clips.walk.frames.join(), '0,1,2'); assertEqual(a.clips.turn.loop, 'pingpong'); assertEqual(a.clips.undo.frames.join(), '3,2,1,0');
  assert(near(a.clips.undo.durations[0], 0.3) && near(a.clips.undo.total, 0.6), 'each frame keeps its own time');
  assert(/not a sheet/.test(throws(() => G.parseSheet({ meta: {} }))));
});

t('2D4: a sprite of a sheet shows one frame: its part of the picture, its size by ppu, mirrored about its pivot, colours as painted', async () => {
  const { G } = await glForTests();
  const lights = G.createLights(), tex = new G.Texture({ width: 64, height: 32, data: new Uint8Array(64 * 32 * 4), format: 'srgb8', filter: 'nearest' });
  const sh = G.sheet(tex, { frame: [16, 16], ppu: 16, pivot: [0.5, 0] });
  const s = G.createSprite(lights, { sheet: sh, frame: 5 }), u = s.material.uniforms;
  assertEqual(s.material.defines.MAP, 1); assert(u.tMap.value === tex);
  assertEqual(Array.from(u.uFrame.value).join(), '0.25,0.5,0.5,1');
  assertEqual(Array.from(u.uSize.value).join(), '1,1,0,0'); assertEqual(Array.from(u.uTurn.value).join(), '0,0.5,0', 'it stands on the middle of its lower edge');
  assertEqual(u.uCut.value[1], 1, 'with a sheet the colours are left as they were painted');
  assert(nearAll(u.uBox.value, [0.25 + 0.5 / 64, 0.5 + 0.5 / 32, 0.5 - 0.5 / 64, 1 - 0.5 / 32]), 'the picture is read no further out than half a pixel inside the frame: its neighbours do not show');
  s.set({ flipX: true, frame: 2, flash: 0.5, upright: true });
  assertEqual(Array.from(u.uSize.value).join(), '-1,1,0,0', 'mirrored: the width is turned round, the pivot stays');
  assertEqual(Array.from(u.uFrame.value).join(), '0.5,0,0.75,0.5'); assertEqual(u.uFlash.value[3], 0.5); assertEqual(u.uHow.value.join(), '0,1');
  s.set({ tone: true }); assertEqual(u.uCut.value[1], 0);
  s.set({ size: 3, center: [0, 0] }); assertEqual(Array.from(u.uSize.value).slice(0, 2).join(), '-3,3'); assertEqual(Array.from(u.uTurn.value).slice(1).join(), '0,0');
  // a sprite that throws a shadow: the light's pass draws it with a material of its own, set out along the camera's right and up
  const caster = G.createSprite(lights, { sheet: sh, frame: 1, castShadow: true, upright: true, alphaTest: 0.5 });
  assert(caster.material.cast && caster.material.cast.uniforms === caster.material.uniforms && (caster.node.layers & 2) === 2 && !s.material.cast && (s.node.layers & 2) === 0, 'only one that casts has it, and is in the shadow pass');
  const eye = new G.Camera(); eye.perspective(40, 1, 0.1, 100); eye.place([3, 4, 3], [0, 0, 0]);
  caster.face(eye);
  assert(nearAll(caster.material.uniforms.uEyeUp.value, [0, 1, 0]) && nearAll(caster.material.uniforms.uEyeSide.value, [Math.SQRT1_2, 0, -Math.SQRT1_2]), 'upright: it stands along the world\'s up, square to where the camera is: ' + caster.material.uniforms.uEyeSide.value);
  const facing = G.createSprite(lights, { sheet: sh, castShadow: true }); facing.face(eye);
  assert(nearAll(facing.material.uniforms.uEyeUp.value, [eye.world[4], eye.world[5], eye.world[6]]), 'facing the eye: along the camera\'s own up');
  assert(G.depthMaterial().depthOnly === true, 'a shadow pass says it writes depth alone');
  { const w = translate({ vertex: caster.material.cast.vertex, fragment: caster.material.cast.fragment, defines: caster.material.cast.defines }); assert(w.vertex.length > 300, 'the WebGPU renderer understands the casting material'); }
  // a plain sprite is as it was: tone-mapped, its whole picture
  const plain = G.createSprite(lights, { map: tex, size: 2 });
  assertEqual(Array.from(plain.material.uniforms.uSize.value).join(), '4,2,0,0'); assertEqual(plain.material.uniforms.uCut.value.join(), '0,0'); assertEqual(Array.from(plain.material.uniforms.uFrame.value).join(), '0,0,1,1'); assertEqual(Array.from(plain.material.uniforms.uBox.value).join(), '-1,-1,2,2', 'a whole picture is read as ever');
  for (const m of [s.material, plain.material]) { const w = translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines }); assert(w.vertex.length > 300 && w.fragment.length > 300, 'the WebGPU renderer understands it'); }
});

t('2D5: many sprites are one draw: the list is packed in drawing order, clips move each item on, and a ray finds the one drawn on top', async () => {
  const { G } = await glForTests();
  const lights = G.createLights(), tex = new G.Texture({ width: 64, height: 32, data: new Uint8Array(64 * 32 * 4), format: 'srgb8' });
  const sh = G.sheet(tex, { frame: [16, 16], ppu: 16 }).clip('walk', { frames: [0, 1, 2, 3], fps: 10 }).clip('pop', { frames: [4, 5], fps: 10, loop: false });
  const ended = [];
  const items = [{ x: 0, y: 2, frame: 1 }, { x: 1, y: 0, frame: 2, flipX: true, color: '#ff0000', opacity: 0.5, scale: 2 }, { x: 2, y: 1, play: 'walk' }, { x: 9, y: 9, visible: false }, { x: 3, y: 3, play: 'pop', onEnd: (it) => ended.push(it.x) }];
  const b = G.createSprites(lights, { sheet: sh, items, sort: 'y' });
  assertEqual(b.sync(0), 4, 'the hidden one is left out'); assertEqual(b.geometry.instances, 4);
  assertEqual(b.order.map((it) => it.y).join(), '3,2,1,0', 'the lower on the screen, the later it is drawn');
  const A = b.geometry.attributes;
  assertEqual(Array.from(A.aPlace.data.slice(12, 16)).join(), '1,0,0,0'); assertEqual(Array.from(A.aSize.data.slice(12, 16)).join(), '-2,2,0.5,0.5', 'twice the size, mirrored');
  assert(nearAll(A.aTint.data.slice(12, 16), [1, 0, 0, 0.5])); assertEqual(Array.from(A.aFrame.data.slice(12, 16)).join(), '0.5,0,0.75,0.5');
  assert(b.playing, 'clips are running');
  // time moves each item's own clip on
  b.sync(0.1); assertEqual(Array.from(A.aFrame.data.slice(8, 10)).join(), '0.25,0', 'the walker is on its second frame');
  b.sync(0.15); assertEqual(ended.join(), '3', 'a clip that does not loop says when it is done');
  items[2].play = 'pop'; b.sync(0); assertEqual(Array.from(A.aFrame.data.slice(8, 10)).join(), '0,0.5', 'another clip starts at once');
  // sorting by z, by a function, by distance from the camera
  b.set({ sort: 'z' }); items[0].z = 5; b.sync(0); assert(b.order[3] === items[0], 'the nearer along z, the later');
  b.set({ sort: (p, q) => p.x - q.x }); b.sync(0); assertEqual(b.order.map((it) => it.x).join(), '0,1,2,3');
  const cam = new G.Camera(); cam.ortho(-5, 5, -5, 5, 0.1, 100); cam.place([0, 0, 10], [0, 0, 0]);
  b.node.updateWorld(null); b.set({ sort: 'depth' }); b.sync(0, cam); assert(b.order[3] === items[0], 'by depth: the one nearest the camera last');
  // more than fit: the buffers grow
  const many = Array.from({ length: 300 }, (_, i) => ({ x: i, y: 0 }));
  b.items = many; assertEqual(b.sync(0), 300); assert(A.aPlace.data.length >= 1200);
  // a solid batch writes depth and does not blend; an added one adds
  b.set({ alphaTest: 0.5 }); assert(b.material.blend === null && b.material.depthWrite === true);
  const glow = G.createSprites(lights, { sheet: sh, blend: 'add' }); assertEqual(glow.material.blend, 'add'); assertEqual(glow.material.defines.ADD, 1);
  for (const m of [b.material, glow.material]) { const w = translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines }); assert(w.attributes.map((a) => a.name).join().includes('aPlace') && w.fragment.length > 300, 'the WebGPU renderer understands it'); }
  // a ray from the camera: two sprites overlap at (1, 0); the one drawn later is found
  const two = [{ x: 1, y: 0, frame: 0 }, { x: 1.2, y: 0, frame: 1 }, { x: 4, y: 0, frame: 2, rotation: Math.PI / 4 }];
  const pick = G.createSprites(lights, { sheet: sh, items: two });
  const root = new G.Node(); root.add(pick.node); root.updateWorld(null); pick.sync(0, cam);
  const at = (x, y) => { const h = G.raycast(root, [x, y, 10], [0, 0, -1])[0]; return h ? pick.itemAt(h.instance) : null; };
  assert(at(1.1, 0) === two[1], 'where two overlap, the one on top'); assert(at(0.6, 0) === two[0]); assert(at(2.5, 0) === null, 'between them: nothing');
  assert(at(4, 0.65) === two[2] && at(4.45, 0.45) === null, 'a turned sprite is found where it is drawn: its corner points up');
  // sprites that lie flat in the node's plane are found there even when the node is turned
  const flat = G.createSprites(lights, { sheet: sh, items: [{ x: 0, y: 0, frame: 0 }], facing: 'flat' });
  const ground = new G.Node(); ground.rotation = [-Math.PI / 2, 0, 0]; ground.add(flat.node); ground.updateWorld(null); flat.sync(0, cam);
  const down = G.raycast(ground, [0.2, 5, 0.2], [0, -1, 0])[0];
  assert(down && near(down.point[1], 0) && flat.itemAt(down.instance) === flat.items[0], 'looked at from above, it is on the floor');
  // a batch that throws shadows
  const casting = G.createSprites(lights, { sheet: sh, items: [{ x: 0, y: 0 }], facing: 'upright', alphaTest: 0.5, castShadow: true });
  const eye = new G.Camera(); eye.perspective(40, 1, 0.1, 100); eye.place([0, 5, 5], [0, 0, 0]); casting.sync(0, eye);
  assert(casting.material.cast && (casting.node.layers & 2) === 2 && nearAll(casting.material.uniforms.uEyeSide.value, [1, 0, 0]) && !b.material.cast);
  { const w = translate({ vertex: casting.material.cast.vertex, fragment: casting.material.cast.fragment, defines: {} }); assert(w.attributes.map((a) => a.name).join().includes('aPlace')); }
  assert(/sheet: a sheet/.test(throws(() => G.createSprites(lights, {}))));
});

t('2D6: <Sprite sheet play> and <Sprites> in a scene: the clip moves with the scene\'s clock, state changes the clip, a click says which sprite', async () => {
  const kit = await glForTests(), G = kit.G;
  const tex = new G.Texture({ width: 64, height: 32, data: new Uint8Array(64 * 32 * 4), format: 'srgb8' });
  globalThis.__sheet = G.sheet(tex, { frame: [16, 16], ppu: 16 }).clip('walk', { frames: [0, 1, 2, 3], fps: 10 }).clip('hit', { frames: [4, 5], fps: 10, loop: false });
  globalThis.__items = [{ x: -2, y: 0, frame: 1 }, { x: 2, y: 0, play: 'walk' }];
  const heard = []; globalThis.__hear = (e) => heard.push(e.type + ' ' + e.index + ' ' + (e.item === globalThis.__items[e.index])); globalThis.__ended = [];
  const m = await kit.mountWith(`
    component App() {
      state clip = "walk"
      state left = false
      render {
        <div style="width:200px;height:200px">
          <button id="b" on:click={ clip = "hit", left = true }>{ "hit" }</button>
          <Scene events={ pointerEvents } camera={ { position: [0, 0, 10], lookAt: [0, 0, 0] } } onCreated={ globalThis.__created }>
            <Sprite name="hero" sheet={ globalThis.__sheet } play={ clip } flipX={ left } onEnd={ (c) => globalThis.__ended.push(c) } position={ [0, 3, 0] } />
            <Sprites name="crowd" sheet={ globalThis.__sheet } items={ globalThis.__items } on:click={ globalThis.__hear(e) } />
          </Scene>
        </div>
      }
    }`, {}, 'Sprite, Sprites, pointerEvents');
  try {
    const hero = kit.find(m.scene, 'hero').children[0], crowd = kit.find(m.scene, 'crowd').children[0];
    const frame = () => Array.from(hero.material.uniforms.uFrame.value).slice(0, 2).join();
    m.step(0); assertEqual(frame(), '0,0'); assertEqual(crowd.geometry.instances, 2, 'the list was read before the first picture');
    const renders = m.api().renders;
    m.step(0.1); assertEqual(frame(), '0.25,0', 'a tenth of a second on: the next frame'); assert(m.api().renders > renders, 'the scene draws while a clip plays');
    assertEqual(Array.from(crowd.geometry.attributes.aFrame.data.slice(4, 6)).join(), '0.25,0', 'and the batch\'s walker moved with it');
    m.app.querySelector('#b').click(); await flush(); m.step(0);
    assertEqual(frame(), '0,0.5', 'state names another clip'); assert(hero.material.uniforms.uSize.value[0] < 0, 'and mirrors it');
    m.step(0.1); m.step(0.1); m.step(0.1);
    assertEqual(globalThis.__ended.join(), 'hit', 'a clip that does not loop ends, and says so once'); assertEqual(frame(), '0.25,0.5', 'on its last frame');
    // a click on the sprite at (2, 0)
    const canvas = m.app.querySelector('canvas');
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 150 });
    const q = m.api().camera.project([2, 0, 0]), px = (q[0] * 0.5 + 0.5) * 300, py = (0.5 - q[1] * 0.5) * 150;
    canvas.dispatchEvent(new window.MouseEvent('pointerdown', { clientX: px, clientY: py, bubbles: true }));
    canvas.dispatchEvent(new window.MouseEvent('click', { clientX: px, clientY: py, bubbles: true }));
    assertEqual(heard.join('|'), 'click 1 true', 'the event carries the item and its place in the list');
    // the list is yours: take one out and the next picture has one fewer
    globalThis.__items.pop(); m.api().invalidate('test'); m.step(0);
    assertEqual(crowd.geometry.instances, 1);
  } finally { m.unmount(); delete globalThis.__sheet; delete globalThis.__items; delete globalThis.__hear; delete globalThis.__ended; }
});

const TILES = (G, tex = null) => G.sheet(tex, { width: 64, height: 64, frame: [16, 16] });      // 16 tiles, numbers 1 … 16
// a tile's corners read a hair inside its edge (1/128 of a pixel): rounded away here
const uvs = (data, from = 0, to = undefined) => Array.from(data).slice(from, to).map((v) => +v.toFixed(3)).join();

t('2D7: a tile map is meshed chunk by chunk: one quad a tile where the sheet says, a changed cell re-meshes its own chunk, turned tiles read the picture turned', async () => {
  const { G } = await glForTests();
  const lights = G.createLights(), sh = TILES(G);
  const map = G.createTilemap({ sheet: sh, layers: ['ground', 'walls'], chunk: 8 });
  assertEqual(map.fill('ground', [0, 0], [9, 3], 1), 40); map.set('walls', 2, 1, 6);
  assertEqual(map.get('ground', 9, 3), 1); assertEqual(map.get('ground', 10, 3), 0); assertEqual(map.stats.tiles, 41); assertEqual(map.extent.join(), '0,0,9,3');
  assert(/needs lights/.test(throws(() => map.update())));
  map.attach(lights); map.update();
  assertEqual(map.stats.quads, 41); assertEqual(map.stats.meshed, 3, 'two chunks of ground and one of walls');
  const ground = map.layer('ground').node.children, wall = map.layer('walls').node.children[0];
  assertEqual(ground.length, 2); assertEqual(ground[0].geometry.count / 6 + ground[1].geometry.count / 6, 40);
  // cell (2, 1) of the walls: one unit square hanging below the origin, reading tile 6 (the second of the second row)
  assertEqual(Array.from(wall.geometry.attributes.position.data).join(), '2,-2,0,3,-2,0,3,-1,0,2,-1,0');
  assertEqual(uvs(wall.geometry.attributes.uv.data), '0.25,0.5,0.5,0.5,0.5,0.25,0.25,0.25', 'lower left, lower right, upper right, upper left');
  assert(wall.geometry.attributes.uv.data[0] > 0.25 && wall.geometry.attributes.uv.data[0] < 0.2502, 'a hair inside the tile, so its neighbour in the sheet never shows in a seam');
  assert(wall.material.still && wall.order === 1 && ground[0].order === 0, 'layers draw in their order, and a chunk off the screen is left out');
  // one cell changes: one chunk is meshed again
  const before = map.stats.meshed; let woke = 0; map.onChange(() => woke++);
  map.set('ground', 1, 1, 3); assertEqual(woke, 1); assertEqual(map.pending, 1); map.update();
  assertEqual(map.stats.meshed - before, 1); assert(!map.set('ground', 1, 1, 3), 'the same tile again changes nothing');
  map.set('walls', 2, 1, 0); map.update(); assertEqual(map.layer('walls').node.children.length, 0, 'an emptied chunk is taken away'); assertEqual(map.stats.quads, 40);
  // turned and mirrored, as the Tiled editor writes them: mirrored across, mirrored down, and a quarter turn (diagonal + across)
  const uvOf = (flags) => { const m2 = G.createTilemap({ sheet: sh }); m2.set('ground', 0, 0, 1, flags); m2.attach(lights); m2.update(); return uvs(m2.layer('ground').node.children[0].geometry.attributes.uv.data); };
  assertEqual(uvOf(), '0,0.25,0.25,0.25,0.25,0,0,0');
  assertEqual(uvOf({ flipX: true }), '0.25,0.25,0,0.25,0,0,0.25,0'); assertEqual(uvOf({ flipY: true }), '0,0,0.25,0,0.25,0.25,0,0.25');
  assertEqual(uvOf({ diagonal: true, flipX: true }), '0.25,0.25,0.25,0,0,0,0,0.25', 'a quarter turn clockwise: the picture\'s upper left is the tile\'s upper right');
  assert(map.tileOf(map.id(3, { flipX: true })).flipX && map.tileOf(3).frame.index === 2);
  // rows that count up, cells of another size, a tile larger than its cell, a map with an edge
  const up = G.createTilemap({ sheet: sh, rows: 'up', tile: [2, 1], width: 4, height: 4 });
  up.set('ground', 1, 2, 1); assert(!up.set('ground', 4, 0, 1) && !up.set('ground', 0, -1, 1), 'outside the map nothing is set');
  up.attach(lights); up.update();
  assertEqual(Array.from(up.layer('ground').node.children[0].geometry.attributes.position.data).join(), '2,2,0,4,2,0,4,3,0,2,3,0');
  assertEqual(up.cell([3.9, 2.5]).join(), '1,2'); assertEqual(up.point(1, 2).join(), '3,2.5,0'); assertEqual(map.cell([2.5, -1.5]).join(), '2,1'); assertEqual(map.point(2, 1, [0.5, 0]).join(), '2.5,-2,0');
  const big = G.createTilemap({ sheets: [{ sheet: sh, first: 1 }, { sheet: G.sheet(null, { width: 32, height: 48, frame: [32, 48] }), first: 17 }] });
  big.set('ground', 0, 0, 17); big.attach(lights); big.update();
  assertEqual(Array.from(big.layer('ground').node.children[0].geometry.attributes.position.data).join(), '0,-1,0,2,-1,0,2,2,0,0,2,0', 'a tree of 32 × 48 pixels on a cell of 16: it overhangs up and to the right');
  // strings, a row each
  const lv = G.createTilemap({ sheet: sh }); lv.rows('ground', ['####', '#..#', '####'], { '#': 2 });
  assertEqual([lv.get('ground', 0, 0), lv.get('ground', 1, 1), lv.get('ground', 3, 2)].join(), '2,0,2'); assertEqual(lv.at(0, 0).id, 2); assertEqual(lv.at(1, 1), null);
  // how a layer looks
  map.look('ground', { opacity: 0.5, tint: '#ff0000', order: 7 });
  const mat = ground[0].material; assert(nearAll(mat.uniforms.uTint.value, [1, 0, 0, 0.5]) && ground[0].order === 7);
  const w = translate({ vertex: mat.vertex, fragment: mat.fragment, defines: mat.defines }); assert(w.fragment.length > 300, 'the WebGPU renderer understands it');
  assert(/no layer "sky".*ground, walls/.test(throws(() => map.set('sky', 0, 0, 1))));
});

t('2D8: tiles that move change their frame on the clock, and only their own corners are written again', async () => {
  const { G } = await glForTests();
  const lights = G.createLights(), map = G.createTilemap({ sheet: TILES(G) });
  map.set('ground', 0, 0, 5); map.set('ground', 1, 0, 2); map.animate(5, { frames: [5, 6, 7], fps: 10 });
  assert(map.moving); map.attach(lights); map.update(0);
  const g = map.layer('ground').node.children[0].geometry, uv = () => uvs(g.attributes.uv.data, 0, 2), still = () => uvs(g.attributes.uv.data, 8, 10);
  assertEqual(uv(), '0,0.5'); const v0 = g.attributes.uv.version, meshed = map.stats.meshed;
  map.update(0.05); assertEqual(g.attributes.uv.version, v0, 'nothing changed yet: nothing is sent');
  map.update(0.06); assertEqual(uv(), '0.25,0.5', 'the next frame'); assert(g.attributes.uv.version > v0); assertEqual(still(), '0.25,0.25', 'the tile beside it is as it was');
  map.update(0.2); assertEqual(uv(), '0,0.5', 'and round again'); assertEqual(map.stats.meshed, meshed, 'no chunk was meshed again for it');
});

t('2D9: a box slides through the map: it lands on floors, stops at walls, passes up through a ledge and stands on it; a line finds the first wall', async () => {
  const { G } = await glForTests();
  const map = G.createTilemap({ sheet: TILES(G), layers: { ground: { solid: true }, deco: {}, ledges: { platform: true } } });
  // a floor along row 5, a wall at column 6, a ledge over columns 1–2 on row 3, and a flower (not solid) at (3, 4)
  map.fill('ground', [0, 5], [9, 5], 1); map.fill('ground', [6, 2], [6, 4], 1); map.fill('ledges', [1, 3], [2, 3], 4); map.set('deco', 3, 4, 9);
  assert(map.solid(0, 5) && map.solid(6, 3) && !map.solid(3, 4) && !map.solid(1, 3) && map.ledge(1, 3));
  const half = [0.4, 0.4];
  let r = map.move([4.5, -3.5], half, [0, -3]);
  assert(near(r.position[1], -4.6) && r.grounded && r.hit[1] === -1, 'it falls and lands on the floor: ' + r.position);
  r = map.move([4.5, -4.6], half, [3, 0]);
  assert(near(r.position[0], 5.6) && r.hit[0] === 1 && !r.grounded, 'it runs into the wall: ' + r.position);
  r = map.move([4.5, -4.6], half, [1, -1]);
  assert(near(r.position[0], 5.5) && near(r.position[1], -4.6) && r.grounded, 'pushed into the floor it slides along it');
  r = map.move([3.5, -4.6], half, [0.2, 0]); assert(near(r.position[0], 3.7), 'a flower does not block');
  // the ledge: up through it from below, then down onto it from above
  r = map.move([1.5, -4.6], half, [0, 2.4]); assert(near(r.position[1], -2.2) && r.hit[1] === 0, 'a jump passes up through a ledge: ' + r.position);
  r = map.move(r.position, half, [0, -2]); assert(near(r.position[1], -2.6) && r.grounded, 'and lands on it on the way down: ' + r.position);
  r = map.move([1.5, -3.5], half, [0, -0.5]); assert(near(r.position[1], -4), 'a box already inside a ledge falls on through');
  r = map.move([0.5, -2.6], half, [1, 0]); assert(near(r.position[0], 1.5), 'walking along a ledge is free');
  // a tile marked solid by its number, in a layer that is not
  map.solids.add(9); assert(map.solid(3, 4)); map.solids.delete(9);
  // a line of sight
  const hit = map.cast([1.5, -4.5], [8.5, -4.5]);
  assert(hit && hit.cell.join() === '6,4' && near(hit.point[0], 6) && hit.normal.join() === '-1,0' && near(hit.distance, 4.5), 'the wall is seen from its left: ' + JSON.stringify(hit));
  assertEqual(map.cast([1.5, -4.5], [5.5, -4.5]), null, 'short of the wall the way is clear');
  const downHit = map.cast([3.5, -1.5], [3.5, -9]); assert(downHit.cell.join() === '3,5' && downHit.normal.join() === '0,1' && near(downHit.point[1], -5), 'looking down, the floor: its top faces up');
  assertEqual(map.cast([6.5, -3.5], [9, -3.5]).distance, 0, 'starting inside a wall');
  // rows that count up: the floor is row 0, down is still down
  const up = G.createTilemap({ sheet: TILES(G), rows: 'up', layers: { ground: { solid: true }, ledges: { platform: true } } });
  up.fill('ground', [0, 0], [9, 0], 1); up.fill('ledges', [1, 2], [2, 2], 4);
  r = up.move([4.5, 3], half, [0, -5]); assert(near(r.position[1], 1.4) && r.grounded);
  r = up.move([1.5, 1.4], half, [0, 2.4]); assert(near(r.position[1], 3.8)); r = up.move(r.position, half, [0, -2]); assert(near(r.position[1], 3.4) && r.grounded, 'a ledge works the same: ' + r.position);
});

t('2D10: edges that join by themselves: a cell takes the tile for its four neighbours, and its neighbours are mended', async () => {
  const { G } = await glForTests();
  const map = G.createTilemap({ sheet: TILES(G) }), grass = G.autotile({ first: 1 });
  const id = (x, y) => map.get('ground', x, y);
  grass.put(map, 'ground', 2, 2); assertEqual(id(2, 2), 1, 'alone: no neighbours');
  grass.put(map, 'ground', 3, 2); assertEqual([id(2, 2), id(3, 2)].join(), '3,9', 'east of one, west of the other');
  grass.put(map, 'ground', 2, 3); assertEqual(id(2, 2), 1 + 2 + 4, 'east and south'); assertEqual(id(2, 3), 2, 'north');
  grass.put(map, 'ground', 2, 2, false); assertEqual([id(2, 2), id(3, 2), id(2, 3)].join(), '0,1,1', 'taken away: its neighbours stand alone again');
  assert(grass.has(9) && !grass.has(17));
  // a choice of your own from all eight neighbours
  const seen = []; const blob = G.autotile({ pick: (m8, m4) => { seen.push(m8); return 16; } });
  blob.put(map, 'ground', 10, 10); blob.put(map, 'ground', 11, 10); blob.put(map, 'ground', 10, 11); blob.put(map, 'ground', 11, 11);
  assert(seen.includes(2 + 4 + 32), 'the corner between two neighbours counts only when both are there');
  assert(/tiles \(16 numbers\)/.test(throws(() => G.autotile())));
});

// a small level as the Tiled editor would save it
const b64 = (bytes) => Buffer.from(bytes).toString('base64');
const u32 = (list) => { const b = Buffer.alloc(list.length * 4); list.forEach((v, i) => b.writeUInt32LE(v >>> 0, i * 4)); return b; };
function tiledLevel({ encoding = 'csv', compression = '' } = {}) {
  const ground = [1, 1, 1, 1, 0, 0, 0, 2, (0x80000000 | 3) >>> 0, 0, 0, 2, 5, 5, 5, 5];
  const pack = (list) => (encoding === 'csv' ? list : b64(compression === 'zlib' ? zlib.deflateSync(u32(list)) : compression === 'gzip' ? zlib.gzipSync(u32(list)) : u32(list)));
  return {
    type: 'map', orientation: 'orthogonal', renderorder: 'right-down', width: 4, height: 4, tilewidth: 16, tileheight: 16, infinite: false,
    properties: [{ name: 'music', type: 'string', value: 'cave' }],
    tilesets: [{ firstgid: 1, name: 'cave', image: 'cave.png', imagewidth: 64, imageheight: 64, tilewidth: 16, tileheight: 16, margin: 0, spacing: 0, tilecount: 16, columns: 4,
      tiles: [{ id: 1, properties: [{ name: 'solid', type: 'bool', value: true }] }, { id: 4, animation: [{ tileid: 4, duration: 200 }, { tileid: 5, duration: 100 }] }, { id: 8, type: 'ladder', properties: [{ name: 'platform', type: 'bool', value: true }] }] }],
    layers: [
      { type: 'tilelayer', id: 1, name: 'ground', width: 4, height: 4, x: 0, y: 0, opacity: 1, visible: true, encoding: encoding === 'csv' ? undefined : encoding, compression: compression || undefined, data: pack(ground) },
      { type: 'group', id: 5, name: 'far', opacity: 0.5, offsetx: 16, layers: [
        { type: 'tilelayer', id: 2, name: 'hills', width: 4, height: 4, x: 0, y: 0, opacity: 0.5, visible: true, parallaxx: 0.5, tintcolor: '#ff00ff00', offsety: 8, properties: [{ name: 'solid', type: 'bool', value: false }], data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 0, 0, 0] }] },
      { type: 'objectgroup', id: 3, name: 'things', objects: [
        { id: 1, name: 'spawn', type: 'start', x: 24, y: 40, width: 0, height: 0, point: true, rotation: 0, visible: true },
        { id: 2, name: 'door', type: 'exit', x: 32, y: 16, width: 16, height: 32, rotation: 90, visible: true, properties: [{ name: 'to', type: 'string', value: 'level2' }] },
        { id: 3, name: '', type: 'coin', gid: 7, x: 48, y: 32, width: 16, height: 16, rotation: 0, visible: true },
        { id: 4, name: 'path', type: '', x: 0, y: 0, width: 0, height: 0, polyline: [{ x: 0, y: 0 }, { x: 16, y: 8 }], rotation: 0, visible: true }] },
      { type: 'imagelayer', id: 4, name: 'sky', image: 'sky.png', opacity: 1, visible: true, parallaxx: 0.1, repeatx: true },
    ],
  };
}

t('2D11: a map from the Tiled editor is read: layers plain and packed, groups, turned tiles, tiles that block and move, things placed on it', async () => {
  const { G } = await glForTests();
  const lights = G.createLights();
  const map = await G.parseTiled(JSON.stringify(tiledLevel()));
  assertEqual(map.width + 'x' + map.height, '4x4'); assertEqual(map.properties.music, 'cave'); assertEqual(map.layers.map((l) => l.name).join(), 'ground,hills');
  assertEqual(map.get('ground', 3, 1) & 0x0fffffff, 2); assert(map.tileOf(map.get('ground', 0, 2)).flipX && (map.get('ground', 0, 2) & 0x0fffffff) === 3, 'a mirrored tile keeps its turn');
  // what blocks: tile 2 says so itself; the ladder (tile 9) is a ledge
  assert(map.solid(3, 1) && !map.solid(0, 0) && map.solids.has(2) && map.platforms.has(9)); assertEqual(map.tiles.get(9).type, 'ladder');
  assert(map.ledge(0, 3) && !map.solid(0, 3));
  // a group's opacity and offset reach its layers; the offset is in units, and down in the file is down in the world
  const hills = map.layer('hills');
  assert(near(hills.opacity, 0.25) && hills.offset.join() === '1,-0.5' && hills.parallax.join() === '0.5,1' && hills.tint === '#00ff00', JSON.stringify([hills.opacity, hills.offset, hills.parallax, hills.tint]));
  // tiles that move came with their times
  assert(map.moving); map.attach(lights); map.update(0);
  const row3 = map.layer('ground').node.children[0].geometry, last = () => uvs(row3.attributes.uv.data, -8, -6);
  assertEqual(last(), '0,0.5', 'tile 5 shows itself first'); map.update(0.21); assertEqual(last(), '0.25,0.5', 'then tile 6, after a fifth of a second');
  // things: in units, y up; a point, a box by its upper left corner, a tile by its lower left, a line
  assertEqual(map.objects.length, 4);
  const spawn = map.object('spawn'), door = map.object('door'), coin = map.objectsOf('coin')[0], line = map.object('path');
  assert(spawn.point && spawn.x === 1.5 && spawn.y === -2.5 && spawn.center.join() === '1.5,-2.5');
  assert(door.x === 2 && door.y === -1 && door.width === 1 && door.height === 2 && door.center.join() === '2.5,-2' && near(door.rotation, -Math.PI / 2) && door.properties.to === 'level2', JSON.stringify(door));
  assert(coin.tile === 7 && coin.y === -1 && coin.center.join() === '3.5,-1.5', 'a tile stands on its lower left corner: ' + JSON.stringify(coin));
  assertEqual(line.polyline.map((p) => p.join()).join(' '), '0,0 1,-0.5');
  assertEqual(map.images.length, 1); assert(map.images[0].image === 'sky.png' && map.images[0].repeat.join() === 'true,false' && map.images[0].parallax[0] === 0.1);
  // the same level with its tiles packed: base64 alone, zlib, gzip
  for (const how of [{ encoding: 'base64' }, { encoding: 'base64', compression: 'zlib' }, { encoding: 'base64', compression: 'gzip' }]) {
    const m = await G.parseTiled(tiledLevel(how));
    assertEqual([0, 1, 2, 3].map((y) => [0, 1, 2, 3].map((x) => m.get('ground', x, y)).join()).join(' '), '1,1,1,1 0,0,0,2 2147483651,0,0,2 5,5,5,5', JSON.stringify(how));
  }
  // zstd: its reader is handed in (a page that does not need it does not carry it); without it the map says what to do
  const z = tiledLevel({ encoding: 'base64' }); z.layers[0].compression = 'zstd';
  assert(/pass \{ unzstd \}/.test(await G.parseTiled(z).then(() => '', (e) => e.message)));
  const zm = await G.parseTiled(z, { unzstd: (bytes, { size }) => { assertEqual(size, 64); return bytes; } });      // stored as it is here: the reader is asked for 16 tiles of four bytes
  assertEqual(zm.get('ground', 3, 1), 2);
  // a map without an edge is kept in pieces; a tileset in a file of its own is given beside it
  const inf = tiledLevel(); inf.infinite = true;
  inf.layers = [{ type: 'tilelayer', name: 'ground', chunks: [{ x: -16, y: -16, width: 16, height: 16, data: Array.from({ length: 256 }, (_, i) => (i === 255 ? 4 : 0)) }, { x: 0, y: 0, width: 16, height: 16, data: Array.from({ length: 256 }, (_, i) => (i === 0 ? 3 : 0)) }] }];
  const ts = inf.tilesets[0]; inf.tilesets = [{ firstgid: 1, source: '../sets/cave.tsj' }];
  const im = await G.parseTiled(inf, { tilesets: { 'cave.tsj': JSON.stringify({ ...ts, firstgid: undefined }) } });
  assertEqual(im.width, null); assertEqual([im.get('ground', -1, -1), im.get('ground', 0, 0)].join(), '4,3'); assert(im.solids.has(2), 'the tileset\'s own file was read');
  assert(/gives? it in tilesets|give it in tilesets/.test(await G.parseTiled(inf).then(() => '', (e) => e.message)));
  // a cell's size in units is yours; pictures are asked for by tileset
  const asked = [], big = await G.parseTiled(tiledLevel(), { tile: 2, pictures: (set) => { asked.push(set.image); return new G.Texture({ width: 64, height: 64, data: new Uint8Array(64 * 64 * 4) }); } });
  assertEqual(asked.join(), 'cave.png'); assert(big.sheets[0].sheet.texture instanceof G.Texture && big.object('door').width === 2 && big.tile.join() === '2,2');
  const iso = tiledLevel(); iso.orientation = 'hexagonal';
  assert(/laid out "hexagonal"/.test(await G.parseTiled(iso).then(() => '', (e) => e.message)));
});

t('2D12: the same level as a .tmx (XML) reads the same: tiles as CSV and packed, a tileset file as .tsx, objects and their shapes', async () => {
  const { G } = await glForTests();
  const tsx = `<?xml version="1.0" encoding="UTF-8"?>
<tileset version="1.10" name="cave" tilewidth="16" tileheight="16" tilecount="16" columns="4">
 <image source="cave.png" width="64" height="64"/>
 <tile id="1"><properties><property name="solid" type="bool" value="true"/></properties></tile>
 <tile id="4"><animation><frame tileid="4" duration="200"/><frame tileid="5" duration="100"/></animation></tile>
 <tile id="8" type="ladder"><properties><property name="platform" type="bool" value="true"/></properties></tile>
</tileset>`;
  const packed = b64(zlib.deflateSync(u32([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 0, 0, 0])));
  const tmx = `<?xml version="1.0" encoding="UTF-8"?>
<!-- a level -->
<map version="1.10" orientation="orthogonal" renderorder="right-down" width="4" height="4" tilewidth="16" tileheight="16" infinite="0">
 <properties><property name="music" value="cave &amp; drip"/><property name="depth" type="int" value="3"/></properties>
 <tileset firstgid="1" source="cave.tsx"/>
 <layer id="1" name="ground" width="4" height="4">
  <data encoding="csv">
1,1,1,1,
0,0,0,2,
2147483651,0,0,2,
5,5,5,5
</data>
 </layer>
 <group id="5" name="far" opacity="0.5" offsetx="16">
  <layer id="2" name="hills" width="4" height="4" opacity="0.5" tintcolor="#00ff00" offsety="8" parallaxx="0.5">
   <data encoding="base64" compression="zlib">${packed}</data>
  </layer>
 </group>
 <objectgroup id="3" name="things">
  <object id="1" name="spawn" type="start" x="24" y="40"><point/></object>
  <object id="2" name="door" class="exit" x="32" y="16" width="16" height="32" rotation="90"><properties><property name="to" value="level2"/></properties></object>
  <object id="3" type="coin" gid="7" x="48" y="32" width="16" height="16"/>
  <object id="4" name="path" x="0" y="0"><polyline points="0,0 16,8"/></object>
  <object id="5" name="pond" x="0" y="48" width="32" height="16"><ellipse/></object>
  <object id="6" name="sign" x="8" y="8" width="40" height="10"><text wrap="1">Mind the gap</text></object>
 </objectgroup>
</map>`;
  const map = await G.parseTiled(tmx, { tilesets: { 'cave.tsx': tsx } });
  assertEqual(map.properties.music, 'cave & drip'); assertEqual(map.properties.depth, 3);
  assertEqual([0, 1, 2, 3].map((y) => [0, 1, 2, 3].map((x) => map.get('ground', x, y)).join()).join(' '), '1,1,1,1 0,0,0,2 2147483651,0,0,2 5,5,5,5');
  assertEqual(map.get('hills', 0, 3), 9, 'a packed layer inside a group');
  const hills = map.layer('hills'); assert(near(hills.opacity, 0.25) && hills.offset.join() === '1,-0.5' && hills.tint === '#00ff00');
  assert(map.solid(3, 1) && map.ledge(0, 3) && map.moving, 'the .tsx said what blocks and what moves');
  const door = map.object('door'); assert(door.type === 'exit' && door.center.join() === '2.5,-2' && door.properties.to === 'level2');
  assert(map.object('spawn').point && map.object('pond').ellipse && map.object('sign').text === 'Mind the gap' && map.objectsOf('coin')[0].tile === 7);
  assertEqual(map.object('path').polyline.map((p) => p.join()).join(' '), '0,0 1,-0.5');
  // tiles written one element each (the oldest form)
  const old = await G.parseTiled(`<map orientation="orthogonal" width="2" height="1" tilewidth="16" tileheight="16"><tileset firstgid="1" name="c" tilewidth="16" tileheight="16" tilecount="16" columns="4"><image source="c.png" width="64" height="64"/></tileset><layer name="g" width="2" height="1"><data><tile gid="3"/><tile gid="0"/></data></layer></map>`);
  assertEqual([old.get('g', 0, 0), old.get('g', 1, 0)].join(), '3,0');
});

t('2D13: the 2D camera: a picture so many units high, or so many screen pixels to each pixel of the art; it follows, stays inside the world, and stands on whole pixels', async () => {
  const { G } = await glForTests();
  const canvas = { width: 640, height: 360, clientHeight: 360, style: {}, getBoundingClientRect: () => ({ left: 10, top: 20, width: 320, height: 180 }) };
  const cam = new G.Camera(); cam.perspective(50, 640 / 360, 0.1, 1000);
  const hero = { x: 3, y: 4 };
  const c = G.camera2d(cam, canvas, { height: 12, follow: hero, smooth: 0.2 });
  assert(cam.isOrtho && near(c.height, 12) && near(1 / cam.projection[5], 6) && near(1 / cam.projection[0], 6 * 640 / 360), 'no perspective, twelve units high');
  assertEqual(cam.position.join(), '3,4,100', 'the first look is where the followed thing is, with no glide'); assert(near(cam.world[10], 1) && near(cam.world[5], 1), 'it looks straight down z, y up');
  cam.perspective(50, 2, 0.1, 1000); assert(cam.isOrtho && near(1 / cam.projection[0], 12), 'a scene that changes size keeps it flat');
  cam.perspective(50, 640 / 360, 0.1, 1000);
  // the page and the world
  assert(nearAll(c.toWorld(10 + 160, 20 + 90), [3, 4]) && nearAll(c.toWorld(10, 20), [3 - 6 * 640 / 360, 10]), 'the middle of the canvas is where the camera is; its corner is the view\'s');
  assert(nearAll(c.toScreen(3, 10), [170, 20])); assertEqual(c.view().max.map((v) => +v.toFixed(3)).join(), [3 + 6 * 640 / 360, 10].map((v) => +v.toFixed(3)).join());
  // following: at once at first, then a glide; the box in the middle lets the thing move without the camera
  hero.x = 10; hero.y = 0; c.jump(10, 0); c.update(1 / 60);
  hero.x = 12; assert(c.update(0.2)); assert(near(c.position[0], 10 + 2 * (1 - Math.exp(-1))) && c.moving, 'a fifth of a second: most of the way');
  for (let i = 0; i < 100; i++) c.update(0.1); assert(near(c.position[0], 12) && !c.moving, 'it arrives and rests'); assert(!c.update(0.1), 'a camera at rest asks for no picture');
  c.set({ deadzone: [4, 2], smooth: 0 }); hero.x = 13.5; c.update(0.1); assertEqual(c.position[0], 12, 'inside the box: the camera stays'); hero.x = 15; c.update(0.1); assertEqual(c.position[0], 13, 'past it: only as far as needed');
  c.set({ follow: () => [20, 1], deadzone: null }); c.update(0.1); assertEqual(c.position.join(), '20,1', 'a function says where; so does a Node:');
  const node = new G.Node(); node.position = [7, 8, 0]; c.set({ follow: node }); c.update(0.1); assertEqual(c.position.join(), '7,8');
  // bounds: the picture stays inside; a world smaller than the picture is shown from its middle
  c.set({ follow: null, bounds: { min: [0, 0], max: [100, 8] } }); c.jump(1, 50); c.update(0);
  assert(near(c.position[0], 6 * 640 / 360) && near(c.position[1], 4), 'held at the left edge, and centred where the world is not as high as the picture: ' + c.position);
  const map = G.createTilemap({ sheet: TILES(G) }); map.fill('ground', [0, 0], [49, 29], 1);
  c.set({ bounds: map }); c.jump(999, -999); c.update(0); assert(near(c.position[0], 50 - 6 * 640 / 360) && near(c.position[1], -30 + 6), 'a tile map is its own edge: ' + c.position);
  const upMap = G.createTilemap({ sheet: TILES(G), rows: 'up' }); upMap.fill('ground', [0, 0], [49, 29], 1); assert(upMap.up && !map.up);
  c.set({ bounds: upMap }); c.jump(-999, -999); c.update(0); assert(near(c.position[0], 6 * 640 / 360) && near(c.position[1], 6), 'and one whose rows count up lies above its origin: ' + c.position);
  // shaking dies away and leaves the camera where it was
  c.set({ bounds: null }); c.jump(5, 5); c.update(0); c.shake(0.5, 0.2); c.update(0.05);
  assert(c.moving && (cam.position[0] !== 5 || cam.position[1] !== 5) && Math.abs(cam.position[0] - 5) <= 0.5, 'shaken'); c.update(0.1); c.update(0.1); c.update(0.1);
  assert(!c.moving && cam.position[0] === 5 && cam.position[1] === 5, 'and still again');
  // pixels: 16 to a unit, each three screen pixels: 360 / 48 units high; the camera stands on whole pixels
  const p = G.camera2d(cam, canvas, { ppu: 16, zoom: 3, pixelPerfect: true, position: [0, 0] });
  assert(near(p.height, 7.5) && p.zoom === 3); p.jump(1.013, 2.49); p.update(0);
  assert(near(cam.position[0] * 48, Math.round(1.013 * 48)) && near(cam.position[1] * 48, Math.round(2.49 * 48)), 'on a whole pixel: ' + cam.position); assertEqual(p.position.join(), '1.013,2.49', 'its own place is not rounded: it does not creep');
  p.set({ zoom: 2.6 }); p.update(0); assertEqual(p.zoom, 3, 'a zoom that is not whole is rounded'); p.set({ height: 11 }); p.update(0); assertEqual(p.zoom, 2, 'a height asked for becomes the nearest whole zoom');
  canvas.width = 641; canvas.height = 361; p.set({ height: null, zoom: 1 }); p.jump(0, 0); p.update(0); assert(near(cam.position[0] * 16, 0.5) && near(cam.position[1] * 16, 0.5), 'an odd number of pixels: the middle is on a pixel, not between two');
  p.dispose(); c.dispose(); assert(!cam.isOrtho, 'given back, the camera has its perspective again');
});

t('2D14: <Camera2D>, <Tilemap> and <Parallax> in a scene: the camera is flat and follows, a layer and a backdrop lag behind it, a click says which cell', async () => {
  const kit = await glForTests(), G = kit.G;
  const tex = new G.Texture({ width: 64, height: 64, data: new Uint8Array(64 * 64 * 4), format: 'srgb8', filter: 'nearest' });
  const map = G.createTilemap({ sheet: TILES(G, tex), layers: { far: { parallax: [0.5, 1] }, ground: {} } });
  map.fill('ground', [0, 0], [39, 9], 1); map.set('far', 0, 0, 3); map.set('ground', 4, 2, 7);
  globalThis.__map = map; globalThis.__hero = { x: 5, y: -5 }; globalThis.__sky = new G.Texture({ width: 200, height: 100, data: new Uint8Array(200 * 100 * 4), format: 'srgb8', wrap: 'repeat' });
  const heard = []; globalThis.__hear = (e) => heard.push(e.cell.join() + ' ' + e.id + ' ' + e.layer); globalThis.__cam = null;
  const m = await kit.mountWith(`
    component App() {
      render {
        <div style="width:200px;height:200px">
          <Scene events={ pointerEvents } onCreated={ globalThis.__created }>
            <Camera2D height={ 10 } follow={ globalThis.__hero } bounds={ globalThis.__map } ref={ (c) => globalThis.__cam = c } />
            <Parallax name="sky" map={ globalThis.__sky } factor={ [0.25, 0] } repeat="x" size={ 4 } position={ [0, -2, -5] } />
            <Parallax name="clouds" factor={ 0.5 } position={ [1, 0, -1] }><Mesh name="cloud" geometry="plane" /></Parallax>
            <Tilemap name="level" map={ globalThis.__map } on:click={ globalThis.__hear(e) } />
          </Scene>
        </div>
      }
    }`, {}, 'Camera2D, Tilemap, Parallax, pointerEvents');
  try {
    m.step(0);
    const cam = m.api().camera, aspect = cam.aspect || 1;
    assert(cam.isOrtho && near(1 / cam.projection[5], 5) && near(cam.position[1], -5) && near(cam.position[0], Math.max(5, 5 * aspect)), 'flat, ten units high, on the hero (or held at the map\'s edge): ' + cam.position);
    assert(globalThis.__cam && typeof globalThis.__cam.shake === 'function', 'ref gets the camera\'s controls');
    assertEqual(map.pending, 0, 'meshed before the first picture'); assert(kit.meshes(m.scene).some((n) => (n.name || '').startsWith('tiles ground')));
    // the hero walks: the camera follows, the far layer and the clouds go half as far, the sky a quarter
    globalThis.__hero.x = 12; m.api().invalidate('test'); m.step(0.016);
    const x = cam.position[0]; assert(near(x, 12), 'the camera went with the hero: ' + x);
    assert(near(map.layer('far').node.position[0], x * 0.5) && map.layer('ground').node.position[0] === 0, 'a layer with a parallax of a half is carried half the way');
    assert(near(kit.find(m.scene, 'clouds').position[0], 1 + x * 0.5) && near(kit.find(m.scene, 'clouds').position[1], -5 * 0.5), 'so is a group');
    const sky = kit.find(m.scene, 'sky').children[0], box = sky.material.uniforms.uBox.value;
    assert(near(box[0], x * 0.75) && near(box[1], -2 + cam.position[1]) && near(box[2], 8) && box[3] === 4, 'the sky\'s picture slides a quarter as fast across, and stays with the camera up and down: ' + Array.from(box));
    assertEqual(sky.material.uniforms.uHow.value.join(), '1,0,1,0', 'repeated across only'); assert(sky.order === -10 && near(sky.geometry.attributes.position.data[0], x - 5 * aspect), 'laid over the view, behind everything');
    // a click on cell (4, 2)
    const canvas = m.app.querySelector('canvas');
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 150 });
    globalThis.__hero.x = 5; m.api().invalidate('test'); m.step(0.016);
    const q = cam.project([4.5, -2.5, 0]), px = (q[0] * 0.5 + 0.5) * 300, py = (0.5 - q[1] * 0.5) * 150;
    canvas.dispatchEvent(new window.MouseEvent('pointerdown', { clientX: px, clientY: py, bubbles: true }));
    canvas.dispatchEvent(new window.MouseEvent('click', { clientX: px, clientY: py, bubbles: true }));
    assertEqual(heard.join('|'), '4,2 7 ground', 'the event says the cell, the tile and its layer');
    // a tile changes: the scene draws again, one chunk is meshed
    const renders = m.api().renders, meshed = map.stats.meshed;
    map.set('ground', 4, 2, 8); await flush(); m.step(0);
    assert(m.api().renders > renders && map.stats.meshed === meshed + 1 && map.pending === 0);
  } finally { m.unmount(); for (const k of ['__map', '__hero', '__sky', '__hear', '__cam']) delete globalThis[k]; }
});

t('2D15: the level of the README: a hero falls onto a tile floor by map.move() in frame(), its sprite and the camera go with it', async () => {
  const kit = await glForTests(), G = kit.G;
  const tex = new G.Texture({ width: 64, height: 64, data: new Uint8Array(64 * 64 * 4), format: 'srgb8', filter: 'nearest' });
  const level = G.createTilemap({ sheet: TILES(G, tex), layers: { ground: { solid: true } } });
  level.fill('ground', [0, 8], [39, 8], 1); level.fill('ground', [0, 0], [39, 0], 2);
  globalThis.__level = level; globalThis.__heroSheet = G.sheet(tex, { frame: [16, 16], ppu: 16 }).clip('idle', { frames: [0, 1], fps: 4 });
  globalThis.__sky = new G.Texture({ width: 2, height: 1, data: new Uint8Array(8), format: 'srgb8', wrap: 'repeat' });
  const m = await kit.mountWith(`
    import { frame } from ${JSON.stringify(new URL('../../src/game-loop.js', import.meta.url).href)}
    component Level(level, heroSheet, sky) {
      state x = 3.5
      state y = -4.5
      state clip = "idle"
      state left = false
      let vy = 0
      const stop = frame((dt) => {
        vy = vy - 30 * dt
        const r = level.move([x, y], [0.3, 0.45], [0, vy * dt])
        x = r.position[0]
        y = r.position[1]
        if (r.grounded) vy = 0
      })
      render {
        <Scene background="#101820" onCreated={ globalThis.__created }>
          <Camera2D ppu={ 16 } zoom={ 3 } pixelPerfect follow={ [x, y] } smooth={ 0.12 } bounds={ level } />
          <Parallax map={ sky } factor={ [0.2, 1] } repeat="x" size={ 8 } position={ [0, -8, -5] } />
          <Tilemap map={ level } />
          <Sprite name="hero" sheet={ heroSheet } play={ clip } flipX={ left } position={ [x, y, 0] } />
        </Scene>
      }
    }
    component App() { render { <div style="width:200px;height:200px"><Level level={ globalThis.__level } heroSheet={ globalThis.__heroSheet } sky={ globalThis.__sky } /></div> } }`, {}, 'Camera2D, Tilemap, Parallax, Sprite');
  try {
    const hero = kit.find(m.scene, 'hero'), cam = m.api().camera;
    for (let i = 0; i < 90; i++) m.step(1 / 60);
    assert(near(hero.position[1], -8 + 0.45, 1e-3) && near(hero.position[0], 3.5), 'it fell and stands on the floor: ' + Array.from(hero.position));
    assert(cam.isOrtho && Math.abs(cam.position[1] - hero.position[1]) < 4, 'the camera went down with it (as far as the map\'s edge lets it): ' + Array.from(cam.position));
    assert(m.api().renders > 30, 'the scene drew as it went');
  } finally { m.unmount(); for (const k of ['__level', '__heroSheet', '__sky']) delete globalThis[k]; }
});
