/**
 * Clarity.js — `clarity mcp --make` (1.15): tools for an agent that builds with Clarity.
 *
 *   clarity_docs      the language reference, by topic: the sections that answer it
 *   clarity_validate  a component (its text, or a file of the project): what does not compile, with line,
 *                     column and what to write instead; the linter's remarks; what a strict CSP refuses
 *   clarity_run       render a component on the server as a page would (server components waited for):
 *                     its HTML, what it warned, what its contract lets an agent read
 *   clarity_look      open an address in a headless browser: a picture, the console's errors, and what is
 *                     on the page in words
 *   game_kits, game_new, game_validate, game_play
 *                     the game engine (@clarity-js/engine): a game from a sentence, its schema, its bots (game-cli.js)
 *
 * Node only. clarity_look needs Chrome, Chromium or Edge on the machine (nothing is downloaded).
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ensureHooks, GAME_TOOLS } from './game-cli.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const obj = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const SOURCE = { type: 'string', description: 'The component\'s text (a whole .clarity file).' };
const FILE = { type: 'string', description: 'Or a .clarity file of the project, from its root.' };

export const MAKE_TOOLS = [
  { name: 'clarity_docs', title: 'The language reference', description: 'Search Clarity\'s language reference (the same text as clarity-js.com/llms.txt) and get the sections that answer a topic: syntax, a built-in tag, a package, a pattern. Ask before writing code you are not sure of. Without a topic: the list of sections.', inputSchema: obj({ topic: { type: 'string', description: 'What to look up: "list key", "server component", "<defer>", "bind:value", "charts tooltip"…' }, limit: { type: 'integer', minimum: 1, maximum: 8, description: 'How many sections (3).' } }), annotations: { readOnlyHint: true } },
  { name: 'clarity_validate', title: 'Validate a component', description: 'Compile a component without writing anything: every error with its line, column and what to write instead, the linter\'s remarks, and what a strict Content-Security-Policy would refuse. Give its text, or a file. Fix everything it says before you run it.', inputSchema: obj({ source: SOURCE, file: FILE, filename: { type: 'string', description: 'The name to give the text (A.clarity): it names the component\'s scope.' } }), annotations: { readOnlyHint: true } },
  { name: 'clarity_run', title: 'Run a component on the server', description: 'Render a component the way a server would (server components are waited for): the HTML it makes, what it warned or threw, and what its ai: contract lets an agent read. A file runs with its imports; a text runs on its own. Server components really load their data.', inputSchema: obj({ source: SOURCE, file: FILE, component: { type: 'string', description: 'Which component of the file (its last one).' }, props: { type: 'object', description: 'The props to give it.' } }) },
  { name: 'clarity_look', title: 'Look at a page', description: 'Open an address (the dev server: http://localhost:5173/…) in a headless browser of this machine, in a clean profile: a picture of it, the errors in its console, and what is on it in words. For how it looks, after you change something.', inputSchema: obj({ url: { type: 'string', description: 'The address. Only this machine: localhost, 127.0.0.1 or [::1].' }, width: { type: 'integer', minimum: 200, maximum: 3840, description: '1280' }, height: { type: 'integer', minimum: 200, maximum: 2160, description: '800' }, wait: { type: 'integer', minimum: 0, maximum: 20000, description: 'Milliseconds to wait after it loads (800).' } }, ['url']), annotations: { readOnlyHint: true } },
  ...GAME_TOOLS,
];

// ─── clarity_docs ────────────────────────────────────────────────────────────

let _sections = null;
/** The reference cut into sections: each heading, and each paragraph that starts with a bold title. */
export function docSections() {
  if (_sections) return _sections;
  const dir = path.join(HERE, '../skills/clarity');
  const files = [path.join(dir, 'references/language.md'), path.join(dir, 'references/recipes.md'), path.join(dir, 'references/porting.md'), path.join(dir, 'SKILL.md')].filter((f) => fs.existsSync(f));
  const out = [];
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    let cur = null, heading = '', inCode = false;
    const flush = () => { if (cur && cur.text.trim()) out.push({ ...cur, text: cur.text.trim() }); cur = null; };
    for (const line of text.split('\n')) {
      if (/^```[\w-]*\s*$/.test(line)) inCode = !inCode;
      const h = (!inCode || /^#{2,3} [0-9A-Z]/.test(line)) && /^(#{1,4})\s+(.*)$/.exec(line);
      if (h && inCode) inCode = false;              // a heading ends a fence left open
      const bold = !inCode && /^\*\*([^*]{2,80}?)\.?\*\*/.exec(line);
      if (h) { flush(); heading = h[2].trim(); cur = { title: heading, file: path.basename(f), text: line + '\n' }; continue; }
      if (bold && (!cur || cur.text.split('\n').length > 2)) { flush(); cur = { title: (heading ? heading + ' › ' : '') + bold[1].replace(/\s*\([^)]*\)$/, '').trim(), file: path.basename(f), text: line + '\n' }; continue; }
      if (!cur) cur = { title: heading || path.basename(f), file: path.basename(f), text: '' };
      cur.text += line + '\n';
    }
    flush();
  }
  return (_sections = out);
}

const words = (s) => String(s).toLowerCase().match(/[a-z0-9:<>@./-]+/g) ?? [];

export function searchDocs(topic, limit = 3) {
  const all = docSections();
  if (!topic || !String(topic).trim()) return { index: all.map((s) => s.title), sections: [] };
  const q = [...new Set(words(topic).flatMap((w) => [w, w.replace(/^<|>$/g, '')]))].filter((w) => w.length > 1);
  const exact = String(topic).toLowerCase().trim();
  const scored = all.map((s) => {
    const t = s.title.toLowerCase(), body = s.text.toLowerCase();
    let score = 0;
    for (const w of q) {
      if (t.includes(w)) score += 6;
      let i = -1, n = 0;
      while ((i = body.indexOf(w, i + 1)) >= 0 && n < 12) n++;
      score += n;
    }
    if (body.includes(exact)) score += 8;
    if (t.includes(exact)) score += 12;
    return { s, score: score / Math.sqrt(1 + s.text.length / 1500) };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, limit);
  return { sections: scored.map(({ s }) => ({ title: s.title, file: s.file, text: s.text.length > 3500 ? s.text.slice(0, 3500) + '\n…' : s.text })) };
}

// ─── clarity_validate ────────────────────────────────────────────────────────

function readGiven({ source, file }, root) {
  if (typeof source === 'string' && source.trim()) return { text: source, name: null };
  if (typeof file === 'string' && file) {
    const full = path.resolve(root, file);
    if (full !== root && !full.startsWith(root + path.sep)) throw new Error(`${file} is outside the project`);
    if (!fs.existsSync(full)) throw new Error(`No file ${file} in the project`);
    return { text: fs.readFileSync(full, 'utf8'), name: full };
  }
  throw new Error('Give the component\'s text (source) or a file of the project (file).');
}

export async function validate(args, root) {
  const { compile, lintCode } = await import('./index.js');
  const { checkCSPText } = await import('./csp-check.js');
  const { text, name } = readGiven(args, root);
  const filename = name ?? args.filename ?? 'Component.clarity';
  const problems = [];
  let compiled = true, code = null;
  try { code = compile(text, { filename, runtimePath: '@ozsarman/clarityjs/runtime' }).code; } catch (e) {
    compiled = false;
    problems.push({ severity: 'error', rule: 'compile', line: e.line ?? e.loc?.line ?? null, column: e.col ?? e.column ?? e.loc?.col ?? null, message: String(e.message).replace(/^\[Clarity[^\]]*\]\s*/, '') });
  }
  if (compiled) {
    let lint = null;
    try { lint = lintCode(text, { filename }); } catch { /* the compiler has spoken */ }
    for (const i of lint?.issues ?? []) problems.push({ severity: i.severity === 'warn' ? 'warning' : i.severity, rule: i.rule, line: i.line, column: i.column, message: i.message });
    for (const f of checkCSPText(text, filename)) problems.push({ severity: f.severity, rule: 'csp/' + f.rule, line: f.line, column: f.col, message: f.message });
  }
  const errors = problems.filter((p) => p.severity === 'error').length;
  return { ok: errors === 0, compiled, errors, warnings: problems.length - errors, problems, size: code ? code.length : 0 };
}

// ─── clarity_run ─────────────────────────────────────────────────────────────

let _run = 0;
const hook = ensureHooks;

export async function run(args, root) {
  hook();
  const { text, name } = readGiven(args, root);
  const v = ++_run;
  let url;
  if (name) url = pathToFileURL(name).href + `?clarity-run=${v}`;
  else {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-run-'));
    const f = path.join(dir, (args.filename ?? 'Component').replace(/\.clarity$/, '') + '.clarity');
    fs.writeFileSync(f, text);
    url = pathToFileURL(f).href + `?clarity-run=${v}`;
  }
  const said = [];
  const keep = { warn: console.warn, error: console.error, log: console.log };
  console.warn = (...a) => said.push({ level: 'warn', text: a.map(String).join(' ') });
  console.error = (...a) => said.push({ level: 'error', text: a.map(String).join(' ') });
  console.log = (...a) => said.push({ level: 'log', text: a.map(String).join(' ') });
  try {
    const mod = await import(url);
    const comps = Object.entries(mod).filter(([k, f]) => typeof f === 'function' && /^[A-Z]/.test(k));
    const Comp = args.component ? mod[args.component] : mod.default ?? comps.at(-1)?.[1];
    if (typeof Comp !== 'function') throw new Error(args.component ? `No component ${args.component} in it (it has ${comps.map(([k]) => k).join(', ') || 'none'})` : 'It exports no component.');
    const { renderServer } = await import('./ssr.js');
    const t0 = performance.now();
    const out = await renderServer(Comp, args.props ?? {}, { ctx: { url: '/', path: '/', params: {}, query: {}, cookies: {}, locals: {}, setStatus() {}, setHeader() {}, appendHeader() {} } });
    return { ok: !said.some((s) => s.level === 'error'), html: out.html, state: out.state, islands: out.islands, passes: out.passes, ms: Math.round(performance.now() - t0), console: said };
  } catch (e) {
    return { ok: false, error: String(e?.message ?? e).replace(/\n\s+at [\s\S]*$/, ''), console: said };
  } finally { Object.assign(console, keep); }
}

// ─── clarity_look ────────────────────────────────────────────────────────────

let _browser = null;
const local = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(x.hostname); } catch { return false; } };

export async function look(args) {
  if (!local(args.url)) throw new Error('clarity_look opens only this machine\'s pages (localhost, 127.0.0.1, [::1]): start the dev server and give its address.');
  const { launch } = await import('./cdp.js');
  _browser ??= await launch();
  const ctx = await _browser.context();
  try {
    const page = await ctx.page({ width: args.width ?? 1280, height: args.height ?? 800 });
    const problems = [];
    page.on('console', ({ type, text }) => { if (type === 'error' || (type === 'warn' && /\[Clarity/.test(text))) problems.push(`${type}: ${text}`); });
    page.on('error', ({ text }) => problems.push('uncaught: ' + text));
    await page.goto(args.url);
    await page.evaluate(`new Promise((ok) => document.readyState === 'complete' ? ok() : addEventListener('load', () => ok(), { once: true }))`);
    await new Promise((r) => setTimeout(r, args.wait ?? 800));
    const png = await page.screenshot();
    const outline = await page.evaluate(() => {
      const pick = (sel, f) => [...document.querySelectorAll(sel)].slice(0, 30).map(f).filter(Boolean);
      const t = (el) => (el.innerText || el.getAttribute('aria-label') || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 80);
      return {
        title: document.title,
        headings: pick('h1, h2, h3', (h) => `${h.tagName.toLowerCase()}: ${t(h)}`),
        buttons: pick('button, [role="button"], a[href]', (b) => t(b) && `${b.tagName === 'A' ? 'link' : 'button'}: ${t(b)}`),
        fields: pick('input, textarea, select', (f) => `${f.type || f.tagName.toLowerCase()} ${f.name || f.id || ''}: ${f.value ?? ''}`.trim()),
        canvases: document.querySelectorAll('canvas').length,
        hydrated: !!document.querySelector('[data-clarity-hydrated]'),
      };
    });
    await page.close();
    return { png: png.toString('base64'), problems, outline, browser: _browser.version };
  } finally { await ctx.close(); }
}

export async function closeMake() {
  if (_browser) { const b = _browser; _browser = null; await b.close(); }
}
