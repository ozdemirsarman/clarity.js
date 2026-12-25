#!/usr/bin/env node
/**
 * The documents an AI reads to write Clarity.js: are they true?
 *
 *   node scripts/check-skills.mjs            check, exit 1 on a problem
 *   node scripts/check-skills.mjs --write    also write the files made from others
 *
 * What is checked, in skills/**.md and llms.txt:
 *   1. every ```clarity block that holds a component compiles;
 *   2. every `import { a, b } from '@ozsarman/clarityjs…'` (and '@clarity-js/gl', '/audio', '/ui', '/port', '/forms', '/i18n', '/ssr', '/testing', '/ai', '/engine', '/mobile')
 *      in any code block names a path the package exports and names that module has;
 *   3. every relative link to a file points at a file that is there;
 *   4. the files made from others are up to date:
 *        skills/clarity/references/language.md   = llms.txt (the language, for an agent with the skill)
 *        website/public/llms.txt                  = llms.txt (served at clarity-js.com/llms.txt)
 *        website/src/lint-rules.json              = the linter's rules (listed on the site's Editor & lint page)
 *        website/public/clarity-skill.txt         = the clarity skill and its references in one file,
 *                                                   for an assistant that has no skills folder. It is
 *                                                   markdown under a .txt name on purpose: a server
 *                                                   that does not know .md sends it as binary data,
 *                                                   and an assistant that fetches it then reads nothing.
 *        website/public/clarity-skill.md          = the same file, to download.
 */

import { RULES } from '../src/linter.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { compile } from '../src/universal.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (f) => path.relative(ROOT, f).replace(/\\/g, '/');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

/**
 * The `typescript` module, for the samples fenced as `clarity-ts` (a component written in TypeScript):
 * beside the compiler CLARITY_TSC names, in this repository, in website/, or wherever Node finds it.
 * Without one those samples are not compiled, and that is said.
 */
function findTypeScript() {
  const places = [process.env.CLARITY_TSC && fs.existsSync(process.env.CLARITY_TSC) ? path.dirname(fs.realpathSync(process.env.CLARITY_TSC)) : null, ROOT, path.join(ROOT, 'website')].filter(Boolean);
  for (const from of places) { try { return createRequire(path.join(from, 'x.js'))('typescript'); } catch { /* not there */ } }
  return null;
}
const typescript = findTypeScript();
export const skipped = { typed: 0 };

const PACKAGES = {
  '@ozsarman/clarityjs': '.',
  '@clarity-js/gl': 'packages/clarity-gl',
  '@clarity-js/audio': 'packages/clarity-audio',
  '@clarity-js/ui': 'packages/clarity-ui',
  '@clarity-js/port': 'packages/clarity-port',
  '@clarity-js/forms': 'packages/clarity-forms',
  '@clarity-js/mobile': 'packages/clarity-mobile',
  '@clarity-js/i18n': 'packages/clarity-i18n',
  '@clarity-js/ssr': 'packages/clarity-ssr',
  '@clarity-js/testing': 'packages/clarity-testing',
  '@clarity-js/ai': 'packages/clarity-ai',
  '@clarity-js/engine': 'packages/clarity-engine',
};

/** The documents: every markdown file of the skill pack, and llms.txt. */
export function documents() {
  return [...walk(path.join(ROOT, 'skills')).filter((f) => f.endsWith('.md')).map(rel).sort(), 'llms.txt'];
}

/** The fenced code blocks of a markdown text: [{ lang, code, line }]. */
export function blocks(text) {
  const out = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const open = /^\s*```([\w-]*)\s*$/.exec(lines[i]);
    if (!open) continue;
    const start = i + 1;
    let j = start;
    while (j < lines.length && !/^\s*```\s*$/.test(lines[j])) j++;
    out.push({ lang: open[1], code: lines.slice(start, j).join('\n'), line: start + 1 });
    i = j;
  }
  return out;
}

