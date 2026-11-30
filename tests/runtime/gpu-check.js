/**
 * clarity gpu-check (1.6): everything of it that needs no browser.
 *
 * The options of the command, where a shader is written (the dev server's record and the lines
 * the translator leaves in the WGSL), what a refused shader is turned into for a person, the
 * report's lines, the page's hook, and the clock that waits for a check. The check itself, in a
 * real browser on both backends, is scripts/check-gpu-check.mjs.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assert, assertEqual, SRC } from './harness.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const src = (file) => import(pathToFileURL(path.join(SRC, file)).href);
const throws = (fn, re) => { let said = null; try { fn(); } catch (e) { said = e.message; } assert(said !== null && re.test(said), `expected an error like ${re}, got ${said}`); };
let fresh = 0;

t('GC1: gpu-check takes its options as the command gives them, and says what is wrong with one', async () => {
  const { gpuCheckOptions, GPU_CHECK_EXIT, GPU_CHECK_USAGE } = await src('gpu-check.js');
  const o = gpuCheckOptions(['http://localhost:5173/play', '--replay', 'tests/replays/pour.json', '--frame', '120', '--out', 'artifacts/pour', '--scene=main', '--viewport', '1440x900', '--dpr', '1', '--threshold', '8', '--tolerance', '0.002', '--json', '--dt', '1/120', '--backends', 'webgpu,webgl2']);
  assertEqual(JSON.stringify(o), JSON.stringify({ url: 'http://localhost:5173/play', replay: 'tests/replays/pour.json', frame: 120, out: 'artifacts/pour', scene: 'main', viewport: { width: 1440, height: 900 }, dpr: 1, threshold: 8, tolerance: 0.002, json: true, dt: 1 / 120, backends: ['webgpu', 'webgl2'] }));
  assertEqual(JSON.stringify(gpuCheckOptions(['localhost:5173'])), '{"url":"localhost:5173"}', 'nothing is made up for what was not said');
  throws(() => gpuCheckOptions([]), /give the address/);
  throws(() => gpuCheckOptions(['a', 'b']), /one address at a time/);
  throws(() => gpuCheckOptions(['a', '--frames', '3']), /--frames is not an option/);
  throws(() => gpuCheckOptions(['a', '--frame']), /--frame needs a value/);
  throws(() => gpuCheckOptions(['a', '--frame', '1.5']), /a whole number from 0/);
  throws(() => gpuCheckOptions(['a', '--tolerance', '2']), /a number from 0 to 1/);
  throws(() => gpuCheckOptions(['a', '--viewport', 'wide']), /as in 1440x900/);
  throws(() => gpuCheckOptions(['a', '--backends', 'webgl']), /webgl2, webgpu, or both/);
  assertEqual(Object.values(GPU_CHECK_EXIT).join(), '0,1,2,3,4,5,6,7,8', 'every result has an exit code of its own');
  for (const name of ['scene', 'frame', 'replay', 'dt', 'warmup', 'seed', 'quality', 'viewport', 'dpr', 'threshold', 'tolerance', 'backends', 'out', 'json', 'timeout', 'browser', 'software', 'headed']) assert(GPU_CHECK_USAGE.includes('--' + name), `the help names --${name}`);
});

t('GC2: gpu-check stops before it opens a browser when the tape is not one, and says so when there is no browser', async () => {
  const { gpuCheck } = await src('gpu-check.js');
  let r = await gpuCheck({ url: 'http://127.0.0.1:9/', replay: path.join(HERE, 'no-such-tape.json') });
  assert(r.result === 'replay' && r.exit === 7 && /no such file/.test(r.message), JSON.stringify(r.message));
  r = await gpuCheck({ url: 'http://127.0.0.1:9/', replay: { v: 1, kind: 'film', frames: [], events: [], end: { frames: 0 } } });
  assert(r.result === 'replay' && /is not a tape: one comes from recordPage\(\)\.stop\(\) or recordSim\(\)\.stop\(\)/.test(r.message), r.message);
  r = await gpuCheck({ url: 'http://127.0.0.1:9/', browser: path.join(HERE, 'no-such-browser') });
  assert(r.result === 'error' && r.exit === 8 && /there is no browser at/.test(r.message), r.message);
});

t('GC3: a module\'s marked shaders are found piece by piece, each with the line it begins on', async () => {
  const { markedShaders } = await src('bundler.js');
  const file = ['// a module', 'export const A = /* glsl */`', 'in vec2 vUv;', 'void main() {}', '`;', 'const n = 3;', 'export const B = /*glsl*/ `uniform float a[${ n }];', 'float sum() { ${ [1, 2].map((i) => `s += a[${ i }];`).join("}") } return s; }', 'tail`;', 'export const C = /* glsl */`#define X \\', '1.0`;', 'const plain = `not a shader`;'].join('\n');
  const parts = markedShaders(file);
  assertEqual(JSON.stringify(parts.map(([text, line]) => [text.split('\n')[0], line])), JSON.stringify([['', 2], ['uniform float a[', 7], ['];', 7], [' return s; }', 8]]));
  assertEqual(parts[0][0], '\nin vec2 vUv;\nvoid main() {}\n', 'a piece is the text between the marks, letter for letter');
  assert(!parts.some(([text]) => text.includes('#define')), 'a piece with a backslash in it is not what the page holds: left out');
  assertEqual(markedShaders('const a = `x`;').length, 0);
  const lab = markedShaders(fs.readFileSync(path.join(ROOT, 'tests/gpu-check/app/shaders.js'), 'utf8'));
  assertEqual(lab.map(([, line]) => line).join(), '4,11,22', 'the lab\'s three marked shaders');
});

