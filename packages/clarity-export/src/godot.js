/**
 * clarity export godot — a Clarity scene as a Godot project that opens, plays and is held to its JavaScript.
 *
 * Stage 2: what the scene is comes from the scene itself. Before any step it is read (discover.js): which of its
 * files are code and what each is called in Godot, what to keep of each, its name, title and colour, its sound; and its
 * page is tried in Node (tools/discover-page.mjs): which parts are not the interface, which come now and then, its
 * states and the one that pauses it. Which files are carried at all, js2gd says: a file the kept code never reaches
 * is not carried. The steps, in order:
 *
 *   dump    the scene's own page (tools/build-page.mjs: the page component alone, every element naming its part)
 *           running in Chrome, written down: meshes, materials, pictures, the camera (tools/dump.mjs)
 *   page    the same page measured (tools/dump-ui.mjs): its parts, its words, its states
 *   sound   the clips the scene's sound code makes, and what it asks of audio over whole rides
 *   code    the scene's JavaScript as GDScript by js2gd: the components, the page, then file by file what their kept
 *           code reaches; and the scene played and written down, the trace that holds it to the JavaScript
 *   build   the files of the Godot project (godot/tools/build.mjs), the runtime and the game's own files
 *   import  Godot, headless, builds the scene and the page out of them
 *   test    Godot plays the trace on the game itself: every value written down, compared
 *
 * Stage 3: the game's own Godot files are made too (host.js, from godot/templates/): the host that ties the page, its
 * components and the scene together, its gamepad (suggested by the page's keys; what the source cannot say, written
 * in the file as `pad`), and game.tscn. The code step writes them beside the carried code.
 *
 * Stage 4: what holds the carried code to the JavaScript is made too. The scene is played in Node from a seed
 * (tools/trace-play.mjs): its page with the components in it and every file they reach, as they are, given every
 * click and key the page itself listens for, touches, its states and dialogs, the window resized and put away, and
 * time; what came of it is written down (game/play-trace.json), the clips its sound code made on the way are the
 * export's sound, and the report names the carried functions the play never entered. In Godot the game itself is
 * given the same steps and has to come to the same values (addons/clarity_import/play_test.gd, the same file for
 * every scene). No trace and no test is written by hand for a scene any more.
 *
 * Stage 5: what a making function holds. A function that builds part of a scene and hands back {root, update,
 * dispose} holds on to nodes, lists and numbers its update() reads every frame; where their making hangs on what the
 * code that builds the meshes worked out (which section got a lamp, the parts of a car another file made), js2gd
 * cannot carry it, and that code is not carried at all. The play writes those things down as the making functions
 * left them (out/made.json, from trace-play.mjs); such a file is then carried with --made: its kept code as code, what
 * it holds taken from there (game/made.json in the project, which clarity.gd reads). A thing held that another making
 * function made (the car inside the vehicles) takes that function's file along, the same way.
 *
 * A page that only hands on to one component (eight scenes of the site share one Viewer that way) is read as that
 * component, given what the page gives it (wrapper.js): the tools that read the page are given that text. A scene
 * that writes its name nowhere takes its title from the page's <h1> as it first shows.
 *
 * What a file (--config) still says for a scene: the gamepad's buttons the source cannot say, the app's id, and tests
 * of its own to run after the play test. A value of the scene written there wins over the one found, and the report
 * says so: a scene that needs that is a thing the tool has to learn.
 * Node only. Chrome and Godot are the ones installed here; nothing is downloaded.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { discoverScene, keepOf, returnedOf, pascal } from './discover.js';
import { makeHost, hostFiles, padLines } from './host.js';

const PKG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOOLS = path.join(PKG, 'tools');
const GD = path.join(PKG, 'godot');
export const STEPS = ['dump', 'page', 'sound', 'code', 'build', 'import', 'test'];

export const GODOT_USAGE = `Usage:
  clarity export godot <scene folder> [--out folder] [--config file] [--steps dump,page,…] [--discover]
                       [--name title] [--bundle id] [--godot path] [--chrome path] [--no-check] [--compare] [--json]

  A Clarity scene as a Godot project: the picture, the page around it, the sound and the scene's own code
  carried by rule, then held to the JavaScript in Godot. What the scene is (its files, its page's parts and
  states) is found in the scene itself. Steps: ${STEPS.join(', ')}.
  --out       the Godot project's folder (export/godot/<scene>)
  --config    what the source cannot say (the gamepad's other buttons, the app's id, tests of the scene's own)
              and any correction to what was found
              (default: clarity.export.json in the scene's folder, if there is one)
  --discover  only say what was found in the scene and what js2gd carries of it (Node only: no Chrome, no Godot)
  --name      the game's title (default: the label of the scene's <Scene>)
  --bundle    the app's id in the export presets (default: org.clarity.<scene>)
  --steps     only these steps, on what earlier runs left in the work folder
  --no-check  write the project, skip Godot's import and tests
  --compare   also photograph the page's states in Chrome and in Godot (needs a window and a GPU)`;

const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };

/**
 * The classes the markup works out (the table's `class` bindings) and every value the play gave each: part → values,
 * each value's class names in their order with one space between. A class that only ever had one value has nothing
 * to choose between and is left out. For the rows of a <list> the values of all rows are taken together.
 */
