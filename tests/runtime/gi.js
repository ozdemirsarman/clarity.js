/**
 * Light that bounces (packages/clarity-gl/src/gi.js): the side that needs no GPU. What each of
 * the two passes asks of the renderer and in which order, that a probe is six pictures from
 * where it stands and all of them are looked at with the first picture, that their shaders are
 * understood by both renderers' compilers, and that the sum a probe keeps is weighed so that a
 * scene of one brightness all round reads as that brightness.
 *
 * What the light looks like is tested on a real GPU: tests/e2e/bounce-bench.js.
 */

import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';
import { translate } from '../../packages/clarity-gl/src/wgsl.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

// a renderer that draws nothing and remembers what it was asked to
function recorder() {
  const log = [], targets = [];
  let current = null;
  return {
    log, targets,
    target(width, height, options = {}) {
      const tt = { width, height, options, texture: { of: targets.length }, depthTexture: options.depth === 'texture' ? { depthOf: targets.length } : null, gone: false, dispose() { tt.gone = true; } };
      targets.push(tt); return tt;
    },
    setTarget(tt = null) { current = tt; },
    clear(r, g, b, a) { log.push({ clear: [r, g, b, a], to: current }); },
    draw(geo, mat) { log.push({ mat, to: current, reads: Object.fromEntries(Object.entries(mat.uniforms).filter(([k]) => k[0] === 't').map(([k, v]) => [k, v.value])), spot: mat.uniforms.uSpot ? [...mat.uniforms.uSpot.value] : null, fwd: mat.uniforms.uFwd ? mat.uniforms.uFwd.value.map((v) => Math.round(v)) : null }); },
    render(scene, camera, options = {}) { log.push({ scene, to: current, eye: [...camera.position], fov: camera.fov, ahead: [-camera.world[8], -camera.world[9], -camera.world[10]].map((v) => Math.round(v)) }); },
  };
}
const understood = (mats) => { let n = 0; for (const m of mats) { const out = translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines }); assert(out.fragment.length > 100, 'translated'); n++; } return n; };

t('GI1: bounce() writes the facing of every pixel, gathers the light round each, smooths it twice and lays it over the picture; at half the size unless told otherwise, with options that may be functions', async () => {
  const { G } = await glForTests(), { bounce, Camera } = G;
  const r = recorder(), camera = new Camera(); camera.perspective(50, 1, 0.1, 100); camera.place([0, 2, 5], [0, 0, 0]);
  let reach = 2;
  const pass = bounce({ radius: () => reach, strength: { get: () => 0.5 }, samples: 9 })({ renderer: r });
  assertEqual(`${pass.stage} ${pass.depth}`, 'light true', 'it works on light and reads depth');
  pass.setSize(100, 60);
  assertEqual(r.targets.map((x) => `${x.width}x${x.height} ${x.options.format || 'light'} ${x.options.filter || 'linear'}`).join(' | '), '50x30 rgba8 nearest | 50x30 light linear | 50x30 light linear', 'the facings as bytes read pixel by pixel, two pictures of light: all at half the size');
  const input = { picture: 1 }, out = { screen: 1 }, depth = { depth: 1 };
  pass.render(input, out, { camera, depth });
  assertEqual(r.log.map((e) => (e.to === out ? 'out' : r.targets.indexOf(e.to))).join(' '), '0 1 2 out', 'facings, gather, along, over');
  const [ways, gather, along, over] = r.log;
  assert(gather.reads.tColor === input && gather.reads.tWays.of === 0 && along.reads.tGI.of === 1 && over.reads.tGI.of === 2 && over.reads.tColor === input, 'each reads what the one before drew, the first and the last the picture itself');
  assert([ways, gather, along, over].every((e) => e.reads.tDepth === depth && e.mat.uniforms.uProj.value === camera.projection), 'all of them the depth and the eye of this picture');
  assertEqual(JSON.stringify([gather.mat.defines.TAPS, Array.from(gather.mat.uniforms.uGI.value), over.mat.uniforms.uMuch.value, over.mat.defines.LAST]), '[9,[2,0.05,8],0.5,1]');
  assertEqual(JSON.stringify(gather.mat.uniforms.uPixel.value), '[0.01,0.016666666666666666]', 'depth is looked at pixel by pixel of the whole picture');
  reach = 3; pass.render(input, out, { camera, depth });
  assertEqual(gather.mat.uniforms.uGI.value[0], 3, 'a function is asked again for every picture');
  // a new size: the old pictures go; and at the end all of them
  pass.setSize(40, 40);
  assert(r.targets.slice(0, 3).every((x) => x.gone) && r.targets.length === 6, 'a new size replaces the three pictures');
  pass.dispose();
  assert(r.targets.every((x) => x.gone), 'nothing is left behind');
  const only = bounce({ only: true, scale: 1 })({ renderer: r }); only.setSize(16, 16); only.render(input, out, { camera, depth });
  assertEqual(r.targets[6].width, 16, 'scale: 1 works it out at the full size');
  const mats = new Set(r.log.filter((e) => e.mat).map((e) => e.mat));
  assertEqual(understood(mats), 8, 'every shader of both kinds goes through the WebGPU translator');
  assertEqual([...mats].filter((m) => m.defines.LAST === 2).length, 1, 'only: the light alone');
});

