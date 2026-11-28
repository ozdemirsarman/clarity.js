/**
 * The skill pack in /skills: that every skill is well-formed (an agent can load it), that what
 * the documents point at exists, that the recipes only ask the renderer for things it has, and
 * that the recipes themselves do what they say. The recipes are copied into tests/.tmp-skills/
 * with '@clarity-js/gl' pointed at the package as the scene tests load it. Their shaders are
 * compiled on a real GPU in tests/e2e (the skill pack bench, and Storm in a Tea Glass).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const SKILLS = path.join(ROOT, 'skills');
const TMP = path.join(ROOT, 'tests/.tmp-skills');

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, e = 1e-5) => Math.abs(a - b) <= e;
const skillDirs = () => fs.readdirSync(SKILLS).filter((d) => fs.statSync(path.join(SKILLS, d)).isDirectory()).sort();
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

let kit = null, mods = null;
async function recipes() {
  if (mods) return mods;
  kit = await glForTests();
  fs.rmSync(TMP, { recursive: true, force: true });
  mods = {};
  for (const file of walk(SKILLS).filter((f) => /[\\/]recipes[\\/][\w-]+\.js$/.test(f))) {
    const out = path.join(TMP, path.relative(SKILLS, file));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, fs.readFileSync(file, 'utf8').replaceAll("'@clarity-js/gl'", JSON.stringify(kit.INDEX_URL)));
  }
  for (const file of walk(TMP)) mods[path.basename(file, '.js')] = await import(pathToFileURL(file).href);
  return mods;
}
/** A renderer on the stand-in context (see scene.js): the real code runs, nothing is drawn. */
function fakeRenderer(w = 320, h = 200) {
  const canvas = { width: w, height: h, addEventListener() {}, getContext() { return kit.fakeGL(canvas); } };
  return kit.G.createRenderer(canvas);
}

t('SK1: every skill is well-formed: a SKILL.md whose name is its folder, a description an agent can choose by, a body short enough to load', () => {
  const dirs = skillDirs();
  assert(dirs.length >= 6, 'six skills');
  const readme = fs.readFileSync(path.join(SKILLS, 'README.md'), 'utf8');
  for (const dir of dirs) {
    const file = path.join(SKILLS, dir, 'SKILL.md');
    assert(fs.existsSync(file), `${dir}: SKILL.md`);
    const text = fs.readFileSync(file, 'utf8'), m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
    assert(m, `${dir}: frontmatter between --- lines at the very top`);
    const meta = Object.fromEntries(m[1].split('\n').map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
    assertEqual(meta.name, dir, `${dir}: name is the folder's name`);
    assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(meta.name) && meta.name.length <= 64, `${dir}: lowercase words joined by hyphens, at most 64 characters`);
    assert(meta.description && meta.description.length >= 80 && meta.description.length <= 1024, `${dir}: a description of 80 … 1024 characters (${meta.description?.length})`);
    assert(/\buse (it |this )?(when|for)\b/i.test(meta.description), `${dir}: the description says when to use it`);
    assert(!/[<>]/.test(meta.description), `${dir}: no angle brackets in the description`);
    const lines = m[2].split('\n').length;
    assert(lines < 500, `${dir}: body under 500 lines (${lines})`);
    assert(readme.includes(`](${dir}/SKILL.md)`), `${dir}: listed in skills/README.md`);
  }
});

t('SK2: every file a skill points at exists, and every file in a skill is pointed at', () => {
  for (const dir of skillDirs()) {
    const base = path.join(SKILLS, dir), text = fs.readFileSync(path.join(base, 'SKILL.md'), 'utf8');
    const named = new Set([...text.matchAll(/\b((?:references|recipes|scripts|template)\/[\w.-]+\.(?:md|js|mjs|clarity))/g)].map((m) => m[1]));
    for (const rel of named) assert(fs.existsSync(path.join(base, rel)), `${dir}: ${rel} is mentioned but missing`);
    for (const file of walk(base)) {
      const rel = path.relative(base, file).split(path.sep).join('/');
      if (rel === 'SKILL.md') continue;
      assert(named.has(rel) || text.includes(path.basename(rel)), `${dir}: ${rel} is never mentioned in SKILL.md`);
    }
  }
});