t('GC4: a line of a shader is given a file and a line only when that is sure', async () => {
  const { shaderOrigin } = await src('gpu-check.js');
  const frag = 'in vec2 vUv;\nout vec4 color;\nvoid main() {\n  color = vec4(vUv, 0.0, 1.0);\n}\n';
  const sources = [{ file: '/app/wall.frag', parts: [[frag, 1]] }];
  assertEqual(JSON.stringify(shaderOrigin(frag, 4, sources)), '{"file":"/app/wall.frag","line":4}');
  // a shader put together from a chunk of the library and the file: the file's lines are still the file's
  const built = 'uniform vec3 uSun;\nvec3 lit(vec3 n) { return uSun * n.y; }\n' + frag;
  assertEqual(JSON.stringify(shaderOrigin(built, 6, sources)), '{"file":"/app/wall.frag","line":4}');
  assertEqual(shaderOrigin(built, 2, sources), null, 'a line of the library\'s chunk has no file');
  // a marked text with a hole in it: the piece after the hole begins in the middle of a line
  const marked = [{ file: '/app/glsl.js', parts: [['\nuniform float a[', 7], ['];\nfloat sum() { return a[0]; }\nvoid main() {}\n', 8]] }];
  const shader = '\nuniform float a[3];\nfloat sum() { return a[0]; }\nvoid main() {}\n';
  assertEqual(JSON.stringify(shaderOrigin(shader, 2, marked)), '{"file":"/app/glsl.js","line":8}', 'the line the hole is on: both pieces say the same');
  assertEqual(JSON.stringify(shaderOrigin(shader, 3, marked)), '{"file":"/app/glsl.js","line":9}');
  assertEqual(JSON.stringify(shaderOrigin(shader, 2, [{ file: '/app/glsl.js', parts: [marked[0].parts[1]] }])), '{"file":"/app/glsl.js","line":8}', 'a piece that begins in the middle of a line owns that line too');
  // not sure: the same text twice in the shader, two files that both claim the line, a piece too short to tell places apart
  assertEqual(shaderOrigin(frag + frag, 4, sources), null);
  assertEqual(shaderOrigin(frag, 4, [...sources, { file: '/app/copy.frag', parts: [[frag, 3]] }]), null);
  assertEqual(shaderOrigin('}\n}\nvoid main() {}\n', 1, [{ file: '/app/x.js', parts: [['}\n}\n', 9]] }]), null);
  assertEqual(JSON.stringify(shaderOrigin(frag, 4, [...sources, { file: '/app/wall.frag', parts: [[frag, 1]] }])), '{"file":"/app/wall.frag","line":4}', 'the same place said twice (a module loaded again) is one place');
  assertEqual(shaderOrigin(frag, 40, sources), null);
  assertEqual(shaderOrigin(frag, 4, undefined), null);
});

