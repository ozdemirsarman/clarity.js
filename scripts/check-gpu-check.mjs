#!/usr/bin/env node
/**
 * clarity gpu-check, run for real: the lab (tests/gpu-check/app) is served by Vite's dev server,
 * as a developer serves an application, and the check is run against it in a real browser on
 * both backends. Every promise the command makes is held to here:
 *
 *   a scene that is right passes, and passes the same way a second time;
 *   a shader that is wrong is named with its scene, its material, its stage, its file and its line;
 *   a colour that differs between the backends fails, and the picture of the difference shows where;
 *   no WebGPU, a scene that stayed on WebGL2, several scenes and none named, a page that never
 *   gets ready: each is its own result with its own exit code;
 *   two moments of a tape are two different pictures, and the same on both backends.
 *
 *   node scripts/check-gpu-check.mjs                       on the CPU (--software): any machine
 *   CLARITY_E2E_GPU=1 CLARITY_E2E_CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node scripts/check-gpu-check.mjs
 *                                                          on this machine's own GPU
 *   node scripts/check-gpu-check.mjs --keep /tmp/gpu-check    keep the pictures and reports
 *   node scripts/check-gpu-check.mjs tape                  only the checks whose name has "tape" in it
 *
 * The browser is the one `clarity gpu-check` would find itself (CLARITY_CHROME, CLARITY_E2E_CHROME,
 * an installed Chrome, Playwright's Chromium). Vite comes from website/ (npm install there).
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { gpuCheck, formatGpuCheck } from '../src/gpu-check.js';
import { compareFrames, decodePNG } from '../src/golden.js';
import { findBrowser } from '../src/cdp.js';
import { serveLab, buildLab, canServe } from '../tests/gpu-check/serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), keep = args.includes('--keep') ? args[args.indexOf('--keep') + 1] : null;
const only = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--keep') ?? '';
const OWN_GPU = !!process.env.CLARITY_E2E_GPU;

if (!canServe()) { console.log('check-gpu-check: Vite is not installed in website/ (npm install there): not tried'); process.exit(0); }
const browser = findBrowser();
if (!browser) { console.log('check-gpu-check: no Chrome, Chromium or Edge here (CLARITY_CHROME names none): not tried'); process.exit(0); }

const out = keep ? path.resolve(keep) : fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-gpu-check-'));
const lab = await serveLab();
const TAPES = path.join(ROOT, 'tests/gpu-check/tapes');
const small = { viewport: { width: 320, height: 180 }, software: !OWN_GPU, timeout: 60 };
const check = (query, more = {}) => gpuCheck({ url: lab.url + query, ...small, ...more });
const png = async (dir, name) => decodePNG(fs.readFileSync(path.join(dir, name)));

let failed = 0, ran = 0;
const assert = (c, m) => { if (!c) throw new Error(m ?? 'assertion failed'); };
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m ? m + ': ' : ''}expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
async function test(name, fn) {
  if (only && !name.includes(only)) return;
  ran++;
  const t = Date.now();
  try { await fn(); console.log(`  \x1b[32m✓\x1b[0m ${name} \x1b[90m(${((Date.now() - t) / 1000).toFixed(1)} s)\x1b[0m`); }
  catch (e) { failed++; console.log(`  \x1b[31m✗\x1b[0m ${name}\n    \x1b[31m${String(e.message).split('\n').join('\n    ')}\x1b[0m`); }
}
const drewWith = (r) => r.backends.map((b) => `${b.requested}→${b.actual}`).join();

console.log(`\nclarity gpu-check against the lab at ${lab.url}\n  ${browser}\n  ${OWN_GPU ? "this machine's own GPU" : 'the CPU (--software)'}; pictures and reports in ${out}\n`);

try {
  let first = null;
  await test('a scene that is right: both backends really draw it, the pictures match, and the report says what was done', async () => {
    const dir = path.join(out, 'right');
    const r = first = await check('', { frame: 30, out: dir });
    eq(r.result + ' ' + r.exit, 'pass 0', formatGpuCheck(r));
    eq(drewWith(r), 'webgl2→webgl2,webgpu→webgpu', 'each backend that was asked for is the one that drew');
    assert(r.backends.every((b) => b.device && b.size.width === 320 && b.size.height === 180 && b.diagnostics.length === 0), 'a device and a size for each: ' + JSON.stringify(r.backends.map((b) => [b.device, b.size])));
    eq(JSON.stringify(r.scene), '{"name":"main","label":"\\"main\\"","of":1}');
    eq(r.frame.index + ' ' + r.frame.source + ' ' + r.frame.seconds, '30 steps of the clock 0.5');
    eq([r.viewport.width, r.viewport.height, r.viewport.dpr, r.seed, r.warmup, r.threshold, r.tolerance].join(), '320,180,1,1,3,8,0.002');
    assert(r.compare.pass && r.compare.pixels === 57600 && r.compare.ratio <= 0.002 && r.compare.different >= 0 && r.compare.max >= 0 && r.compare.sizes.join() === '320×180,320×180', JSON.stringify(r.compare));
    // the two real pictures, the picture of their difference, and the report, as files
    eq(fs.readdirSync(dir).sort().join(), 'diff.png,report.json,webgl2.png,webgpu.png');
    const a = await png(dir, 'webgl2.png'), b = await png(dir, 'webgpu.png'), again = compareFrames(a, b, { threshold: 8, tolerance: 0.002 });
    eq([a.width, a.height, b.width, b.height].join(), '320,180,320,180');
    eq(again.different, r.compare.different, 'the files hold the pictures that were compared');
    let lo = 255, hi = 0;
    for (let i = 0; i < a.data.length; i += 4) { const v = (a.data[i] + a.data[i + 1] + a.data[i + 2]) / 3; if (v < lo) lo = v; if (v > hi) hi = v; }
    assert(hi - lo > 60, `the picture is a picture, not one flat colour (${lo} … ${hi})`);
    const saved = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
    eq(JSON.stringify(saved), JSON.stringify(r), 'report.json is the report');
    for (const key of ['result', 'exit', 'message', 'scene', 'frame', 'viewport', 'threshold', 'tolerance', 'backends', 'compare', 'files', 'browser']) assert(key in saved, `the report has ${key}`);
    assert(saved.backends.every((x) => 'requested' in x && 'actual' in x && 'diagnostics' in x && x.picture), 'asked-for and actual backend, diagnostics and the picture for each');
  });

  await test('the same command a second time: the same result, and each backend draws the very same picture again', async () => {
    assert(first, 'the first run did not finish');
    const dir = path.join(out, 'right-again');
    const r = await check('', { frame: 30, out: dir });
    eq(r.result, 'pass');
    eq(r.compare.different, first.compare.different, 'as many pixels differ between the backends as the first time');
    for (const b of ['webgl2', 'webgpu']) {
      const c = compareFrames(await png(path.join(out, 'right'), b + '.png'), await png(dir, b + '.png'), { threshold: 0, tolerance: 0 });
      assert(c.pass, `${b}: the second run is not the first, pixel for pixel: ${c.message}`);
    }
  });

  await test('a fragment shader that is wrong, in a file: scene, material, stage, file and line, on both backends', async () => {
    const r = await check('?case=broken-file');
    eq(r.result + ' ' + r.exit, 'shader-error 2', formatGpuCheck(r));
    eq(r.scene.name, 'main');
    for (const b of r.backends) {
      eq(b.status, 'shader-error', b.requested);
      eq(b.diagnostics.length, 1, `${b.requested}: one mistake, said once: ${JSON.stringify(b.diagnostics.map((d) => d.message))}`);
      const d = b.diagnostics[0];
      eq([d.backend, d.stage, d.material, d.line].join('|'), `${b.requested}|fragment|the material of mesh "wall"|9`);
      eq(path.relative(ROOT, d.file), path.join('tests', 'gpu-check', 'app', 'broken.frag'));
      assert(/stripe/.test(d.message), d.message);
      const here = d.excerpt.find((e) => e.here);
      assert(here && here.line === 9 && here.text.includes('stripe * 0.85'), 'the line itself is shown: ' + JSON.stringify(d.excerpt));
    }
    eq(r.backends[0].diagnostics[0].phase + ' ' + r.backends[1].diagnostics[0].phase, 'compile translate', 'WebGL2\'s compiler refuses it; for WebGPU it never becomes WGSL');
    const text = formatGpuCheck(r, { cwd: ROOT });
    assert(text.includes('tests/gpu-check/app/broken.frag:9') && text.includes('the fragment shader') && text.includes('the material of mesh "wall"') && text.includes('scene "main"'), text);
    assert(r.compare === null && r.backends.every((b) => b.picture === null), 'no picture is compared when the scene could not be drawn');
  });

  await test('a shader that is wrong in a marked text of a module: the line of the module, also when only the GPU\'s own WGSL compiler sees the mistake', async () => {
    const r = await check('?case=broken-mark');
    eq(r.result, 'shader-error', formatGpuCheck(r));
    const [gl, gpu] = r.backends.map((b) => b.diagnostics[0]);
    eq([path.basename(gl.file), gl.line, gl.stage, gl.phase].join(), 'shaders.js,16,fragment,compile');
    eq([path.basename(gpu.file), gpu.line, gpu.stage, gpu.phase, gpu.statement].join(), 'shaders.js,16,fragment,compile,true', 'the WGSL compiler\'s line is traced to the statement it was made from');
    assert(gpu.excerpt.find((e) => e.here).text.includes('float ink = uInk'), JSON.stringify(gpu.excerpt));
  });

  await test('two shaders that are each right and do not fit: no line is made up for it', async () => {
    const r = await check('?case=unfed');
    eq(r.result, 'shader-error', formatGpuCheck(r));
    for (const b of r.backends) {
      const d = b.diagnostics[0];
      eq([d.file, d.line, d.generated, d.excerpt.length].join('|'), '|||0', b.requested);
      assert(/vOther/.test(d.message), d.message);
    }
    eq(r.backends[0].diagnostics[0].phase + ' ' + r.backends[1].diagnostics[0].phase, 'link translate');
  });

  await test('a colour that differs between the backends: the check fails, and the picture of the difference marks the place', async () => {
    const dir = path.join(out, 'tint');
    const r = await check('?case=tint', { out: dir });
    eq(r.result + ' ' + r.exit, 'different 1', formatGpuCheck(r));
    assert(!r.compare.pass && r.compare.ratio > 0.002 && r.compare.max > 40, JSON.stringify(r.compare));
    eq(drewWith(r), 'webgl2→webgl2,webgpu→webgpu');
    // red in diff.png is where they differ: all of it lies where the swatch is drawn (the lower left), and it is as many pixels as the report says
    const diff = await png(dir, 'diff.png');
    let red = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let y = 0; y < diff.height; y++) for (let x = 0; x < diff.width; x++) { const i = (y * diff.width + x) * 4; if (diff.data[i] === 255 && diff.data[i + 1] === 0 && diff.data[i + 2] === 0) { red++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    eq(red, r.compare.different, 'every pixel that differs is marked');
    assert(x1 < diff.width * 0.3 && y0 > diff.height * 0.4, `the marks are where the swatch is: x ${x0} … ${x1}, y ${y0} … ${y1} of ${diff.width}×${diff.height}`);
  });

  await test('no WebGPU here: "unavailable", exit 3, and nothing is said against the page (WebGL2 still drew it)', async () => {
    // the same page under a name that is not localhost: not a secure address, so the browser gives it no WebGPU
    const r = await gpuCheck({ url: lab.url.replace('127.0.0.1', 'lab.test'), ...small, browserArgs: ['--host-resolver-rules=MAP lab.test 127.0.0.1'] });
    eq(r.result + ' ' + r.exit, 'unavailable 3', formatGpuCheck(r));
    eq(r.backends.map((b) => b.status).join(), 'pass,unavailable');
    eq(r.backends[1].actual, null);
    assert(/WebGPU is not available here/.test(r.message) && /Nothing is said about the page/.test(r.message), r.message);
    eq(r.backends[1].diagnostics.length, 0, 'a machine without WebGPU is not a shader that is wrong');
    eq(r.compare, null);
  });

  await test('WebGPU asked for and the scene drew with WebGL2: "fallback", exit 4, never "both passed"', async () => {
    const r = await check('?case=pin');
    eq(r.result + ' ' + r.exit, 'fallback 4', formatGpuCheck(r));
    eq(drewWith(r), 'webgl2→webgl2,webgpu→webgl2');
    assert(/WebGPU was asked for and "main" drew with WebGL2/.test(r.message) && /backend=\{ false \}/.test(r.message), r.message);
    eq(r.compare, null, 'two pictures from the same backend are not compared');
  });

  await test('a page that loads itself again under the check is checked from its new beginning, and the report says it happened', async () => {
    const r = await check('?case=reload', { frame: 6 });
    eq(r.result + ' ' + r.exit, 'pass 0', formatGpuCheck(r));
    eq(drewWith(r), 'webgl2→webgl2,webgpu→webgpu');
    for (const b of r.backends) assert(b.notes.some((n) => /loaded itself again once/.test(n)), `${b.requested}: ${JSON.stringify(b.notes)}`);
  });

  await test('a build of a page that never asks for WebGPU carries none of it, and the check says so: "fallback", exit 4, and what to do', async () => {
    const built = await buildLab(path.join(out, 'built'));
    try {
      // (the lab asks for nothing behind import(): its build is one script. A second file is something the renderer brought along unasked.)
      eq(built.files.length, 1, 'the build is one script, and this one is ' + built.files.map((f) => f.name).join(', '));
      assert(!/requestAdapter|GPUTextureUsage/.test(built.files[0].text), 'the WebGPU renderer came into a build of a page that does not ask for it');
      const r = await gpuCheck({ url: built.url, ...small });
      eq(r.result + ' ' + r.exit, 'fallback 4', formatGpuCheck(r));
      eq(drewWith(r), 'webgl2→webgl2,webgpu→webgl2');
      assert(/no WebGPU backend in it/.test(r.message) && /dev server/.test(r.message) && /backend=\{ webgpu \}/.test(r.message), r.message);
      eq(r.compare, null);
    } finally { await built.close(); }
  });

  await test('several scenes and none named: "scene", exit 5, with the scenes listed; a name picks one, a name nobody has is said', async () => {
    let r = await check('?case=two');
    eq(r.result + ' ' + r.exit, 'scene 5', formatGpuCheck(r));
    assert(/this page has 2 scenes/.test(r.message) && /--scene <name>/.test(r.message), r.message);
    eq(r.backends.length, 1, 'what the second backend would only say again is not asked twice');
    r = await check('?case=named', { scene: 'mini' });
    eq(r.result + ' ' + r.scene.name + ' ' + r.scene.of, 'pass mini 2');
    assert(r.backends.every((b) => b.size.width === 220), 'the small scene is the one that was read: ' + JSON.stringify(r.backends.map((b) => b.size)));
    r = await check('?case=named');
    eq(r.result + ' ' + r.scene.name, 'pass main', 'the page\'s own hook says which scene when the command does not');
    r = await check('?case=named', { scene: 'nope', backends: ['webgl2'] });
    eq(r.result, 'scene');
    assert(/no scene is called "nope" here\. There are: "main", "mini"/.test(r.message), r.message);
  });

  await test('a page that never gets ready: "not-ready", exit 6, and what it was waiting for', async () => {
    let r = await check('?case=never', { timeout: 5 });
    eq(r.result + ' ' + r.exit, 'not-ready 6', formatGpuCheck(r));
    assert(/not ready after 5 s: the page's own ready\(\) has not said yes/.test(r.message), r.message);
    // a scene that something keeps moving outside the clock cannot be drawn twice: said, not guessed at
    r = await check('?case=restless', { timeout: 5 });
    eq(r.result, 'not-ready');
    assert(/keeps being asked for pictures while time stands still/.test(r.message) && /an area light/.test(r.message), r.message);
  });

  await test('a page tape: two moments of it are two different pictures, each the same on both backends; --frame counts the tape\'s frames', async () => {
    const tape = path.join(TAPES, 'slide.page.json');
    const early = await check('', { replay: tape, frame: 20, out: path.join(out, 'tape-20') });
    const late = await check('', { replay: tape, frame: 80, out: path.join(out, 'tape-80') });
    eq(early.result + ' ' + late.result, 'pass pass', formatGpuCheck(early) + '\n' + formatGpuCheck(late));
    eq(early.frame.index + ' ' + early.frame.source + ' ' + early.frame.seconds, '20 frames of a page tape 0.333333');
    eq(late.frame.index + ' ' + late.frame.seconds, '80 1.333333');
    eq(JSON.stringify(early.replay), JSON.stringify({ file: tape, kind: 'page', frames: 180, seed: 1 }));
    for (const b of ['webgl2', 'webgpu']) {
      const c = compareFrames(await png(path.join(out, 'tape-20'), b + '.png'), await png(path.join(out, 'tape-80'), b + '.png'), { threshold: 8, tolerance: 0.002 });
      assert(!c.pass && c.ratio > 0.03, `${b}: frame 20 and frame 80 are the same picture (${c.message}): the tape was not played to the frame`);
    }
    // the whole tape when no frame is named; past its end is said
    const past = await check('', { replay: tape, frame: 500, backends: ['webgl2'] });
    eq(past.result + ' ' + past.exit, 'replay 7');
    assert(/--frame 500 is past the end of the tape \(180 frames\)/.test(past.message), past.message);
  });

  await test('a tape without what it needs: a page tape and no input, a simulation tape and no way to the screen: "replay", exit 7, saying what to add', async () => {
    let r = await check('?hook=0', { replay: path.join(TAPES, 'slide.page.json'), frame: 20 });
    eq(r.result + ' ' + r.exit, 'replay 7', formatGpuCheck(r));
    assert(/the tape holds input \(key, nudge\)/.test(r.message) && /gpuCheckHook\(\{ input \}\)/.test(r.message), r.message);
    r = await check('?hook=0', { replay: path.join(TAPES, 'slide.sim.json'), frame: 20 });
    eq(r.result, 'replay');
    assert(/the tape is a simulation's/.test(r.message) && /gpuCheckHook\(\{ sim: \{ make: createSim, show: \(sim\) => … \} \}\)/.test(r.message), r.message);
  });

  await test('a simulation tape: rebuilt by the page\'s make(), put on the screen by its show(), and --frame counts the simulation\'s steps', async () => {
    const tape = path.join(TAPES, 'slide.sim.json');
    const early = await check('', { replay: tape, frame: 30, out: path.join(out, 'sim-30') });
    const late = await check('', { replay: tape, frame: 150, out: path.join(out, 'sim-150') });
    eq(early.result + ' ' + late.result, 'pass pass', formatGpuCheck(early) + '\n' + formatGpuCheck(late));
    eq(early.frame.source + ' ' + early.frame.index + ' ' + late.frame.index, 'steps of a simulation tape 30 150');
    const c = compareFrames(await png(path.join(out, 'sim-30'), 'webgpu.png'), await png(path.join(out, 'sim-150'), 'webgpu.png'), { threshold: 8, tolerance: 0.002 });
    assert(!c.pass && c.ratio > 0.03, 'step 30 and step 150 are the same picture: ' + c.message);
  });

  await test('the picture is taken at the frame and not one after: a step that drew is read as it is, and time has not moved for the reading', async () => {
    // frame N by the command is what the page itself shows after N steps: the glass is where N steps put it
    const tape = path.join(TAPES, 'slide.page.json');
    const at40 = await check('', { replay: tape, frame: 40, backends: ['webgl2'], out: path.join(out, 'at-40') });
    const at41 = await check('', { replay: tape, frame: 41, backends: ['webgl2'], out: path.join(out, 'at-41') });
    eq(at40.frame.seconds + ' ' + at41.frame.seconds, '0.666667 0.683333', 'the clock stands at the frame that was asked for');
    const c = compareFrames(await png(path.join(out, 'at-40'), 'webgl2.png'), await png(path.join(out, 'at-41'), 'webgl2.png'), { threshold: 2, tolerance: 0 });
    assert(!c.pass, 'frame 40 and frame 41 are different pictures while the glass is moving (one frame more would have made them the same)');
    const again = await check('', { replay: tape, frame: 40, backends: ['webgl2'], out: path.join(out, 'at-40-again') });
    const same = compareFrames(await png(path.join(out, 'at-40'), 'webgl2.png'), await png(path.join(out, 'at-40-again'), 'webgl2.png'), { threshold: 0, tolerance: 0 });
    assert(same.pass, 'frame 40 is frame 40 every time: ' + same.message);
  });

  await test('one backend alone, a seed, a size of its own: drawn and looked over, nothing compared; pictures of two sizes are never scaled to fit', async () => {
    const r = await check('', { backends: ['webgpu'], seed: 9, viewport: { width: 200, height: 120 }, out: path.join(out, 'one') });
    eq(r.result + ' ' + r.backends.length + ' ' + r.compare + ' ' + r.seed, 'pass 1 null 9', formatGpuCheck(r));
    eq(JSON.stringify(r.backends[0].size), '{"width":200,"height":120}');
    eq(fs.readdirSync(path.join(out, 'one')).sort().join(), 'report.json,webgpu.png');
    // another seed scatters the motes elsewhere: the seed reaches the page
    await check('', { backends: ['webgpu'], seed: 4, viewport: { width: 200, height: 120 }, out: path.join(out, 'one-4') });
    const c = compareFrames(await png(path.join(out, 'one'), 'webgpu.png'), await png(path.join(out, 'one-4'), 'webgpu.png'), { threshold: 8, tolerance: 0.002 });
    assert(!c.pass, 'seed 9 and seed 4 drew the same picture');
    const sizes = compareFrames(await png(path.join(out, 'one'), 'webgpu.png'), await png(path.join(out, 'right'), 'webgpu.png'), { threshold: 255, tolerance: 1 });
    assert(!sizes.pass && sizes.different === -1, 'a 200×120 and a 320×180 picture do not pass, whatever the tolerance');
  });

  await test('the command itself: its exit code is the result\'s, --json prints the report and nothing else, a wrong option is said', async () => {
    const run = (argv) => new Promise((resolve) => {
      const child = spawn(process.execPath, [path.join(ROOT, 'src/cli.js'), 'gpu-check', ...argv], { env: { ...process.env, NO_COLOR: '1' } });
      let stdout = '', stderr = '';
      child.stdout.on('data', (d) => { stdout += d; }); child.stderr.on('data', (d) => { stderr += d; });
      child.on('exit', (code) => resolve({ code, stdout, stderr }));
    });
    const flags = ['--viewport', '320x180', '--timeout', '60', ...(OWN_GPU ? [] : ['--software'])];
    let r = await run([lab.url, '--frame', '4', ...flags]);
    eq(r.code, 0, r.stdout + r.stderr);
    assert(/✓ The two pictures match: \d+ of 57600 pixels differ by more than 8 \(\d+\.\d\d %, allowed 0\.20 %\); the largest difference is \d+\./.test(r.stdout), r.stdout);
    eq(r.stdout.split('\n').filter((l) => /^[✓✗]/.test(l)).length, 1, 'one line is the verdict');
    r = await run([lab.url + '?case=tint', '--json', ...flags]);
    eq(r.code, 1);
    const report = JSON.parse(r.stdout);
    eq(report.result + ' ' + report.exit + ' ' + report.backends.length, 'different 1 2', 'stdout is the report, and parses');
    r = await run([lab.url + '?case=broken-file', ...flags]);
    eq(r.code, 2);
    assert(r.stdout.includes('broken.frag:9') && r.stdout.includes("'stripe'"), r.stdout);
    r = await run([lab.url, '--frmae', '4']);
    eq(r.code, 8);
    assert(/--frmae is not an option of gpu-check/.test(r.stderr) && /Usage: clarity gpu-check <url>/.test(r.stdout), r.stdout + r.stderr);
    r = await run(['http://127.0.0.1:9/', '--json', ...flags]);
    eq(r.code, 8);
    assert(/could not be opened/.test(JSON.parse(r.stdout).message), r.stdout);
    r = await run(['--help']);
    assert(r.code === 0 && /--tolerance <0-1>/.test(r.stdout));
  });
} finally { await lab.close(); }

if (!keep && !failed) fs.rmSync(out, { recursive: true, force: true });
console.log(`\n${failed ? `\x1b[31m${failed} of ${ran} failed\x1b[0m (pictures and reports are in ${out})` : `\x1b[32mall ${ran} passed\x1b[0m`}\n`);
process.exit(failed ? 1 : 0);
