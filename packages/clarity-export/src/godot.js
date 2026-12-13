/**
 * clarity export godot — a Clarity scene as a Godot project that opens, plays and is held to its JavaScript.
 *
 * Stage 1: the pilot's steps (run.sh in clarity-godot-pilot) as one command. What run.sh knew about one scene by
 * hand (its files, what to keep of them, the page's selectors and states) still comes from a clarity.export.json;
 * stage 2 finds all of it in the scene itself and that file goes. The steps, in order:
 *
 *   dump    the running scene, written down from Chrome: meshes, materials, pictures, the camera (tools/dump.mjs)
 *   page    an export build of the scenes (every element names its part), then the page measured (tools/dump-ui.mjs)
 *   sound   the clips the scene's sound code makes, and what it asks of audio over whole rides
 *   code    the scene's JavaScript as GDScript by js2gd, and the traces that hold it to the JavaScript
 *   build   the files of the Godot project (godot/tools/build.mjs), the runtime and the game's own files
 *   import  Godot, headless, builds the scene and the page out of them
 *   test    the Godot tests: every value the traces wrote down, compared
 *
 * Node only. Chrome and Godot are the ones installed here; nothing is downloaded.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PKG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOOLS = path.join(PKG, 'tools');
const GD = path.join(PKG, 'godot');
export const STEPS = ['dump', 'page', 'sound', 'code', 'build', 'import', 'test'];

export const GODOT_USAGE = `Usage:
  clarity export godot <scene folder> [--config clarity.export.json] [--out folder] [--steps dump,page,…]
                       [--godot path] [--chrome path] [--no-check] [--compare] [--json]

  A Clarity scene as a Godot project: the picture, the page around it, the sound and the scene's own code
  carried by rule, then held to the JavaScript in Godot. Steps: ${STEPS.join(', ')}.
  --out       the Godot project's folder (export/godot/<scene>)
  --steps     only these steps, on what earlier runs left in the work folder
  --no-check  write the project, skip Godot's import and tests
  --compare   also photograph the page's states in Chrome and in Godot (needs a window and a GPU)`;

const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'scene';

/** Clarity's repository around a scene of its site (stage 1 works there). */
export function findRepo(from) {
  for (let d = path.resolve(from); ; d = path.dirname(d)) {
    if (exists(path.join(d, 'website/scripts/build-scenes.mjs')) && exists(path.join(d, 'packages/clarity-gl'))) return d;
    if (path.dirname(d) === d) return null;
  }
}

function which(cmd) {
  for (const d of (process.env.PATH || '').split(path.delimiter)) if (d && exists(path.join(d, cmd))) return path.join(d, cmd);
  return null;
}

export function findGodot(given) {
  return [given, process.env.GODOT, '/Applications/Godot.app/Contents/MacOS/Godot', which('godot'), which('godot4')].find((p) => p && exists(p)) ?? null;
}