t('SK3: the recipes ask the renderer only for what it exports, import nothing else from outside, and never three.js', async () => {
  await recipes();
  const exported = new Set(Object.keys(kit.G));
  let count = 0;
  for (const file of walk(SKILLS).filter((f) => /\.(js|mjs)$/.test(f))) {
    const src = fs.readFileSync(file, 'utf8'), rel = path.relative(ROOT, file);
    assert(!/from\s+['"]three/.test(src), `${rel}: no three.js`);
    for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)) {
      const names = m[1].split(',').map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean), from = m[2];
      if (from === '@clarity-js/gl') { for (const n of names) { assert(exported.has(n), `${rel}: @clarity-js/gl has no export "${n}"`); count++; } }
      else if (from.startsWith('.')) assert(fs.existsSync(path.resolve(path.dirname(file), from)), `${rel}: ${from} does not exist`);
      else assert(/^node:/.test(from) || (from === 'playwright' && /scripts/.test(rel)), `${rel}: a recipe may import only @clarity-js/gl and its neighbours, not "${from}"`);
    }
  }
  assert(count > 20, 'imports were checked');
  // the examples in the documents, too
  for (const file of walk(SKILLS).filter((f) => f.endsWith('.md'))) {
    for (const m of fs.readFileSync(file, 'utf8').matchAll(/import\s*\{([^}]*)\}\s*from\s*'@clarity-js\/gl'/g)) {
      for (const n of m[1].split(',').map((s) => s.trim()).filter(Boolean)) assert(exported.has(n), `${path.relative(ROOT, file)}: an example imports "${n}", which @clarity-js/gl does not export`);
    }
  }
});

t('SK4: random.js: the same seed gives the same game; the helpers stay in range; a fork is its own stream', async () => {
  const { seeded } = (await recipes()).random;
  const a = seeded(42), b = seeded(42), c = seeded(43);
  const A = Array.from({ length: 50 }, () => a()), B = Array.from({ length: 50 }, () => b()), C = Array.from({ length: 50 }, () => c());
  assertEqual(A.join(), B.join(), 'same seed, same numbers');
  assert(A.join() !== C.join(), 'another seed, other numbers');
  assert(A.every((v) => v >= 0 && v < 1), '0 … 1');
  const r = seeded(7);
  for (let i = 0; i < 200; i++) {
    const x = r.range(2, 5), n = r.int(6), s = r.sign();
    assert(x >= 2 && x < 5 && Number.isInteger(n) && n >= 0 && n < 6 && (s === 1 || s === -1), 'helpers in range');
    assert(['a', 'b', 'c'].includes(r.pick(['a', 'b', 'c'])), 'pick');
  }
  const main = seeded(9), fork = main.fork(), next = main();
  for (let i = 0; i < 20; i++) fork();
  const again = seeded(9); again.fork();
  assertEqual(next, again(), 'using a fork does not move the main stream');
});

t('SK5: juice.js: damping does not depend on the frame rate; a spring settles; a pulse, a shake and a hit-stop wear off', async () => {
  const { damp, spring, createPulse, createShake, createHitStop } = (await recipes()).juice;
  let x60 = 0, x30 = 0;
  for (let i = 0; i < 60; i++) x60 = damp(x60, 1, 5, 1 / 60);
  for (let i = 0; i < 30; i++) x30 = damp(x30, 1, 5, 1 / 30);
  assert(near(x60, x30, 1e-9) && near(x60, 1 - Math.exp(-5), 1e-9), 'one second at 60 and at 30 frames ends in the same place');
  const s = { x: 0, v: 0 }; let over = 0;
  for (let i = 0; i < 240; i++) over = Math.max(over, spring(s, 1, 180, 0.4, 1 / 60));
  assert(near(s.x, 1, 1e-3) && over > 1.02, 'a loose spring overshoots and settles');
  const stiff = { x: 0, v: 0 }; let peak = 0;
  for (let i = 0; i < 240; i++) peak = Math.max(peak, spring(stiff, 1, 180, 1, 1 / 60));
  assert(peak <= 1.0005, 'damping 1 never overshoots');
  const p = createPulse({ decay: 0.2 }); p.fire(1);
  assertEqual(p.value, 1, 'at once');
  p.update(0.2); assert(near(p.value, Math.exp(-1), 1e-6), 'a third after `decay`');
  for (let i = 0; i < 200; i++) p.update(0.05);
  assertEqual(p.value, 0, 'and gone');
  const slow = createPulse({ attack: 0.1, decay: 0.2 }); slow.fire(1); slow.update(0.05);
  assert(near(slow.value, 0.5, 1e-6), 'an attack rises');
  const shake = createShake({ amount: 0.1 });
  shake.add(0.7); shake.add(0.7);
  assertEqual(shake.trauma, 1, 'never past 1');
  let far = 0;
  for (let i = 0; i < 20; i++) { const o = shake.update(1 / 60); far = Math.max(far, Math.hypot(o[0], o[1])); }
  assert(far > 0.005 && far < 0.2, 'it moves the eye, within its amount');
  for (let i = 0; i < 120; i++) shake.update(1 / 60);
  assertEqual(shake.trauma, 0, 'and comes to rest');
  assertEqual(shake.offset.join(), '0,0,0', 'exactly');
  const cam = { at: null, place(eye, target) { this.at = [eye, target]; } };
  shake.apply(cam, [1, 2, 3], [0, 0, 0]);
  assertEqual(cam.at[0].join(), '1,2,3', 'apply places the camera');
  const stop = createHitStop({ slow: 0.05 });
  assertEqual(stop.update(0.016), 1, 'time runs');
  stop.hold(0.05);
  assertEqual(stop.update(0.016), 0.05, 'held'); assert(stop.active, 'active');
  stop.update(0.016); stop.update(0.02);
  assertEqual(stop.update(0.016), 1, 'and runs again');
});