t('GC5: with lines asked for, the WGSL says which line of the GLSL each statement was written on; without, it is as it always was', async () => {
  const { translate } = await import(pathToFileURL(path.join(ROOT, 'packages/clarity-gl/src/wgsl.js')).href);
  const vertex = 'in vec3 position;\nvoid main() {\n  gl_Position = vec4(position, 1.0);\n}\n';
  const fragment = 'uniform float uHeat;\nout vec4 color;\nfloat warm(float x) {\n  float y = x * 2.0;\n  return y;\n}\nvoid main() {\n  float h = warm(uHeat);\n  if (h > 1.0) {\n    h = 1.0;\n  }\n  for (int i = 0; i < 3; i++) {\n    h += 0.1;\n  }\n  color = vec4(h, 0.0, 0.0, 1.0);\n}\n';
  const plain = translate({ vertex, fragment }), marked = translate({ vertex, fragment, lines: true });
  assert(!/\/\/@/.test(plain.vertex + plain.fragment), 'no marks unless asked for');
  assertEqual(marked.fragment.replace(/ \/\/@\d+$/gm, ''), plain.fragment, 'the marks are all that differs');
  const at = (text) => { const line = marked.fragment.split('\n').find((l) => l.includes(text)); return line ? Number(/\/\/@(\d+)$/.exec(line)?.[1] ?? 0) : -1; };
  assertEqual([at('var y'), at('return y'), at('var h'), at('if ('), at('h = 1.0'), at('for ('), at('h += 0.1'), at('color = ')].join(), '4,5,8,9,10,12,13,15');
  assertEqual(translate({ vertex, fragment }).fragment, plain.fragment, 'asking once does not leave the marks on for the next shader');
  // an error says which shader it is in and on which line of it
  let e = null;
  try { translate({ vertex, fragment: fragment.replace('warm(uHeat)', 'worm(uHeat)') }); } catch (x) { e = x; }
  assert(e && e.stage === 'fragment' && e.line === 8 && /'worm' is not a function/.test(e.message), `${e?.stage} ${e?.line} ${e?.message}`);
  e = null;
  try { translate({ vertex: vertex.replace('position, 1.0', 'place, 1.0'), fragment }); } catch (x) { e = x; }
  assert(e && e.stage === 'vertex' && e.line === 3, `${e?.stage} ${e?.line}`);
  e = null;
  try { translate({ vertex, fragment: 'in vec2 vOther;\nout vec4 color;\nvoid main() { color = vec4(vOther, 0.0, 1.0); }\n' }); } catch (x) { e = x; }
  assert(e && e.stage === '' && !e.line && /which the vertex shader does not write/.test(e.message), 'what is wrong with the pair belongs to neither shader: ' + JSON.stringify([e?.stage, e?.line]));
});

