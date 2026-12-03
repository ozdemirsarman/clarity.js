/**
 * Clarity.js — `clarity game` and the game tools of `clarity mcp --make` (engine 1.0): a game from one
 * sentence, its bots, its checks. The engine is @clarity-js/engine: the project's own when it has it, else
 * the one beside this package (a checkout of the repository).
 *
 *   clarity game kits                     what each kit makes, its settings, example pitches
 *   clarity game new "<pitch>" [--dir d]  a game from a sentence, played and fitted, written as a folder
 *   clarity game play [dir]               bots play every level; the checks, with what to change
 *   clarity game validate [dir|file]      game.json against its schema: each mistake with its line and fix
 *   clarity game export [dir] --target t  one build, packed: html, itch, web, pwa, desktop, capacitor, quest (game-export.js)
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire, register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HOOKED = Symbol.for('clarity.node-loader');

/** Clarity's own module hooks (one runtime: @ozsarman/clarityjs is this package), registered once per process. */
export function ensureHooks() {
  if (globalThis[HOOKED]) return;
  globalThis[HOOKED] = true;
  register(new URL('./node-loader.js', import.meta.url), { data: { runtime: pathToFileURL(path.join(HERE, 'runtime.js')).href } });
}

const _engines = new Map();
/**
 * The engine's node entry and its main entry, for a project folder.
 * @param {string} [root]
 * @returns {Promise<{ node: any, engine: any, from: string }>}
 */
export async function loadEngine(root = process.cwd()) {
  const key = path.resolve(root);
  if (_engines.has(key)) return _engines.get(key);
  let nodeUrl = null, mainUrl = null, from = '';
  try {
    const req = createRequire(path.join(key, 'package.json'));
    nodeUrl = pathToFileURL(req.resolve('@clarity-js/engine/node')).href;
    mainUrl = pathToFileURL(req.resolve('@clarity-js/engine')).href;
    from = 'the project';
  } catch {
    const here = path.join(HERE, '../packages/clarity-engine/src');
    if (fs.existsSync(path.join(here, 'node.js'))) {
      ensureHooks();
      nodeUrl = pathToFileURL(path.join(here, 'node.js')).href;
      mainUrl = pathToFileURL(path.join(here, 'index.js')).href;
      from = 'Clarity\'s repository';
    }
  }
  if (!nodeUrl) throw new Error('The game engine is not installed here: npm install @clarity-js/engine');
  const out = { node: await import(nodeUrl), engine: await import(mainUrl), from };
  _engines.set(key, out);
  return out;
}

/** A folder or file the agent names, kept inside the project. */
export function inside(root, given = '.') {
  const r = path.resolve(root), p = path.resolve(r, String(given));
  if (p !== r && !p.startsWith(r + path.sep)) throw new Error(`${given} is outside the project (${r}): give a folder inside it`);
  return p;
}

/** The kits, as lines. */
export function formatKits(kits) {
  const out = [];
  for (const k of kits) {
    out.push(`${k.name} — ${k.title}`, `  ${k.describe}`);
    if (k.goals?.length) out.push(`  goals: ${k.goals.join(', ')}`);
    const s = Object.entries(k.settings ?? {});
    if (s.length) out.push(`  settings: ${s.map(([n, v]) => `${n} ${typeof v === 'object' && v ? `${v.value ?? v.default}${v.unit ? ' ' + v.unit : ''}` : v}`).join(', ')}`);
    for (const e of k.examples ?? []) out.push(`  e.g. "${e}"`);
    out.push('');
  }
  return out.join('\n').trimEnd();
}

/** game.json's mistakes, as lines. */
export function formatValidation(v, file = 'game.json') {
  if (v.ok && !v.warnings?.length) return `${file}: no mistakes.`;
  const lines = [v.ok ? `${file}: no mistakes; ${v.warnings.length} remark${v.warnings.length === 1 ? '' : 's'}:` : `${file}: ${v.errors.length} mistake${v.errors.length === 1 ? '' : 's'}:`];
  for (const e of v.errors) lines.push(`  ${e.path || '(top)'}${e.line ? ` (line ${e.line})` : ''}: ${e.message}${e.fix ? ` — ${e.fix}` : ''}`);
  for (const w of v.warnings ?? []) lines.push(`  · ${w.path ? w.path + ': ' : ''}${w.message ?? w}`);
  return lines.join('\n');
}