t('GI2: lightProbes() looks at every probe with the first picture (six pictures of the scene each, from where the probe stands, one along every side), afterwards at perFrame of them in turn, and at all again after refresh()', async () => {
  const { G } = await glForTests(), { lightProbes, Camera } = G;
  const r = recorder(), camera = new Camera(); camera.perspective(50, 1, 0.1, 100); camera.place([0, 2, 5], [0, 0, 0]);
  const scene = { children: [] };
  let each = 1;
  const make = lightProbes({ bounds: { min: [-2, 0, -4], max: [2, 3, 4] }, grid: [3, 1, 2], perFrame: () => each, size: 16, strength: 2, sky: true });
  assertEqual(make.probes, 6);
  const pass = make({ renderer: r, scene, background: () => [1, 0.5, 0] });
  const [face, a, b] = r.targets;
  assertEqual(`${face.width}x${face.height} ${face.options.depth} ${face.options.samples} | ${a.width}x${a.height} ${a.options.filter} | ${b.width}x${b.height}`, '16x16 texture 4 | 18x2 nearest | 18x2', 'one small picture with its depth, and the table twice: six colours a probe, x along, y and z up');
  assertEqual(r.log.filter((e) => e.clear).map((e) => e.clear.join()).join(' '), '0,0,0,0 0,0,0,0', 'the table starts dark');
  pass.setSize(64, 64);
  const input = { picture: 1 }, out = { screen: 1 }, depth = { depth: 1 }, frame = { camera, depth };
  r.log.length = 0; pass.render(input, out, frame);
  const looks = r.log.filter((e) => e.scene), steps = r.log.filter((e) => e.mat && e.spot), last = r.log[r.log.length - 1];
  assertEqual(looks.length, 36, 'the first picture: six probes, six pictures each');
  assert(looks.every((e) => e.scene === scene && e.to === face && e.fov === 90), 'each the scene itself, a quarter turn wide, into the small picture');
  assertEqual(JSON.stringify(looks.slice(0, 6).map((e) => e.ahead)), '[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]', 'along +x, −x, +y, −y, +z, −z');
  assertEqual(JSON.stringify([looks[0].eye, looks[6].eye, looks[12].eye, looks[18].eye, looks[35].eye]), '[[-2,1.5,-4],[0,1.5,-4],[2,1.5,-4],[-2,1.5,4],[2,1.5,4]]', 'a grid over the bounds: both ends along x and z; one probe along y stands in the middle');
  assertEqual(JSON.stringify(steps.slice(0, 7).map((e) => e.spot)), '[[0,0,0],[0,0,1],[0,0,2],[0,0,3],[0,0,4],[0,0,5],[6,0,0]]', 'each picture is added into its probe\'s six of the table; the first starts them afresh');
  assertEqual(JSON.stringify(steps[35].spot), '[12,1,5]', 'probe (2, 0, 1) keeps its six at 12 … 17 of row 1');
  assert(steps.every((e, i) => JSON.stringify(e.fwd) === JSON.stringify(looks[i].ahead)), 'the step is told which way its picture looks');
  assert(steps.every((e, i) => e.reads.tFace === face.texture && e.reads.tDepth === face.depthTexture && e.to === (i % 2 ? a : b) && e.reads.tPrev === (i % 2 ? b : a).texture), 'the table is read and written in turn');
  const sky = r.log.filter((e) => e.clear).map((e) => e.clear.map((v) => +v.toFixed(3)).join());
  assertEqual(`${sky.length} ${sky[0]}`, '36 1,0.214,0,1', 'sky: true clears each small picture to the background, as light');
  assert(last.to === out && last.reads.tColor === input && last.reads.tProbes === a.texture && last.reads.tDepth === depth && last.mat.uniforms.uWorld.value === camera.world, 'then the light is laid on the picture from the table');
  assertEqual(JSON.stringify([Array.from(last.mat.uniforms.uFrom.value), Array.from(last.mat.uniforms.uCell.value), Array.from(last.mat.uniforms.uGrid.value), Array.from(last.mat.uniforms.uHow.value)]), '[[-2,1.5,-4],[2,1,8],[3,1,2],[2,0,0.4]]');
  // afterwards one a frame, in turn
  r.log.length = 0; pass.render(input, out, frame); pass.render(input, out, frame);
  assertEqual(JSON.stringify(r.log.filter((e) => e.scene).map((e) => e.eye[0] + ',' + e.eye[2]).filter((v, i) => i % 6 === 0)), '["-2,-4","0,-4"]', 'the next picture looks at one probe, the one after at the next');
  // a fraction: one every other frame; none: only when asked
  each = 0.5; r.log.length = 0; for (let i = 0; i < 4; i++) pass.render(input, out, frame);
  assertEqual(r.log.filter((e) => e.scene).length, 12, 'half a probe a frame is one every other frame');
  each = 0; r.log.length = 0; pass.render(input, out, frame); pass.render(input, out, frame);
  assertEqual(r.log.filter((e) => e.scene).length, 0, 'perFrame 0: none by itself');
  make.refresh(); pass.render(input, out, frame);
  assertEqual(r.log.filter((e) => e.scene).length, 36, 'refresh(): all of them with the next picture');
  const mats = new Set(r.log.filter((e) => e.mat).map((e) => e.mat));
  assertEqual(understood(mats), 2, 'both shaders go through the WebGPU translator');
  pass.dispose();
  assert(r.targets.every((x) => x.gone), 'nothing is left behind');
});

