/**
 * Clarity.js — linter and formatter.
 *
 * The linter reads a `.clarity` file the way the compiler does (the same parser, the same tree)
 * and reports what the compiler lets through but is almost surely a mistake: a state nobody
 * reads, a name that is not declared anywhere, an assignment to a `computed`, a `<list>` without
 * `items`, an event modifier that does not exist, a timer that is never cleared. Every finding
 * has the place it was found at (line and column, start and end), so an editor can underline it.
 *
 *   clarity lint src/                # every .clarity file under src/
 *   clarity lint App.clarity         # one file
 *   clarity lint --fix src/          # also apply the fixes that cannot change what the code does
 *   clarity lint --format json src/  # for tools ('compact': one line per finding)
 *
 *   import { lintCode, formatCode, RULES } from '@ozsarman/clarityjs/linter'
 *   const { issues, errorCount, warningCount } = lintCode(source)
 *
 * Rules are set in `.clarity-lint.json` (or `.clarityrc.json`, or package.json "clarity": { "lint": … }):
 *
 *   { "rules": { "no-unused-state": "off", "list-key": "error" }, "ignore": ["dist/"] }
 *
 * The formatter is deliberately small: it tidies whitespace (line endings, spaces at the end of
 * a line, runs of empty lines, the kind of indentation, the last newline) and nothing else, and it
 * checks its own work: if the tidied file would compile to anything but what the original
 * compiles to, the file is left as it was.
 */

import { Parser } from './parser.js';
import { compile } from './universal.js';

/** @typedef {'error'|'warn'|'off'} LintLevel */
/**
 * @typedef {object} LintIssue
 * @property {'error'|'warn'} severity
 * @property {string} rule       the rule's name (see RULES)
 * @property {string} message    one sentence, in English
 * @property {number} line       1-based
 * @property {number} column     1-based
 * @property {number} endLine    1-based
 * @property {number} endColumn  1-based, one past the last character
 * @property {boolean} fixable   `--fix` can repair it without changing what the code does
 * @property {{ range: [number, number], text: string } | null} fix  the repair: replace source[range[0] … range[1]) with text
 * @property {{ range: [number, number], text: string, title: string } | null} suggest  a likely repair that needs a person's yes (a name that was probably meant): an editor offers it, --fix does not apply it
 */
/** @typedef {{ issues: LintIssue[], fixedCode: string|null, errorCount: number, warningCount: number, filePath?: string, fixed?: boolean }} LintResult */

// ─── the rules ────────────────────────────────────────────────────────────────

/**
 * Every rule: its level when nothing is configured, and what it looks for.
 * `syntax` and `compile` (the file does not parse, or the compiler refuses it) cannot be turned off.
 * @type {Record<string, { level: LintLevel, about: string }>}
 */
export const RULES = {
  'syntax':                   { level: 'error', about: 'The file does not parse.' },
  'compile':                  { level: 'error', about: 'The compiler refuses the file.' },
  'render-required':          { level: 'error', about: 'A component has no render { } block.' },
  'no-duplicate-declaration': { level: 'error', about: 'A name is declared twice in one component (or two components share a name).' },
  'no-assign-computed':       { level: 'error', about: 'A computed is assigned to: it is derived, so the assignment is lost or throws.' },
  'bind-target':              { level: 'error', about: 'bind: is given something that cannot be written to (a computed, an action).' },
  'unknown-event-modifier':   { level: 'error', about: 'An event modifier that does not exist: it would be ignored, and the handler would run for every event.' },
  'list-requires-items':      { level: 'error', about: '<list> without items={…}: it draws nothing.' },
  'when-requires-test':       { level: 'error', about: '<when> without test={…}: it never shows its content.' },
  'else-outside-when':        { level: 'error', about: '<else> that is not directly inside a <when>.' },
  'ai-unknown-target':        { level: 'error', about: 'ai:readable / ai:actionable / ai:forbidden names something the component does not declare.' },
  'effect-unknown-dep':       { level: 'error', about: 'effect on (…) lists something the component does not declare.' },
  'no-undef':                 { level: 'warn',  about: 'A name (or a component tag) that is not declared, imported or a known global.' },
  'no-unused-state':          { level: 'warn',  about: 'A state (or async state) that nothing reads.' },
  'no-unused-computed':       { level: 'warn',  about: 'A computed that nothing reads.' },
  'no-unused-ref':            { level: 'warn',  about: 'A ref that is never used.' },
  'no-unused-import':         { level: 'warn',  about: 'An imported name that the file never uses.' },
  'no-unused-prop':           { level: 'warn',  about: 'A component parameter that the component never uses.' },
  'no-unused-action':         { level: 'off',   about: 'An action that nothing calls and that is not listed in ai:actionable.' },
  'component-name-pascal':    { level: 'warn',  about: 'A component whose name does not start with a capital: it cannot be used as a tag.' },
  'no-assign-in-expression':  { level: 'warn',  about: 'An assignment inside a computed or a { } of the template: it runs whenever the value is read.' },
  'missing-cleanup':          { level: 'warn',  about: 'A timer, a listener on the window or an observer is started and nothing in the component stops it.' },
  'duplicate-attribute':      { level: 'warn',  about: 'The same attribute twice on one element.' },
  'img-alt':                  { level: 'warn',  about: '<img> without alt (alt="" for a picture that is only decoration).' },
  'list-key':                 { level: 'off',   about: '<list> without key: rows are then matched by identity, which is right for objects kept between updates and wrong for rebuilt ones.' },
};

/** The level of every rule when nothing is configured. */
export const DEFAULT_LINT_RULES = Object.fromEntries(Object.entries(RULES).map(([name, r]) => [name, r.level]));