t('SK6: bolt.js: the same seed draws the same lightning, from here to there, with forks; it flashes, flickers and is gone', async () => {
  const { makeBolt, createBolts } = await recipes().then((m) => m.bolt), { seeded } = mods.random;
  const from = [0, 3, 0], to = [0.5, 0, -0.2];
  const a = makeBolt(from, to, seeded(5)), b = makeBolt(from, to, seeded(5)), c = makeBolt(from, to, seeded(6));
  assertEqual(a.length % 8, 0, 'eight numbers a piece');
  assertEqual(Array.from(a).join(), Array.from(b).join(), 'same seed, same bolt');
  assert(Array.from(a).join() !== Array.from(c).join(), 'another seed, another bolt');
  const main = []; for (let i = 0; i < a.length; i += 8) if (a[i + 6] === 1) main.push(i);
  assertEqual(main.length, 32, 'detail 5: thirty-two pieces down the main path');
  assert(near(a[main[0]], 0) && near(a[main[0] + 1], 3), 'it starts at `from`');
  const last = main[main.length - 1];
  assert(near(a[last + 3], 0.5) && near(a[last + 4], 0) && near(a[last + 5], -0.2), 'and ends at `to`');
  for (let k = 0; k < main.length - 1; k++) assert(near(a[main[k] + 3], a[main[k + 1]]) && near(a[main[k] + 4], a[main[k + 1] + 1]), 'the pieces join');
  assert(a.length / 8 > 40, 'forks were added');
  for (let i = 0; i < a.length; i += 8) assert(a[i + 7] >= 0 && a[i + 7] <= 1 && a[i + 6] > 0 && a[i + 6] <= 1, 'width and distance along in range');
  assertEqual(makeBolt(from, to, seeded(5), { branches: 0, detail: 3 }).length, 64, 'no forks, detail 3: eight pieces');

  const bolts = createBolts({ max: 64 });
  assertEqual(bolts.geometry.instances, 0, 'nothing to draw yet');
  bolts.strike(from, to, { random: seeded(1), life: 0.3 });
  bolts.update(0.005);
  const early = bolts.geometry.instances;
  assert(early > 0 && early < 20, 'the leader is still on its way down');
  bolts.update(0.04);
  assertEqual(bolts.geometry.instances, 64, 'the whole bolt, up to the pool size');
  assert(bolts.flash > 0.2 && bolts.flash <= 1 && bolts.count === 1, 'it flashes');
  for (let i = 0; i < 20; i++) bolts.update(0.02);
  assert(bolts.geometry.instances === 0 && bolts.flash === 0 && bolts.count === 0, 'and is gone');
});