t('GI5: lightProbes({ further }): before a probe is looked at again the table is set aside as it is; each of its six pictures is first lit by that table, a share of it, and then taken; a fresh start looks at every probe three times; without further nothing of this is done', async () => {
  const { G } = await glForTests(), { lightProbes, Camera } = G;
  const r = recorder(), camera = new Camera(); camera.perspective(50, 1, 0.1, 100); camera.place([0, 2, 5], [0, 0, 0]);
  const scene = { children: [] };
  let much = 2;
  const make = lightProbes({ bounds: { min: [-2, 0, -4], max: [2, 3, 4] }, grid: [2, 1, 1], perFrame: 1, size: 16, strength: () => much, further: 0.4 });
  const pass = make({ renderer: r, scene, background: () => [0, 0, 0] });
  const [face, a, b, lit, kept] = r.targets;
  assertEqual(`${r.targets.length} | ${lit.width}x${lit.height} ${lit.options.depth || 'no depth'} | ${kept.width}x${kept.height} ${kept.options.filter}`, '5 | 16x16 no depth | 12x1 nearest', 'a small picture more, for a probe\'s picture lit by the probes, and the table a third time, to set it aside');
  pass.setSize(64, 64);
  const frame = { camera, depth: { depth: 1 } };
  r.log.length = 0; pass.render({ picture: 1 }, { screen: 1 }, frame);
  const looks = r.log.filter((e) => e.scene), drawn = r.log.filter((e) => e.mat);
  assertEqual(looks.length, 36, 'a fresh start: two probes, six pictures each, three times over, so that the light has gone on twice');
  // for each probe: the table set aside, then for each of six pictures: the scene, the probes' light laid on it, the step into the table
  const one = drawn.slice(0, 13), aside = one[0], lays = one.filter((e, k) => k > 0 && k % 2 === 1), takes = one.filter((e, k) => k > 0 && k % 2 === 0);
  assert(aside.to === kept && aside.spot[1] === -1 && aside.reads.tPrev === a.texture, 'first the table is copied as it is (no row is this probe\'s: every cell is kept)');
  assert(lays.length === 6 && lays.every((e) => e.to === lit && e.reads.tColor === face.texture && e.reads.tDepth === face.depthTexture && e.reads.tProbes === kept.texture && e.mat.uniforms.uWorld.value && Math.abs(e.mat.uniforms.uHow.value[0] - 0.8) < 1e-9 && e.mat.uniforms.uHow.value[1] === 0), 'each picture is lit by the table as it was set aside, a share of it: the strength times what is sent on (2 × 0.4)');
  assert(takes.length === 6 && takes.every((e) => e.reads.tFace === lit.texture && e.reads.tDepth === face.depthTexture && e.spot[1] === 0), 'and what is taken into the table is the picture so lit, with the depth of the picture as it was drawn');
  assertEqual(JSON.stringify(Array.from(lays[0].mat.uniforms.uPixel.value)), '[0.0625,0.0625]', 'a pixel of the small picture');
  much = 0.5; r.log.length = 0; pass.render({ picture: 1 }, { screen: 1 }, frame);
  const next = r.log.filter((e) => e.mat);
  assert(r.log.filter((e) => e.scene).length === 6 && next[0].to === kept && Math.abs(next[1].mat.uniforms.uHow.value[0] - 0.2) < 1e-9, 'afterwards one probe a picture, as before; the strength is asked again');
  assertEqual(understood(new Set(next.map((e) => e.mat))), 3, 'the three shaders go through the WebGPU translator');
  pass.dispose();
  assert(r.targets.every((x) => x.gone), 'nothing is left behind');
  // without it: three pictures to draw into, and no more looks than before
  const r2 = recorder(), plain = lightProbes({ bounds: { min: [-2, 0, -4], max: [2, 3, 4] }, grid: [2, 1, 1] })({ renderer: r2, scene, background: () => [0, 0, 0] });
  plain.setSize(64, 64); plain.render({ picture: 1 }, { screen: 1 }, frame);
  assertEqual(`${r2.targets.length} ${r2.log.filter((e) => e.scene).length}`, '3 12', 'further left out: as it was');
});