/** Validate a game folder, a game.json file, or the text of one. */
export async function validateGameAt({ root = process.cwd(), dir, file, text } = {}) {
  const { engine } = await loadEngine(root);
  let name = 'game.json';
  if (text == null) {
    let p = inside(root, file ?? dir ?? '.');
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'game.json');
    if (!fs.existsSync(p)) throw new Error(`No game.json at ${path.relative(root, p) || p}: make one with clarity game new "<a sentence>"`);
    text = fs.readFileSync(p, 'utf8');
    name = path.relative(root, p) || p;
  }
  const v = engine.validateGame(text);
  const { game, ...rest } = v;
  return { file: name, ...rest };
}

const opt = (args, name, fallback) => { const i = args.indexOf('--' + name); return i >= 0 && args[i + 1] !== undefined && !args[i + 1].startsWith('--') ? args[i + 1] : fallback; };
const VALUED = new Set(['dir', 'kit', 'goal', 'style', 'seeds', 'bots', 'seconds', 'turns', 'rounds', 'target', 'out']);
const positional = (args) => args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && VALUED.has(args[i - 1].slice(2))));

export const GAME_USAGE = `Usage:
  clarity game kits [--json]                                  What each kit makes, its settings, example pitches
  clarity game new "<pitch>" [--dir folder] [--kit k] [--goal g] [--style s] [--seeds 4] [--force] [--json]
                                                              A game from one sentence, played by bots and fitted, written as a folder
  clarity game play [folder] [--seeds 6] [--bots random,greedy,planner] [--json]
                                                              Bots play every level: finish rate, time, deaths; the checks, with what to change
  clarity game validate [folder|game.json] [--json]           game.json against its schema: each mistake with its line and what to write
  clarity game export [folder] --target html|itch|web|pwa|desktop|capacitor|quest [--out dist/<target>] [--json]
                                                              The game packed for where it goes: one HTML file, an itch.io zip, an installable page, a desktop or phone shell`;

/** `clarity game …`: returns the exit code. */
export async function gameCommand(args, { log = console.log, err = console.error } = {}) {
  const [sub, ...rest] = args;
  const json = rest.includes('--json');
  const out = (o) => log(JSON.stringify(o, null, 2));
  try {
    if (sub === 'kits') {
      const { engine } = await loadEngine();
      const kits = engine.kits();
      json ? out(kits) : log(formatKits(kits));
      return 0;
    }
    if (sub === 'new') {
      const pitch = positional(rest).join(' ').trim();
      if (!pitch) { err('Say what the game is: clarity game new "A calm marbling puzzle for one finger"'); return 1; }
      const { node } = await loadEngine();
      const made = await node.createGame({ pitch, dir: opt(rest, 'dir', undefined), kit: opt(rest, 'kit', undefined), goal: opt(rest, 'goal', undefined), style: opt(rest, 'style', undefined), seeds: Number(opt(rest, 'seeds', 4)), overwrite: rest.includes('--force') });
      if (json) { out({ dir: made.dir, files: made.files, game: made.game, report: made.report, rounds: made.rounds }); return made.report.ok ? 0 : 1; }
      log(`"${made.game.title}" (${made.game.kit}, ${made.game.look.style}) in ${path.relative(process.cwd(), made.dir) || '.'}/: ${made.files.join(', ')}`);
      for (const r of made.rounds) log(`  fitted: ${r.fixed.join('; ')}`);
      log(node.formatReport(made.report));
      log(`\nRun it: cd ${path.relative(process.cwd(), made.dir) || '.'} && npm install && npm run dev`);
      return made.report.ok ? 0 : 1;
    }
    if (sub === 'play') {
      const dir = positional(rest)[0] ?? '.';
      const { node } = await loadEngine();
      const bots = opt(rest, 'bots', null)?.split(',').map((s) => s.trim()).filter(Boolean);
      const report = await node.playGame(dir, { seeds: Number(opt(rest, 'seeds', 6)), ...(bots ? { bots } : {}), ...(opt(rest, 'seconds', null) ? { seconds: Number(opt(rest, 'seconds')) } : {}) });
      json ? out(report) : log(node.formatReport(report));
      return report.ok ? 0 : 1;
    }
    if (sub === 'validate') {
      const p = positional(rest)[0] ?? '.';
      const v = await validateGameAt({ root: process.cwd(), dir: p });
      json ? out(v) : log(formatValidation(v, v.file));
      return v.ok ? 0 : 1;
    }
    if (sub === 'export') {
      const dir = positional(rest)[0] ?? '.';
      const targets = (opt(rest, 'target', null) ?? 'html').split(',').map((t) => t.trim()).filter(Boolean);
      const results = [];
      for (const target of targets) results.push(await exportFolder({ root: process.cwd(), dir, target, out: targets.length === 1 ? opt(rest, 'out', undefined) : undefined }));
      if (json) out(results.length === 1 ? results[0] : results);
      else for (const r of results) log(formatExport(r, process.cwd()));
      return 0;
    }
    log(GAME_USAGE);
    return sub && sub !== 'help' && sub !== '--help' ? 1 : 0;
  } catch (e) {
    if (json) out({ ok: false, error: e.message });
    else err(e.message);
    return 1;
  }
}

