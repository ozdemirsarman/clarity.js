/**
 * Clarity.js — gpu-check: your own scene on WebGL2 and on WebGPU, at the same moment
 *
 *   npx clarity gpu-check http://localhost:5173/                       the page's scene as it starts
 *   npx clarity gpu-check http://localhost:5173/play --frame 120       after 120 steps of the clock
 *   npx clarity gpu-check http://localhost:5173/play --replay tests/replays/pour.json --frame 120 --out artifacts/pour
 *   npx clarity gpu-check http://localhost:5173/ --scene main --viewport 1440x900 --dpr 1 --threshold 8 --tolerance 0.002 --json
 *
 * The page is opened twice in a real browser, each time in a clean context: once told to draw
 * with WebGL2, once with WebGPU. Time belongs to the check (the shared clock is paused from the
 * start and stepped by hand), chance comes from the seed, and the quality dial stays where it
 * is, so both runs reach the same moment. The two pictures are read off the canvas and compared
 * as golden frames are: `threshold` is how far a colour channel (0 … 255) may be off before a
 * pixel counts as different, `tolerance` the share of pixels (0 … 1) that may be different.
 * Pictures of different sizes are never scaled to fit: they fail.
 *
 * What comes out, and the exit code of the command:
 *   0  pass            both backends drew the scene and the pictures match
 *   1  different       both drew it and the pictures differ (or are not the same size)
 *   2  shader-error    the GPU refused a shader or a pipeline of the page: which, where, and what it said
 *   3  unavailable     this browser on this machine has no such backend (nothing is said about the page)
 *   4  fallback        a backend was asked for and the scene drew with the other
 *   5  scene           no scene, no scene of that name, or several and none was named
 *   6  not-ready       the page did not get ready in time: what it was still waiting for
 *   7  replay          the tape could not be played here: what is missing
 *   8  error           the check itself could not run (no browser, nothing at that address, a wrong option)
 *
 * In a script: `const report = await gpuCheck({ url, frame: 120, out: 'artifacts/x' })`, and
 * `report.exit` is the number above. Node only; the browser is driven from here (cdp.js) and
 * nothing of this is ever in a page's bundle.
 */

import { launch } from './cdp.js';
import { driver } from './gpu-check-page.js';
import { compareFrames, encodePNG } from './golden.js';
import { VERSION } from './version.js';

export const GPU_CHECK_EXIT = { pass: 0, different: 1, 'shader-error': 2, unavailable: 3, fallback: 4, scene: 5, 'not-ready': 6, replay: 7, error: 8 };
const NAMES = { webgl2: 'WebGL2', webgpu: 'WebGPU' };

export const GPU_CHECK_USAGE = `Usage: clarity gpu-check <url> [options]

  The scene on that page, drawn with WebGL2 and with WebGPU at the same moment, and the two pictures compared.

  --scene <name>        which scene, when the page has several: <Scene name="…">, or a CSS selector
  --frame <n>           the picture after n steps of the clock (default 0: as the scene starts);
                        with --replay: after the first n frames of the tape (default: all of it)
  --replay <tape.json>  a recording to play first: from recordPage() or recordSim()
  --dt <seconds>        the length of a step when there is no tape (default 1/60)
  --warmup <n>          pictures drawn before the first step, with time standing still (default 3)
  --seed <n>            the seed of the run: given to the page's setup(), and Math.random() starts from it (default 1; 0 leaves Math.random alone)
  --quality <level>     set the scene's quality dial to this level (default: where the page put it; it never steps by itself during a check)
  --viewport <WxH>      the size of the page in CSS pixels (default 1280x720)
  --dpr <n>             real pixels for each of them (default 1)
  --threshold <0-255>   how far a colour channel may be off before a pixel counts as different (default 8)
  --tolerance <0-1>     the share of pixels that may be different (default 0.002: 0.2 %)
  --backends <list>     webgl2,webgpu (default), or one of them: draw, look for refused shaders, compare nothing
  --out <dir>           write webgl2.png, webgpu.png, diff.png and report.json there
  --json                print the report as JSON and nothing else
  --timeout <seconds>   how long the page may take to be ready (default 30)
  --browser <path>      the Chrome, Chromium or Edge to use (default: the one installed; or CLARITY_CHROME)
  --software            draw on the CPU: for a machine with no GPU (a CI runner)
  --headed              show the browser's window

  Exit code: 0 pass · 1 different · 2 shader-error · 3 unavailable · 4 fallback · 5 scene · 6 not-ready · 7 replay · 8 error`;

