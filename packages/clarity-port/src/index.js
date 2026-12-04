/**
 * @clarity-js/port — React components and three.js scenes, ported to Clarity.js.
 *
 *   import { portReact, portThree, portFiles } from '@clarity-js/port'
 *
 * `portReact(source, { typescript, filename })` ports one React file's text (src/react.js);
 * a file that draws with React Three Fiber comes out as @clarity-js/gl markup (src/fiber.js).
 * `portThree(source, { typescript, filename })` ports a script that builds a three.js scene (src/three.js).
 * `portFiles(paths, options)` ports files and folders on disk: it writes each `.clarity` file
 * (and the module that goes beside it), compiles and lints what it wrote, and gives back, per
 * file, what it did and what is left for a person.
 *
 * Author: Özdemir Şarman
 */

import fs from 'node:fs';
import path from 'node:path';
import { portReact } from './react.js';
import { portThree, isThreeScript } from './three.js';

export { portReact, portThree, isThreeScript };

const SOURCES = /\.(jsx|tsx)$/;
const SCRIPTS = /\.(js|mjs|ts)$/;          // … of which only those that build a three.js scene are ported
const SKIP = new Set(['node_modules', 'dist', 'build', '.git', '.next', 'coverage', 'out']);
const TESTS = /\.(test|spec|stories)\.[jt]sx$/;

/**
 * Every .jsx and .tsx file under the paths given (tests and stories are left out), and every
 * .js, .mjs and .ts file that builds a three.js scene (it imports three and makes a Scene).
 */
export function findSources(paths) {
  const found = [];
  const walk = (p, named) => {
    const stat = fs.statSync(p);
    if (stat.isDirectory()) { for (const name of fs.readdirSync(p).sort()) if (!SKIP.has(name) && !name.startsWith('.')) walk(path.join(p, name), false); }
    else if (SOURCES.test(p) && (named || !TESTS.test(p))) found.push(path.resolve(p));
    // a script found in a folder is taken only when it builds a scene; one named on its own is always tried
    else if (SCRIPTS.test(p) && !/\.d\.ts$/.test(p) && (named || (!/\.(test|spec|config)\.\w+$/.test(p) && stat.size < 2e6 && isThreeScript(fs.readFileSync(p, 'utf8'))))) found.push(path.resolve(p));
  };
  for (const p of paths) walk(p, true);
  return [...new Set(found)];
}

/**
 * @typedef {object} PortedFile
 * @property {string} from                    the React file, or the three.js script
 * @property {string | null} to               the `.clarity` file written (or that would be), null when the file holds no function component
 * @property {string | null} shared           the module written beside it, if any
 * @property {string[]} components
 * @property {import('./react.js').PortNote[]} notes
 * @property {boolean} compiles               the written file compiles
 * @property {string | null} error            why it does not
 * @property {Array<{ line: number, column: number, rule: string, message: string, severity: string }>} lint   what the linter says about it
 * @property {'ported' | 'needs work' | 'does not compile' | 'nothing to port'} status
 */

/**
 * Ports React files and three.js scripts on disk.
 *
 * @param {string[]} paths                    files and folders
 * @param {object} options
 * @param {object} options.typescript         the `typescript` module (the parser)
 * @param {(source: string, options: object) => { code: string }} [options.compile]   Clarity's `compile`: with it every file is compiled
 * @param {(source: string, options: object) => { issues: object[] }} [options.lint]  Clarity's `lintCode`
 * @param {string} [options.out]              a folder to write into (the files keep their places under the first path given); default: beside each source
 * @param {boolean} [options.write=true]      false: write nothing, only say what would be written
 * @returns {PortedFile[]}
 */