t('GI3: the weights a probe adds its six pictures with: a scene of one brightness all round reads as that brightness on every side, and a round light counts for what it would shed on a surface facing it, half as much on one facing 60° aside, nothing on one facing away', async () => {
  await glForTests();
  // the sum the shader makes (TAKE in gi.js), in numbers: every side of the probe against every picture
  const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], HALF = 8;
  const basis = (s) => { const up = s[1] ? [0, 0, 1] : [0, 1, 0], right = [s[1] * up[2] - s[2] * up[1], s[2] * up[0] - s[0] * up[2], s[0] * up[1] - s[1] * up[0]]; return { fwd: s, right, up: [right[1] * s[2] - right[2] * s[1], right[2] * s[0] - right[0] * s[2], right[0] * s[1] - right[1] * s[0]] }; };
  const sum = (A, light, narrow = false) => {
    let total = 0;
    for (const s of SIDES) { const b = basis(s);
      for (let y = 0; y < HALF; y++) for (let x = 0; x < HALF; x++) {
        const u = (x + 0.5) / HALF * 2 - 1, v = (y + 0.5) / HALF * 2 - 1, d = [0, 1, 2].map((i) => b.fwd[i] + b.right[i] * u + b.up[i] * v), dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
        const toward = Math.max(d[0] * A[0] + d[1] * A[1] + d[2] * A[2], 0), tight = toward * toward / dd;
        const w = narrow ? tight ** 4 / (dd * Math.sqrt(dd)) * 5.7295780 / (HALF * HALF) : toward / (dd * dd) * 1.2732395 / (HALF * HALF);
        total += light(d.map((c) => c / Math.sqrt(dd))) * w;
      } }
    return total;
  };
  for (const A of SIDES) assert(Math.abs(sum(A, () => 1) - 1) < 0.01, 'one brightness all round reads as 1 along ' + A + ': ' + sum(A, () => 1));
  // a round light half a radian wide: a surface facing it gets sin²(0.5) of its brightness, one facing 60° aside half of that, one facing away nothing
  const cone = (to) => (d) => (d[0] * to[0] + d[1] * to[1] + d[2] * to[2] > Math.cos(0.5) ? 1 : 0), want = Math.sin(0.5) ** 2;
  const ahead = sum([1, 0, 0], cone([1, 0, 0])), aside = sum([1, 0, 0], cone([0.5, Math.sqrt(0.75), 0])), behind = sum([1, 0, 0], cone([-1, 0, 0]));
  assert(Math.abs(ahead / want - 1) < 0.08 && Math.abs(aside / want - 0.5) < 0.06 && behind === 0, `ahead ${ahead} (${want}), 60° aside ${aside}, behind ${behind}`);
  // how far a probe sees along a side is weighed in a narrow beam (its weights add up to one too): a wall straight ahead at 1 reads as nearly 1, where the wide weights would say 2
  const wallAt = (d) => (d[0] > 0.02 ? Math.min(1 / d[0], 50) : 50), narrow = sum([1, 0, 0], wallAt, true), broad = sum([1, 0, 0], wallAt);
  assert(Math.abs(sum([0, 1, 0], () => 1, true) - 1) < 0.02 && narrow > 1.05 && narrow < 1.25 && broad > 1.8, `a wall at 1: the narrow beam reads ${narrow}, the wide one ${broad}`);
  // and what a surface is given of the six: its facing squared, part by part, which always adds up to one
  for (const n of [[1, 0, 0], [0.6, 0.8, 0], [0.577, -0.577, 0.577]]) assert(Math.abs(n[0] * n[0] + n[1] * n[1] + n[2] * n[2] - 1) < 0.002);
});