/** What the formatter does when nothing is configured. */
export const DEFAULT_FORMAT_OPTIONS = {
  indent: 2,            // spaces for one level, when leading tabs are turned into spaces (or back)
  useTabs: false,       // leading indentation as tabs
  endOfLine: 'lf',      // 'lf' | 'crlf' | 'cr'
  maxEmptyLines: 1,     // longer runs of empty lines are cut to this
};

// ─── configuration ────────────────────────────────────────────────────────────

/**
 * The project's lint settings: `.clarity-lint.json`, `.clarityrc.json`, `.clarityrc`, then
 * package.json "clarity": { "lint": … }; whatever is not set keeps its default.
 * @param {string} [cwd]
 * @returns {Promise<{ rules: Record<string, LintLevel>, format: typeof DEFAULT_FORMAT_OPTIONS, ignore: string[] }>}
 */
export async function loadConfig(cwd = process.cwd()) {
  const { existsSync } = await import('node:fs');
  const { readFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  for (const name of ['.clarity-lint.json', '.clarityrc.json', '.clarityrc']) {
    const path = join(cwd, name);
    if (!existsSync(path)) continue;
    try { return mergeConfig(JSON.parse(await readFile(path, 'utf8'))); } catch { /* not JSON: the next one */ }
  }
  const pkg = join(cwd, 'package.json');
  if (existsSync(pkg)) {
    try { const lint = JSON.parse(await readFile(pkg, 'utf8')).clarity?.lint; if (lint) return mergeConfig(lint); } catch { /* defaults */ }
  }
  return mergeConfig({});
}

function mergeConfig(cfg = {}) {
  return {
    rules: normalizeLevels({ ...DEFAULT_LINT_RULES, ...(cfg.rules ?? {}) }),
    format: { ...DEFAULT_FORMAT_OPTIONS, ...(cfg.format ?? {}) },
    ignore: cfg.ignore ?? ['dist/', 'node_modules/', '.git/'],
  };
}

// 'warning', 1, 2, true … are understood too
function normalizeLevels(rules) {
  const out = {};
  for (const [name, v] of Object.entries(rules)) out[name] = v === 'error' || v === 2 ? 'error' : v === 'warn' || v === 'warning' || v === 1 || v === true ? 'warn' : 'off';
  out.syntax = 'error'; out.compile = 'error';
  return out;
}

// ─── reading the tree ─────────────────────────────────────────────────────────

const EVENT_MODIFIERS = ['prevent', 'stop', 'self', 'enter', 'escape', 'esc', 'space', 'tab', 'up', 'down', 'left', 'right', 'delete', 'backspace'];
// tags the compiler knows itself, so they need no import
const BUILT_IN_TAGS = new Set(['Provider', 'Outlet', 'Route', 'Link', 'Portal', 'Suspense', 'Component', 'Activity']);
// names a browser has and Node does not (Node's own globals are read from globalThis below)
const BROWSER_GLOBALS = `window document navigator location history screen localStorage sessionStorage indexedDB caches cookieStore
  alert confirm prompt open close print focus blur scrollTo scrollBy scroll getComputedStyle getSelection matchMedia
  requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback innerWidth innerHeight outerWidth outerHeight
  scrollX scrollY pageXOffset pageYOffset devicePixelRatio visualViewport self top parent frames opener origin isSecureContext
  Node Element HTMLElement SVGElement Document DocumentFragment ShadowRoot Text Comment NodeList HTMLCollection DOMRect DOMPoint DOMMatrix
  HTMLInputElement HTMLTextAreaElement HTMLSelectElement HTMLButtonElement HTMLFormElement HTMLAnchorElement HTMLImageElement
  HTMLCanvasElement HTMLVideoElement HTMLAudioElement HTMLMediaElement HTMLDivElement HTMLSpanElement HTMLDialogElement HTMLIFrameElement
  UIEvent MouseEvent KeyboardEvent PointerEvent TouchEvent WheelEvent InputEvent FocusEvent DragEvent ClipboardEvent SubmitEvent
  ErrorEvent ProgressEvent StorageEvent HashChangeEvent PopStateEvent AnimationEvent TransitionEvent GamepadEvent
  Image Audio Option FileReader FileList DataTransfer Clipboard ClipboardItem DOMParser XMLSerializer XMLHttpRequest EventSource
  IntersectionObserver ResizeObserver MutationObserver PerformanceObserver ReportingObserver
  CanvasRenderingContext2D WebGLRenderingContext WebGL2RenderingContext OffscreenCanvas ImageData ImageBitmap createImageBitmap Path2D
  AudioContext webkitAudioContext OfflineAudioContext AudioBuffer AudioWorkletNode GainNode OscillatorNode MediaRecorder MediaStream
  MediaSource SpeechSynthesisUtterance speechSynthesis Notification Worker SharedWorker ServiceWorker RTCPeerConnection
  CSS CSSStyleSheet CSSStyleDeclaration FontFace customElements trustedTypes GPU GPUBufferUsage GPUTextureUsage GPUShaderStage GPUMapMode
  XRSession XRWebGLLayer XRRigidTransform Gamepad VideoFrame VideoEncoder VideoDecoder AudioData ImageDecoder
  showOpenFilePicker showSaveFilePicker showDirectoryPicker reportError status name length event`.split(/\s+/);
const GLOBALS = new Set([...Object.getOwnPropertyNames(globalThis), ...BROWSER_GLOBALS, 'undefined', 'NaN', 'Infinity', 'arguments', 'globalThis', 'require', 'module', 'exports', 'process']);

/**
 * Every name in a piece of JavaScript, with what is done to it there: 'read', 'write' (assigned
 * or counted up) or 'bind' (declared: a variable, a parameter, a function's own name).
 */
function names(node, found, role = 'read') {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const n of node) names(n, found, role); return; }
  switch (node.type) {
    case 'Identifier': found(node, role); return;
    case 'MemberExpression': names(node.object, found); if (node.computed) names(node.property, found); return;
    case 'Property': if (node.computed) names(node.key, found); names(node.value, found, role); return;
    case 'MethodDefinition': case 'PropertyDefinition': if (node.computed) names(node.key, found); names(node.value, found); return;
    case 'VariableDeclarator': names(node.id, found, 'bind'); names(node.init, found); return;
    case 'FunctionDeclaration': case 'FunctionExpression': case 'ArrowFunctionExpression':
      if (node.id) found(node.id, 'bind');
      names(node.params, found, 'bind'); names(node.body, found); return;
    case 'ClassDeclaration': case 'ClassExpression': if (node.id) found(node.id, 'bind'); names(node.superClass, found); names(node.body, found); return;
    case 'CatchClause': names(node.param, found, 'bind'); names(node.body, found); return;
    case 'AssignmentPattern': names(node.left, found, role); names(node.right, found); return;
    case 'RestElement': names(node.argument, found, role); return;
    case 'ObjectPattern': names(node.properties, found, role); return;
    case 'ArrayPattern': names(node.elements, found, role); return;
    case 'AssignmentExpression': names(node.left, found, node.left.type === 'MemberExpression' ? 'read' : 'write'); names(node.right, found); return;
    case 'UpdateExpression': names(node.argument, found, node.argument.type === 'Identifier' ? 'write' : 'read'); return;
    case 'ForInStatement': case 'ForOfStatement':
      names(node.left, found, node.left.type === 'VariableDeclaration' ? 'read' : 'write'); names(node.right, found); names(node.body, found); return;
    case 'LabeledStatement': names(node.body, found); return;
    case 'BreakStatement': case 'ContinueStatement': case 'MetaProperty': return;
  }
  for (const k in node) { if (k === 'loc' || k === 'type') continue; const v = node[k]; if (v && typeof v === 'object') names(v, found); }
}

