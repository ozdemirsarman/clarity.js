/**
 * A film of colours and drawn-out glints on the physical material (packages/clarity-gl/src/surfaces.js):
 * the side that needs no GPU. The film's colour is worked out here with the same arithmetic the
 * shader does (kept beside it, line for line), and held to what a thin film must do: nothing
 * when it has no thickness, no colour when it is of the stuff under it or far thicker than
 * light is long, and colours that go round with its thickness and with the angle; a glint drawn
 * out one way is the round one when it is as rough both ways, and sends on no more light than
 * the round one does. That the shader gives these same numbers is tested on a real GPU:
 * tests/e2e/film-bench.js.
 */

import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';
import { translate } from '../../packages/clarity-gl/src/wgsl.js';
import { filmColour, glintShare, roundShare } from './film-math.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

const bare = (cos1, f0) => f0.map((f) => f + (1 - f) * Math.pow(1 - cos1, 5));
const spread = (c) => Math.max(...c) - Math.min(...c);

t('FM1: the colour of a thin film: none with no thickness, none when it is of the stuff under it or far thicker than light is long; it goes round with thickness and with the angle, and never throws back more than arrives', async () => {
  await glForTests();
  const glassy = [0.04, 0.04, 0.04], steel = [0.56, 0.57, 0.58];
  // with no thickness the film is of air: seen straight on, the surface as it is bare (physical() does not draw such a film at all: FM2)
  for (const f0 of [glassy, steel]) assert(filmColour(1, 1.3, 0, f0).every((v, i) => Math.abs(v - f0[i]) < 1e-6), 'a film of no thickness, seen straight on: ' + filmColour(1, 1.3, 0, f0));
  // a film of the same stuff as what is under it has only its top: no colours
  const same = filmColour(1, 1.5, 400, glassy);
  assert(spread(same) < 1e-6 && Math.abs(same[0] - 0.04) < 1e-6, 'a film of glass on glass is glass: ' + same);
  // far thicker than light is long: the waves no longer meet in step for any colour
  const grey = [0.57, 0.57, 0.57];
  assert(spread(filmColour(1, 1.3, 30000, grey)) < 0.002, 'a film thirty thousandths of a millimetre thick shows no colours: ' + filmColour(1, 1.3, 30000, grey));
  // in between: colours, which go round as the film grows and as it is seen more aslant
  const thin = [250, 400, 550].map((nm) => filmColour(1, 1.3, nm, steel)), most = (c) => c.indexOf(Math.max(...c));
  assert(thin.every((c) => spread(c) > 0.04), 'a film a few hundred nanometres thick is coloured: ' + JSON.stringify(thin.map((c) => c.map((v) => +v.toFixed(3)))));
  assert(new Set(thin.map((c) => most(c) + '' + c.indexOf(Math.min(...c)))).size >= 2, 'and differently at 250, 400 and 550 nm');
  const tilt = [1, 0.8, 0.5].map((c) => filmColour(c, 1.3, 400, steel));
  assert(Math.abs(tilt[0][0] - tilt[2][0]) + Math.abs(tilt[0][1] - tilt[2][1]) + Math.abs(tilt[0][2] - tilt[2][2]) > 0.08, 'seen aslant the same film is another colour: ' + JSON.stringify(tilt.map((c) => c.map((v) => +v.toFixed(3)))));
  let top = 0, low = 1;
  for (let nm = 50; nm <= 1200; nm += 25) for (const c of [1, 0.9, 0.7, 0.5, 0.3, 0.1]) for (const f0 of [glassy, steel, [1, 0.78, 0.34]]) for (const v of filmColour(c, 1.3, nm, f0)) { top = Math.max(top, v); low = Math.min(low, v); }
  assert(top <= 1 && low >= 0 && top > 0.9, `between nothing and all that arrives, for every thickness, angle and metal tried: ${low} … ${top}`);
});

