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

export { shadowOf };
import { typescriptProject, hasCompilerApi, WITHOUT_API } from './ts-find.js';

const CLARITY = '.clarity';
const STAND_IN = '.clarity.ts';        // App.clarity is read as App.clarity.ts

// A file's name, written one way. On Windows TypeScript hands names over with '/', an editor may write the drive's
// letter small, and Node writes neither: the same file has to be the same key whoever names it.
const WINDOWS = path.sep === '\\';
const own = (file) => { const p = path.resolve(file); return WINDOWS && /^[a-z]:/.test(p) ? p[0].toUpperCase() + p.slice(1) : p; };
const slashed = (file) => (WINDOWS ? file.replace(/\\/g, '/') : file);    // as TypeScript wants a name, and as a report shows one: src/App.clarity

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
 * @typedef {object} TypeCheckOptions
 * @property {string} [cwd]          where to look for the project from (default: the working folder)
 * @property {string} [tsconfig]     the project's tsconfig.json (default: the nearest one at or above `cwd`)
 * @property {object} [typescript]   the `typescript` module (default: the project's own)
 */

/**
 * @typedef {object} TypeCheckRun
 * @property {Record<string, string>} [sources]  the text of files that are not as on disk (an editor's unsaved ones), by path
 * @property {string[]} [only]                   look at, and say, only what is in these files (an editor asks about the ones it shows)
 */

/**
 * @typedef {object} TypeCheckResult
 * @property {TypeProblem[]} problems
 * @property {number} files          the project's own files that were read (stand-ins among them)
 * @property {number} components     `.clarity` files read
 * @property {string} tsconfig
 * @property {string | null} typescript   the version of TypeScript that did the check
 */

/**
 * A type check that can be asked again: what it read stays read while the file has not changed, so
 * the second question costs what changed (an editor asks after every pause in typing).
 *
 * @param {TypeCheckOptions} [options]
 * @returns {{ check: (run?: TypeCheckRun) => TypeCheckResult, tsconfig: string, typescript: string | null }}
 * @throws when there is no tsconfig.json, or no `typescript` to read it with
 */
export function createTypeCheck(options = {}) {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const found = options.tsconfig ? null : typescriptProject(path.join(cwd, 'x'));
  const tsconfig = options.tsconfig ? path.resolve(options.tsconfig) : found.tsconfig;
  if (!tsconfig) throw new Error('No tsconfig.json here or above: this project is JavaScript, and there are no types to check. (`npm i -D typescript@6` and a tsconfig.json make it TypeScript.)');
  if (!fs.existsSync(tsconfig)) throw new Error(`There is no ${tsconfig}`);
  const project = options.typescript ? null : found?.typescript ? found : typescriptProject(tsconfig);
  const ts = options.typescript ?? project.typescript;
  if (ts && !hasCompilerApi(ts)) throw new Error(WITHOUT_API(`TypeScript ${ts.version ?? ''}`.trim()));
  if (!ts && project?.without) throw new Error(WITHOUT_API(`TypeScript ${project.without}`));
  if (!ts) throw new Error(`There is a tsconfig.json (${tsconfig}) and no \`typescript\` to read it with: npm i -D typescript@6`);

  // What was read, kept while it is still what is there.
  const parsedFiles = new Map();        // a file's name → { stamp, sourceFile }
  const shadows = new Map();            // App.clarity → { source, shadow | null, error, place? }
  let lastProgram = null;
  const stampOf = (file) => { try { const s = fs.statSync(file); return `${s.mtimeMs}:${s.size}`; } catch { return null; } };

  function check(run = {}) {
    const sources = new Map(Object.entries(run.sources ?? {}).map(([f, text]) => [own(f), text]));
    const realOf = (file) => own(file).slice(0, -3);                                        // App.clarity.ts → App.clarity
    const exists = (file) => sources.has(file) || fs.existsSync(file);
    const isStandIn = (file) => file.endsWith(STAND_IN) && exists(realOf(file));
    const textOf = (file) => (sources.has(file) ? sources.get(file) : fs.readFileSync(file, 'utf8'));

    // ── the project: its settings, and its files, `.clarity` ones among them ──
    const raw = ts.readConfigFile(tsconfig, ts.sys.readFile);
    const parsed = ts.parseJsonConfigFileContent(raw.config ?? {}, ts.sys, path.dirname(tsconfig), undefined, tsconfig, undefined,
      [{ extension: CLARITY, isMixedContent: true, scriptKind: ts.ScriptKind.Deferred }]);
    const settings = { ...parsed.options, noEmit: true };
    const rootNames = parsed.fileNames.map((f) => (f.endsWith(CLARITY) ? f + '.ts' : f));
    const rooted = new Set(rootNames.map(own));
    for (const f of sources.keys()) if (f.endsWith(CLARITY) && !rooted.has(f + '.ts')) rootNames.push(slashed(f + '.ts'));

    // ── stand-ins, made when first asked for, and again when the text is another ──
    const shadowFor = (real) => {
      const source = textOf(real);
      const had = shadows.get(real);
      if (had && had.source === source) return had;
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
    host.fileExists = (f) => isStandIn(f) || sources.has(own(f)) || onDisk.fileExists(f);
    host.readFile = (f) => (isStandIn(f) ? standIn(f) : sources.has(own(f)) ? sources.get(own(f)) : onDisk.readFile(f));
    host.getSourceFile = (f, version, onError, fresh) => {
      // The same text gives the same parsed file, which is what lets the compiler keep what it knew.
      const text = isStandIn(f) ? standIn(f) : sources.has(own(f)) ? sources.get(own(f)) : null;
      const stamp = text !== null ? text : stampOf(f);
      const had = parsedFiles.get(f);
      if (!fresh && had && stamp !== null && had.stamp === stamp) return had.sourceFile;
      const sourceFile = text !== null ? ts.createSourceFile(f, text, version, true, isStandIn(f) ? ts.ScriptKind.TS : undefined) : onDisk.getSourceFile(f, version, onError, fresh);
      if (sourceFile && stamp !== null) parsedFiles.set(f, { stamp, sourceFile });
      return sourceFile;
    };
    // `import X from './X.clarity'`: TypeScript's own way of resolving finds X.clarity.ts under most
    // settings; where it does not (node16's strict extensions), a relative one is found by hand.
    const cache = ts.createModuleResolutionCache(path.dirname(tsconfig), (f) => host.getCanonicalFileName(f), settings);
    const resolve = (name, containing, redirected, mode) => {
      const usual = ts.resolveModuleName(name, containing, settings, host, cache, redirected, mode).resolvedModule;
      if (usual || !name.endsWith(CLARITY) || !name.startsWith('.')) return usual;
      const file = own(path.resolve(path.dirname(containing), name));
      return exists(file) ? { resolvedFileName: slashed(file + '.ts'), extension: ts.Extension.Ts, isExternalLibraryImport: false } : undefined;
    };
    host.resolveModuleNameLiterals = (literals, containing, redirected, _options, sourceFile) =>
      literals.map((l) => ({ resolvedModule: resolve(l.text, containing, redirected, ts.getModeForUsageLocation?.(sourceFile, l, settings)) }));
    host.resolveModuleNames = (names, containing, _reused, redirected) => names.map((n) => resolve(n, containing, redirected));

    const program = ts.createProgram({ rootNames, options: settings, host, projectReferences: parsed.projectReferences, oldProgram: lastProgram ?? undefined });
    lastProgram = program;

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

    // Asked about some files only: the compiler looks at those only (it reads the rest as far as they need).
    const only = run.only ? new Set(run.only.map(own)) : null;
    let all;
    if (only) {
      all = [];
      for (const f of only) {
        const sourceFile = program.getSourceFile(f.endsWith(CLARITY) ? f + '.ts' : f);
        if (sourceFile) all.push(...program.getSyntacticDiagnostics(sourceFile), ...program.getSemanticDiagnostics(sourceFile));
      }
    } else {
      all = [...(raw.error ? [raw.error] : []), ...parsed.errors.filter((d) => d.code !== 18003), ...ts.getPreEmitDiagnostics(program)];
    }

    for (const d of all) {
      const message = ts.flattenDiagnosticMessageText(d.messageText, '\n');
      const code = `TS${d.code}`, severity = SEVERITY[d.category] ?? 'error';
      if (!d.file) { add({ file: null, line: 0, col: 0, endLine: 0, endCol: 0, message, code, severity }); continue; }
      const name = own(d.file.fileName);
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

    // A component that does not compile: said once, as the compiler says it.
    const read = new Set(program.getSourceFiles().map((f) => own(f.fileName)).filter(isStandIn).map(realOf));
    for (const real of read) {
      const error = shadows.get(real)?.error;
      if (!error) continue;
      const line = error.loc?.line ?? error.line ?? 1, col = error.loc?.col ?? error.col ?? 1;
      add({ file: real, line, col, endLine: line, endCol: col + 1, message: String(error.rawMessage ?? error.message ?? error).split('\n')[0], code: 'clarity', severity: 'error' });
    }

    const said = (only ? problems.filter((p) => p.file && only.has(p.file)) : problems)
      .sort((a, b) => String(a.file ?? '').localeCompare(String(b.file ?? '')) || a.line - b.line || a.col - b.col);

    return {
      problems: said,
      files: program.getSourceFiles().filter((f) => !f.isDeclarationFile && !program.isSourceFileFromExternalLibrary(f)).length,
      components: read.size,
      tsconfig,
      typescript: ts.version ?? null,
    };
  }

  return { check, tsconfig, typescript: ts.version ?? null };
}

/**
 * Checks the types of a project, once.
 *
 * @param {TypeCheckOptions & TypeCheckRun} [options]
 * @returns {TypeCheckResult}
 * @throws when there is no tsconfig.json, or no `typescript` to read it with
 */
export function checkTypes(options = {}) {
  return createTypeCheck(options).check(options);
}

/**
 * The type check in a thread of its own, for a program that must stay free meanwhile (an editor).
 * Each question names its project; of two questions about the same files that wait, only the
 * later one is answered (the earlier one gets `null`: it was about text that is gone).
 *
 * @param {{ worker?: string | URL }} [options]   `worker`: the file to run as the thread (a tool that packs this module into one file says where the thread's file went)
 * @returns {{
 *   check: (question: { tsconfig: string, typescriptPath: string } & TypeCheckRun) => Promise<TypeCheckResult | null>,
 *   stop: () => Promise<void>,
 * }}
 */
export function startTypeCheck(options = {}) {
  let worker = null, next = 1, busy = null;
  const waiting = new Map();          // what a question is about → the question that waits
  const start = async () => {
    if (worker) return worker;
    const { Worker } = await import('node:worker_threads');
    worker = new Worker(options.worker ?? new URL('./ts-check-worker.js', import.meta.url));
    worker.unref();
    worker.on('message', (answer) => {
      if (!busy || answer.id !== busy.id) return;
      const done = busy; busy = null;
      if (answer.error) done.reject(new Error(answer.error)); else done.resolve(answer.result);
      pump();
    });
    worker.on('error', (e) => { const done = busy; busy = null; worker = null; done?.reject(e); for (const q of waiting.values()) q.reject(e); waiting.clear(); });
    return worker;
  };
  const pump = () => {
    if (busy || !waiting.size) return;
    const [about, question] = waiting.entries().next().value;
    waiting.delete(about);
    busy = question;
    start().then((w) => w.postMessage({ id: question.id, tsconfig: question.tsconfig, typescriptPath: question.typescriptPath, run: question.run }), question.reject);
  };
  return {
    check({ tsconfig, typescriptPath, sources, only }) {
      return new Promise((resolve, reject) => {
        const about = `${tsconfig}\0${(only ?? []).join('\0')}`;
        waiting.get(about)?.resolve(null);
        waiting.set(about, { id: next++, tsconfig, typescriptPath, run: { sources, only }, resolve, reject });
        pump();
      });
    },
    async stop() { const w = worker; worker = null; for (const q of waiting.values()) q.resolve(null); waiting.clear(); busy?.resolve(null); busy = null; await w?.terminate(); },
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
    const where = p.file ? `${slashed(path.relative(cwd, p.file) || p.file)}:${p.line}:${p.col}` : 'project';
    return `${where} - ${p.severity} ${p.code}: ${p.message}`;
  }).join('\n');
}