/** The names assigned (or counted up) in an expression itself: not those inside a function it only creates. */
function directWrites(node, found) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const n of node) directWrites(n, found); return; }
  if (node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression' || node.type === 'FunctionDeclaration' || node.type === 'ClassExpression') return;
  if (node.type === 'AssignmentExpression' && node.left.type === 'Identifier') found(node.left);
  if (node.type === 'UpdateExpression' && node.argument.type === 'Identifier') found(node.argument);
  for (const k in node) { if (k === 'loc' || k === 'type') continue; const v = node[k]; if (v && typeof v === 'object') directWrites(v, found); }
}

/** Every call in a piece of JavaScript: found(callNode, the callee as text: 'setInterval', 'window.addEventListener', 'new ResizeObserver'). */
function calls(node, found) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const n of node) calls(n, found); return; }
  if (node.type === 'CallExpression' || node.type === 'NewExpression') {
    const path = (c) => (c?.type === 'Identifier' ? c.name : c?.type === 'MemberExpression' && !c.computed ? `${path(c.object) ?? '?'}.${c.property.name}` : c?.type === 'ThisExpression' ? 'this' : null);
    const p = path(node.callee);
    if (p) found(node, node.type === 'NewExpression' ? 'new ' + p : p);
  }
  for (const k in node) { if (k === 'loc' || k === 'type') continue; const v = node[k]; if (v && typeof v === 'object') calls(v, found); }
}

// the closest of `known` to a name somebody mistyped (two edits away at most), or null
function closest(name, known) {
  let best = null, bestD = 3;
  for (const k of known) {
    if (Math.abs(k.length - name.length) > 2) continue;
    const prev = Array.from({ length: name.length + 1 }, (_, i) => i);
    for (let j = 1; j <= k.length; j++) {
      let diag = prev[0]; prev[0] = j;
      for (let i = 1; i <= name.length; i++) { const t = prev[i]; prev[i] = Math.min(prev[i] + 1, prev[i - 1] + 1, diag + (name[i - 1] === k[j - 1] ? 0 : 1)); diag = t; }
    }
    if (prev[name.length] < bestD) { bestD = prev[name.length]; best = k; }
  }
  return best;
}

// ─── the linter ───────────────────────────────────────────────────────────────

/**
 * Lint the source of one `.clarity` file.
 * @param {string} source
 * @param {{ rules?: Record<string, LintLevel|string|number>, fix?: boolean, filename?: string }} [opts]
 * @returns {LintResult}
 */