t('SK7: particles.js: a pool that fills, ages, falls, fades from one colour to the next, sorts far to near, and never grows', async () => {
  const { createParticles } = (await recipes()).particles;
  const p = createParticles({ max: 4, sort: true });
  assert(p.node.geometry === p.geometry && p.node.material.blend === 'alpha' && p.node.material.depthWrite === false, 'one blended node');
  for (let i = 0; i < 4; i++) assert(p.emit({ position: [0, 0, -i], life: 1 + i, size: [0.1, 0.5], color: [1, 0, 0, 1], colorEnd: [0, 0, 1, 0], gravity: 2 }), 'room');
  assertEqual(p.emit({ position: [0, 0, 0] }), false, 'full: the fifth is dropped');
  const camera = new kit.G.Camera(); camera.perspective(50, 1, 0.1, 100); camera.place([0, 0, 5], [0, 0, 0]);
  p.update(0.5, camera);
  assertEqual(p.geometry.instances, 4, 'all alive');
  const pos = p.geometry.attributes.aPos.data, col = p.geometry.attributes.aColor.data;
  assert(pos[2] < pos[6] && pos[6] < pos[10] && pos[10] < pos[14], 'far ones first');
  assert(pos[1] < 0, 'gravity pulls them down');
  // the last in the buffer is the nearest: the first one emitted, half way through a life of 1
  assert(near(col[12], 0.5) && near(col[14], 0.5) && near(col[15], 0.5), 'half way from the first colour to the last');
  assert(near(pos[15], 0.1 + 0.4 * 0.75), 'size eases out from birth to death');
  p.update(0.6, camera);
  assertEqual(p.count, 3, 'the one whose life was 1 second is gone');
  for (let i = 0; i < 10; i++) p.update(0.5, camera);
  assertEqual(p.geometry.instances, 0, 'all gone');
  assert(p.emit({ position: [1, 1, 1] }), 'and the pool can be used again');
  const blown = createParticles({ max: 2, force: (i, s, dt) => { s.v[i * 3] += 10 * dt; } });
  blown.emit({ position: [0, 0, 0], life: 5 }); blown.update(0.1); blown.update(0.1);
  assert(blown.state.p[0] > 0.02, 'a force of your own moves them');
  const looks = ['glow', 'puff', 'streak'].map((look) => Object.keys(createParticles({ look, blend: 'add' }).material.defines).sort().join());
  assertEqual(looks.join(' '), 'ADD,GLOW ADD,PUFF ADD,STREAK', 'three looks, as defines of one shader');
});

t('SK8: flame.js, ripples.js, lens.js and surfaces.js run on a renderer: flames count, water steps, the lens draws the scene and its passes', async () => {
  const m = await recipes(), G = kit.G, renderer = fakeRenderer(), log = renderer.gl.log;
  const fire = m.flame.createFlames({ max: 3 });
  fire.set(0, { position: [0, 0, 0], width: 0.2, height: 0.8 }); fire.set(1, { position: [0.1, 0, 0] });
  fire.count = 2; fire.update(0.1);
  assertEqual(fire.geometry.instances, 2, 'two tongues of flame');
  assert(fire.uniforms.uTime.value > 0 && fire.node.material.blend === 'add', 'it burns, and adds light');
  fire.count = 9;
  assertEqual(fire.count, 3, 'never more than the pool');

  const pond = m.ripples.createRipples(renderer, { size: 32, round: true });
  assert(pond.alive && pond.texel[0] === 1 / 32 && 'value' in pond.uniform, 'a pond, and a box that holds it');
  const before = log.draws;
  for (let i = 0; i < 10; i++) pond.drop(0.5, 0.5);
  pond.step(0.1);
  assertEqual(log.draws - before, 1, 'one pass a step');
  const first = pond.uniform.value; pond.step();
  assert(pond.uniform.value !== first, 'the box follows the newest state');
  assert(/waterSlope/.test(m.ripples.WATER), 'the chunk that reads it');
  pond.dispose();

  const root = new G.Node(), camera = new G.Camera();
  const tris = G.sphere(1, 1), geo = m.build.solid(tris, 60), studio = m.surfaces.createStudio();
  const [far, nearWall] = m.surfaces.glassPair(geo, studio), field = m.surfaces.forceField(), ghost = m.surfaces.dissolving(studio, { climb: true });
  assert(far.order < nearWall.order && far.material.cull === 'front' && nearWall.material.cull === 'back', 'the far wall first, the near wall last');
  assert(far.material.uniforms.uKey === studio.uKey, 'every material shares the studio\'s boxes');
  field.hit([0, 1, 0]); field.update(0.5);
  assert(near(field.uniforms.uHit.value[3], 0.5), 'a blow ages');
  for (let i = 0; i < 10; i++) field.update(0.5);
  assertEqual(field.uniforms.uHit.value[3], -1, 'and is forgotten');
  field.power = 0.5; ghost.amount = 3;
  assert(field.power === 0.5 && ghost.amount === 1, 'power and amount are plain properties');
  root.add(far, new G.Node(geo, m.surfaces.liquid(studio)), new G.Node(geo, field), new G.Node(geo, ghost), nearWall, fire.node);

  const lens = m.lens.createLens({ quality: 'low', autoScale: false });
  let seen = 0; lens.before = ({ renderer: r, dt }) => { if (r === renderer && dt === 0.016) seen++; };
  lens.look.bloom = 0.9;
  const fx = lens({ renderer, scene: root, camera });
  fx.setPixelRatio(1); fx.setSize(320, 200);
  const d0 = log.draws; fx.render(0.016);
  // six things in the scene, 5 bloom steps down and 4 up, and the final pass
  assertEqual(log.draws - d0, 6 + 5 + 4 + 1, 'the scene, the bloom chain and the last pass');
  assertEqual(seen, 1, '`before` runs with the renderer, every frame');
  assert(fx.target && fx.target.width === 320 && fx.scale === 1, 'an HDR target the size of the screen');
  fx.dispose(); fire.dispose(); geo.dispose(); renderer.dispose();
});