export function classesPlayed(bindings, trace) {
  const out = {};
  for (const b of bindings) {
    if (b.kind !== 'attr' || b.name !== 'class') continue;
    const seen = new Set();
    for (const step of trace.steps ?? []) {
      const v = step.b?.[b.fn];
      for (const one of Array.isArray(v) ? v : [v]) if (typeof one === 'string') seen.add(one.split(/\s+/).filter(Boolean).join(' '));
    }
    if (seen.size > 1) out[b.part] = [...seen].sort();
  }
  return out;
}
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'scene';
const sel = (part) => `[data-part="${part}"]`;

/** Clarity's repository around a scene of its site (the export works there for now: its parser, its tools). */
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
  play_test: /^TRACE: .* 0 differ$/m,
  sound_play_test: /^PLAY: .*silenced: 0 players left, 0 extra buses/m,
};

/** What a stage-1 file said that the scene says itself now: it is left unread. */
const FOUND_NOW = ['page', 'code', 'dump.wait', 'sound', 'traces'];

/**
 * Export one scene. Returns { ok, out, work, found, steps, tests, notProven, report } and throws only for a mistake
 * in how it was called (no scene, no such file).
 */
export function exportGodot(o = {}) {
  if (!o.scene) throw new Error('Say which scene: clarity export godot <scene folder>');
  const scene = path.resolve(o.scene);
  const sceneDir = scene.endsWith('.clarity') ? path.dirname(scene) : scene;
  const cfgFile = o.config ? path.resolve(o.config) : path.join(sceneDir, 'clarity.export.json');
  if (o.config && !exists(cfgFile)) throw new Error(`No ${o.config}`);
  const cfg = exists(cfgFile) ? JSON.parse(fs.readFileSync(cfgFile, 'utf8')) : {};
  const cfgDir = path.dirname(cfgFile), cfgName = exists(cfgFile) ? path.relative(process.cwd(), cfgFile) : null;
  const repo = o.repo ?? findRepo(sceneDir);
  if (!repo) throw new Error(`${sceneDir} is not in Clarity's repository: the export works on the site's scenes for now`);
  const found = discoverScene(sceneDir, { repo });

  // what was found, and the few things a file or the command line said instead
  const fromFile = [];
  const pick = (key, said, value) => { if (said !== undefined) { fromFile.push(key); return said; } return value; };
  const name = pick('name', cfg.name, found.name);
  let title = o.name ?? pick('title', cfg.title, found.title);
  let titleFrom = o.name ? '--name' : fromFile.includes('title') ? null : found.from.title;       // null: the file's
  const background = pick('background', cfg.background, found.background);
  let page = pascal(title);
  const view = cfg.view ?? '1280x800';
  const out = path.resolve(o.out ?? path.join(process.cwd(), 'export/godot', slug(title)));
  const work = path.resolve(o.work ?? path.join(path.dirname(out), '.' + path.basename(out) + '-work'));
  const steps = o.discover ? [] : o.steps ?? STEPS.filter((s) => !(o.noCheck && (s === 'import' || s === 'test')));
  for (const s of steps) if (!STEPS.includes(s) && s !== 'compare') throw new Error(`No step ${s}: ${STEPS.join(', ')}`);
  for (const d of ['out', 'game']) fs.mkdirSync(path.join(work, d), { recursive: true });
  const say = o.log ?? (() => {});
  const result = { ok: true, scene: sceneDir, out, work, steps: [], tests: [], notProven: [], carried: [], found: null };
  const env = { ...process.env, CLARITY_REPO: repo };
  const node = process.execPath, T = (f) => path.join(TOOLS, f), hooks = pathOfHooks();
  const S = (f) => path.resolve(sceneDir, f);
  const rel = (f) => path.relative(sceneDir, f).split(path.sep).join('/');
  const from = (f) => path.relative(path.dirname(path.dirname(sceneDir)), f).split(path.sep).join('/');
  const read = (f) => JSON.parse(fs.readFileSync(path.join(work, f), 'utf8'));

  const run = (label, cmd, args, extra = {}) => {
    const r = spawnSync(cmd, args, { cwd: work, env: { ...env, ...extra }, encoding: 'utf8', maxBuffer: 512 << 20, timeout: 15 * 60 * 1000 });   // a Godot script that stops on an error never ends by itself
    fs.appendFileSync(path.join(work, 'out/export-godot.log'), `\n$ ${label}\n${r.stdout ?? ''}${r.stderr ?? ''}`);
    if (r.error) throw new Error(`${label}: ${r.error.message}`);
    return r;
  };
  const must = (label, cmd, args, extra) => {
    const r = run(label, cmd, args, extra);
    if (r.status !== 0) throw new Error(`${label} failed (exit ${r.status}):\n${tail(r.stderr || r.stdout, 12)}`);
    return r.stdout;
  };
  const chrome = () => { const c = findChrome(o.chrome); if (!c) throw new Error('Chrome is not installed here (or say where: --chrome <path>); it is not downloaded'); return c; };
  const step = (s, f) => { if (!steps.includes(s) && !(s === 'compare' && o.compare)) return; say(`${s}…`); const t0 = Date.now(); f(); result.steps.push({ step: s, ms: Date.now() - t0 }); };

  // what stands in for the browser's audio and Clarity's frame loop when a scene's files run in Node
  const standIns = () => ({ '@clarity-js/audio': pathToFileURL(T('play-audio.mjs')).href, '@ozsarman/clarityjs/game-loop': pathToFileURL(T('play-loop.mjs')).href });
  const components = [...found.files.values()].filter((n) => n.kind === 'component');
  // a page read through to the component it hands on to (wrapper.js): its text as read, for the tools that read the page
  const pageText = found.top.text ? path.join(work, 'out/page-read.clarity') : null;
  if (pageText) fs.writeFileSync(pageText, found.top.text);
  const lift = (n, js, table) => must('component-of ' + n.rel, node, [T('component-of.mjs'), n.file, js, ...(table ? ['--page', table] : []), ...(n === found.top && pageText ? ['--source', pageText] : [])]);
  const liftedOf = (n) => 'out/' + n.out.replace(/_auto\.gd$/, '.js');

  // ── the code: the components and the page, then file by file what their kept code reaches ──
  const want = new Map(), done = new Map(), code = [], refused = [], keptOf = new Map();
  // --discover goes on past what it cannot carry, to say all of it at once; an export stops at the first
  const soft = (what, f) => { try { return f(); } catch (e) { if (!o.discover) throw e; const why = tail(e.message, 2).replace(/\s+/g, ' '); if (!refused.some((x) => x.why === why)) refused.push({ what, why }); return null; } };
  // ── what the making functions hold, taken from the play where its making cannot be carried (stage 5) ──
  const mustMade = new Set(), takenOf = new Map();       // files carried with --made; file → { function: [names taken] }
  let madeData;
  const madeRead = () => { if (madeData === undefined) { playTrace(); madeData = exists(path.join(work, 'out/made.json')) ? read('out/made.json') : null; } return madeData; };
  // the making functions (file#function) of the things the names taken hold: a car inside the vehicles
  const heldMakers = (relName, taken) => {
    const m = madeRead(), out = new Set(), seen = new Set();
    const walk = (v) => {
      if (!v || typeof v !== 'object' || v.$ === undefined || seen.has(v.$)) return;
      seen.add(v.$); const o = m.objects[v.$];
      if (o.k === 'made') { out.add(m.instances[o.i].maker); return; }        // what that one holds is followed when its own file is carried
      for (const x of o.k === 'node' ? [o.material, o.geometry, ...o.children] : o.k === 'array' || o.k === 'set' ? o.v : o.k === 'object' ? Object.values(o.v) : o.k === 'map' ? o.v.flat() : o.k === 'stuff' ? Object.values(o.uniforms) : []) walk(x);
    };
    for (const inst of m.instances) { const [file, fn] = inst.maker.split('#'); if (file !== relName || !taken[fn]) continue; for (const k of taken[fn]) walk(inst.closure[k]); Object.values(inst.returned).forEach(walk); }
    return out;
  };
  function carry(n, input, keep, origin) {
    const modules = {}, uses = path.join(work, 'out/uses.json');
    let made = mustMade.has(n.file);
    for (;;) {
      const args = [path.join(GD, 'tools/js2gd.mjs'), input, 'game/' + n.out, '--uses', uses];
      if (origin) args.push('--from', origin);
      if (n.class) args.push('--class', n.class);
      if (keep) args.push('--keep', keep);
      if (made) args.push('--made', 'out/made.json', '--as', n.rel);
      for (const [k, v] of Object.entries(modules)) args.push('--module', `${k}=${v}`);
      const r = run('js2gd ' + n.out, node, args);
      // what it could not carry may be the making of things its kept code holds: those are taken from the play
      if (r.status === 2 && !made && n.kind === 'module' && keep && madeRead()?.instances.some((i) => i.maker.split('#')[0] === n.rel)) {
        n.asCode = tail(r.stdout, 1).replace(/^js2gd: .*? is not carried: /, ''); made = true; mustMade.add(n.file);
        for (const k of Object.keys(modules)) delete modules[k];        // what the making reached is not reached any more
        continue;
      }
      if (r.status === 3) {
        const need = JSON.parse(fs.readFileSync(uses, 'utf8')).$needs, m = found.files.get(n.imports.find((i) => i.source === need)?.file);
        if (!m || modules[need]) throw new Error(`js2gd ${n.out}: ${tail(r.stdout, 2)}`);
        modules[need] = m.class ?? m.res;
        continue;
      }
      if (r.status !== 0) throw new Error(`js2gd could not carry ${n.rel} (exit ${r.status}):\n${tail(r.stdout || r.stderr, 4)}`);
      const used = JSON.parse(fs.readFileSync(uses, 'utf8')), taken = used.$captured;
      delete used.$captured;
      for (const [src, fns] of Object.entries(used)) {
        const m = found.files.get(n.imports.find((i) => i.source === src).file);
        if (!want.has(m.file)) want.set(m.file, new Set());
        for (const f of fns) want.get(m.file).add(f);
      }
      if (taken) {
        takenOf.set(n.file, taken);
        // a thing held that another making function made: that function's file is carried the same way
        for (const maker of heldMakers(n.rel, taken)) {
          const [relName, fn] = maker.split('#'), m = [...found.files.values()].find((x) => x.rel === relName && x.kind === 'module');
          if (!m) throw new Error(`${n.rel} holds a thing ${maker} made, and ${relName} is not one of the scene's own files`);
          if (!want.has(m.file)) want.set(m.file, new Set());
          if (!mustMade.has(m.file) || !want.get(m.file).has(fn)) { mustMade.add(m.file); want.get(m.file).add(fn); if (m !== n) done.delete(m.file); }
        }
      } else takenOf.delete(n.file);
      if (!result.carried.includes(n.out)) result.carried.push(n.out);
      return Object.values(modules);
    }
  }
  function carryAll() {
    for (const c of components) soft(c.rel, () => {
      lift(c, liftedOf(c));
      const kept = returnedOf(path.join(work, liftedOf(c)), c.component, { repo });
      keptOf.set(c.component, kept);
      const uses = carry(c, liftedOf(c), `${c.component}:${kept.join(',')}`, from(c.file));
      code.push({ file: c.rel, as: c.class, out: c.out, keep: `${c.component}(): ${kept.join(', ')}`, why: 'a component in the page: what it gives back', modules: uses });
    });
    soft(found.top.rel, () => {
      lift(found.top, 'out/page.js', 'game/page-bindings.json');
      const uses = carry(found.top, 'out/page.js', `${found.top.component}:*`, from(found.top.file));
      code.push({ file: found.top.rel, as: found.top.class, out: found.top.out, keep: `${found.top.component}(): all`, why: 'the page: all it gives back runs in clarity_page.gd', modules: uses });
    });
    for (let more = true; more;) {
      more = false;
      for (const [file, fns] of want) {
        const m = found.files.get(file);
        const kept = m.plain ? null : [...fns].map((f) => [f, keepOf(file, f, { repo })]);
        const keep = kept ? kept.map(([f, k]) => `${f}:${k.keep.join(',')}`).join(';') : null;
        if (done.get(file) === (keep ?? '')) continue;
        done.set(file, keep ?? '');
        const mods = soft(m.rel, () => carry(m, file, keep, null));
        if (mods === null) continue;
        const entry = { file: m.rel, as: m.class ?? m.res, out: m.out, keep: kept ? kept.map(([f, k]) => `${f}(): ${k.keep.join(', ')}${k.left.length ? ` (left out: ${k.left.join(', ')}, a promise)` : ''}`).join('; ') : 'the whole file (it stands alone)', why: `${[...fns].join(', ')} reached`, modules: mods,
          ...(takenOf.has(file) ? { taken: takenOf.get(file), asCode: m.asCode ?? 'a thing held by a name taken from the play made it' } : {}) };
        const at = code.findIndex((x) => x.file === m.rel); if (at >= 0) code[at] = entry; else code.push(entry);
        more = true;
      }
    }
  }

  // ── the scene played from a seed and written down (stage 4): the one trace, and the clips its sound code made ──
  let played = null, playTried = false;
  const playTrace = () => {
    if (playTried) return;
    playTried = true;
    try {
      const table = read('game/page-bindings.json'), kept = new Map();
      for (const c of components) { lift(c, liftedOf(c)); kept.set(c.component, returnedOf(path.join(work, liftedOf(c)), c.component, { repo })); }
      const holders = table.children.filter((c) => ['created', 'scene'].every((k) => (kept.get(c.tag) ?? []).includes(k)));
      if (holders.length !== 1) throw new Error(`${holders.length} components in the page hold a <Scene>: one, for now`);
      const url = (f) => pathToFileURL(f).href;
      const lifted = [[path.join(work, 'out/page.js'), found.top], ...components.map((c) => [path.join(work, liftedOf(c)), c])];
      const plan = { view: view.split('x').map(Number), seed: cfg.play?.seed, actions: cfg.play?.actions,
        page: { url: url(lifted[0][0]), table: path.join(work, 'game/page-bindings.json') },
        components: components.map((c) => ({ tag: c.component, url: url(path.join(work, liftedOf(c))) })),
        holder: holders[0].part, found: path.join(work, 'out/page-found.json'),
        sources: [...lifted.map(([f, n]) => ({ file: f, rel: n.rel })), ...[...found.files.values()].filter((n) => n.kind === 'module').map((n) => ({ file: n.file, rel: n.rel }))] };
      fs.writeFileSync(path.join(work, 'out/play-plan.json'), JSON.stringify(plan, null, 1));
      const stand = standIns();
      const dirs = Object.fromEntries(lifted.map(([f, n]) => [url(f), url(path.dirname(n.file)) + '/']));
      // the scene's own files tell the play what their making functions made and hold (made.json)
      const made = Object.fromEntries([...lifted.map(([f, n]) => [url(f), n.rel]), ...[...found.files.values()].filter((n) => n.kind === 'module').map((n) => [url(n.file), n.rel])]);
      say('  ' + must('trace-play', node, ['--import', hooks, T('trace-play.mjs'), 'out/play-plan.json', 'game/play-trace.json', 'out/play-found.json', `out/${name}/sound`, 'out/made.json'],
        { CLARITY_PLAY: JSON.stringify({ stand, dirs, made }) }).trim().split('\n').pop());
      played = read('out/play-found.json');
    } catch (e) {
      // the project is written all the same; the report says the code is held by nothing
      fs.rmSync(path.join(work, 'game/play-trace.json'), { force: true });
      result.ok = false;
      result.notProven.push(`the scene could not be played in Node, so no trace holds its code and its clips were not written: ${tail(e.message, 3).replace(/\s+/g, ' ')}`);
    }
  };

  let ui = null, pause = '', pageFound = null, built = false, host = null;
  // how the dumps know the page is live when it has no data-mode: the part that is there only while it loads has gone
  const liveSign = () => (pageFound?.live?.gone ? 'gone:' + sel(pageFound.live.gone) : '');
  // ── the game's own files: the host, its gamepad, game.tscn (stage 3) ──
  const hosting = (sound) => soft('the host', () => {
    host = makeHost({ name, title, node: page, top: found.top, components, kept: keptOf, code, sound: !!sound, pageFound,
      table: read('game/page-bindings.json'), pad: cfg.pad, padFile: cfgName, made: takenOf.size > 0 });
  });
  const ensurePage = () => {
    if (built) return;
    const t0 = Date.now();
    say(`  ${must('build-page', node, [T('build-page.mjs'), sceneDir, path.join(work, 'out'), page, found.top.component]).trim().split('\n').pop()}`);
    result.pageBuildMs = Date.now() - t0; built = true;
  };

  try {
    // ── the page, tried in Node ──
    soft('the page (tried in Node)', () => {
      lift(found.top, 'out/page.js', 'game/page-bindings.json');
      must('discover-page', node, ['--import', hooks, T('discover-page.mjs'), found.top.file, 'out/page.js', 'game/page-bindings.json', 'out/page-found.json', ...(pageText ? [pageText] : [])], { CLARITY_PLAY: JSON.stringify({ stand: standIns() }) });
      pageFound = read('out/page-found.json');
    });
    // a scene that writes its name nowhere (no heading written out, no <Scene label>): the words of the page's
    // heading as the page first shows them (<h1>{design.title}</h1>). The project's folder keeps the name it was given
    if (titleFrom === found.from.title && !found.titled && pageFound?.heading) { title = pageFound.heading.words; page = pascal(title); titleFrom = `the page's <h1> as it first shows (${pageFound.heading.part})`; }
    if (pageFound) ui = {
      root: pick('ui.root', cfg.ui?.root, sel(pageFound.root)),
      skip: pick('ui.skip', cfg.ui?.skip, pageFound.skip.map((s) => s.sel).join(',')),
      later: pick('ui.later', cfg.ui?.later, pageFound.later.map((l) => [l.sel, l.open ? sel(l.open) : '', l.close ? sel(l.close) : ''].join('@').replace(/@+$/, '')).join(';')),
      states: pick('ui.states', cfg.ui?.states, pageFound.states.map((s) => `${s.name}@${s.go}@${s.back}`).join(';')),
    };
    pause = pick('dump.pause', cfg.dump?.pause, pageFound?.pause?.sel ?? '');
    const sound = found.sound;

    if (o.discover) { carryAll(); hosting(sound); }

    step('dump', () => { ensurePage(); must('dump', node, [T('dump.mjs'), page, 'out/' + name],
      { SITE: path.join(work, 'out/export'), CHROME: chrome(), VIEW: view, LIVE: liveSign(), WAIT: String(cfg.dump?.wait ?? 3500), PAUSE: pause }); });

    step('page', () => {
      ensurePage();
      // a part that comes with the game (the clock of a race) and not by itself is brought about as the play brought it about
      // and a class the markup works out (class={…}) is measured under each value the play gave it
      const worked = exists(path.join(work, 'game/page-bindings.json')) ? read('game/page-bindings.json').bindings.filter((b) => b.kind === 'attr' && b.name === 'class') : [];
      if (pageFound.later.some((l) => !l.open) || worked.length) playTrace();
      const played = exists(path.join(work, 'game/play-trace.json')) ? classesPlayed(worked, read('game/play-trace.json')) : {};
      must('dump-ui', node, [T('dump-ui.mjs'), page, 'out/' + name, ui.root],
        { SITE: path.join(work, 'out/export'), CHROME: chrome(), VIEW: view, LIVE: liveSign(), SKIP: ui.skip, LATER: ui.later, STATES: ui.states, PLAY: path.join(work, 'game/play-trace.json'), CLASSES: JSON.stringify(played) });
    });

    // the clips are the ones the sound code makes while the scene is played
    step('sound', () => { if (sound && pageFound) playTrace(); });

    step('code', () => {
      carryAll();
      hosting(sound);
      playTrace();
      for (const [f, text] of Object.entries(host.files)) fs.writeFileSync(path.join(work, 'game', f), text);
      // what the making functions hold, for clarity.gd: the play's record, and which file's class each thing is of
      fs.rmSync(path.join(work, 'game/made.json'), { force: true });
      if (takenOf.size) {
        const classes = {};
        for (const [file, taken] of takenOf) { const m = found.files.get(file); for (const fn of Object.keys(taken)) classes[`${m.rel}#${fn}`] = `res://${name}/game/${m.out}`; }
        fs.writeFileSync(path.join(work, 'game/made.json'), JSON.stringify({ ...madeRead(), classes }));
      }
    });

    step('build', () => {
      const shaders = path.join(out, name, 'shaders');
      if (exists(shaders)) for (const f of fs.readdirSync(shaders)) if (f.endsWith('.gdshader')) fs.rmSync(path.join(shaders, f));
      fs.mkdirSync(out, { recursive: true });
      // a scene drawn through a lens: its exposure and film curve go into every shader (its glow is not carried)
      fs.writeFileSync(path.join(work, 'out/build.log'), must('build', node, [path.join(GD, 'tools/build.mjs'), 'out/' + name, out, name, background, title], found.lens ? { LENS: JSON.stringify(found.lens) } : {}));
      if (found.lens?.bloom) result.notProven.push(`the lens's glow (bloom ${found.lens.bloom} over ${found.lens.threshold}) is not carried: its exposure (${found.lens.exposure}) and film curve (${found.lens.tone}) are, in each shader`);
      const game = path.join(out, name, 'game');
      fs.mkdirSync(game, { recursive: true });
      const copyAll = (dir, keep = () => true) => { for (const f of fs.readdirSync(dir)) if (keep(f) && fs.statSync(path.join(dir, f)).isFile()) fs.copyFileSync(path.join(dir, f), path.join(game, f)); };
      copyAll(path.join(GD, 'runtime'));
      // the game's own files the command makes are its own, not the file's (stage 3): the file's are left unused
      const made = Object.values(hostFiles(name)).filter((f) => exists(path.join(work, 'game', f)));
      if (cfg.game) {
        const dir = path.resolve(cfgDir, cfg.game);
        result.unused = made.filter((f) => exists(path.join(dir, f))).map((f) => path.relative(process.cwd(), path.join(dir, f)));
        copyAll(dir, (f) => !made.includes(f));
      }
      copyAll(path.join(work, 'game'), (f) => /\.(gd|json|tscn)$/.test(f));
      const presets = path.join(out, 'export_presets.cfg');
      if (!exists(presets)) fs.writeFileSync(presets, fs.readFileSync(path.join(GD, 'templates/export_presets.cfg'), 'utf8')
        .replaceAll('__NAME__', name).replaceAll('__BUNDLE__', o.bundle ?? cfg.bundle ?? 'org.clarity.' + name.replace(/[^a-z0-9]/gi, '')));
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
      const tests = (cfg.tests ?? []).map((t) => [t, ['--script', `res://${name}/game/${t}.gd`]]);
      if (exists(path.join(out, name, 'game/play-trace.json'))) tests.unshift(['play_test', ['--script', 'res://addons/clarity_import/play_test.gd', '--', name]]);
      else result.notProven.push('no play trace in the project: the carried code was not held to the JavaScript in Godot');
      for (const [t, args] of tests) {
        const r = run('godot test ' + t, godot, ['--headless', '--path', out, ...args]);
        const text = r.stdout + r.stderr;
        const lines = text.split('\n').filter((l) => /^(?!ERROR|WARNING|SCRIPT)[A-Z]{3,}: /.test(l));       // a test's own last word: TRACE: …, PLAY: …
        const errors = text.split('\n').filter((l) => /SCRIPT ERROR|Parse Error/.test(l));
        const pass = (PASS[t] ? PASS[t].test(text) : r.status === 0) && !errors.length;
        result.tests.push({ test: t, pass, line: lines.at(-1) ?? errors[0] ?? `exit ${r.status}` });
        if (!pass) result.ok = false;
      }
    });

    if (o.compare && godot) step('compare', () => {
      ensurePage();
      fs.mkdirSync(path.join(work, 'out/compare'), { recursive: true });
      must('shoot-page', node, [T('shoot-page.mjs'), page, 'out/compare', ui.root], { SITE: path.join(work, 'out/export'), CHROME: chrome(), VIEW: view, LIVE: liveSign() });
      run('godot page capture', godot, ['--path', out, '--resolution', view, '--script', `res://${name}/game/page_capture.gd`, '--', path.join(work, 'out/compare/states.json'), path.join(work, 'out/compare')]);
      run('godot capture', godot, ['--path', out, '--resolution', view, '--script', 'res://addons/clarity_import/capture.gd', '--', `res://${name}/${name}.tscn`, path.join(work, 'out/godot.png')]);
    });
    else if (!o.discover) result.notProven.push('the look was not compared (--compare)');
  } catch (e) {
    result.ok = false;
    result.error = e.message;
  }

  // ── what was found, and where from ──
  const notCarried = [...found.files.values()].filter((n) => n.kind === 'module' && !done.has(n.file)).map((n) => n.rel);
  result.found = {
    name: { value: name, from: fromFile.includes('name') ? cfgName : found.from.name },
    title: { value: title, from: titleFrom ?? cfgName },
    background: { value: background, from: fromFile.includes('background') ? cfgName : found.from.background },
    page, code, notCarried: code.length ? notCarried : null,
    ui: pageFound && { root: pageFound.root, live: pageFound.live, skip: pageFound.skip, later: pageFound.later, states: pageFound.states, pause: pageFound.pause, tried: pageFound.tried, given: ui },
    sound: found.sound && { file: rel(found.sound.file), maker: found.sound.maker, from: found.from.sound },
    lens: found.lens && { ...found.lens, from: found.from.lens },
    play: played && playOf(played, code, path.join(work, 'game')),
    fromFile, ignored: FOUND_NOW.filter((k) => k.split('.').reduce((x, y) => x?.[y], cfg) !== undefined),
    byHand: cfgName && { file: cfgName, game: cfg.game ?? null, tests: cfg.tests ?? [], bundle: cfg.bundle ?? null },
    notes: found.notes, refused,
    host: host && { files: Object.keys(host.files), holder: host.holder, pad: host.pad, states: (pageFound?.states ?? []).map((s) => s.name) },
  };
  if (o.discover && refused.length) result.ok = false;
  result.report = formatExport(result, title);
  return result;
}