/** Export a game folder (game-export.js) with its look's colours for the icons and the window. */
export async function exportFolder({ root = process.cwd(), dir = '.', target, out } = {}) {
  const folder = inside(root, dir);
  const { engine } = await loadEngine(root);
  const game = JSON.parse(fs.readFileSync(path.join(folder, 'game.json'), 'utf8'));
  const { exportGame } = await import('./game-export.js');
  return exportGame({ dir: folder, target, out: out ? inside(root, out) : undefined, look: engine.lookOf?.(game) ?? null });
}

export function formatExport(r, cwd = process.cwd()) {
  const size = (b) => (b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : (b / 1e3).toFixed(1) + ' kB');
  const total = r.files.reduce((n, f) => n + f.bytes, 0);
  const shown = r.files.length > 6 ? [...r.files.slice(0, 5).map((f) => `  ${f.name}  ${size(f.bytes)}`), `  … ${r.files.length - 5} more`] : r.files.map((f) => `  ${f.name}  ${size(f.bytes)}`);
  const next = { html: 'Open it in a browser, or send it: it needs nothing else.', itch: 'Upload it to itch.io as an HTML game (Kind of project: HTML; "This file will be played in the browser").', web: 'Put the folder on any static host.', pwa: 'Serve it over https: the browser offers to install it.', quest: 'Serve it over https and open it in the Quest\'s browser.', desktop: 'npm install && npm start in it.', capacitor: 'npm install && npx cap add android in it.' }[r.target];
  return [`${r.target}: ${path.relative(cwd, r.out) || '.'}/ (${size(total)}, built with ${r.by})`, ...shown, `  ${next}`].join('\n');
}

// ─── the tools of clarity mcp --make ─────────────────────────────────────────

const obj = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const DIR = { type: 'string', description: 'The game\'s folder, from the project\'s root (".").' };