export function lintCode(source, opts = {}) {
  const levels = normalizeLevels({ ...DEFAULT_LINT_RULES, ...(opts.rules ?? {}) });
  const lineStarts = [0];
  for (let i = 0; i < source.length; i++) if (source[i] === '\n') lineStarts.push(i + 1);
  const offsetOf = (line, column) => (lineStarts[line - 1] ?? source.length) + column - 1;
  const lineText = (line) => source.slice(lineStarts[line - 1] ?? source.length, (lineStarts[line] ?? source.length + 1) - 1);

  /** @type {LintIssue[]} */
  const issues = [];
  // where: an ESTree node, { line, column, length } or a tree node of the DSL together with the name to underline
  // meant: the text that was probably meant in place of what is underlined (offered, never applied unasked)
  const report = (rule, message, where, fix = null, meant = null) => {
    const severity = levels[rule];
    if (!severity || severity === 'off') return;
    let line = 1, column = 1, endLine = 1, endColumn = 2;
    if (where?.loc?.start) { line = where.loc.start.line; column = where.loc.start.column + 1; endLine = where.loc.end.line; endColumn = where.loc.end.column + 1; }
    else if (where) { line = Number(where.line) || 1; column = Number(where.column) || 1; endLine = line; endColumn = column + Math.max(1, where.length ?? 1); }
    const suggest = meant ? { range: [offsetOf(line, column), offsetOf(endLine, endColumn)], text: meant, title: `Change to '${meant}'` } : null;
    issues.push({ severity, rule, message, line, column, endLine, endColumn, fixable: !!fix, fix, suggest });
  };
  // a declaration of the DSL knows where its keyword is; the name comes after it on the same line
  const named = (node, name) => {
    const line = node?.loc?.line ?? 1, from = (node?.loc?.col ?? 1) - 1, at = lineText(line).indexOf(name, from);
    return { line, column: (at < 0 ? from : at) + 1, length: at < 0 ? 1 : name.length };
  };

  let ast = null;
  try { ast = new Parser(null, source, { typescript: opts.typescript }).parse(); }
  catch (e) {
    report('syntax', firstLine(e), { line: e.line, column: e.col, length: 1 });
  }
  if (ast) {
    lintProgram(ast, { source, report, named, lineText, offsetOf });
    // what the compiler itself refuses (it checks the ai: lists against each other, for one)
    try { compile(source, { filename: opts.filename ?? 'file.clarity', typescript: opts.typescript }); }
    catch (e) { if (!issues.some((i) => i.severity === 'error' && i.line === Number(e.line))) report('compile', firstLine(e), { line: e.line, column: e.col, length: 1 }); }   // (unless a rule has already said it, with a better place)
  }

  issues.sort((a, b) => a.line - b.line || a.column - b.column);
  let fixedCode = null;
  if (opts.fix) {
    const fixes = issues.filter((i) => i.fix).map((i) => i.fix).sort((a, b) => b.range[0] - a.range[0]);
    let out = source, last = Infinity;
    for (const f of fixes) { if (f.range[1] > last) continue; out = out.slice(0, f.range[0]) + f.text + out.slice(f.range[1]); last = f.range[0]; }
    fixedCode = out;
  }
  return { issues, fixedCode, errorCount: issues.filter((i) => i.severity === 'error').length, warningCount: issues.filter((i) => i.severity === 'warn').length };
}

const firstLine = (e) => String(e?.message ?? e).split('\n')[0].replace(/^\[Clarity [A-Za-z]+\]\s*/, '');

