/**
 * Clarity.js — checking a project's types, components included (Node only) (1.4)
 *
 * `tsc` reads the project's `.ts` files and stops at a `.clarity` import. This runs the same compiler
 * over the same project (its own `tsconfig.json`, its own `typescript`), with one thing added: a
 * `.clarity` file is read through its stand-in (src/ts-shadow.js), so a component is checked inside,
 * and a `.ts` file or another component that uses it is checked against what it really takes.
 *
 * What TypeScript says about a stand-in is said at the place in the `.clarity` file it is about.
 *
 * Author: Özdemir Şarman
 */

import fs from 'node:fs';
import path from 'node:path';
import { shadowOf, NOT_ABOUT_THE_COMPONENT } from './ts-shadow.js';
import { typescriptProject } from './ts-find.js';

const CLARITY = '.clarity';
const STAND_IN = '.clarity.ts';        // App.clarity is read as App.clarity.ts

/**
 * @typedef {object} TypeProblem
 * @property {string | null} file     the file it is in (a `.clarity` or a `.ts` file); null: about the project
 * @property {number} line            1-based
 * @property {number} col             1-based
 * @property {number} endLine
 * @property {number} endCol
 * @property {string} message
 * @property {string} code            'TS2322', or 'clarity' for a file that does not compile
 * @property {'error' | 'warning' | 'info'} severity
 */

/**
 * Checks the types of a project.
 *
 * @param {object} [options]
 * @param {string} [options.cwd]          where to look for the project from (default: the working folder)
 * @param {string} [options.tsconfig]     the project's tsconfig.json (default: the nearest one at or above `cwd`)
 * @param {object} [options.typescript]   the `typescript` module (default: the project's own)
 * @param {Record<string, string>} [options.sources]  the text of files that are not as on disk (an editor's unsaved ones), by path
 * @param {string[]} [options.only]       say only what is in these files
 * @returns {{ problems: TypeProblem[], files: number, components: number, tsconfig: string | null, typescript: string | null }}
 * @throws when there is no tsconfig.json, or no `typescript` to read it with
 */