const VALUES = ['scene', 'frame', 'replay', 'dt', 'warmup', 'seed', 'quality', 'viewport', 'dpr', 'threshold', 'tolerance', 'backends', 'out', 'timeout', 'browser'];
const FLAGS = ['json', 'software', 'headed'];

/** The command's arguments → options for gpuCheck(). Throws with a sentence when one is wrong. */
export function gpuCheckOptions(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { if (o.url) throw new Error(`one address at a time: ${o.url} and ${a} were both given`); o.url = a; continue; }
    const [name, inline] = a.slice(2).split(/=(.*)/s);
    if (FLAGS.includes(name)) { o[name] = true; continue; }
    if (!VALUES.includes(name)) throw new Error(`--${name} is not an option of gpu-check`);
    const v = inline ?? argv[++i];
    if (v === undefined) throw new Error(`--${name} needs a value`);
    o[name] = v;
  }
  if (!o.url) throw new Error('give the address of the page: clarity gpu-check http://localhost:5173/');
  const number = (name, min, max, whole) => {
    if (o[name] === undefined) return;
    const n = name === 'dt' && /^\d+\/\d+$/.test(o[name]) ? o[name].split('/')[0] / o[name].split('/')[1] : Number(o[name]);
    if (!Number.isFinite(n) || n < min || n > max || (whole && !Number.isInteger(n))) throw new Error(`--${name} ${o[name]}: ${whole ? 'a whole number' : 'a number'} from ${min} to ${max} was expected`);
    o[name] = n;
  };
  number('frame', 0, 1e7, true); number('warmup', 0, 600, true); number('seed', 0, 0xffffffff, true); number('dt', 1e-4, 1); number('dpr', 0.25, 8);
  number('threshold', 0, 255); number('tolerance', 0, 1); number('timeout', 1, 3600);
  if (o.viewport !== undefined) {
    const m = /^(\d+)\s*[x×]\s*(\d+)$/i.exec(o.viewport);
    if (!m) throw new Error(`--viewport ${o.viewport}: a width and a height were expected, as in 1440x900`);
    o.viewport = { width: Number(m[1]), height: Number(m[2]) };
  }
  if (o.backends !== undefined) {
    o.backends = String(o.backends).split(',').map((b) => b.trim().toLowerCase()).filter(Boolean);
    if (!o.backends.length || o.backends.some((b) => !NAMES[b]) || new Set(o.backends).size !== o.backends.length) throw new Error(`--backends ${argv[argv.indexOf('--backends') + 1] ?? ''}: webgl2, webgpu, or both with a comma between`);
  }
  return o;
}

// ── where in the developer's own files a line of a shader is ─────────────────────────────────
const lineStart = (text, line) => { let at = 0; for (let n = 1; n < line; n++) { at = text.indexOf('\n', at); if (at < 0) return -1; at++; } return at; };
const count = (text, from, to) => { let n = 0; for (let i = text.indexOf('\n', from); i >= 0 && i < to; i = text.indexOf('\n', i + 1)) n++; return n; };

/**
 * A line of a shader as it was written → the file and the line it came from, when that is sure.
 * `sources` is what the dev server knows of the page's shaders: [{ file, parts: [[text, firstLine], …] }]
 * (a .glsl file is one part; a text marked with a glsl comment in a module is one part for every piece between ${ … }).
 * Sure means: the line lies inside a part that is in the shader word for word, exactly once, and no other part claims it.
 * @returns {{ file: string, line: number } | null}
 */
export function shaderOrigin(shader, line, sources) {
  const at = typeof shader === 'string' ? lineStart(shader, line) : -1;
  if (at < 0 || !Array.isArray(sources)) return null;
  const next = shader.indexOf('\n', at);               // where the line ends
  let found = null;
  for (const s of sources) {
    for (const [text, first] of s.parts || []) {
      if (typeof text !== 'string' || text.replace(/\s/g, '').length < 12) continue;      // too little to tell one place from another
      const i = shader.indexOf(text);
      if (i < 0 || shader.indexOf(text, i + 1) >= 0 || at >= i + text.length) continue;
      if (at < i && next >= 0 && i > next) continue;      // the line ends before the part begins (a part may begin in the middle of a line: after a ${ … })
      const here = { file: s.file, line: at < i ? first : first + count(shader, i, at) };
      if (found && (found.file !== here.file || found.line !== here.line)) return null;      // two places say it is theirs
      found = here;
    }
  }
  return found;
}