t('SK9: build.js: a curve goes through its points; parts join; paint colours corners; discs, tubes and copies have the shape they promise', async () => {
  const { curve, join, paint, solid, disc, tube, copies } = (await recipes()).build, G = kit.G;
  const pts = [[0.2, 0], [0.4, 0.5], [0.1, 1]], c = curve(pts, 4);
  assertEqual(c.length, 9, 'four pieces between each pair, and the end');
  assert(near(c[0][0], 0.2) && near(c[4][0], 0.4) && near(c[4][1], 0.5) && near(c[8][0], 0.1), 'through every point');
  assertEqual(curve([[0, 0, 0], [1, 2, 3]], 2)[1].length, 3, 'three numbers in, three out');
  const a = G.box(1, 1, 1), b = G.translate(G.box(1, 1, 1), 0, 2, 0), both = join(a, b);
  assertEqual(both.length, a.length + b.length, 'joined');
  const colours = paint(both, (x, y) => (y > 1 ? '#ff0000' : [0, 0, 2]));
  assert(near(colours[2], 2) && near(colours[both.length - 3], 1) && near(colours[both.length - 1], 0), 'a colour for every corner: linear arrays as they are, strings converted');
  const geo = solid(both, 0, { color: colours });
  assertEqual(geo.count, 72, 'two boxes');
  assert(geo.attributes.normal.data.length === both.length && geo.attributes.color.data === colours, 'normals made, colours carried');
  assertEqual(disc(4, 8).length / 9, 8 + 3 * 16, 'a disc: a fan in the middle, then rings of quads');
  const d = disc(4, 8); let r = 0; for (let i = 0; i < d.length; i += 3) { r = Math.max(r, Math.hypot(d[i], d[i + 2])); assertEqual(d[i + 1], 0, 'flat'); }
  assert(near(r, 1), 'radius 1');
  const tb = tube(3, 6); let top = 0;
  for (let i = 0; i < tb.length; i += 3) { assert(near(Math.hypot(tb[i], tb[i + 2]), 1), 'on the unit circle'); top = Math.max(top, tb[i + 1]); }
  assert(tb.length / 9 === 36 && near(top, 1), 'a tube: two triangles a face, from 0 to 1');
  const many = copies(geo, 10, { colors: true });
  assertEqual(many.geometry.instances, 10, 'ten copies');
  many.set(3, { position: [1, 2, 3], heading: Math.PI / 2, scale: 2, color: '#ffffff' }); many.commit();
  const mat = many.matrices.subarray(48, 64);
  assert(near(mat[12], 1) && near(mat[13], 2) && near(mat[14], 3), 'moved');
  assert(near(Math.hypot(mat[0], mat[1], mat[2]), 2) && near(mat[0], 0, 1e-6), 'scaled, and turned a quarter round');
  assert(many.geometry.attributes.instanceMatrix.version > 1 && many.geometry.attributes.instanceColor.instanced, 'sent on, one a copy');
  many.count = 4; assertEqual(many.geometry.instances, 4, 'fewer are drawn');
  assert(many.geometry.attributes.position.data === geo.attributes.position.data, 'the shape itself is shared, not copied');
});