export function findChrome(given) {
  return [given, process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe']
    .find((p) => p && exists(p)) ?? null;
}

/** What each Godot test prints when it passes. */
const PASS = {
  auto_test: /^AUTO: the rules as the tool carried them do what the JavaScript does/m,
  scene_test: /^SCENE: \d+ frames, the same numbers as the Clarity scene/m,
  sound_test: /^SOUND: the sound code as the tool carried it asks of audio what the JavaScript asks/m,
  sound_play_test: /^PLAY: .*silenced: 0 players left, 0 extra buses/m,
  world_test: /^WORLD: the component as the tool carried it does what/m,
  page_test: /^PAGE: \d+ steps, .* 0 differ$/m,
};

/**
 * Export one scene. Returns { ok, out, work, steps, tests, notProven, report } and throws only for a mistake in
 * how it was called (no scene, no config).
 */
export function exportGodot(o = {}) {
  if (!o.scene) throw new Error('Say which scene: clarity export godot <scene folder>');
  const scene = path.resolve(o.scene);
  const sceneDir = exists(path.join(scene, 'Experience.clarity')) || !scene.endsWith('.clarity') ? scene : path.dirname(scene);
  const cfgFile = path.resolve(o.config ?? path.join(sceneDir, 'clarity.export.json'));
  if (!exists(cfgFile)) throw new Error(`No ${path.basename(cfgFile)} for ${sceneDir}: stage 1 still needs one (--config)`);
  const cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8'));
  const cfgDir = path.dirname(cfgFile);
  const repo = o.repo ?? findRepo(sceneDir);
  if (!repo) throw new Error(`${sceneDir} is not in Clarity's repository: stage 1 exports the site's scenes`);
  const name = cfg.name, title = cfg.title ?? name;
  const out = path.resolve(o.out ?? path.join(process.cwd(), 'export/godot', slug(title)));
  const work = path.resolve(o.work ?? path.join(path.dirname(out), '.' + path.basename(out) + '-work'));
  const steps = o.steps ?? STEPS.filter((s) => !(o.noCheck && (s === 'import' || s === 'test')));
  for (const s of steps) if (!STEPS.includes(s) && s !== 'compare') throw new Error(`No step ${s}: ${STEPS.join(', ')}`);
  for (const d of ['out', 'game']) fs.mkdirSync(path.join(work, d), { recursive: true });
  const say = o.log ?? (() => {});
  const result = { ok: true, scene: sceneDir, out, work, steps: [], tests: [], notProven: [], carried: [] };
  const env = { ...process.env, CLARITY_REPO: repo };
  const node = process.execPath, T = (f) => path.join(TOOLS, f), hooks = pathOfHooks();
  const S = (f) => path.join(sceneDir, f);
  const from = (f) => path.relative(path.dirname(path.dirname(sceneDir)), S(f)).split(path.sep).join('/');

  const run = (label, cmd, args, extra = {}) => {
    const r = spawnSync(cmd, args, { cwd: work, env: { ...env, ...extra }, encoding: 'utf8', maxBuffer: 512 << 20 });
    fs.appendFileSync(path.join(work, 'out/export-godot.log'), `\n$ ${label}\n${r.stdout ?? ''}${r.stderr ?? ''}`);
    if (r.error) throw new Error(`${label}: ${r.error.message}`);
    return r;
  };
  const must = (label, cmd, args, extra) => {
    const r = run(label, cmd, args, extra);
    if (r.status !== 0) throw new Error(`${label} failed (exit ${r.status}):\n${tail(r.stderr || r.stdout, 12)}`);
    return r.stdout;
  };
  const js2gd = (input, output, c = {}) => {
    const args = [path.join(GD, 'tools/js2gd.mjs'), input, 'game/' + output];
    if (c.from) args.push('--from', c.from);
    if (c.class) args.push('--class', c.class);
    if (c.keep) args.push('--keep', c.keep);
    for (const m of c.modules ?? []) args.push('--module', m);
    must('js2gd ' + output, node, args);
    result.carried.push(output);
  };

  const chrome = () => { const c = findChrome(o.chrome); if (!c) throw new Error('Chrome is not installed here (or say where: --chrome <path>); it is not downloaded'); return c; };
  const view = cfg.view ?? '1280x800';
  const step = (s, f) => { if (!steps.includes(s) && !(s === 'compare' && o.compare)) return; say(`${s}…`); const t0 = Date.now(); f(); result.steps.push({ step: s, ms: Date.now() - t0 }); };

  try {
    step('dump', () => must('dump', node, [T('dump.mjs'), cfg.page, 'out/' + name],
      { CHROME: chrome(), VIEW: view, WAIT: String(cfg.dump?.wait ?? 3500), PAUSE: cfg.dump?.pause ?? '' }));

    step('page', () => {
      must('export build', node, [path.join(repo, 'website/scripts/build-scenes.mjs'), '--export', path.join(work, 'out/export')]);
      must('dump-ui', node, [T('dump-ui.mjs'), cfg.page, 'out/' + name, cfg.ui.root],
        { SITE: path.join(work, 'out/export'), CHROME: chrome(), VIEW: view, SKIP: cfg.ui.skip ?? '', LATER: cfg.ui.later ?? '', STATES: cfg.ui.states ?? '' });
    });

    step('sound', () => {
      if (!cfg.sound) return;
      const { file, maker, rules, seconds = 40 } = cfg.sound;
      must('dump-sound', node, [T('dump-sound.mjs'), S(file), maker, S(rules), 'out/' + name, String(seconds)]);
      must('trace-sound', node, [T('trace-sound.mjs'), S(file), maker, S(rules), 'game/sound-trace.json']);
    });

    step('code', () => {
      for (const c of cfg.code) {
        if (c.file) js2gd(S(c.file), c.out, c);
        else if (c.camera) { must('camera-of', node, [T('camera-of.mjs'), S(c.camera), 'out/camera.js']); js2gd('out/camera.js', c.out); }
        else if (c.component) {
          const lifted = 'out/' + path.basename(c.component, '.clarity').toLowerCase() + '.js';
          must('component-of ' + c.component, node, [T('component-of.mjs'), S(c.component), lifted]);
          js2gd(lifted, c.out, { ...c, from: from(c.component) });
          if (c.trace) must('trace ' + c.component, node, ['--import', hooks, T('trace-world.mjs'), lifted, sceneDir, `game/${c.trace}-trace.json`]);
        } else if (c.page) {
          must('component-of ' + c.page, node, [T('component-of.mjs'), S(c.page), 'out/page.js', '--page', 'game/page-bindings.json']);
          js2gd('out/page.js', c.out, { ...c, from: from(c.page) });
          if (c.trace) must('trace ' + c.page, node, ['--import', hooks, T('trace-page.mjs'), 'out/page.js', 'game/page-bindings.json', `game/${c.trace}-trace.json`]);
        }
      }
      for (const t of cfg.traces ?? []) {
        if (t === 'rules') must('trace rules', node, [T('trace-rules.mjs')]);
        else if (t === 'glue') must('trace glue', node, ['--import', hooks, T('trace-glue.mjs')]);
      }
    });

    step('build', () => {
      const shaders = path.join(out, name, 'shaders');
      if (exists(shaders)) for (const f of fs.readdirSync(shaders)) if (f.endsWith('.gdshader')) fs.rmSync(path.join(shaders, f));
      fs.mkdirSync(out, { recursive: true });
      fs.writeFileSync(path.join(work, 'out/build.log'), must('build', node, [path.join(GD, 'tools/build.mjs'), 'out/' + name, out, name, cfg.background ?? '#000000', title]));
      const game = path.join(out, name, 'game');
      fs.mkdirSync(game, { recursive: true });
      const copyAll = (dir, keep = () => true) => { for (const f of fs.readdirSync(dir)) if (keep(f) && fs.statSync(path.join(dir, f)).isFile()) fs.copyFileSync(path.join(dir, f), path.join(game, f)); };
      copyAll(path.join(GD, 'runtime'));
      if (cfg.game) copyAll(path.resolve(cfgDir, cfg.game));
      copyAll(path.join(work, 'game'), (f) => /\.(gd|json|tscn)$/.test(f));
      const presets = path.join(out, 'export_presets.cfg');
      if (!exists(presets)) fs.writeFileSync(presets, fs.readFileSync(path.join(GD, 'templates/export_presets.cfg'), 'utf8')
        .replaceAll('__NAME__', name).replaceAll('__BUNDLE__', cfg.bundle ?? 'org.clarity.' + name.replace(/[^a-z0-9]/gi, '')));
    });

    const godot = steps.some((s) => s === 'import' || s === 'test' || s === 'compare') ? findGodot(o.godot) : null;
    if (!godot && steps.some((s) => s === 'import' || s === 'test')) {
      result.notProven.push('Godot is not installed here: the project was written, not imported or tested in Godot');
    }
    if (godot) result.godot = (run('godot --version', godot, ['--version']).stdout || '').trim().split('\n').pop();

    if (godot) step('import', () => {
      const G = (args) => run('godot ' + args.join(' '), godot, args);
      G(['--headless', '--path', out, '--import']);
      let r = G(['--headless', '--path', out, '--script', 'res://addons/clarity_import/import.gd', '--', name]);
      if (r.status === 3) { G(['--headless', '--path', out, '--import']); r = G(['--headless', '--path', out, '--script', 'res://addons/clarity_import/import.gd', '--', name]); }
      const p = G(['--headless', '--path', out, '--script', 'res://addons/clarity_import/page_import.gd', '--', name]);
      G(['--headless', '--path', out, '--import']);
      const bad = (s) => (s.stdout + s.stderr).split('\n').filter((l) => /SCRIPT ERROR|Parse Error|^ERROR/.test(l));
      const problems = [...bad(r), ...bad(p)];
      if (r.status !== 0 || p.status !== 0 || problems.length) throw new Error(`Godot could not build the scene (import ${r.status}, page ${p.status}):\n${problems.slice(0, 8).join('\n')}`);
    });

    if (godot) step('test', () => {
      for (const t of cfg.tests ?? []) {
        const r = run('godot test ' + t, godot, ['--headless', '--path', out, '--script', `res://${name}/game/${t}.gd`]);
        const text = r.stdout + r.stderr;
        const lines = text.split('\n').filter((l) => /^(AUTO|SCENE|SOUND|PLAY|WORLD|PAGE)\b/.test(l));
        const errors = text.split('\n').filter((l) => /SCRIPT ERROR|Parse Error/.test(l));
        const pass = (PASS[t] ? PASS[t].test(text) : r.status === 0) && !errors.length;
        result.tests.push({ test: t, pass, line: lines.at(-1) ?? errors[0] ?? `exit ${r.status}` });
        if (!pass) result.ok = false;
      }
    });

    if (o.compare && godot) step('compare', () => {
      fs.mkdirSync(path.join(work, 'out/compare'), { recursive: true });
      must('shoot-page', node, [T('shoot-page.mjs'), cfg.page, 'out/compare', cfg.ui.root], { SITE: path.join(work, 'out/export'), CHROME: chrome(), VIEW: view });
      run('godot page capture', godot, ['--path', out, '--resolution', view, '--script', `res://${name}/game/page_capture.gd`, '--', path.join(work, 'out/compare/states.json'), path.join(work, 'out/compare')]);
      run('godot capture', godot, ['--path', out, '--resolution', view, '--script', 'res://addons/clarity_import/capture.gd', '--', `res://${name}/${name}.tscn`, path.join(work, 'out/godot.png')]);
    });
    else result.notProven.push('the look was not compared (--compare)');
  } catch (e) {
    result.ok = false;
    result.error = e.message;
  }
  result.report = formatExport(result, title);
  return result;
}

/** Node's --import hook that lets a scene's modules run outside a browser. */
function pathOfHooks() { return path.join(TOOLS, 'glue-register.mjs'); }

function tail(s, n) { return String(s ?? '').trim().split('\n').slice(-n).join('\n'); }

export function formatExport(r, title = '') {
  const lines = [`${title} → ${r.out}`];
  if (r.carried.length) lines.push(`  carried by js2gd: ${r.carried.length} files (${r.carried.join(', ')}), no line refused`);
  if (r.tests.length) {
    const passed = r.tests.filter((t) => t.pass).length;
    lines.push(`  ${r.godot ?? 'Godot'}: ${passed} of ${r.tests.length} tests pass`);
    for (const t of r.tests) lines.push(`    ${t.pass ? 'ok  ' : 'FAIL'} ${t.test}: ${t.line}`);
  }
  if (r.error) lines.push(`  stopped: ${r.error.split('\n').join('\n    ')}`);
  for (const n of r.notProven) lines.push(`  not proven: ${n}`);
  lines.push(`  steps: ${r.steps.map((s) => `${s.step} ${(s.ms / 1000).toFixed(1)} s`).join(', ') || 'none'}`);
  return lines.join('\n');
}