function lintProgram(ast, { source, report, named }) {
  // ── what the file itself declares ──
  const imported = new Map();                       // local name → { node (the Import), used }
  for (const imp of ast.imports ?? []) for (const s of imp.specifiers ?? []) imported.set(s.local, { imp, spec: s, used: false });
  for (const imp of ast.imports ?? []) {                                      // (older trees: default and namespace beside the list)
    if (imp.default && !imported.has(imp.default)) imported.set(imp.default, { imp, spec: null, used: false });
    if (imp.namespace && !imported.has(imp.namespace)) imported.set(imp.namespace, { imp, spec: null, used: false });
  }
  const stores = new Set((ast.stores ?? []).map((s) => s.name));
  const componentNames = new Set();
  for (const comp of ast.components ?? []) {
    if (componentNames.has(comp.name)) report('no-duplicate-declaration', `Two components in this file are called '${comp.name}'.`, named(comp, comp.name));
    componentNames.add(comp.name);
  }
  const useImport = (name) => { const i = imported.get(name); if (i) i.used = true; };
  for (const s of ast.stores ?? []) names(s.init, (id) => useImport(id.name));

  for (const comp of ast.components ?? []) {
    if (!/^[A-Z]/.test(comp.name)) report('component-name-pascal', `Component '${comp.name}' should start with a capital ('${comp.name[0].toUpperCase()}${comp.name.slice(1)}'): a tag that starts in lower case is read as an HTML element.`, named(comp, comp.name));

    // ── what the component declares: name → kind ──
    const declared = new Map(), declNode = new Map();
    const declare = (name, kind, node) => {
      if (declared.has(name)) report('no-duplicate-declaration', `'${name}' is declared twice in ${comp.name} (as ${article(declared.get(name))} and as ${article(kind)}).`, node?.loc?.start ? node : named(node ?? comp, name));
      else { declared.set(name, kind); declNode.set(name, node); }
    };
    // (a name used in a type is used: a parameter's, a state's, an action's, a type declared in the component)
    const typed = [...(comp.params ?? []).map((p) => p.type), ...comp.body.map((n) => n.typeText ?? n.signature ?? (n.type === 'TypeDecl' ? n.text : null)), ...(ast.types ?? []).map((t) => t.text)].filter(Boolean).join('\n');
    for (const [name] of imported) if (typed && new RegExp(`\\b${name}\\b`).test(typed)) useImport(name);
    for (const p of comp.params ?? []) declare(p.name, 'prop', comp);
    const bodyOf = (type) => comp.body.filter((n) => n.type === type);
    for (const n of comp.body) {
      if (n.type === 'StateDecl') declare(n.name, 'state', n);
      else if (n.type === 'AsyncStateDecl') { declare(n.name, 'async state', n); declared.set(n.name + 'Loading', 'state'); declared.set(n.name + 'Error', 'state'); }
      else if (n.type === 'ComputedDecl') declare(n.name, 'computed', n);
      else if (n.type === 'RefDecl') declare(n.name, 'ref', n);
      else if (n.type === 'ActionDecl') declare(n.name, 'action', n);
      else if (n.type === 'ServerBlock') for (const d of n.data ?? []) declare(d.name, 'server data', d);
      else if (n.type === 'JSDecl') {
        const s = n.stmt;
        // (what a pattern reads is not declared by it: a computed key `{ [k]: v }`, a default `{ a = b }`)
        if (s?.type === 'VariableDeclaration') for (const d of s.declarations) names(d.id, (id, role) => { if (role === 'bind') declare(id.name, 'local', id); }, 'bind');
        else if (s?.id?.name) declare(s.id.name, 'local', s.id);
      }
    }
    if (!comp.body.some((n) => n.type === 'RenderBlock')) report('render-required', `Component '${comp.name}' has no render { } block, so it draws nothing.`, named(comp, comp.name));

    // ── every use of a name in the component ──
    const reads = new Map(), writes = new Map(), bound = new Set(['children', '__ssr']);
    const undef = [];                                  // [name, where] for later, when everything bound is known
    const count = (map, name) => map.set(name, (map.get(name) ?? 0) + 1);
    const use = (place) => (id, role) => {
      if (role === 'bind') { bound.add(id.name); return; }
      count(role === 'write' ? writes : reads, id.name); useImport(id.name);
      undef.push([id.name, id]);
      if (role === 'write' && declared.get(id.name) === 'computed') report('no-assign-computed', `'${id.name}' is a computed: it is worked out from other values and cannot be assigned. Assign the state it is made from, or make it a state.`, id);
    };
    const js = (node, place) => {
      names(node, use(place));
      // an assignment that is not inside a function runs when the expression is worked out, not when something happens
      if (place === 'computed' || place === 'template') directWrites(node, (id) => {
        if (declared.get(id.name) === 'computed') return;                              // (said above)
        report('no-assign-in-expression', place === 'computed'
          ? `'${id.name}' is assigned inside a computed: that runs every time the computed is worked out. Do it in an action or an effect.`
          : `'${id.name}' is assigned inside a { } of the template: that happens while the template is drawn, not when the user does something. For a callback write { () => { ${id.name} = … } }; for a DOM event, on:event={ … }.`, id);
      });
    };

    for (const p of comp.params ?? []) if (p.default) js(p.default, 'init');                // a default is read when nothing was handed over
    for (const n of comp.body) {
      if (n.type === 'StateDecl' || n.type === 'AsyncStateDecl') js(n.init, 'init');
      else if (n.type === 'ComputedDecl') js(n.expr, 'computed');
      else if (n.type === 'JSDecl') { names(n.stmt, use('js')); }
      else if (n.type === 'ActionDecl') { names(n.paramNodes, use('js'), 'bind'); js(n.body, 'js'); }
      else if (n.type === 'EffectDecl') {
        for (const d of n.deps ?? []) { const base = String(d).split('.')[0]; count(reads, base); useImport(base); if (!declared.has(base) && !stores.has(base) && !imported.has(base)) { const near = closest(base, declared.keys()); report('effect-unknown-dep', `effect on (${d}): '${base}' is not declared in ${comp.name}${meantText(near)}.`, named(n, base), null, near); } }
        js(n.body, 'js');
      }
      else if (n.type === 'OnMountBlock' || n.type === 'BeforeMountBlock' || n.type === 'OnCleanupBlock') js(n.body, 'js');
      else if (n.type === 'ServerBlock') for (const d of n.data ?? []) js(d.init, 'js');
      else if (n.type === 'AIDecl') {
        for (const t of n.targets ?? []) {
          const base = String(t).split('.')[0]; count(reads, base);
          if (!declared.has(base) && !stores.has(base)) { const near = closest(base, declared.keys()); report('ai-unknown-target', `ai:${n.capability} lists '${t}', but ${comp.name} declares no '${base}'${meantText(near)}.`, named(n, base), null, near); }
        }
      }
    }

    // ── the template ──
    const element = (el, parent) => {
      if (!el || typeof el !== 'object') return;
      if (el.type === 'JSXExpr') { js(el.expr, 'template'); return; }
      if (el.type !== 'JSXElement') return;
      const tag = el.tag ?? '', attrs = el.attrs ?? [], attr = (...list) => attrs.find((a) => a.type === 'Attr' && list.includes(a.name));
      const tagAt = { line: el.loc?.line ?? 1, column: (el.loc?.col ?? 1) + 1, length: Math.max(1, tag.length) };

      if (/^[A-Z]/.test(tag) || tag.includes('.')) {
        const base = tag.split('.')[0];
        count(reads, base); useImport(base);
        if (!declared.has(base) && !imported.has(base) && !componentNames.has(base) && !stores.has(base) && !BUILT_IN_TAGS.has(base) && !bound.has(base)) {
          const near = closest(base, [...imported.keys(), ...componentNames].filter((k) => /^[A-Z]/.test(k)));
          report('no-undef', `<${tag}> is not imported and not declared in this file${meantText(near)}.`, tagAt, null, near && !tag.includes('.') ? near : null);
        }
      }
      if (tag === 'else' && parent?.tag !== 'when') report('else-outside-when', '<else> belongs directly inside a <when>: here it is drawn as an unknown element.', tagAt);
      if (tag === 'when' && !attr('test', 'cond')) report('when-requires-test', '<when> needs test={ … }: without it the content is never shown.', tagAt);
      if (tag === 'list') {
        if (!attr('items', 'each', 'of')) report('list-requires-items', '<list> needs items={ … }: without it there is nothing to draw.', tagAt);
        else if (!attr('key')) report('list-key', '<list> has no key: rows are matched by identity. Give key="id" (or key={ … }) when the items are rebuilt between updates.', tagAt);
        const as = attr('as'), index = attr('index');
        bound.add(as?.value?.type === 'Literal' ? String(as.value.value) : 'item');
        if (index?.value?.type === 'Literal') bound.add(String(index.value.value));
      }
      if (tag === 'img' && !attr('alt') && !attrs.some((a) => a.type === 'SpreadAttr')) report('img-alt', '<img> has no alt. Describe the picture, or write alt="" when it is only decoration.', tagAt);

      const seen = new Set();
      for (const a of attrs) {
        const at = { line: a.loc?.line ?? tagAt.line, column: a.loc?.col ?? tagAt.column, length: 1 };
        if (a.type === 'Attr') {
          at.length = a.name.length;
          if (seen.has(a.name)) report('duplicate-attribute', `'${a.name}' is given twice on <${tag}>.`, at);
          seen.add(a.name);
          const fixedWord = tag === 'list' && ['as', 'index', 'key'].includes(a.name) && a.value?.type === 'Literal';
          if (a.value && typeof a.value.start === 'number' && !fixedWord) js(a.value, a.name === 'ref' ? 'ref' : 'template');
        } else if (a.type === 'EventAttr') {
          bound.add('e');
          for (const m of a.modifiers ?? []) {
            if (EVENT_MODIFIERS.includes(m)) continue;
            const near = closest(m, EVENT_MODIFIERS), written = `on:${a.event}.${(a.modifiers ?? []).join('.')}`;
            report('unknown-event-modifier', `on:${a.event}.${m}: there is no '${m}' modifier${near ? ` (did you mean '.${near}'?)` : ''}. The ones there are: ${EVENT_MODIFIERS.map((x) => '.' + x).join(' ')}.`, { ...at, length: written.length }, null, near ? `on:${a.event}.${a.modifiers.map((x) => (x === m ? near : x)).join('.')}` : null);
          }
          js(a.handler, 'handler');
        } else if (a.type === 'BindAttr') {
          const target = a.signal;
          if (target?.type === 'Identifier') {
            count(reads, target.name); count(writes, target.name); useImport(target.name); undef.push([target.name, target]);
            const kind = declared.get(target.name);
            if (kind === 'computed' || kind === 'action') report('bind-target', `bind:${a.prop}={ ${target.name} }: '${target.name}' is ${article(kind)}, and bind: writes to what it is given. Bind a state.`, target);
          } else js(target, 'template');
        } else if (a.type === 'LetAttr') {
          for (const m of String(a.pattern ?? '').matchAll(/[A-Za-z_$][\w$]*/g)) bound.add(m[0]);
        } else if (a.type === 'SpreadAttr') js(a.expr, 'template');
      }
      for (const c of el.children ?? []) element(c, el);
    };
    for (const r of bodyOf('RenderBlock')) element(r.root, null);

    // ── names nobody declared ──
    const reported = new Set();
    for (const [name, where] of undef) {
      if (declared.has(name) || bound.has(name) || imported.has(name) || stores.has(name) || componentNames.has(name) || GLOBALS.has(name) || reported.has(name)) continue;
      reported.add(name);
      const near = closest(name, [...declared.keys(), ...bound, ...imported.keys()]);
      report('no-undef', `'${name}' is not declared in ${comp.name}, not imported and not a global${meantText(near)}.`, where, null, near);
    }

    // ── declared and never used ──
    const everything = (name) => (reads.get(name) ?? 0) + (writes.get(name) ?? 0);
    for (const [name, kind] of declared) {
      const node = declNode.get(name);
      if (!node) continue;                                                            // (the two an async state brings with it)
      const where = node.loc?.start ? node : named(node, name);
      if ((kind === 'state' || kind === 'async state') && !(reads.get(name) > 0) && !(kind === 'async state' && everything(name + 'Loading') + everything(name + 'Error') > 0)) {
        report('no-unused-state', writes.get(name) > 0 ? `State '${name}' is assigned but nothing reads it.` : `State '${name}' is never used.`, where);
      } else if (kind === 'computed' && !(reads.get(name) > 0)) report('no-unused-computed', `Computed '${name}' is never read.`, where);
      else if (kind === 'ref' && everything(name) === 0) report('no-unused-ref', `Ref '${name}' is never used: bind it with ref={ ${name} }, or remove it.`, where);
      else if (kind === 'prop' && everything(name) === 0) report('no-unused-prop', comp.params.find((p) => p.name === name)?.rest ? `The rest parameter '...${name}' of ${comp.name} is never used: hand it on with <tag {...${name}}>, or remove it.` : `Parameter '${name}' of ${comp.name} is never used.`, named(comp, name));
      else if (kind === 'action' && everything(name) === 0) report('no-unused-action', `Action '${name}' is never called and is not listed in ai:actionable.`, where);
    }

    // ── started and never stopped ──
    const started = [], all = new Set();
    const setup = comp.body.filter((n) => n.type === 'OnMountBlock' || n.type === 'BeforeMountBlock' || n.type === 'EffectDecl');
    for (const n of comp.body) calls(n.type === 'RenderBlock' ? null : (n.body ?? n.stmt ?? n.init ?? n.expr), (_, path) => all.add(path.split('.').pop().replace(/^new /, '')));
    const walkTemplate = (el) => { if (!el || typeof el !== 'object') return; for (const a of el.attrs ?? []) calls(a.handler ?? a.value ?? a.expr, (_, path) => all.add(path.split('.').pop())); if (el.expr) calls(el.expr, (_, path) => all.add(path.split('.').pop())); for (const c of el.children ?? []) walkTemplate(c); };
    for (const r of bodyOf('RenderBlock')) walkTemplate(r.root);
    for (const n of setup) calls(n.body, (call, path) => started.push([call, path]));
    const OUTSIDE = /^(window|document|globalThis|self|document\.body|document\.documentElement|visualViewport|screen\.orientation|navigator\.\w+)\.addEventListener$/;
    for (const [call, path] of started) {
      const last = path.split('.').pop();
      let needs = null, what = null;
      if (last === 'setInterval' && !path.startsWith('new ')) { needs = ['clearInterval']; what = 'An interval'; }
      else if (OUTSIDE.test(path)) {
        const o = call.arguments?.[2];
        const self = o?.type === 'ObjectExpression' && o.properties.some((p) => (p.key?.name === 'once' && p.value?.value === true) || p.key?.name === 'signal');
        if (!self) { needs = ['removeEventListener', 'abort']; what = `A listener on ${path.replace(/\.addEventListener$/, '')}`; }
      }
      else if (/^new (ResizeObserver|IntersectionObserver|MutationObserver|PerformanceObserver)$/.test(path)) { needs = ['disconnect']; what = `${/^new (\w+)/.exec(path)[1].replace(/^([AEIOU])/, 'An $1').replace(/^(?!An )/, 'A ')}`; }
      else if (/^new (WebSocket|EventSource)$/.test(path)) { needs = ['close']; what = `A ${path.slice(4)}`; }
      if (needs && !needs.some((n) => all.has(n))) {
        report('missing-cleanup', `${what} is started here and nothing in ${comp.name} stops it (${needs[0]}), so it lives on after the component is gone. Stop it in onCleanup { }, or return a function from onMount.`, call);
      }
    }
  }

  // ── imports nobody used ──
  const byImport = new Map();
  for (const [name, i] of imported) { if (!byImport.has(i.imp)) byImport.set(i.imp, []); byImport.get(i.imp).push([name, i]); }
  for (const [imp, list] of byImport) {
    const unused = list.filter(([, i]) => !i.used);
    if (!unused.length) continue;
    const es = imp.estree;
    // the repair keeps the import itself (a module may do something when it is loaded) and drops only the names
    let fix = null;
    if (es?.source && typeof es.start === 'number' && list.every(([, i]) => i.spec)) {
      const kept = list.filter(([, i]) => i.used).map(([, i]) => i.spec);
      const def = kept.find((s) => s.kind === 'default'), ns = kept.find((s) => s.kind === 'namespace'), named_ = kept.filter((s) => s.kind === 'named');
      const parts = [];
      if (def) parts.push(def.local);
      if (ns) parts.push(`* as ${ns.local}`);
      if (named_.length) parts.push(`{ ${named_.map((s) => (s.imported === s.local ? s.local : `${s.imported} as ${s.local}`)).join(', ')} }`);
      fix = { range: [es.start, es.source.start], text: parts.length ? `import ${parts.join(', ')} from ` : 'import ' };
    }
    unused.forEach(([name, i], k) => {
      const spec = es?.specifiers?.find((s) => s.local?.name === name);
      report('no-unused-import', `'${name}' is imported from '${imp.source}' and never used.`, spec?.local ?? { line: imp.loc?.line ?? 1, column: imp.loc?.col ?? 1, length: 6 }, k === 0 ? fix : null);
    });
  }
}

