// @clarity-js/engine/node — a game as a folder: game.json, rules.js and a page that plays it.

import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { newGame, fit, loadGame, play, validateGame } from './index.js';

const exists = (p) => access(p).then(() => true, () => false);

/** game.json (its text too, for lines in mistakes) and what rules.js exports. */
export async function readGame(dir) {
  const root = resolve(dir);
  const text = await readFile(join(root, 'game.json'), 'utf8');
  const v = validateGame(text);
  let rules = {};
  const file = v.game?.rules ?? 'rules.js';
  if (await exists(join(root, file))) rules = (await import(pathToFileURL(join(root, file)).href + '?t=' + Date.now())).default ?? {};
  return { dir: root, text, validation: v, game: v.game, rules };
}

/**
 * A new game from a pitch, played and fitted, written as a folder you can run (npm install && npm run dev):
 * `dir` (from `base`, the working folder unless given), or a folder named after the game's title.
 * → { dir, game, report, rounds, files }
 */
export async function createGame({ pitch, dir, base = '.', kit, goal, style, seeds = 4, overwrite = false } = {}) {
  const made = newGame({ pitch, kit, goal, style });
  const fitted = fit(made.game, {}, { seeds });
  const slug = fitted.game.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const root = resolve(base, dir ?? (slug || 'game'));
  if (!overwrite && await exists(join(root, 'game.json'))) throw new Error(`${root} already has a game.json (give another folder, or overwrite)`);
  await mkdir(root, { recursive: true });
  const g = fitted.game;
  const files = {
    'game.json': JSON.stringify(g, null, 2) + '\n',
    'rules.js': made.rules,
    'index.html': `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>${g.title.replace(/[<&]/g, '')}</title>\n<link rel="stylesheet" href="/style.css">\n</head>\n<body>\n<div id="app"></div>\n<script type="module" src="/main.js"></script>\n</body>\n</html>\n`,
    'style.css': 'html, body, #app { margin: 0; height: 100%; }\n',
    'main.js': `import { mountGame } from '@clarity-js/engine/view'\nimport game from './game.json'\nimport rules from './rules.js'\n\nconst app = document.getElementById('app')\nmountGame(app, game, rules)\napp.firstElementChild?.focus()\n`,
    'package.json': JSON.stringify({ name: root.split(/[\\/]/).pop(), private: true, type: 'module', scripts: { dev: 'vite', build: 'vite build', play: 'clarity game play .' }, dependencies: { '@ozsarman/clarityjs': '^1.15.0', '@clarity-js/engine': '^1.0.0' }, devDependencies: { vite: '^5.0.0' } }, null, 2) + '\n',
    'README.md': `# ${g.title}\n\n${g.pitch}\n\nMade with the ${g.kit} kit of Clarity's engine. \`npm install\`, then \`npm run dev\`. The rules: game.json and rules.js. \`npx clarity game play .\` has the bots play every level and says what to change.\n`,
  };
  for (const [name, text] of Object.entries(files)) await writeFile(join(root, name), text);
  return { dir: root, game: g, report: fitted.report, rounds: fitted.rounds, files: Object.keys(files) };
}

/** Bots play a game folder. */
export async function playGame(dir, options = {}) {
  const r = await readGame(dir);
  if (!r.validation.ok) return { ok: false, validation: r.validation };
  return play(loadGame(r.game, r.rules), options);
}

/** The report of play(), as lines a person or an agent reads. */
export function formatReport(report) {
  if (report.validation) return ['game.json has mistakes:', ...report.validation.errors.map((e) => `  ${e.path || '(top)'}${e.line ? ` (line ${e.line})` : ''}: ${e.message}${e.fix ? ` — ${e.fix}` : ''}`)].join('\n');
  const lines = [`${report.ok ? 'Ready' : 'Not ready'}: "${report.title}" (${report.kit})`];
  for (const l of report.levels) lines.push(`  ${l.id}: ` + Object.entries(l.bots).map(([b, v]) => `${b} ${Math.round(v.rate * 100)}%${v.time != null ? ` in ${v.time}s` : v.moves != null ? ` in ${v.moves} moves` : ''}`).join(', ') + (l.deaths.length ? `; deaths at ${[...new Set(l.deaths.map((d) => `x ${Math.round(d.x)} (${d.why})`))].slice(0, 4).join(', ')}` : ''));
  for (const c of report.checks) lines.push(`  ${c.pass ? '✓' : c.soft ? '·' : '✗'} ${c.name}: ${c.why}${c.fix ? ` — fix: ${c.fix.say}` : ''}`);
  return lines.join('\n');
}