t('GC6: a refused shader becomes its backend, its stage, what the compiler said, and a place that is not made up', async () => {
  const { describeShaderError } = await src('gpu-check.js');
  const frag = '// the wall\nin vec2 vUv;\nout vec4 color;\nvoid main() {\n  vec3 paper = vec3(stripe);\n  color = vec4(paper, 1.0);\n}\n';
  const material = { id: 12, name: '', vertex: 'in vec3 position;\nvoid main() { gl_Position = vec4(position, 1.0); }\n', fragment: frag, defines: { STEPS: 4 } };
  const sources = [{ file: '/app/src/wall.frag', parts: [[frag, 1]] }];
  const given = '#version 300 es\n#define STEPS 4\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp sampler3D;\nprecision highp sampler2DShadow;\n' + frag;
  // WebGL2: the compiler counts the lines of what it was given, the version line, the defines and the precisions first
  let d = describeShaderError({ backend: 'webgl2', stage: 'fragment', log: "ERROR: 0:12: 'stripe' : undeclared identifier\nERROR: 0:12: 'constructor' : not enough data provided for construction\n", line: 12, source: given, material, meshes: ['mesh "wall"'] }, sources);
  assertEqual([d.backend, d.stage, d.phase, d.file, d.line, d.generated].join(), 'webgl2,fragment,compile,/app/src/wall.frag,5,');
  assertEqual(d.message, "'stripe' : undeclared identifier\n'constructor' : not enough data provided for construction");
  assertEqual(d.material, 'the material of mesh "wall"');
  assertEqual(JSON.stringify(d.excerpt.map((e) => [e.line, e.here])), '[[3,false],[4,false],[5,true],[6,false]]', 'a few lines round it, numbered as the file is');
  assert(d.excerpt[2].text.includes('vec3(stripe)'));
  // no file is known (a build, or a text made in JS): the line is the shader's own, and said to be that
  d = describeShaderError({ backend: 'webgl2', stage: 'fragment', log: "ERROR: 0:12: 'stripe' : undeclared identifier", line: 12, source: given, material: { ...material, name: 'wall paint' }, meshes: [] }, []);
  assert(d.file === null && d.generated.language === 'GLSL' && d.generated.line === 5 && /no file is known/.test(d.generated.what), JSON.stringify(d.generated));
  assertEqual(d.material, 'material "wall paint"');
  // a line of the defines: that is the text the GPU was given, not the shader
  d = describeShaderError({ backend: 'webgl2', stage: 'fragment', log: "ERROR: 0:2: 'STEPS' : syntax error", line: 2, source: given, material, meshes: [] }, sources);
  assert(d.file === null && d.generated.line === 2 && /the text the GPU was given/.test(d.generated.what) && d.excerpt.some((e) => e.here && e.text === '#define STEPS 4'), JSON.stringify(d));
  assertEqual(d.material, 'material #12 (on no mesh of the scene: a pass of the lens, a shadow, particles)');
  // a program that does not link: no line is to blame, and none is given
  d = describeShaderError({ backend: 'webgl2', stage: 'link', log: 'FRAGMENT varying vOther does not match any VERTEX varying', material, meshes: ['mesh "wall"'] }, sources);
  assertEqual([d.phase, d.file, d.line, d.generated, d.excerpt.length, d.message].join('|'), 'link||||0|FRAGMENT varying vOther does not match any VERTEX varying');
  // WebGPU, the GLSL could not be made into WGSL: the line is one of the GLSL
  d = describeShaderError({ backend: 'webgpu', stage: 'fragment', translated: false, log: "[clarity-gl] GLSL → WGSL: 'stripe' is not declared (line 5, at 'stripe')", line: 5, material, meshes: ['mesh "wall"'] }, sources);
  assertEqual([d.phase, d.file, d.line, d.message].join('|'), "translate|/app/src/wall.frag|5|'stripe' is not declared (at 'stripe')");
  d = describeShaderError({ backend: 'webgpu', stage: 'link', translated: false, log: "[clarity-gl] GLSL → WGSL: the fragment shader reads 'vOther', which the vertex shader does not write", line: 0, material, meshes: [] }, sources);
  assertEqual([d.phase, d.file, d.line, d.message].join('|'), "translate|||the fragment shader reads 'vOther', which the vertex shader does not write");
  // WebGPU, the GPU's own compiler about the WGSL: the statement's line of the GLSL is in the WGSL
  const wgsl = 'struct gl_U {\n  gl_v: vec4f,\n}\nvar<private> color: vec4f;\nfn gl_main() {\n  var paper: vec3f = vec3f(1.0); //@5\n  let odd = paper.q;\n  color = vec4f(paper, 1.0); //@6\n}\n';
  d = describeShaderError({ backend: 'webgpu', stage: 'fragment', translated: true, log: "invalid accessor 'q'", line: 7, source: wgsl, material, meshes: ['mesh "wall"'] }, sources);
  assertEqual([d.phase, d.file, d.line, d.statement, d.generated].join('|'), 'compile|/app/src/wall.frag|5|true|');
  // … and where no statement stands over the line (the globals), or no file is known: the WGSL's own line, said to be that, without the marks
  d = describeShaderError({ backend: 'webgpu', stage: 'fragment', translated: true, log: 'boom', line: 4, source: wgsl, material, meshes: [] }, sources);
  assert(d.file === null && d.generated.language === 'WGSL' && d.generated.line === 4, JSON.stringify(d.generated));
  d = describeShaderError({ backend: 'webgpu', stage: 'fragment', translated: true, log: "invalid accessor 'q'", line: 7, source: wgsl, material, meshes: [] }, []);
  assert(d.file === null && d.generated.language === 'WGSL' && d.generated.line === 7 && !d.excerpt.some((e) => /\/\/@/.test(e.text)) && d.excerpt.find((e) => e.here).text.includes('paper.q'), JSON.stringify(d.excerpt));
  d = describeShaderError({ backend: 'webgpu', stage: 'pipeline', log: 'Vertex output @location(1) has no fragment input', material, meshes: ['mesh "wall"'] }, sources);
  assertEqual([d.phase, d.file, d.generated, d.excerpt.length].join('|'), 'pipeline|||0');
});