const article = (kind) => (kind === 'action' || kind === 'async state' ? `an ${kind}` : kind === 'server data' ? kind : `a ${kind}`);
const meantText = (near) => (near ? ` (did you mean '${near}'?)` : '');

// ─── the formatter ────────────────────────────────────────────────────────────

/**
 * Tidy the whitespace of a `.clarity` file. Nothing but whitespace is touched, and the result is
 * checked: when it would compile differently from the original, the original comes back.
 * @param {string} source
 * @param {Partial<typeof DEFAULT_FORMAT_OPTIONS>} [opts]
 * @returns {string}
 */
export function formatCode(source, opts = {}) {
  const o = { ...DEFAULT_FORMAT_OPTIONS, ...opts };
  const eol = o.endOfLine === 'crlf' ? '\r\n' : o.endOfLine === 'cr' ? '\r' : '\n';
  const unit = ' '.repeat(Math.max(1, Number(o.indent) || 2));
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const closing = (text) => (text.length && !text.endsWith('\n') ? text + '\n' : text).replace(/\n/g, eol);

  // the least there is to do: one kind of line ending, a newline at the end
  const least = closing(lines.join('\n'));
  // all of it: no spaces at the end of a line, short runs of empty lines, one kind of indentation
  const out = []; let empty = 0;
  for (let line of lines) {
    line = line.replace(/[ \t]+$/, '');
    if (line === '') { if (++empty > Math.max(0, o.maxEmptyLines) && out.length) continue; } else empty = 0;
    const lead = /^[ \t]*/.exec(line)[0];
    if (lead) {
      const width = lead.replace(/\t/g, unit).length;
      line = (o.useTabs ? '\t'.repeat(Math.floor(width / unit.length)) + ' '.repeat(width % unit.length) : ' '.repeat(width)) + line.slice(lead.length);
    }
    out.push(line);
  }
  while (out.length > 1 && out[out.length - 1] === '' && out[out.length - 2] === '') out.pop();
  const full = closing(out.join('\n').replace(/^\n+/, ''));

  const built = (text) => { try { return compile(text, { filename: 'format.clarity' }).code.replace(/\/\/@ SM:\d+[^\n]*\n?/g, ''); } catch { return null; } };
  const before = built(source);
  if (before === null) return least === source ? source : (built(least) === null ? least : source);   // it does not compile: only the line endings
  if (built(full) === before) return full;
  if (built(least) === before) return least;
  return source;
}