/**
 * What the play trace says of itself, and which carried functions it never entered: a function of the scene the play
 * did not enter is named when its file was carried and the GDScript has a function of that name (what was not
 * carried needs no holding).
 */
function playOf(notes, code, gameDir) {
  const gd = new Map(), events = new Map();
  try { for (const e of JSON.parse(fs.readFileSync(path.join(gameDir, 'page-bindings.json'), 'utf8')).events) events.set(e.fn, `on:${e.event} of ${e.part}`); } catch { /* no page */ }
  for (const c of code) { try { gd.set(c.file, fs.readFileSync(path.join(gameDir, c.out), 'utf8')); } catch { /* not written */ } }
  const never = [];
  let unnamed = 0;
  for (const n of notes.never) {
    const text = gd.get(n.file);
    if (text === undefined || n.name === '*') continue;
    if (!n.name) { unnamed++; continue; }
    const said = `${n.file}: ${events.get(n.name) ?? n.name}`;
    if (new RegExp(`func ${n.name}_?\\(`).test(text) && !never.includes(said)) never.push(said);
  }
  return { seed: notes.seed, steps: notes.steps, seconds: notes.seconds, played: notes.played, calls: notes.calls, clips: notes.clips.map((c) => c.file ?? c.name),
    looks: notes.looks, watch: notes.watch, entered: notes.entered, never, unnamed };
}