const CORE = '@ozsarman/clarityjs';
const copies = new Map();
/**
 * A package that imports the core by name cannot be loaded from this repository as it is (the
 * core is the repository, not a dependency in node_modules). So: a copy of its src/ in a
 * temporary folder, with every '@ozsarman/clarityjs/…' pointed at the file here.
 */
async function beside(pkg) {
  if (copies.has(pkg)) return copies.get(pkg);
  const from = path.join(ROOT, PACKAGES[pkg]);
  const to = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-skills-'));
  const core = JSON.parse(read('package.json')).exports;
  const here = (sub) => {
    const entry = core[sub ? './' + sub : '.'];
    return entry ? pathToFileURL(path.join(ROOT, entry.import ?? entry.default)).href : null;
  };
  for (const file of walk(from).filter((f) => !f.includes(`${path.sep}node_modules${path.sep}`))) {
    const out = path.join(to, path.relative(from, file));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    if (!file.endsWith('.js')) { fs.copyFileSync(file, out); continue; }
    fs.writeFileSync(out, fs.readFileSync(file, 'utf8').replace(/(['"])@ozsarman\/clarityjs(?:\/([\w-]+))?\1/g, (all, q, sub) => (here(sub) ? JSON.stringify(here(sub)) : all)));
  }
  process.on('exit', () => fs.rmSync(to, { recursive: true, force: true }));
  copies.set(pkg, to);
  return to;
}

const exportsOf = new Map();
/** The names a package path exports, or a string that says why it has none. */
async function namesOf(spec) {
  if (exportsOf.has(spec)) return exportsOf.get(spec);
  const pkg = Object.keys(PACKAGES).find((p) => spec === p || spec.startsWith(p + '/'));
  const dir = path.join(ROOT, PACKAGES[pkg]);
  const map = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).exports;
  const key = spec === pkg ? '.' : '.' + spec.slice(pkg.length);
  const entry = map[key];
  let found;
  if (!entry) found = `"${spec}" is not a path the package exports`;
  else {
    const file = path.join(pkg === CORE ? dir : await beside(pkg), typeof entry === 'string' ? entry : entry.import ?? entry.default);
    try { found = new Set(Object.keys(await import(pathToFileURL(file).href))); }
    catch (e) { found = `"${spec}" could not be loaded here (${String(e.message).split('\n')[0]})`; }
  }
  exportsOf.set(spec, found);
  return found;
}

const IMPORT = /import\s*(?:([\w$]+)\s*,?\s*)?(?:\{([^}]*)\})?\s*from\s*['"]((?:@ozsarman\/clarityjs|@clarity-js\/(?:gl|audio|ui|port|forms|i18n|ssr|testing|ai))(?:\/[\w-]+)?)['"]/g;

/** One document's problems. */
export async function checkDocument(file) {
  const problems = [];
  const text = read(file);
  const stats = { components: 0, imports: 0, links: 0 };

  for (const block of blocks(text)) {
    // 1. components compile
    if ((block.lang === 'clarity' || block.lang === 'clarity-ts') && /^\s*component\s+\w+/m.test(block.code)) {
      const typed = block.lang === 'clarity-ts';
      if (typed && !typescript) skipped.typed++;
      else {
        stats.components++;
        try { compile(block.code, { filename: `${file}:${block.line}.clarity`, typescript: typed ? typescript : undefined }); }
        catch (e) { problems.push(`${file}:${block.line}: the component does not compile: ${String(e.message).split('\n')[0]}`); }
      }
    }
    // 2. imports exist
    if (!['clarity', 'clarity-ts', 'js', 'javascript', 'ts', 'typescript', 'jsx', ''].includes(block.lang)) continue;
    for (const m of block.code.matchAll(IMPORT)) {
      const [, def, named, spec] = m;
      const names = await namesOf(spec);
      if (typeof names === 'string') { problems.push(`${file}:${block.line}: ${names}`); continue; }
      const wanted = (named ?? '').split(',').map((n) => n.trim().split(/\s+as\s+/)[0].trim()).filter(Boolean);
      if (def) wanted.push('default');
      for (const name of wanted) {
        stats.imports++;
        if (!names.has(name)) problems.push(`${file}:${block.line}: "${name}" is not exported by ${spec}`);
      }
    }
  }

  // 3. links to files
  const prose = text.replace(/```[\s\S]*?```/g, '');
  for (const m of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1].split('#')[0];
    if (!target || /^[a-z]+:/i.test(target) || target.startsWith('/')) continue;
    stats.links++;
    if (!fs.existsSync(path.join(ROOT, path.dirname(file), target))) problems.push(`${file}: the link to "${m[1]}" points at nothing`);
  }
  return { problems, stats };
}

/**
 * The code samples of the site (website/src/snippets.js): the same two checks. A sample that is
 * a fragment (no whole component) is only looked at for its imports.
 */
export async function checkSnippets() {
  const problems = [];
  const stats = { snippets: 0, components: 0, imports: 0 };
  const { SNIPPETS } = await import(pathToFileURL(path.join(ROOT, 'website/src/snippets.js')).href);
  for (const [name, code] of Object.entries(SNIPPETS)) {
    stats.snippets++;
    const where = `website/src/snippets.js: ${name}`;
    // a sample may show two files in one block; a component is compiled from its own start
    // (a sample may go on after its component with a second file: the component ends at the
    // first closing brace in the first column; one with "..." in it is a sketch, not a file)
    const whole = /^[\s\S]*?^component\s[\s\S]*?^\}$(?:\n+<style[\s\S]*?<\/style>)?/m.exec(code)?.[0];
    // (a sample whose name begins with `ts` is a component written in TypeScript)
    const typed = /^ts[A-Z]/.test(name);
    if (whole && !/^\s*\.\.\.\s*$/m.test(whole)) {
      if (typed && !typescript) skipped.typed++;
      else {
        stats.components++;
        try { compile(whole, { filename: `${name}.clarity`, typescript: typed ? typescript : undefined }); }
        catch (e) { problems.push(`${where}: the component does not compile: ${String(e.message).split('\n')[0]}`); }
      }
    }
    for (const m of code.matchAll(IMPORT)) {
      const [, def, named, spec] = m;
      const names = await namesOf(spec);
      if (typeof names === 'string') { problems.push(`${where}: ${names}`); continue; }
      const wanted = (named ?? '').split(',').map((n) => n.trim().split(/\s+as\s+/)[0].trim()).filter(Boolean);
      if (def) wanted.push('default');
      for (const n of wanted) { stats.imports++; if (!names.has(n)) problems.push(`${where}: "${n}" is not exported by ${spec}`); }
    }
  }
  // the porting page shows a file and what `@clarity-js/port` writes from it: the page is held to the tool
  const PORTED = [['portReactFrom', 'portReactTo', 'Cart.jsx'], ['portBeforeFrom', 'portBeforeTo', 'Stepper.jsx'], ['portFiberFrom', 'portFiberTo', 'Showcase.jsx'], ['portThreeFrom', 'portThreeTo', 'spin-top.js']];
  if (!typescript) skipped.typed += PORTED.length;
  else {
    const { portReact, portThree } = await import(pathToFileURL(path.join(ROOT, 'packages/clarity-port/src/index.js')).href);
    for (const [from, to, filename] of PORTED) {
      const where = `website/src/snippets.js: ${to}`;
      if (!SNIPPETS[from] || !SNIPPETS[to]) { problems.push(`${where}: the sample or what it is made from is missing`); continue; }
      const r = (/\.[jt]sx$/.test(filename) ? portReact : portThree)(SNIPPETS[from] + '\n', { typescript, filename });
      if (r.notes.some((n) => n.level === 'todo')) problems.push(`${where}: the port of ${from} leaves something for a person (${r.notes.find((n) => n.level === 'todo').text}): a sample shown as done has to be done`);
      if ((r.clarity ?? '').trimEnd() !== SNIPPETS[to]) problems.push(`${where}: it is not what @clarity-js/port writes from ${from} today (port it again and paste what comes out)`);
    }
  }
  // the gpu-check page: its command lines are taken by the command's own reader of options, its terminal samples are what the
  // command prints for a report that a real run wrote (tests/gpu-check/samples, kept from a run on a real GPU), and its
  // table of results is the command's
  const { gpuCheckOptions, formatGpuCheck, GPU_CHECK_EXIT } = await import(pathToFileURL(path.join(ROOT, 'src/gpu-check.js')).href);
  for (const [name, code] of Object.entries(SNIPPETS)) {
    if (!name.startsWith('gpuCheck')) continue;
    for (const line of code.split('\n')) {
      const m = /^\s*(?:- )?npx clarity gpu-check\s+(.*?)(?:\s+#.*)?$/.exec(line);
      if (!m) continue;
      try { gpuCheckOptions(m[1].trim().split(/\s+/)); }
      catch (e) { problems.push(`website/src/snippets.js: ${name}: "npx clarity gpu-check ${m[1].trim()}" is not a command the tool takes: ${e.message}`); }
    }
  }
  for (const [sample, file] of [['gpuCheckPass', 'pass.json'], ['gpuCheckBroken', 'broken.json']]) {
    const where = `website/src/snippets.js: ${sample}`, kept = path.join(ROOT, 'tests/gpu-check/samples', file);
    if (!fs.existsSync(kept)) { problems.push(`${where}: tests/gpu-check/samples/${file} is missing: the sample has to be what a real run printed`); continue; }
    const { cwd, report } = JSON.parse(fs.readFileSync(kept, 'utf8'));
    if (formatGpuCheck(report, { cwd }) !== SNIPPETS[sample]) problems.push(`${where}: it is not what clarity gpu-check prints for tests/gpu-check/samples/${file} (print it again and paste what comes out)`);
  }
  // the shortened report.json of the page: everything it shows is in the kept report, as it is there
  {
    const kept = path.join(ROOT, 'tests/gpu-check/samples/pass.json'), where = 'website/src/snippets.js: gpuCheckReport';
    const within = (part, whole, at) => (part !== null && typeof part === 'object'
      ? (whole !== null && typeof whole === 'object' ? Object.entries(part).flatMap(([k, v]) => within(v, whole[k], `${at}${Array.isArray(part) ? `[${k}]` : '.' + k}`)) : [at])
      : part === whole ? [] : [at]);
    let shown = null;
    try { shown = JSON.parse(SNIPPETS.gpuCheckReport); } catch (e) { problems.push(`${where}: it is not JSON (${e.message})`); }
    if (shown && fs.existsSync(kept)) { const off = within(shown, JSON.parse(fs.readFileSync(kept, 'utf8')).report, 'report'); if (off.length) problems.push(`${where}: it is not what tests/gpu-check/samples/pass.json holds at ${off.slice(0, 4).join(', ')}`); }
  }
  // the devtools' cost table on the graphics page: what the tab shows for a measurement that a real run made
  // (tests/gpu-check/samples/cost.json, kept from scripts/check-devtools-3d.mjs --keep on a real GPU)
  {
    const { _formatMeasurement } = await import(pathToFileURL(path.join(ROOT, 'src/devtools.js')).href);
    const where = 'website/src/snippets.js: glInspectCost', kept = path.join(ROOT, 'tests/gpu-check/samples/cost.json');
    if (!fs.existsSync(kept)) problems.push(`${where}: tests/gpu-check/samples/cost.json is missing: the sample has to be what a real run measured`);
    else if (_formatMeasurement(JSON.parse(fs.readFileSync(kept, 'utf8')).result) !== SNIPPETS.glInspectCost) problems.push(`${where}: it is not what the devtools show for tests/gpu-check/samples/cost.json (print it again and paste what comes out)`);
  }
  const page = read('website/pages/docs/gpu-check.clarity');
  for (const [result, exit] of Object.entries(GPU_CHECK_EXIT)) if (!page.includes(`<tr><td>${exit}</td><td><code>${result}</code></td>`)) problems.push(`website/pages/docs/gpu-check.clarity: its table of results has no row for exit ${exit}, ${result}`);
  return { problems, stats };
}

/** The files made from others: { path: content }. */
export function made() {
  const language = read('llms.txt');
  const strip = (md) => md.replace(/^---\n[\s\S]*?\n---\n+/, '');
  const part = (file) => strip(read(file)).replace(/\]\(references\/(\w+)\.md\)/g, '](#$1)').replace(/\]\((\w+)\.md\)/g, '](#$1)').trimEnd();
  const skill = [
    '<!-- Made by scripts/check-skills.mjs from skills/clarity. Do not edit: change the skill and run it with --write. -->',
    '',
    '> **For an AI assistant.** This file is everything you need to build with Clarity.js for someone',
    '> who has not learnt it: the skill, then its three references (recipes, porting, the whole',
    '> language). Read it before you write a line, and follow its two rules: do not invent syntax,',
    '> and compile before you say it is done. For 3D and for whole games there are seven more',
    '> skills: `npx skills add https://github.com/ozdemirsarman/clarity.js`.',
    '',
    part('skills/clarity/SKILL.md'),
    '',
    '---',
    '',
    '<a id="recipes"></a>',
    '',
    part('skills/clarity/references/recipes.md'),
    '',
    '---',
    '',
    '<a id="porting"></a>',
    '',
    part('skills/clarity/references/porting.md'),
    '',
    '---',
    '',
    '<a id="language"></a>',
    '',
    language.trimEnd(),
    '',
  ].join('\n');
  return {
    'skills/clarity/references/language.md': language,
    'website/public/llms.txt': language,
    'website/public/clarity-skill.txt': skill,
    'website/public/clarity-skill.md': skill,
    // the linter's rules, as the docs page lists them (the page does not carry the compiler to read them itself)
    'website/src/lint-rules.json': JSON.stringify(Object.entries(RULES).map(([name, r]) => ({ name, level: r.level, about: r.about })), null, 1) + '\n',
  };
}