// ─── files ────────────────────────────────────────────────────────────────────

/**
 * Format one file.
 * @param {string} filePath
 * @param {{ write?: boolean } & Partial<typeof DEFAULT_FORMAT_OPTIONS>} [opts]  write: false only reports
 * @returns {Promise<{ changed: boolean, content: string, filePath: string }>}
 */
export async function formatFile(filePath, opts = {}) {
  const { readFile, writeFile } = await import('node:fs/promises');
  const { write = true, ...format } = opts;
  const original = await readFile(filePath, 'utf8');
  const config = await loadConfig();
  const content = formatCode(original, { ...config.format, ...format });
  const changed = content !== original;
  if (changed && write) await writeFile(filePath, content, 'utf8');
  return { changed, content, filePath };
}

/**
 * Lint one file.
 * @param {string} filePath
 * @param {{ fix?: boolean, rules?: Record<string, LintLevel|string|number> }} [opts]  fix: write the safe repairs back
 * @returns {Promise<LintResult>}
 */
export async function lintFile(filePath, opts = {}) {
  const { readFile, writeFile } = await import('node:fs/promises');
  const source = await readFile(filePath, 'utf8');
  const rules = opts.rules ?? (await loadConfig()).rules;
  const typescript = opts.typescript !== undefined ? opts.typescript || null : (await import('./ts-find.js')).typescriptFor(filePath);      // by the file's project (1.4)
  let result = lintCode(source, { rules, fix: !!opts.fix, filename: filePath, typescript });
  let fixed = false;
  if (opts.fix && result.fixedCode !== null && result.fixedCode !== source) {
    await writeFile(filePath, result.fixedCode, 'utf8');
    fixed = true;
    result = lintCode(result.fixedCode, { rules, filename: filePath, typescript });     // what is left after the repairs
  }
  return { ...result, filePath, fixed };
}