t('SK10: the template game\'s rules: the same seed plays the same game, a bot that reads the report wins gems, it ends, and stays on the floor', async () => {
  const { createSim, ARENA } = await import(pathToFileURL(path.join(SKILLS, 'clarity-gl-game/template/sim.js')).href);
  const nearest = (s) => { const v = s.report(), p = v.player, g = [...v.gems].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; s.move(g.x - p.x, g.z - p.z); };
  const play = (seed, steer) => { const s = createSim({ seed }); for (let i = 0; i < 60 * 31; i++) { steer?.(s); s.step(1 / 60); } return s; };
  assertEqual(JSON.stringify(play(3, nearest).report()), JSON.stringify(play(3, nearest).report()), 'same seed, same inputs, same game');
  assert(JSON.stringify(play(3, nearest).report()) !== JSON.stringify(play(4, nearest).report()), 'another seed, another game');
  const won = play(3, nearest), idle = play(3);
  assert(won.score >= 10, `a bot that goes for the nearest gem scores (${won.score})`);
  assertEqual(idle.score, 0, 'standing still scores nothing');
  assert(won.over && idle.over && won.report().left === 0, 'the clock runs out');
  assert(Math.abs(won.player.x) <= ARENA && Math.abs(won.player.z) <= ARENA, 'the ball stays on the floor');
  const types = new Set(); const s = createSim({ seed: 3 });
  for (let i = 0; i < 60 * 31; i++) { nearest(s); s.step(1 / 60); for (const e of s.events.splice(0)) types.add(e.type); }
  assertEqual([...types].sort().join(), 'gem,over', 'what happened is told as events');
});

t('SK11: clarity-game: playtest.mjs judges many games against targets in words: balanced, too short, unfair on some seeds, too long, a score nobody reaches, a game that is the same every time', async () => {
  const P = await import(pathToFileURL(path.join(SKILLS, 'clarity-game/scripts/playtest.mjs')).href), K = await import(pathToFileURL(path.join(ROOT, 'src/sim.js')).href);
  // a game for the test: points come with time, and it ends when chance says so (sooner as the pressure grows)
  const make = (hard) => ({ seed = 1 } = {}) => K.createSim({ seed, setup: () => ({ score: 0, over: false, t: 0 }), step(s, dt, { rng }) { if (s.over) return; s.t += dt; s.score = Math.floor(s.t); if (s.t > hard.grace && rng.chance(dt * hard.risk * (1 + s.t / 20))) s.over = true; }, report: (s) => ({ score: s.score, over: s.over }) });
  const play = (hard, seeds = 40) => K.balance(make(hard), { seeds, seconds: 400, until: (r) => r.over, measure: (r) => ({ score: r.score }) });
  const fair = play({ grace: 20, risk: 0.05 }), harsh = play({ grace: 0, risk: 0.05 });
  const good = P.judge(fair, { length: [20, 120], score: [20, Infinity] });
  assert(good.ok && good.verdicts.every((v) => v.ok) && /all 40 games ended/.test(good.verdicts[0].text) && /inside the target/.test(good.verdicts[1].text), JSON.stringify(good.verdicts));
  const text = (r) => r.verdicts.filter((v) => !v.ok).map((v) => v.text).join(' | ');
  const some = P.judge(harsh, { length: [5, 400] });
  assert(!some.ok && /unfair on some seeds: \d+ of 40 games ended before 5 s \(seeds [\d, …]+; the shortest [\d.]+ s\)/.test(text(some)), 'with no grace at the start, chance ends some games at once: ' + text(some));
  assert(/too short: \d+ of 40 games ended before 60 s/.test(text(P.judge(harsh, { length: [60, 400] }))), 'most games under the least length: too short');
  assert(/too long: \d+ of 40 games ran past 25 s/.test(text(P.judge(fair, { length: [0, 25] }))));
  assert(/score too low: \d+ of 40 games ended under 100/.test(text(P.judge(fair, { score: [100, Infinity] }))));
  assert(/times the shortest \(more than 1.5\)/.test(text(P.judge(fair, { spread: 1.5 }))), 'what the seed deals should not decide everything');
  const endless = K.balance(make({ grace: 1e9, risk: 0 }), { seeds: 6, seconds: 5, until: (r) => r.over, measure: (r) => ({ score: r.score }) });
  const never = P.judge(endless, {});
  assert(/6 of 6 games never ended/.test(text(never)) && /every game ends with the same score \(\d\)/.test(text(never)), text(never));
  assert(/no number called "gold"/.test(text(P.judge(fair, { measure: 'gold' }))));
});