export async function checkSkills({ write = false } = {}) {
  const problems = [];
  const total = { documents: 0, snippets: 0, components: 0, imports: 0, links: 0 };
  if (write) for (const [file, content] of Object.entries(made())) {
    fs.mkdirSync(path.dirname(path.join(ROOT, file)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, file), content);
  }
  for (const file of documents()) {
    const { problems: p, stats } = await checkDocument(file);
    problems.push(...p);
    total.documents++;
    for (const k of Object.keys(stats)) total[k] += stats[k];
  }
  const site = await checkSnippets();
  problems.push(...site.problems);
  total.snippets = site.stats.snippets;
  total.components += site.stats.components;
  total.imports += site.stats.imports;
  for (const [file, content] of Object.entries(made())) {
    const now = fs.existsSync(path.join(ROOT, file)) ? read(file) : null;
    if (now !== content) problems.push(`${file} is ${now === null ? 'missing' : 'out of date'}: run node scripts/check-skills.mjs --write`);
  }
  return { problems, total };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { problems, total } = await checkSkills({ write: process.argv.includes('--write') });
  for (const p of problems) console.error('✗ ' + p);
  console.log(`${problems.length ? '✗' : '✓'} ${total.documents} documents and ${total.snippets} samples of the site: ${total.components} components compiled, ${total.imports} imported names and ${total.links} links looked up` + (problems.length ? `; ${problems.length} problem(s)` : ''));
  if (skipped.typed) console.log(`  (${skipped.typed} TypeScript sample(s) were not compiled: no typescript here, and CLARITY_TSC names none)`);
  process.exit(problems.length ? 1 : 0);
}