/**
 * Every `.clarity` file under a folder: format them or lint them.
 * @param {string} dir
 * @param {'format'|'lint'} [mode]
 * @param {object} [opts]  as for formatFile / lintFile
 * @returns {Promise<any[]>}
 */
export async function processDirectory(dir, mode = 'lint', opts = {}) {
  const { readdir, stat } = await import('node:fs/promises');
  const { join, resolve, relative, sep } = await import('node:path');
  const config = await loadConfig();
  const root = resolve(dir), results = [];
  const ignored = (full, entry) => { const rel = relative(root, full).split(sep).join('/'); return config.ignore.some((ig) => { const name = ig.replace(/\/$/, ''); return entry === name || rel === name || rel.startsWith(name + '/'); }); };
  async function walk(current) {
    for (const entry of (await readdir(current).catch(() => [])).sort()) {
      const full = join(current, entry);
      if (ignored(full, entry)) continue;
      const info = await stat(full).catch(() => null);
      if (!info) continue;
      if (info.isDirectory()) await walk(full);
      else if (entry.endsWith('.clarity')) {
        const shown = join(dir, relative(root, full)).split(sep).join('/');              // the path as the caller wrote the folder, not the whole of it; with '/' on Windows too
        results.push(mode === 'format' ? await formatFile(shown, opts) : await lintFile(shown, { rules: config.rules, ...opts }));
      }
    }
  }
  await walk(root);
  return results;
}

// ─── the report ───────────────────────────────────────────────────────────────

/**
 * What the linter found, as text for a terminal ('pretty'), one line per finding ('compact') or JSON.
 * @param {LintResult[]} results
 * @param {'pretty'|'compact'|'json'} [format]
 * @param {{ color?: boolean }} [opts]
 * @returns {string}
 */
export function formatLintReport(results, format = 'pretty', opts = {}) {
  if (format === 'json') return JSON.stringify(results.map(({ fixedCode, ...r }) => r), null, 2);
  const color = opts.color ?? (typeof process !== 'undefined' && !!process.stdout?.isTTY && !process.env.NO_COLOR);
  const paint = (code, text) => (color ? `\x1b[${code}m${text}\x1b[0m` : text);
  const lines = [];
  let errors = 0, warnings = 0, fixable = 0;
  for (const result of results) {
    if (!result.issues?.length) continue;
    if (format === 'pretty') lines.push('', paint(4, result.filePath ?? '<source>'));
    for (const issue of result.issues) {
      if (issue.severity === 'error') errors++; else warnings++;
      if (issue.fixable) fixable++;
      const where = `${issue.line}:${issue.column}`;
      if (format === 'pretty') lines.push(`  ${where.padEnd(8)} ${issue.severity === 'error' ? paint(31, 'error  ') : paint(33, 'warning')}  ${issue.message}  ${paint(90, issue.rule)}`);
      else lines.push(`${result.filePath ?? '<source>'}:${where}: ${issue.severity === 'error' ? 'error' : 'warning'}: ${issue.message} (${issue.rule})`);
    }
  }
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  if (!errors && !warnings) lines.push(paint(32, `No problems in ${plural(results.length, 'file')}.`));
  else {
    lines.push('', `${errors ? paint(31, plural(errors, 'error')) : ''}${errors && warnings ? ', ' : ''}${warnings ? paint(33, plural(warnings, 'warning')) : ''} in ${plural(results.filter((r) => r.issues?.length).length, 'file')}.`);
    if (fixable) lines.push(`${plural(fixable, 'finding')} can be repaired with --fix.`);
  }
  return lines.join('\n');
}