t('FM2: physical() takes iridescence and anisotropy: their lines are in the shader only while they are asked for, a change that turns one on or off is another program, and both renderers\' compilers understand all four shaders', async () => {
  const { G } = await glForTests(), { physical, createLights } = G;
  const lights = createLights(), m = physical(lights, { color: '#8090a0', metalness: 1, roughness: 0.3 });
  const d0 = m.defines || {};
  assertEqual(JSON.stringify([d0.IRIDESCENCE, d0.ANISOTROPY, d0.GLINTS, Array.from(m.uniforms.uFilm.value), Array.from(m.uniforms.uBrush.value)]), '[null,null,null,[0,1.3,400,0],[0,1,0,0]]', 'neither asked for: neither is in the shader');
  const plainKey = (m._key = 'k'), sizes = [];
  const size = () => { const w = translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines }); assert(w.fragment.length > 2000, 'translated'); sizes.push(w.fragment.length); return w.fragment; };
  size();
  m.set({ iridescence: 1, iridescenceIOR: 1.33, iridescenceThickness: 320 });
  assert(m.defines.IRIDESCENCE === 1 && !m.defines.ANISOTROPY && m._key === null, 'a film: its lines are in, and that is another program');
  assertEqual(JSON.stringify(Array.from(m.uniforms.uFilm.value)), '[1,1.33,320,0]');
  assert(/filmColour/.test(size()), 'the film is in the WebGPU shader');
  m._key = 'k2'; m.set({ iridescenceThickness: 500 });
  assert(m._key === 'k2' && m.uniforms.uFilm.value[2] === 500, 'a thicker film is a number, not another program');
  m.set({ anisotropy: 0.8, anisotropyRotation: Math.PI / 2 });
  assert(m.defines.ANISOTROPY === 1 && m.defines.IRIDESCENCE === 1 && m._key === null && Math.abs(m.uniforms.uBrush.value[1]) < 1e-9 && Math.abs(m.uniforms.uBrush.value[2] - 1) < 1e-9, 'brushed as well, a quarter turn: ' + Array.from(m.uniforms.uBrush.value));
  assert(/\bTu\b/.test(size()), 'and so is the brushing');
  m.set({ iridescence: 0 }); assert(!m.defines.IRIDESCENCE && m.defines.ANISOTROPY === 1 && m.defines.GLINTS === 1, 'the film taken away: its lines go');
  size();
  assert(sizes[1] > sizes[0] + 800 && sizes[2] > sizes[1] + 400 && sizes[3] < sizes[2], 'a surface with neither does not carry them: ' + sizes);
  // a film with no thickness is no film; more than all of the surface cannot be covered
  m.set({ iridescence: 1, iridescenceThickness: 0 }); assert(!m.defines.IRIDESCENCE && m.uniforms.uFilm.value[0] === 0, 'a film of no thickness is not drawn');
  m.set({ iridescence: 7, iridescenceThickness: 400 }); assert(m.uniforms.uFilm.value[0] === 1, 'iridescence is a share: at most 1');
  m.set({ anisotropy: 0, iridescence: 0 }); assert(!m.defines.GLINTS && !m.defines.ANISOTROPY && !m.defines.IRIDESCENCE, 'both taken away: ' + JSON.stringify(m.defines));
  m.set({ anisotropy: 0.8 });
  // a picture of the brushing: which way at each place, and how much
  const combed = new G.Texture({ width: 1, height: 1, data: new Uint8Array([255, 128, 255, 255]) });
  m._key = 'k3'; m.set({ anisotropyMap: combed });
  assert(m.defines.BRUSH_MAP === 1 && m.uniforms.tBrushMap.value === combed && m._key === null, 'a picture of the brushing: its lines are in, and that is another program');
  { const w = translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines }); assert(w.samplers.some((x) => x.name === 'tBrushMap') && /tBrushMap/.test(w.fragment), 'the WebGPU shader reads it: ' + w.samplers.map((x) => x.name)); }
  m.set({ anisotropy: 0 }); assert(!m.defines.BRUSH_MAP && !m.defines.ANISOTROPY && m.uniforms.tBrushMap.value === null, 'no brushing: its picture is no lines in the shader');
  m.set({ anisotropy: 0.8, anisotropyMap: null }); assert(!m.defines.BRUSH_MAP && m.defines.ANISOTROPY === 1, 'the picture taken away: brushed one way again');
  // a picture set afterwards keeps both; and so do the surroundings
  m.set({ iridescence: 0.5, map: new G.Texture({ width: 1, height: 1, data: new Uint8Array([255, 255, 255, 255]) }) });
  assert(m.defines.MAP === 1 && m.defines.IRIDESCENCE === 1 && m.defines.ANISOTROPY === 1, 'a picture laid on it afterwards: all three: ' + JSON.stringify(m.defines));
  G.useEnvironment(lights, G.createEnvironment(() => [0.5, 0.5, 0.5], { size: 16, levels: 2, samples: 4 }));
  assert(m.defines.ENV === 1 && m.defines.IRIDESCENCE === 1, 'surroundings given afterwards: still there');
  size();
  void plainKey;
});

t('FM3: a glint drawn out one way: as rough both ways it is the round glint of every other surface, whichever way the surface\'s picture runs; drawn out, it is longer along the brushing and as bright in all (what is spread wider is spread thinner)', async () => {
  await glForTests();
  const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, N = [0, 0, 1];
  let worst = 0;
  for (const a of [0.01, 0.09, 0.25, 0.8]) for (const L of [[0, 0, 1], [0.3, 0.2, 1], [-0.8, 0.1, 0.4], [0.2, -0.9, 0.3]]) for (const V of [[0, 0, 1], [0.5, -0.3, 1], [0.1, 0.9, 0.2]]) for (const turn of [0, 0.7, 2]) {
    const T = [Math.cos(turn), Math.sin(turn), 0], B = [-T[1], T[0], 0], round = roundShare(unit(L), N, unit(V), a * a), same = glintShare(unit(L), N, unit(V), T, B, a, a);
    worst = Math.max(worst, Math.abs(same - round) / Math.max(round, 1e-9));
  }
  assert(worst < 1e-9, 'as rough both ways: the round glint, to the last digit: ' + worst);
  // straight on, a light off to the side along the brushing glints more than one as far off across it
  const along = glintShare(unit([0.5, 0, 1]), N, N, [1, 0, 0], [0, 1, 0], 0.4, 0.09), across = glintShare(unit([0, 0.5, 1]), N, N, [1, 0, 0], [0, 1, 0], 0.4, 0.09);
  assert(along > 8 * across, `drawn out along the brushing: ${along} against ${across} across it`);
  // all the ways a facet may lean, weighed by how many lean each way and how much of itself each shows, come to 1: wider is thinner
  const whole = (at, ab) => { let sum = 0; const n = 900, m = 360; for (let i = 0; i < n; i++) { const th = (i + 0.5) / n * Math.PI / 2, c = Math.cos(th), sn = Math.sin(th); for (let j = 0; j < m; j++) { const ph = (j + 0.5) / m * 2 * Math.PI, x = sn * Math.cos(ph) / at, y = sn * Math.sin(ph) / ab, k = x * x + y * y + c * c; sum += c / (Math.PI * at * ab * k * k) * sn; } } return sum * (Math.PI / 2 / n) * (2 * Math.PI / m); };
  for (const [at, ab] of [[0.3, 0.3], [0.5, 0.09], [0.9, 0.2]]) assert(Math.abs(whole(at, ab) - 1) < 0.01, `rough ${at} one way and ${ab} the other: the facets come to ${whole(at, ab)} of the surface`);
});