export function portFiles(paths, options = {}) {
  const ts = options.typescript;
  if (typeof ts?.createSourceFile !== 'function') throw new Error('portFiles needs the `typescript` module with its JavaScript API (TypeScript 5 or 6; TypeScript 7.0 has none): portFiles(paths, { typescript })');
  const sources = findSources(paths);
  // the files that give a component: an import of one of them will name its .clarity file (a .tsx file that
  // holds only styled elements, constants or types gives none, and keeps its import as it is)
  const set = new Set();
  for (const f of sources.filter((x) => SOURCES.test(x))) { try { if (portReact(fs.readFileSync(f, 'utf8'), { typescript: ts, filename: path.basename(f) }).clarity) set.add(f.replace(SOURCES, '')); } catch { /* it is told below */ } }
  const root = paths.length === 1 && fs.statSync(paths[0]).isDirectory() ? path.resolve(paths[0]) : null;
  const results = [];
  for (const from of sources) {
    const text = fs.readFileSync(from, 'utf8');
    const script = !SOURCES.test(from);                        // a three.js script
    const typed = /\.tsx$/.test(from);
    // an import names a component that is ported too when its file is one of those being ported
    const isComponentFile = (spec) => spec.startsWith('.') && (set.has(path.resolve(path.dirname(from), spec.replace(/\.[jt]sx?$/, ''))) || set.has(path.resolve(path.dirname(from), spec, 'index')));
    let r;
    try { r = script ? portThree(text, { typescript: ts, filename: path.basename(from) }) : portReact(text, { typescript: ts, filename: path.basename(from), isComponentFile }); }
    catch (e) { results.push({ from, to: null, shared: null, components: [], notes: [{ line: 1, level: 'todo', text: `could not be read: ${String(e.message).split('\n')[0]}` }], compiles: false, error: String(e.message).split('\n')[0], lint: [], status: 'does not compile' }); continue; }
    if (!r.clarity) { results.push({ from, to: null, shared: null, components: [], notes: r.notes, compiles: false, error: null, lint: [], status: 'nothing to port' }); continue; }

    const folder = options.out && root ? path.join(path.resolve(options.out), path.relative(root, path.dirname(from))) : options.out ? path.resolve(options.out) : path.dirname(from);
    // a component's file is named as the component is: spin-top.js becomes SpinTop.clarity
    const to = path.join(folder, script ? `${r.components[0]}.clarity` : path.basename(from).replace(SOURCES, '.clarity'));
    const shared = r.shared ? path.join(folder, r.shared.name) : null;
    let compiles = true, error = null, lint = [];
    if (options.compile) {
      try { options.compile(r.clarity, { filename: to, typescript: typed ? ts : undefined }); }
      catch (e) { compiles = false; error = String(e.message).split('\n')[0]; }
    }
    if (compiles && options.lint) {
      try { lint = options.lint(r.clarity, { filename: to, typescript: typed ? ts : undefined }).issues.map(({ line, column, rule, message, severity }) => ({ line, column, rule, message, severity })); } catch { lint = []; }
    }
    if (options.write !== false) {
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(to, r.clarity);
      if (shared) fs.writeFileSync(shared, r.shared.code);
    }
    const left = r.notes.filter((n) => n.level === 'todo').length;
    // a name that is not there, or one declared twice, is a mistake in what was written, whatever the notes say
    const wrong = lint.filter(isMistake).length;
    results.push({ from, to, shared, components: r.components, notes: r.notes, compiles, error, lint, status: !compiles ? 'does not compile' : left || wrong ? 'needs work' : 'ported' });
  }
  return results;
}

/** A remark of the linter that says the written file is wrong (not one about style, or about something unused). */
const isMistake = (issue) => issue.severity === 'error' || issue.rule === 'no-undef';

/**
 * The results as a report for a terminal.
 * @param {PortedFile[]} results
 * @param {{ cwd?: string, verbose?: boolean }} [options]   verbose: also the rules that were applied
 * @returns {string}
 */
export function formatReport(results, options = {}) {
  const cwd = options.cwd ?? process.cwd();
  const rel = (f) => (path.relative(cwd, f) || f).split(path.sep).join('/');
  const lines = [];
  // a remark is a sentence or two: it is folded at 88 columns, under its own start
  const fold = (head, text) => {
    const out = []; let line = head;
    for (const word of text.split(' ')) { if (line.length + word.length > 88 && line.trim().length > head.trim().length) { out.push(line.trimEnd()); line = ' '.repeat(head.length) + word + ' '; } else line += word + ' '; }
    out.push(line.trimEnd());
    return out;
  };
  const MARK = { ported: '✓', 'needs work': '~', 'does not compile': '✗', 'nothing to port': '-' };
  for (const r of results) {
    const todos = r.notes.filter((n) => n.level === 'todo'), rules = r.notes.filter((n) => n.level === 'done');
    if (r.status === 'nothing to port') { lines.push(`- ${rel(r.from)}: ${SOURCES.test(r.from) ? 'no function component in it' : 'no scene a rule can follow'}${todos.length ? '' : ' (left as it is)'}`); for (const n of todos) lines.push(...fold(`    line ${n.line}: `, n.text)); continue; }
    if (!r.to) { lines.push(`${MARK[r.status]} ${rel(r.from)}: ${r.error ?? 'could not be read'}`); continue; }
    lines.push(`${MARK[r.status]} ${rel(r.from)} → ${rel(r.to)}${r.shared ? ` (+ ${path.basename(r.shared)})` : ''}: ${r.status === 'ported' ? `compiles, nothing left to do` : r.status === 'needs work' ? `compiles; ${[todos.length ? `${todos.length} thing${todos.length === 1 ? '' : 's'} left for you` : '', r.lint.some(isMistake) ? `the linter found ${r.lint.filter(isMistake).length === 1 ? 'a mistake' : `${r.lint.filter(isMistake).length} mistakes`} in it` : ''].filter(Boolean).join(', and ')}` : `does not compile yet: ${r.error}`}`);
    for (const n of todos) lines.push(...fold(`    line ${n.line}: `, n.text));
    if (options.verbose) for (const n of rules) lines.push(...fold(`    (line ${n.line}: `, `${n.text})`));
    for (const i of r.lint) lines.push(...fold(`    lint ${rel(r.to)}:${i.line}:${i.column} `, `${i.rule}: ${i.message}`));
  }
  const count = (s) => results.filter((r) => r.status === s).length;
  lines.push('');
  const parts = [[count('ported'), 'ported'], [count('needs work'), 'with things left for you'], [count('does not compile'), 'that do not compile yet'], [count('nothing to port'), 'with nothing to port']].filter(([n]) => n).map(([n, what]) => `${n} ${what}`);
  lines.push(`${results.length} file${results.length === 1 ? '' : 's'}${parts.length ? ': ' + parts.join(', ') : ''}.`);
  lines.push('A port is by rule: read each file once, and use the page.');
  if (results.some((r) => r.notes.some((n) => n.level === 'todo'))) lines.push('The lines above say where a rule did not reach.');
  return lines.join('\n');
}