const excerpt = (text, line, first = line) => {
  const lines = text.split('\n'), out = [];
  for (let n = Math.max(1, line - 2); n <= Math.min(lines.length, line + 1); n++) out.push({ line: first + (n - line), text: lines[n - 1].replace(/\t/g, '  ').slice(0, 200), here: n === line });
  return out;
};
const materialLabel = (d) => (d.material && d.material.name ? `material "${d.material.name}"` : d.meshes && d.meshes.length ? `the material of ${d.meshes.slice(0, 3).join(', ')}${d.meshes.length > 3 ? ` and ${d.meshes.length - 3} more` : ''}` : d.material ? `material #${d.material.id} (on no mesh of the scene: a pass of the lens, a shadow, particles)` : 'a material');

/**
 * What the page's renderer reported → what a person needs: the backend, the stage, what the
 * compiler said, the place in the developer's file when that is sure and otherwise the line of
 * the text the GPU was given, said to be that; and a few lines around it.
 */
export function describeShaderError(d, sources = []) {
  const out = { backend: d.backend, stage: d.stage, phase: 'compile', material: materialLabel(d), meshes: d.meshes || [], message: '', file: null, line: null, generated: null, excerpt: [] };
  const written = d.material && (d.stage === 'vertex' || d.stage === 'fragment') ? d.material[d.stage] : null;
  const place = (line) => {                              // a line of the shader as the developer wrote it
    const origin = shaderOrigin(written, line, sources);
    if (origin) { out.file = origin.file; out.line = origin.line; out.excerpt = excerpt(written, line, origin.line); }
    else { out.generated = { language: 'GLSL', line, what: 'the shader as the material holds it (no file is known for this line)' }; out.excerpt = excerpt(written, line); }
  };
  if (d.stage === 'link' || d.stage === 'pipeline') {    // the two shaders do not fit together, or the GPU will not make a pipeline of them: no line is to blame
    out.phase = d.stage === 'pipeline' ? 'pipeline' : d.backend === 'webgpu' ? 'translate' : 'link';
    out.message = d.log.replace(/^\[clarity-gl\] (GLSL → WGSL: )?/, '').replace(/^program did not link\n?/, '');
    return out;
  }
  if (d.backend === 'webgl2') {
    // ERROR: 0:27: 'x' : undeclared identifier — the line is one of the text the GPU got: a version line, the defines and the precisions come before the shader
    const errors = [...d.log.matchAll(/ERROR: \d+:(\d+): ?([^\n]*)/g)].map((m) => ({ line: Number(m[1]), text: m[2].trim() }));
    out.message = errors.length ? errors.slice(0, 3).map((e) => e.text).join('\n') : d.log;
    const line = errors.length ? errors[0].line : d.line, start = written ? d.source.indexOf(written) : -1, before = start < 0 ? 0 : count(d.source, 0, start);
    if (!line) return out;
    if (written && start >= 0 && line > before && line - before <= written.split('\n').length) place(line - before);
    else { out.generated = { language: 'GLSL', line, what: 'the text the GPU was given (the defines and the precisions come before the shader)' }; out.excerpt = excerpt(d.source, line); }
    return out;
  }
  if (!d.translated) {                                   // the GLSL could not be made into WGSL: the line is one of the GLSL
    out.phase = 'translate';
    out.message = d.log.replace(/^\[clarity-gl\] GLSL → WGSL: /, '').replace(/ \(line \d+(, at '[^']*')?\)$/, (m) => (/at '/.test(m) ? m.replace(/line \d+, /, '') : ''));
    if (written && d.line) place(d.line);
    return out;
  }
  out.message = d.log;                                   // the GPU's own compiler, about the WGSL that was made for it
  if (d.line) { out.generated = { language: 'WGSL', line: d.line, what: 'the WGSL that was made from the shader (the GPU compiles this; it has no lines of your file)' }; out.excerpt = excerpt(d.source, d.line); }
  return out;
}