t('GI4: a look worked out at half the size falls on the corner between four pixels of the depth picture: it is taken to one of them, and the looks one pixel to either side to its two neighbours, at every size (rounded the plain way, some sizes give the same pixel twice and a surface no facing)', async () => {
  await glForTests();
  const f = Math.fround;
  // what the shader does, in the 32-bit numbers it does it with: the pixel a point of the picture is taken to
  const pixel = (uv, px, nudge) => Math.floor(f(f(uv / px) + nudge));
  const wrong = (W, nudge) => { const half = Math.round(W / 2), px = f(1 / W); let bad = 0; for (let i = 1; i < half - 1; i++) { const uv = f((i + 0.5) / half), k = pixel(uv, px, nudge); if (pixel(f(uv + px), px, nudge) !== k + 1 || pixel(f(uv - px), px, nudge) !== k - 1) bad++; } return bad; };
  const sizes = [128, 720, 853, 1000, 1152, 1179, 1278, 1440, 2048, 2556];
  assertEqual(sizes.map((W) => wrong(W, f(0.01))).join(), sizes.map(() => 0).join(), 'with the hundredth of a pixel: three different pixels, at every size');
  assert(sizes.some((W) => wrong(W, 0) > 0), 'without it, at some of these sizes two of the three are the same pixel: ' + sizes.map((W) => wrong(W, 0)).join());
  // and it is what the shaders say
  const { readFileSync } = await import('node:fs');
  for (const file of ['gi.js', 'passes.js']) assert(!/floor\(uv \/ uPixel\)/.test(readFileSync(new URL('../../packages/clarity-gl/src/' + file, import.meta.url), 'utf8')), file + ' rounds no look down the plain way');
});