export const GAME_TOOLS = [
  { name: 'game_kits', title: 'Game kits', description: 'The kits Clarity\'s game engine makes games from (puzzle-grid: match, push, lights, slide; platformer; blank for rules of your own): what each gives, its settings and goals, example pitches. Read it before game_new when you are not sure which kit fits.', inputSchema: obj({}), annotations: { readOnlyHint: true } },
  { name: 'game_new', title: 'Make a game', description: 'A game from one sentence (the pitch): the engine picks the kit, the goal and the look, makes levels it has checked can be finished, has bots play them and fits what fails (moves, targets, time), then writes the folder: game.json, rules.js, index.html, main.js, package.json, README. It answers with the bots\' report. Change game.json or rules.js after, then game_validate and game_play.', inputSchema: obj({ pitch: { type: 'string', description: 'What the game is, in a sentence: "Push the tea glasses onto the tray marks", "A short platformer across neon rooftops".' }, dir: { type: 'string', description: 'The folder to write, from the project\'s root (a folder named after the title).' }, kit: { type: 'string', enum: ['puzzle-grid', 'platformer'], description: 'Which kit (read from the pitch).' }, goal: { type: 'string', enum: ['match', 'push', 'lights', 'slide'], description: 'puzzle-grid only: which goal (read from the pitch).' }, style: { type: 'string', description: 'The look: flat, pastel, pixel, neon-night, ink-sketch, toy-plastic, paper-marbling (read from the pitch).' }, overwrite: { type: 'boolean', description: 'Write over a game already in the folder.' } }, ['pitch']) },
  { name: 'game_validate', title: 'Validate game.json', description: 'game.json against the engine\'s schema: each mistake with its path, its line and what to write instead. Give the folder (or the text of a game.json). After every change to game.json.', inputSchema: obj({ dir: DIR, text: { type: 'string', description: 'Or the text of a game.json.' } }), annotations: { readOnlyHint: true } },
  { name: 'game_export', title: 'Export a game', description: 'Pack the game in the folder for where it goes, from one build (the project\'s Vite, or esbuild): html (one file that opens offline), itch (a zip for itch.io), web (a static folder), pwa (installable), desktop (an Electron shell), capacitor (a phone app\'s www/), quest (installable on the Quest\'s browser). Run npm install in the game\'s folder first.', inputSchema: obj({ dir: DIR, target: { type: 'string', enum: ['html', 'itch', 'web', 'pwa', 'desktop', 'capacitor', 'quest'], description: 'Where it goes (html).' }, out: { type: 'string', description: 'The folder to write, from the project\'s root (the game\'s dist/<target>).' } }) },
  { name: 'game_play', title: 'Play a game with bots', description: 'Bots (random, greedy, planner) play every level of the game in the folder on several seeds: how often each finishes, in how long, where they die; and the game\'s checks (it does not break, every level can be finished, it gets harder, it is not finished by chance), each failing one with the smallest change that makes it pass. Before you hand a game over.', inputSchema: obj({ dir: DIR, seeds: { type: 'integer', minimum: 1, maximum: 24, description: 'Games per bot per level (6).' }, bots: { type: 'array', items: { type: 'string', enum: ['random', 'greedy', 'planner'] }, description: 'Which bots (the game\'s checks.bots).' } }), annotations: { readOnlyHint: true } },
];

/** A game tool's call → { text, data, error } */
export async function callGameTool(name, args = {}, root = process.cwd()) {
  const { node, engine } = await loadEngine(root);
  if (name === 'game_kits') { const kits = engine.kits(); return { text: formatKits(kits), data: { kits } }; }
  if (name === 'game_validate') {
    const v = await validateGameAt({ root, dir: args.dir, text: args.text });
    return { text: formatValidation(v, v.file), data: v, error: !v.ok };
  }
  if (name === 'game_play') {
    const dir = inside(root, args.dir ?? '.');
    const report = await node.playGame(dir, { seeds: args.seeds ?? 6, ...(args.bots?.length ? { bots: args.bots } : {}) });
    return { text: node.formatReport(report), data: report, error: !report.ok };
  }
  if (name === 'game_export') {
    const r = await exportFolder({ root, dir: args.dir ?? '.', target: args.target ?? 'html', out: args.out });
    return { text: formatExport(r, root), data: { ...r, out: path.relative(root, r.out) } };
  }
  if (name === 'game_new') {
    if (!String(args.pitch ?? '').trim()) throw new Error('Say what the game is: a pitch of one sentence.');
    const made = await node.createGame({ pitch: args.pitch, ...(args.dir ? { dir: inside(root, args.dir) } : { base: root }), kit: args.kit, goal: args.goal, style: args.style, overwrite: !!args.overwrite });
    inside(root, made.dir);
    const rel = path.relative(root, made.dir) || '.';
    const text = [`"${made.game.title}" (${made.game.kit}, ${made.game.look.style}) written to ${rel}/: ${made.files.join(', ')}.`, ...made.rounds.map((r) => `Fitted: ${r.fixed.join('; ')}`), '', node.formatReport(made.report), '', `To see it: cd ${rel} && npm install && npm run dev, then clarity_look at the dev server's address. The page's __clarity_ai__ contract lets an agent read the state and play it.`].join('\n');
    return { text, data: { dir: rel, files: made.files, game: made.game, report: made.report, rounds: made.rounds }, error: !made.report.ok };
  }
  throw new Error('No game tool ' + name);
}