export function checkTypes(options = {}) {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const found = options.tsconfig ? null : typescriptProject(path.join(cwd, 'x'));
  const tsconfig = options.tsconfig ? path.resolve(options.tsconfig) : found.tsconfig;
  if (!tsconfig) throw new Error('No tsconfig.json here or above: this project is JavaScript, and there are no types to check. (`npm i -D typescript` and a tsconfig.json make it TypeScript.)');
  const ts = options.typescript ?? found?.typescript ?? typescriptProject(tsconfig).typescript;
  if (!ts) throw new Error(`There is a tsconfig.json (${tsconfig}) and no \`typescript\` to read it with: npm i -D typescript`);

  const sources = new Map(Object.entries(options.sources ?? {}).map(([f, text]) => [path.resolve(f), text]));
  const realOf = (file) => file.slice(0, -3);                                             // App.clarity.ts → App.clarity
  const exists = (file) => sources.has(file) || fs.existsSync(file);
  const isStandIn = (file) => file.endsWith(STAND_IN) && exists(realOf(file));
  const textOf = (file) => (sources.has(file) ? sources.get(file) : fs.readFileSync(file, 'utf8'));

  // ── the project: its settings, and its files, `.clarity` ones among them ──
  const raw = ts.readConfigFile(tsconfig, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(raw.config ?? {}, ts.sys, path.dirname(tsconfig), undefined, tsconfig, undefined,
    [{ extension: CLARITY, isMixedContent: true, scriptKind: ts.ScriptKind.Deferred }]);
  const settings = { ...parsed.options, noEmit: true };
  const rootNames = parsed.fileNames.map((f) => (f.endsWith(CLARITY) ? f + '.ts' : f));
  for (const f of sources.keys()) if (f.endsWith(CLARITY) && !rootNames.includes(f + '.ts')) rootNames.push(f + '.ts');

  // ── stand-ins, made when first asked for ──
  const shadows = new Map();            // App.clarity → { shadow | null, source, error }
  const shadowFor = (real) => {
    if (shadows.has(real)) return shadows.get(real);
    const source = textOf(real);
    let got;
    try { got = { source, shadow: shadowOf(source, { typescript: ts }), error: null }; }
    catch (error) { got = { source, shadow: null, error }; }
    shadows.set(real, got);
    return got;
  };
  // A file that does not compile still has to be something to import: anything at all.
  const BROKEN = 'declare const __broken: any;\nexport default __broken;\n';
  const standIn = (file) => shadowFor(realOf(file)).shadow?.code ?? BROKEN;

  // ── the compiler's host: the disk, and the stand-ins ──
  const host = ts.createCompilerHost(settings, true);
  const onDisk = { fileExists: host.fileExists.bind(host), readFile: host.readFile.bind(host), getSourceFile: host.getSourceFile.bind(host) };
  host.fileExists = (f) => isStandIn(f) || sources.has(path.resolve(f)) || onDisk.fileExists(f);
  host.readFile = (f) => (isStandIn(f) ? standIn(f) : sources.has(path.resolve(f)) ? sources.get(path.resolve(f)) : onDisk.readFile(f));
  host.getSourceFile = (f, version, ...rest) => {
    if (isStandIn(f)) return ts.createSourceFile(f, standIn(f), version, true, ts.ScriptKind.TS);
    if (sources.has(path.resolve(f))) return ts.createSourceFile(f, sources.get(path.resolve(f)), version, true);
    return onDisk.getSourceFile(f, version, ...rest);
  };
  // `import X from './X.clarity'`: TypeScript's own way of resolving finds X.clarity.ts under most
  // settings; where it does not (node16's strict extensions), a relative one is found by hand.
  const cache = ts.createModuleResolutionCache(path.dirname(tsconfig), (f) => host.getCanonicalFileName(f), settings);
  const resolve = (name, containing, redirected, mode) => {
    const usual = ts.resolveModuleName(name, containing, settings, host, cache, redirected, mode).resolvedModule;
    if (usual || !name.endsWith(CLARITY) || !name.startsWith('.')) return usual;
    const file = path.resolve(path.dirname(containing), name);
    return exists(file) ? { resolvedFileName: file + '.ts', extension: ts.Extension.Ts, isExternalLibraryImport: false } : undefined;
  };
  host.resolveModuleNameLiterals = (literals, containing, redirected, _options, sourceFile) =>
    literals.map((l) => ({ resolvedModule: resolve(l.text, containing, redirected, ts.getModeForUsageLocation?.(sourceFile, l, settings)) }));
  host.resolveModuleNames = (names, containing, _reused, redirected) => names.map((n) => resolve(n, containing, redirected));

  const program = ts.createProgram({ rootNames, options: settings, host, projectReferences: parsed.projectReferences });

  // ── what it says, said where it belongs ──
  const SEVERITY = { [ts.DiagnosticCategory.Error]: 'error', [ts.DiagnosticCategory.Warning]: 'warning', [ts.DiagnosticCategory.Suggestion]: 'info', [ts.DiagnosticCategory.Message]: 'info' };
  const placeIn = (text) => {
    const starts = [0];
    for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
    return (pos) => {
      let lo = 0, hi = starts.length - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= pos) lo = mid; else hi = mid - 1; }
      return { line: lo + 1, col: pos - starts[lo] + 1 };
    };
  };

  const problems = [];
  const seen = new Set();
  const add = (p) => {
    const k = `${p.file}\0${p.line}\0${p.col}\0${p.code}\0${p.message}`;
    if (!seen.has(k)) { seen.add(k); problems.push(p); }
  };

  // A component that does not compile: said once, as the compiler says it.
  const broken = (real, error) => add({
    file: real, line: error.loc?.line ?? error.line ?? 1, col: error.loc?.col ?? error.col ?? 1, endLine: error.loc?.line ?? error.line ?? 1, endCol: (error.loc?.col ?? error.col ?? 1) + 1,
    message: String(error.rawMessage ?? error.message ?? error).split('\n')[0], code: 'clarity', severity: 'error',
  });

  const all = [...parsed.errors.filter((d) => d.code !== 18003), ...ts.getPreEmitDiagnostics(program)];
  for (const d of all) {
    const message = ts.flattenDiagnosticMessageText(d.messageText, '\n');
    const code = `TS${d.code}`, severity = SEVERITY[d.category] ?? 'error';
    if (!d.file) { add({ file: null, line: 0, col: 0, endLine: 0, endCol: 0, message, code, severity }); continue; }
    const name = path.resolve(d.file.fileName);
    if (!isStandIn(name)) {
      const from = d.file.getLineAndCharacterOfPosition(d.start ?? 0), to = d.file.getLineAndCharacterOfPosition((d.start ?? 0) + (d.length ?? 0));
      add({ file: name, line: from.line + 1, col: from.character + 1, endLine: to.line + 1, endCol: to.character + 1, message, code, severity });
      continue;
    }
    const real = realOf(name), got = shadowFor(real);
    if (!got.shadow || NOT_ABOUT_THE_COMPONENT.has(d.code)) continue;
    const at = got.shadow.sourceAt(d.start ?? 0, d.length ?? 0);
    if (!at) continue;                                   // about text that was made up for the stand-in
    const place = (got.place ??= placeIn(got.source));
    const from = place(at.start), to = place(at.end);
    add({ file: real, line: from.line, col: from.col, endLine: to.line, endCol: to.col, message, code, severity });
  }
  for (const [real, got] of shadows) if (got.error) broken(real, got.error);

  const only = options.only ? new Set(options.only.map((f) => path.resolve(f))) : null;
  const said = (only ? problems.filter((p) => p.file && only.has(p.file)) : problems)
    .sort((a, b) => String(a.file ?? '').localeCompare(String(b.file ?? '')) || a.line - b.line || a.col - b.col);

  return {
    problems: said,
    files: program.getSourceFiles().filter((f) => !f.isDeclarationFile && !program.isSourceFileFromExternalLibrary(f)).length,
    components: [...shadows.keys()].length,
    tsconfig,
    typescript: ts.version ?? null,
  };
}

/**
 * The problems as lines of text, the way a compiler prints them: `file:line:col - error TS2322: …`.
 * @param {TypeProblem[]} problems
 * @param {{ cwd?: string }} [options]   paths are shown from here
 * @returns {string}
 */
export function formatTypeProblems(problems, options = {}) {
  const cwd = options.cwd ?? process.cwd();
  return problems.map((p) => {
    const where = p.file ? `${path.relative(cwd, p.file) || p.file}:${p.line}:${p.col}` : 'project';
    return `${where} - ${p.severity} ${p.code}: ${p.message}`;
  }).join('\n');
}