/** Node's --import hook that lets a scene's modules run outside a browser. */
function pathOfHooks() { return path.join(TOOLS, 'glue-register.mjs'); }

function tail(s, n) { return String(s ?? '').trim().split('\n').slice(-n).join('\n'); }

export function formatExport(r, title = '') {
  const lines = [`${title} → ${r.out}`];
  const f = r.found;
  if (f) {
    const where = (x) => (x.from ? ` (${x.from})` : '');
    lines.push(`  found in the scene: ${f.name.value}${where(f.name)}; "${f.title.value}"${where(f.title)}; ${f.background.value}${where(f.background)}`);
    for (const c of f.code) {
      lines.push(`    ${c.file} → ${c.as} (${c.out}): keeps ${c.keep}${c.modules?.length ? `; calls ${c.modules.join(', ')}` : ''}`);
      if (c.taken) lines.push(`      what it holds is taken from the play, its making not carried (${c.asCode}): ${Object.entries(c.taken).map(([fn, names]) => `${fn}(): ${names.join(', ') || 'nothing'}`).join('; ')}`);
    }
    if (f.notCarried?.length) lines.push(`    imported, never reached by the kept code, not carried: ${f.notCarried.join(', ')}`);
    if (f.ui) {
      const u = f.ui;
      lines.push(`    the page (tried in Node: ${u.tried.clicks} clicks, ${u.tried.keys.length} keys): root ${u.root}; live when ${u.live ? `${u.live.component} calls ${u.live.prop}` : 'it starts (no data-mode)'}`);
      if (u.skip.length) lines.push(`      not the interface: ${u.skip.map((s) => `${s.part} (${s.why})`).join(', ')}`);
      if (u.later.length) lines.push(`      now and then: ${u.later.map((l) => `${l.part}${l.open ? ` (opened by ${l.open}${l.close ? ', closed by ' + l.close : ''})` : ''}`).join(', ')}`);
      lines.push(`      states: ${u.states.map((s) => `${s.name} (${s.go.replace(/\[data-part="([^"]+)"\]/, '$1')}, flips ${s.flips.join(', ') || 'a class'})`).join(', ') || 'none'}`);
      lines.push(`      the dump pauses the scene with: ${u.pause ? `${u.pause.sel ?? 'key ' + u.pause.key} (${u.pause.state}, it changes what the page hands the scene)` : 'nothing (no state changes what the page hands the scene)'}`);
    }
    if (f.sound) lines.push(`    the sound: ${f.sound.from}`);
    if (f.lens) lines.push(`    the lens (${f.lens.from}): exposure ${f.lens.exposure}, the ${f.lens.tone} film curve${f.lens.bloom ? `, a glow of ${f.lens.bloom} over ${f.lens.threshold}` : ''}`);
    if (f.play) {
      const p = f.play;
      lines.push(`    played in Node from seed ${p.seed}: ${p.steps} steps, ${p.seconds} s of play (${Object.entries(p.played).filter(([k]) => k !== 'look' && k !== 'time').map(([k, n]) => `${n} ${k}`).join(', ')}); ${p.calls.camera} calls on the camera, ${p.calls.audio} on the audio, ${p.clips.length} clips written, ${p.watch} things the code changes on what it draws looked at ${p.looks} times`);
      lines.push(`      carried, but never entered by the play (the trace does not hold them): ${p.never.join(', ') || 'none'}${p.unnamed ? `; and ${p.unnamed} functions without a name` : ''}`);
    }
    if (f.host) {
      const h = f.host, p = h.pad, by = (w) => Object.keys(p.pad).filter((k) => p.from[k] === w);
      lines.push(`    the game's own files, made: ${h.files.join(', ')}; the scene is held by ${h.holder.tag} (${h.holder.part}); --state takes ${h.states.join(', ') || 'none'}`);
      lines.push(`      the gamepad: ${padLines(p.pad).join(', ') || 'no button'} (${by('file').length ? `${by('suggested').length ? `${by('suggested').join(', ')} as the page's keys suggest, ` : ''}${by('file').join(', ')} from ${f.byHand?.file ?? 'the file'}` : "as the page's keys suggest"})`);
      lines.push(`      the page's keys no button reaches: ${p.unbound.map((k) => (k === ' ' ? 'Space' : k)).join(', ') || 'none'}`);
      if (p.unknown.length) lines.push(`      not the page's: ${p.unknown.join('; ')}`);
    }
    if (f.fromFile.length) lines.push(`  from ${f.byHand?.file ?? 'the file'} instead of the scene (for the tool to learn): ${f.fromFile.join(', ')}`);
    if (f.ignored.length) lines.push(`  in the file but found in the scene now, not read: ${f.ignored.join(', ')}`);
    if (f.byHand) lines.push(`  still by hand (${f.byHand.file}): ${[f.byHand.game && `the game's files (${f.byHand.game}/)`, f.byHand.tests.length && `${f.byHand.tests.length} tests`, f.byHand.bundle && 'the bundle id'].filter(Boolean).join(', ') || 'nothing'}`);
    for (const n of f.notes ?? []) lines.push(`  note: ${n}`);
    for (const x of f.refused ?? []) lines.push(`  cannot yet: ${x.what}: ${x.why}`);
  }
  if (r.unused?.length) lines.push(`  made by the command now, the file's own left unused (to delete): ${r.unused.join(', ')}`);
  if (r.carried.length) lines.push(`  carried by js2gd: ${r.carried.length} files (${r.carried.join(', ')}), no line refused`);
  if (r.tests.length) {
    const passed = r.tests.filter((t) => t.pass).length;
    lines.push(`  ${r.godot ?? 'Godot'}: ${passed} of ${r.tests.length} tests pass`);
    for (const t of r.tests) lines.push(`    ${t.pass ? 'ok  ' : 'FAIL'} ${t.test}: ${t.line}`);
  }
  if (r.error) lines.push(`  stopped: ${r.error.split('\n').join('\n    ')}`);
  for (const n of r.notProven) lines.push(`  not proven: ${n}`);
  lines.push(`  steps: ${r.steps.map((s) => `${s.step} ${(s.ms / 1000).toFixed(1)} s`).join(', ') || 'none'}${r.pageBuildMs ? ` (the scene's own page built in ${(r.pageBuildMs / 1000).toFixed(1)} s)` : ''}`);
  return lines.join('\n');
}