t('GC7: the report reads as a few lines with one verdict, and says of every line of a shader what it is a line of', async () => {
  const { formatGpuCheck } = await src('gpu-check.js');
  const base = { clarity: '1.6.0', url: 'http://localhost:5173/play', scene: { name: 'main', label: '"main"', of: 1 }, viewport: { width: 1440, height: 900, dpr: 1 }, quality: 'high', seed: 1, warmup: 3, threshold: 8, tolerance: 0.002 };
  const pass = formatGpuCheck({ ...base, result: 'pass', exit: 0, message: 'the two pictures match: 312 of 1296000 pixels differ by more than 8 (0.02 %, allowed 0.20 %); the largest difference is 23', frame: { index: 120, source: 'frames of a page tape', seconds: 2 }, replay: { file: '/work/app/tests/replays/pour.json', kind: 'page', frames: 480 },
    backends: [{ requested: 'webgl2', actual: 'webgl2', status: 'pass', size: { width: 1440, height: 900 }, device: 'ANGLE (Apple)', diagnostics: [], notes: [], console: [] }, { requested: 'webgpu', actual: 'webgpu', status: 'pass', size: { width: 1440, height: 900 }, device: 'apple, metal-3', diagnostics: [], notes: ['a note'], console: [] }],
    files: { dir: '/work/app/artifacts/pour', report: 'report.json', webgl2: 'webgl2.png', webgpu: 'webgpu.png', diff: 'diff.png' } }, { cwd: '/work/app' }).split('\n');
  assertEqual(pass[0], 'clarity gpu-check  http://localhost:5173/play');
  assertEqual(pass[1], '  scene "main" · frame 120 of 480 (frames of a page tape, tests/replays/pour.json; 2 s in) · 1440×900 at 1× · seed 1 · quality high');
  assert(pass.includes('  WebGL2  drawn with WebGL2, 1440×900   ANGLE (Apple)') && pass.includes('  WebGPU  drawn with WebGPU, 1440×900   apple, metal-3'), pass.join('\n'));
  assertEqual(pass.filter((l) => /^[✓✗]/.test(l)).join(), '✓ The two pictures match: 312 of 1296000 pixels differ by more than 8 (0.02 %, allowed 0.20 %); the largest difference is 23.', 'one line is the verdict');
  assert(pass.includes('  WebGPU: a note') && pass[pass.length - 1] === '  artifacts/pour: report.json, webgl2.png, webgpu.png, diff.png');
  assert(!/\x1b\[/.test(pass.join('')), 'no colours unless asked for');
  const d = (more) => ({ backend: 'webgpu', stage: 'fragment', phase: 'compile', material: 'the material of mesh "glass"', meshes: [], message: 'cannot do that', file: null, line: null, statement: false, generated: null, excerpt: [{ line: 13, text: '  a();', here: false }, { line: 14, text: '  b();', here: true }], ...more });
  const bad = formatGpuCheck({ ...base, result: 'shader-error', exit: 2, message: 'the GPU refused a shader of the page (WebGPU)', frame: null, replay: null, files: null,
    backends: [{ requested: 'webgl2', actual: 'webgl2', status: 'pass', size: null, device: '', diagnostics: [], notes: [], console: [] }, { requested: 'webgpu', actual: 'webgpu', status: 'shader-error', size: null, device: '', notes: [], console: [],
      diagnostics: [d({ file: '/work/app/src/glass.frag', line: 14, statement: true }), d({ generated: { language: 'WGSL', line: 40, what: 'the WGSL that was made from the shader' } }), d({ stage: 'link', phase: 'translate', excerpt: [] }), d({ stage: 'pipeline', phase: 'pipeline', excerpt: [] }), d({ backend: 'webgl2', stage: 'link', phase: 'link', excerpt: [] })] }] }, { cwd: '/work/app' });
  assert(bad.includes('✗ The GPU refused a shader of the page (WebGPU).') && bad.includes('  WebGPU  1 shader refused') === false && bad.includes('  WebGPU  5 shaders refused'), bad);
  assert(bad.includes('  WebGPU · the fragment shader · the material of mesh "glass" · scene "main"\n  src/glass.frag:14   in the statement that begins here'), bad);
  assert(bad.includes('  line 40 of the WGSL that was made from the shader') && bad.includes('    > 14 |   b();') && bad.includes('      13 |   a();'), bad);
  assert(bad.includes('the two shaders together (GLSL → WGSL)') && bad.includes('  WebGPU · the pipeline ·') && bad.includes('  WebGL2 · linking the program ·'), bad);
  assertEqual(bad.split('no line: each shader is accepted alone; it is the pair that is refused').length - 1, 3, 'what is wrong with a pair is given no line');
  const coloured = formatGpuCheck({ ...base, result: 'different', exit: 1, message: 'the two pictures differ', frame: null, replay: null, files: null, backends: [] }, { color: true });
  assert(/\x1b\[31m✗\x1b\[0m The two pictures differ\./.test(coloured), JSON.stringify(coloured));
});

t('GC8: the page\'s hook does nothing where no check runs, and hands a check the real replays', async () => {
  const { gpuCheckHook } = await src('gpu-check-hook.js'), { clock, frame, _resetClock } = await src('game-loop.js'), { createSim } = await src('sim.js'), { recordSim } = await src('replay.js');
  delete globalThis.__clarityCheck;
  assertEqual(gpuCheckHook({ scene: 'main' }), false);
  let got = null;
  globalThis.__clarityCheck = { hook: (h) => { got = h; } };
  try {
    _resetClock();
    const fed = [], input = { mute: (on) => fed.push(['mute', on]), feed: (...a) => fed.push(a) }, notes = [];
    let moved = 0, shown = null;
    const stop = frame((dt) => { moved += dt; });
    const make = ({ seed = 1 } = {}) => createSim({ seed, setup: () => ({ x: 0 }), step(s, dt) { s.x += dt; }, actions: { hop(s, _, by) { s.x += by; } }, report: (s) => ({ x: Math.round(s.x * 1000) / 1000 }) });
    assertEqual(gpuCheckHook({ scene: 'main', ready: 7, setup: 8, input, on: { start: (n) => notes.push(n) }, sim: { make, show: (sim) => { shown = sim.report(); } } }), true);
    assertEqual([got.scene, got.ready, got.setup, got.input, got.handles.join()].join(), 'main,7,8,true,start');
    // a page tape: the clock is stepped by the tape, the input is fed, a note goes to its handler, and the check hears of every frame
    const tape = { v: 1, kind: 'page', seed: 1, start: 0, frames: [0.25, 4], events: [[1, 'key', 'ArrowRight', 1], [2, 'start', 5]], end: { frames: 4, t: 1 } }, seen = [];
    const played = await got.page(tape, { frames: 3, onFrame: (i) => seen.push([i, clock.elapsed]) });
    assertEqual(played, 3);
    assertEqual(JSON.stringify(seen), '[[0,0.25],[1,0.5],[2,0.75]]');
    assert(Math.abs(moved - 0.75) < 1e-9 && clock.paused, 'the game moved by the tape\'s frames and the clock is left paused');
    assertEqual(JSON.stringify(fed), '[["mute",true],["key","ArrowRight",1],["mute",false]]');
    assertEqual(notes.join(), '5');
    // a simulation tape: rebuilt with make() by the real replaySim, part of the way, and given to show()
    const sim = make({ seed: 3 }), rec = recordSim(sim);
    for (let i = 0; i < 10; i++) { if (i === 4) sim.act('hop', 2); sim.step(0.1); }
    const simTape = rec.stop();
    const rebuilt = await got.sim(simTape, { frames: 6, verify: false });
    assertEqual(JSON.stringify(shown), '{"x":2.6}');
    assertEqual(rebuilt.steps, 6);
    assertEqual(JSON.stringify((await got.sim(simTape, { frames: 10, verify: true })).report()), JSON.stringify(sim.report()));
    // a page that gave no way to show a simulation has none
    gpuCheckHook({ input });
    assertEqual(got.sim, null);
    assertEqual(got.handles.length, 0);
    stop();
  } finally { delete globalThis.__clarityCheck; (await src('game-loop.js'))._resetClock(); }
});

t('GC9: under a check the shared clock is born paused; nowhere else', async () => {
  const load = () => import(pathToFileURL(path.join(SRC, 'game-loop.js')).href + '?gc=' + ++fresh);
  delete globalThis.__clarityCheck;
  assertEqual((await load()).clock.paused, false);
  globalThis.__clarityCheck = { v: 1 };
  try {
    const { clock, frame, _resetClock } = await load();
    assertEqual(clock.paused, true);
    let moved = 0;
    const stop = frame((dt) => { moved += dt; });
    await new Promise((done) => setTimeout(done, 60));
    assertEqual(moved, 0, 'no frame of the screen moves the game');
    clock.step(1 / 60); clock.step(1 / 60);
    assert(Math.abs(moved - 2 / 60) < 1e-9, 'it moves when it is stepped');
    stop(); _resetClock();
  } finally { delete globalThis.__clarityCheck; }
});

t('GC10: the driver that runs in the page stands on its own: nothing of the module it is written in is used by it', async () => {
  const { driver } = await src('gpu-check-page.js');
  const text = String(driver);
  // it is sent as text: a name from outside the function would not be there in the page
  const page = { requestAnimationFrame() {}, performance, console: { error() {}, warn() {} }, Math: Object.create(Math), setTimeout, document: { fonts: { status: 'loaded' }, querySelectorAll: () => [], createElement: () => ({ getContext: () => null }) }, navigator: {}, isSecureContext: true };
  page.globalThis = page;
  new Function(...Object.keys(page), 'btoa', 'fetch', 'Response', 'HTMLImageElement', 'XMLHttpRequest', 'createImageBitmap', `(${text})(${JSON.stringify({ backend: 'webgpu', seed: 7, quality: null })});`)(...Object.values(page));
  const check = page.__clarityCheck;
  assertEqual([check.v, check.backend, check.seed, typeof check.scene, typeof check.shader, typeof check.pending, typeof check.hook, typeof check.prepare, typeof check.shoot].join(), '1,webgpu,7,function,function,function,function,function,function');
  const a = page.Math.random(), b = page.Math.random();
  new Function(...Object.keys(page), `(${text})(${JSON.stringify({ backend: 'webgl2', seed: 7, quality: null })});`)(...Object.values(page));
  assertEqual([page.Math.random(), page.Math.random()].join(), [a, b].join(), 'chance comes from the seed: the same every run');
  assert(a !== b && a >= 0 && a < 1);
  // a scene that arrives: time is the check's, and the dial stays where it is
  let resumes = 0;
  const clock = { paused: false, pause() { this.paused = true; }, resume() { resumes++; this.paused = false; }, toggle() {} }, quality = { auto: true, level: { peek: () => 'high' }, set() {} };
  check.scene({ el: { isConnected: true, clientWidth: 4, clientHeight: 3 }, canvas: { width: 4, height: 3 }, backend: null, name: 'main', quality }, { clock, pinned: false });
  clock.resume();
  assertEqual([clock.paused, resumes, quality.auto].join(), 'true,0,false');
  // the page reports no WebGPU here: asked for it, the answer is that it is not available, and nothing is said about the page
  const r = await check.prepare({ timeout: 1, scene: null, frame: 0, dt: 1 / 60, warmup: 0, tape: null });
  assert(r.status === 'unavailable' && /no WebGPU/.test(r.message), JSON.stringify([r.status, r.message]));
});