// ── the check ────────────────────────────────────────────────────────────────────────────────
const within = (promise, ms, what) => new Promise((resolve, reject) => { const t = setTimeout(() => reject(new Error(what)), ms); promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); }); });
const STATUS = { ok: 'pass', shader: 'shader-error', unavailable: 'unavailable', fallback: 'fallback', 'no-scene': 'scene', 'no-such-scene': 'scene', ambiguous: 'scene', 'not-ready': 'not-ready', replay: 'replay', old: 'error', error: 'error' };
const ORDER = ['error', 'shader-error', 'scene', 'not-ready', 'replay', 'unavailable', 'fallback'];

/**
 * Draw the scene at `url` with each backend, at the same moment, and compare the pictures.
 * @param {object} options        what the command takes, by the same names: url, scene, frame, replay (a file, or the tape itself),
 *                                dt, warmup, seed, quality, viewport { width, height }, dpr, threshold, tolerance, backends, out, timeout, browser, software, headed
 * @returns {Promise<object>} the report (what --json prints and report.json holds); `exit` is the command's exit code
 */
export async function gpuCheck(options = {}) {
  const fs = await import('node:fs'), path = await import('node:path'), began = Date.now();
  const o = { frame: undefined, dt: 1 / 60, warmup: 3, seed: 1, quality: null, viewport: { width: 1280, height: 720 }, dpr: 1, threshold: 8, tolerance: 0.002, backends: ['webgl2', 'webgpu'], timeout: 30, ...Object.fromEntries(Object.entries(options).filter(([, v]) => v !== undefined)) };
  const url = /^[a-z][a-z0-9+.-]*:\/\//i.test(o.url ?? '') ? o.url : 'http://' + o.url;
  const report = {
    clarity: VERSION, url, result: 'error', exit: 8, message: '',
    scene: null, frame: null, viewport: { ...o.viewport, dpr: o.dpr }, quality: null, seed: o.seed, warmup: o.warmup,
    threshold: o.threshold, tolerance: o.tolerance, replay: null, backends: [], compare: null, files: null, browser: null, seconds: 0,
  };
  const end = (result, message) => { report.result = result; report.exit = GPU_CHECK_EXIT[result]; report.message = message; report.seconds = Math.round((Date.now() - began) / 100) / 10; return report; };

  // the tape
  let tape = null;
  if (o.replay) {
    const file = typeof o.replay === 'string' ? o.replay : null;
    try { tape = file ? JSON.parse(fs.readFileSync(file, 'utf8')) : o.replay; }
    catch (e) { return end('replay', `${file} could not be read as a tape: ${e.code === 'ENOENT' ? 'there is no such file' : e.message}`); }
    if (!tape || tape.v !== 1 || !['page', 'sim'].includes(tape.kind) || !Array.isArray(tape.frames) || !Array.isArray(tape.events) || !tape.end || !Number.isInteger(tape.end.frames)) return end('replay', `${file ?? 'what --replay was given'} is not a tape: one comes from recordPage().stop() or recordSim().stop(), saved as JSON`);
    report.replay = { file, kind: tape.kind, frames: tape.end.frames, seed: tape.seed ?? null };
  }
  const frame = o.frame ?? (tape ? tape.end.frames : 0);

  let browser;
  try { browser = await launch({ browser: o.browser, headed: o.headed, software: o.software }); }
  catch (e) { return end('error', e.message.replace(/^\[clarity\] /, '')); }
  report.browser = { path: browser.path, version: browser.version, software: !!o.software };

  const frames = {};
  try {
    for (const backend of o.backends) {
      const run = { requested: backend, actual: null, status: '', message: '', device: '', size: null, picture: null, diagnostics: [], notes: [], console: [] };
      report.backends.push(run);
      const context = await browser.context(), page = await context.page({ ...o.viewport, dpr: o.dpr });
      const problem = (text) => { if (run.console.length < 20 && !run.console.includes(text) && !/favicon/.test(text)) run.console.push(text.slice(0, 600)); };
      page.on('console', (m) => { if (m.type === 'error') problem(m.text); });
      page.on('error', (m) => problem('uncaught: ' + m.text.split('\n')[0]));
      let r;
      try {
        await page.init(`(${driver})(${JSON.stringify({ backend, seed: o.seed, quality: o.quality })})`);
        await page.goto(url);
        r = await within(page.evaluate(`globalThis.__clarityCheck.run(${JSON.stringify({ timeout: o.timeout, scene: o.scene ?? null, frame, dt: o.dt, warmup: o.warmup, tape })})`), (o.timeout + 30) * 1000, `the page did not answer in ${o.timeout + 30} s`);
      } catch (e) { r = { status: 'error', message: /could not be opened/.test(e.message) ? `${e.message}. Is the page being served?` : e.message, can: null, notes: [], heard: [], diagnostics: [] }; }
      await page.close(); await context.close();
      run.status = STATUS[r.status] ?? 'error'; run.message = r.message; run.actual = r.actual ?? null; run.notes = r.notes ?? []; run.size = r.size ?? null;
      run.device = r.can ? (backend === 'webgpu' ? r.can.webgpu.adapter : r.can.webgl2.renderer) : '';
      run.diagnostics = (r.diagnostics ?? []).map((d) => describeShaderError(d, r.sources ?? []));
      if (r.scene) report.scene ??= { ...r.scene, of: r.scenes?.length ?? 1 };
      if (r.frame) report.frame ??= { index: r.frame.index, source: r.frame.source === 'steps' ? 'steps of the clock' : r.frame.source === 'page' ? 'frames of a page tape' : 'steps of a simulation tape', seconds: r.frame.seconds, dt: tape ? null : o.dt };
      if (r.quality) report.quality ??= r.quality;
      if (r.status === 'ok') frames[backend] = { width: r.size.width, height: r.size.height, data: Buffer.from(r.pixels, 'base64') };
      // what the second backend would only say again is not asked twice
      if (['scene', 'not-ready', 'replay', 'error'].includes(run.status)) break;
    }
  } finally { await browser.close(); }

  // the pictures, and what to make of it all
  const drawn = Object.keys(frames);
  if (o.out) {
    fs.mkdirSync(o.out, { recursive: true });
    report.files = { dir: o.out, report: 'report.json' };
    for (const b of drawn) { fs.writeFileSync(path.join(o.out, b + '.png'), await encodePNG(frames[b])); report.files[b] = b + '.png'; report.backends.find((r) => r.requested === b).picture = b + '.png'; }
    for (const stale of ['webgl2.png', 'webgpu.png', 'diff.png']) if (!drawn.includes(stale.replace('.png', '')) && stale !== 'diff.png') fs.rmSync(path.join(o.out, stale), { force: true });
    fs.rmSync(path.join(o.out, 'diff.png'), { force: true });
  }
  const worst = ORDER.find((s) => report.backends.some((r) => r.status === s));
  if (worst) {
    const of = report.backends.filter((r) => r.status === worst);
    end(worst, worst === 'shader-error' ? `the GPU refused a shader of the page (${of.map((r) => NAMES[r.requested]).join(' and ')})`
      : worst === 'unavailable' ? `${NAMES[of[0].requested]} is not available here: ${of[0].message}. Nothing is said about the page`
      : of[0].message);
  } else if (drawn.length === 2) {
    const [a, b] = o.backends.map((k) => frames[k]), c = compareFrames(a, b, { threshold: o.threshold, tolerance: o.tolerance, diff: true });
    report.compare = { pass: c.pass, pixels: a.width * a.height, different: c.different, ratio: c.ratio, max: c.max, sizes: [`${a.width}×${a.height}`, `${b.width}×${b.height}`] };
    if (o.out && c.diff) { fs.writeFileSync(path.join(o.out, 'diff.png'), await encodePNG(c.diff)); report.files.diff = 'diff.png'; }
    end(c.pass ? 'pass' : 'different', c.pass
      ? `the two pictures match: ${c.different} of ${a.width * a.height} pixels differ by more than ${o.threshold} (${(c.ratio * 100).toFixed(2)} %, allowed ${(o.tolerance * 100).toFixed(2)} %); the largest difference is ${c.max}`
      : c.different < 0 ? `the two pictures are not the same size (${a.width}×${a.height} with WebGL2, ${b.width}×${b.height} with WebGPU): they are not scaled to fit` : `the two pictures differ: ${c.message}`);
  } else end('pass', `drawn with ${NAMES[drawn[0]]} and no shader was refused; one backend was asked for, so nothing was compared`);
  if (o.out) fs.writeFileSync(path.join(o.out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  return report;
}

/** The report, for a person: a few lines, the last but one of them the verdict. `color`: with terminal colours. */
export function formatGpuCheck(report, { color = false, cwd = '' } = {}) {
  const c = (code, text) => (color ? `\x1b[${code}m${text}\x1b[0m` : text), dim = (t) => c(2, t), bold = (t) => c(1, t);
  const rel = (file) => (cwd && file.startsWith(cwd + '/') ? file.slice(cwd.length + 1) : file);
  const lines = [`${bold('clarity gpu-check')}  ${report.url}`];
  const what = [];
  if (report.scene) what.push(`scene ${report.scene.label}`);
  if (report.frame) what.push(report.replay ? `frame ${report.frame.index} of ${report.replay.frames} (${report.frame.source}${report.replay.file ? ', ' + rel(report.replay.file) : ''}; ${report.frame.seconds} s in)` : `frame ${report.frame.index}${report.frame.index ? ` (${report.frame.source}; ${report.frame.seconds} s in)` : ' (as the scene starts)'}`);
  what.push(`${report.viewport.width}×${report.viewport.height} at ${report.viewport.dpr}×`, `seed ${report.seed}`);
  if (report.quality) what.push(`quality ${report.quality}`);
  lines.push(dim('  ' + what.join(' · ')), '');
  for (const r of report.backends) {
    const how = r.status === 'pass' ? `drawn with ${NAMES[r.actual]}${r.size ? `, ${r.size.width}×${r.size.height}` : ''}`
      : r.status === 'shader-error' ? `${r.diagnostics.length} shader${r.diagnostics.length === 1 ? '' : 's'} refused`
      : r.status === 'unavailable' ? 'not available here' : r.status === 'fallback' ? `drawn with ${NAMES[r.actual] ?? 'the other one'} instead` : 'not drawn';
    lines.push(`  ${NAMES[r.requested].padEnd(7)} ${how}${r.device ? dim('   ' + r.device) : ''}`);
  }
  lines.push('');
  lines.push(`${report.exit === 0 ? c(32, '✓') : c(31, '✗')} ${report.message.charAt(0).toUpperCase() + report.message.slice(1)}${/[.!?]$/.test(report.message) ? '' : '.'}`);
  for (const r of report.backends) {
    for (const d of r.diagnostics) {
      lines.push('', `  ${bold(NAMES[d.backend])} · ${d.phase === 'pipeline' ? 'the pipeline' : d.phase === 'link' ? 'linking the program' : d.stage === 'link' ? 'the two shaders together' : `the ${d.stage} shader`}${d.phase === 'translate' ? ' (GLSL → WGSL)' : ''} · ${d.material}${report.scene ? ' · scene ' + report.scene.label : ''}`);
      if (d.file) lines.push(`  ${c(36, `${rel(d.file)}:${d.line}`)}`);
      else if (d.generated) lines.push(dim(`  line ${d.generated.line} of ${d.generated.what}`));
      else if (d.phase === 'link' || d.phase === 'pipeline' || d.stage === 'link') lines.push(dim('  no line: each shader is accepted alone; it is the pair that is refused'));
      for (const m of d.message.split('\n')) lines.push(`    ${c(31, m)}`);
      const w = Math.max(...d.excerpt.map((e) => String(e.line).length), 1);
      for (const e of d.excerpt) lines.push(`    ${e.here ? c(31, '>') : ' '} ${dim(String(e.line).padStart(w) + ' |')} ${e.text}`);
    }
    for (const n of r.notes) lines.push(dim(`  ${NAMES[r.requested]}: ${n}`));
    if (r.status !== 'pass' && r.status !== 'shader-error') for (const t of r.console.slice(0, 4)) lines.push(dim(`  ${NAMES[r.requested]} console: ${t.split('\n')[0]}`));
  }
  if (report.files) lines.push(dim(`  ${rel(report.files.dir)}: ${Object.entries(report.files).filter(([k]) => k !== 'dir').map(([, f]) => f).join(', ')}`));
  return lines.join('\n');
}
