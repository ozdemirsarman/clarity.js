/**
 * TypeScript inside a component (1.4).
 *
 * These need the `typescript` package, which the framework does not depend on. It is looked for
 * beside the compiler named by CLARITY_TSC, then in this repository's node_modules; where there is
 * none, each test says so and passes (as the declaration tests do).
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assert, assertEqual, SRC } from './harness.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

/** The `typescript` module, or null. */
export function findTypeScript() {
  const places = [process.env.CLARITY_TSC && fs.existsSync(process.env.CLARITY_TSC) ? path.dirname(fs.realpathSync(process.env.CLARITY_TSC)) : null, ROOT, path.join(ROOT, 'website')].filter(Boolean);
  for (const from of places) { try { return createRequire(path.join(from, 'x.js'))('typescript'); } catch { /* not there */ } }
  return null;
}
const ts = findTypeScript();
const none = () => { console.log('      \x1b[90mno typescript here (CLARITY_TSC names none): not tried\x1b[0m'); };

const acorn = await import('acorn');
const { generate } = await import('astring');
const { eraseTypes, eraseTypesAt, TypeEraseError } = await import(pathToFileURL(path.join(SRC, 'ts-erase.js')).href);
const shape = (js) => generate(acorn.parse(js, { ecmaVersion: 'latest', sourceType: 'module' }));

const CORPUS = [
  `const a: number = 1;`,
  `let b: string | null = null, c: Array<{ id: number }> = [];`,
  `function f<T extends object>(x: T, y?: string, ...rest: number[]): T { return x as T }`,
  `const g = (x: number): string => String(x);`,
  `const h = async <T,>(x: T): Promise<T> => x;`,
  `const m = new Map<string, number>(); m.set('a', 1);`,
  `const v = (e.target as HTMLInputElement).value;`,
  `const w = el!.focus(); const z = a!.b!.c;`,
  `const p = { a: 1 } satisfies { a: number };`,
  `interface Row { id: number; name?: string }\nconst rows: Row[] = [];`,
  `type Tone = 'warm' | 'cold';\nlet tone: Tone = 'warm';`,
  `import type { A } from './a.js';\nimport { type B, c } from './b.js';\nimport d, { type E } from './d.js';\nconsole.log(c, d);`,
  `declare const VERSION: string;\ndeclare function ext(a: number): void;\nconsole.log(1);`,
  `function over(a: string): string;\nfunction over(a: number): number;\nfunction over(a: any): any { return a }`,
  `class Box<T> implements Holder<T> {\n  private value: T;\n  readonly id = 1;\n  declare meta: string;\n  static count: number = 0;\n  maybe?: string;\n  sure!: number;\n  constructor(value: T) { this.value = value }\n  get(): T { return this.value }\n  protected set(v: T): void { this.value = v }\n  [key: string]: unknown;\n}`,
  `abstract class Shape { abstract area(): number; describe(): string { return 'shape' } }`,
  `const cb: (a: number, b: string) => void = (a, b) => {};`,
  `const x = <const>['a', 'b']; const y = <HTMLElement>el;`,
  `function assertIs(v: unknown): asserts v is string {}\nfunction isStr(v: unknown): v is string { return typeof v === 'string' }`,
  `const arrow = (a: number, b: number)\n  : number\n  => a + b;`,
  `const obj = { method<T>(this: Window, a: T): T { return a }, prop: 1 as const };`,
  `for (const item of items as Row[]) { const n: number = item.id!; total += n }`,
  `const fn = function <T>(a: T): asserts a is NonNullable<T> {};`,
  `let u: undefined | (() => void); u?.();`,
  `const t = signal<number>(0); const q = createQuery<User[]>('users', load);`,
  `try { run() } catch (e: unknown) { console.log((e as Error).message) }`,
  `const { a: aa, b: bb }: { a: number; b: string } = obj; const [first, second]: [number, string] = pair;`,
  `const big = 1 as unknown as string; const neg = (-1)!;`,
  `label: for (let i: number = 0; i < 3; i++) { if (i as number) continue label }`,
  'const tpl = `a ${b as string} c ${fn<number>(1)}`;',
  `const gen = function* <T>(xs: Iterable<T>): Generator<T, void, unknown> { yield* xs };`,
  `const o = { get v(): number { return 1 }, set v(n: number) {} };`,
  `const plain = { a: 1, b: [2, 3] }; function same(a, b = 2) { return a < b }`,
];

t('TS1: the types of a piece of TypeScript are blanked in place: the same length, the same line breaks, and what is left is what the TypeScript compiler itself emits', () => {
  if (!ts) return none();
  const viaTsc = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, alwaysStrict: false } }).outputText.replace(/^\s*["']use strict["'];?\s*/, '');
  for (const src of CORPUS) {
    const erased = eraseTypes(ts, src);
    assertEqual(erased.length, src.length, `the same length: ${src}`);
    assert([...src].every((ch, i) => (ch === '\n') === (erased[i] === '\n')), `no line break moved: ${src}`);
    assert([...src].every((ch, i) => erased[i] === ch || erased[i] === ' ' || erased[i] === ')'), `nothing is written but spaces: ${JSON.stringify(erased)}`);
    let mine; try { mine = shape(erased); } catch (e) { throw new Error(`what is left is not JavaScript (${e.message}): ${JSON.stringify(erased)}`); }
    assertEqual(mine, shape(viaTsc(src)), `the same program as tsc gives for: ${src}`);
  }
  assertEqual(eraseTypes(ts, CORPUS.at(-1)), CORPUS.at(-1), 'JavaScript is left as it is');
});

t('TS2: what is not just a type is refused, with its place and what to write in its stead', () => {
  if (!ts) return none();
  const refused = (src) => { try { eraseTypes(ts, src); return null; } catch (e) { return e; } };
  for (const [src, word, at] of [['const a = 1;\nenum E { A, B }', 'enum', 13], ['namespace N { export const a = 1 }', 'namespace', 0], ['class C { constructor(private x: number) {} }', 'parameter property', 22], ['@dec class D {}', 'decorator', 0], ['import fs = require("fs")', 'require', 0]]) {
    const e = refused(src);
    assert(e instanceof TypeEraseError && e.message.includes(word) && e.pos === at, `${src}: ${e?.message} @${e?.pos}`);
  }
  assert(/as const/.test(refused('enum E { A }').message), 'an enum is told what to write');
  assert(refused('declare enum E { A }\ndeclare namespace N { const a: number }\nconst b = 1;') === null, 'what is only declared is only a type');
});

t('TS3: a piece is found where it stands in a larger text that is not TypeScript, and only the piece is touched: an expression, a block, a parameter list with its body, a statement', () => {
  if (!ts) return none();
  const at = (text, mark, kind) => { const start = text.indexOf(mark) + mark.length; const got = eraseTypesAt(ts, text, start, kind); assertEqual(got.code.length, text.length); return { ...got, piece: got.code.slice(start, got.end), rest: text.slice(got.end) }; };
  let r = at('<p>{ (e.target as HTMLInputElement).value, m = x! }</p> <b as T>', '<p>{ ', 'expression');
  assertEqual(r.piece, '(e.target                    ).value, m = x '); assertEqual(r.rest, ' }</p> <b as T>'); assert(r.code.endsWith('<b as T>'), 'what follows the piece is not touched');
  r = at('x={ { a: 1 as number, b } } y', 'x={ ', 'expression');
  assertEqual(r.piece, '{ a: 1          , b }', 'an object is an expression here, not a block');
  r = at('action add(by: number, opt?: string): void { total = total + by; return }\n  render { <p /> }', 'action add', 'function');
  assertEqual(r.piece, '(by        , opt         )       { total = total + by; return }'); assertEqual(r.rest, '\n  render { <p /> }');
  r = at('onMount { const el = box! as HTMLElement; await tick(); return () => el.remove() }\nrender {', 'onMount ', 'block');
  assertEqual(r.piece, '{ const el = box                ; await tick(); return () => el.remove() }'); assertEqual(r.rest, '\nrender {');
  r = at('  const k: number = 3\n  state n = 0', '  ', 'statement');
  assertEqual(r.piece, 'const k         = 3'); assertEqual(r.rest, '\n  state n = 0');
  r = at('interface Row { id: number }\ncomponent A() {', '', 'statement');
  assert(r.empty && r.changed && r.rest === '\ncomponent A() {', 'a statement that was only a type leaves nothing, and says so');
  r = at('a + b }', '', 'expression');
  assert(!r.changed && r.code === 'a + b }' && r.rest === ' }', 'plain JavaScript comes back as it was');
});

// ─── in a component ──────────────────────────────────────────────────────────

const compileOf = async () => (await import(pathToFileURL(path.join(SRC, 'index.js')).href)).compile;
const { render, flush, click } = await import('./harness.js');

const TYPED = `interface Row { id: number; name: string }
type Tone = 'warm' | 'cold'
import type { Unused } from './nowhere.js'

component Badge(tone: Tone = 'warm', label?: string, count: number = 0, ...rest) {
  render { <b class={ 'badge-' + tone } data-count={ count } {...rest}>{ label ?? "none" }</b> }
}

component App(start: number = 2) {
  state rows: Row[] = [{ id: 1, name: "Ada" }]
  state n: number = start
  state tone: Tone = 'cold'
  async state loaded: Array<Row> = []
  computed total: number = rows.length + n
  ref box: HTMLInputElement
  const step: number = 2
  interface Local { a: number }
  function label(r: Row): string { return r.id + ":" + (r.name as string) }
  action add(by: number = step): void {
    n = n + by
    rows = [...rows, { id: rows.length + 1, name: (box!.value || "x") as string }]
  }
  effect on (n) { const seen: number = n as number; void seen }
  onMount { const el = box! as HTMLInputElement; el.dataset.ready = "yes" }
  render {
    <div>
      <input ref={ box } value="Deniz" />
      <button id="add" on:click={ add() }>add</button>
      <button id="flip" on:click={ tone = (tone === 'warm' ? 'cold' : 'warm') as Tone }>flip</button>
      <p id="out">{ total as number }|{ rows.map((r: Row): string => label(r)).join() }|{ loaded.length }</p>
      <Badge id="a" /><Badge id="b" tone={ tone } label="L" count={ n * 2 } />
    </div>
  }
}`;

t('TS4: a component written in TypeScript compiles and runs: typed parameters with defaults, typed state, computed, ref and actions, interfaces and type aliases, casts and generics in the template', async () => {
  if (!ts) return none();
  const r = await render(TYPED, { component: 'App', typescript: ts, filename: 'App.clarity' });
  assert(!/:\s*(number|Row|Tone|string)\b/.test(r.code.replace(/"[^"]*"|'[^']*'/g, '')) && !/\binterface\b|\bas (Tone|number|string|HTMLInputElement)\b/.test(r.code), 'no type is left in what was compiled');
  assertEqual(r.$('#out').textContent, '3|1:Ada|0');
  assertEqual(r.$('#a').outerHTML, '<b data-count="0" id="a" class="badge-warm">none</b>', 'defaults stand in for what was not handed over');
  assertEqual(r.$('#b').outerHTML, '<b data-count="4" id="b" class="badge-cold">L</b>');
  assertEqual(r.$('input').dataset.ready, 'yes');
  click(r.$('#add')); click(r.$('#flip')); await flush();
  assertEqual(r.$('#out').textContent, '6|1:Ada,2:Deniz|0', 'an action\'s own default (by = step) and a cast inside it');
  assertEqual(r.$('#b').outerHTML, '<b data-count="8" id="b" class="badge-warm">L</b>', 'a live value takes the default\'s place and is followed');
  r.unmount();
});

t('TS5: positions do not move: an error in a TypeScript component is reported at its line and column, with the line as it was written', async () => {
  if (!ts) return none();
  const compile = await compileOf();
  const fails = (src) => { try { compile(src, { filename: 'E.clarity', typescript: ts }); return null; } catch (e) { return e; } };
  let e = fails('component A(n: number) {\n  state rows: Array<{ id: number }> = [\n  render { <p>{ n }</p> }\n}');
  assert(e && e.line >= 2 && /state rows: Array<\{ id: number \}> = \[|render \{/.test(e.message), 'the written line is shown, types and all: ' + e?.message);
  e = fails('component A() {\n  const k: number = 1\n  enum Tone { Warm }\n  render { <p>{ k }</p> }\n}');
  assert(e && e.line === 3 && e.col === 3 && /enum/.test(e.message) && /as const/.test(e.message), 'an enum is refused where it stands: ' + e?.message);
  const broken = 'component A() {\n  action go(a: number): void { return a +  }\n  render { <p /> }\n}';
  e = fails(broken);
  assert(e && e.line === 2 && e.col === broken.split('\n')[1].indexOf('}') + 1, `a mistake after types is still at its own column, the brace that came too soon (${e?.line}:${e?.col})`);
  e = fails('component A(a: number, ...rest: object, b: string) { render { <p /> } }');
  assert(e && /must be the last/.test(e.message), 'the rest must still be last: ' + e?.message);
  e = fails('component A({ a }: { a: number }) { render { <p /> } }');
  assert(e && /parameter is a name/.test(e.message) && e.col === 13, 'a parameter is a name: ' + e?.message);
  const { map } = compile('component A(n: number = 1) {\n  state m: number = n\n  render { <p on:click={ m = (m + 1) as number }>{ m }</p> }\n}', { filename: 'M.clarity', typescript: ts, sourceMap: true });
  assert(map && JSON.parse(typeof map === 'string' ? map : JSON.stringify(map)).mappings.length > 0, 'and a source map is still made');
});

t('TS6: without TypeScript at hand a component is JavaScript, as before: a type is refused with what to do, and parameter defaults and optional parameters work on their own', async () => {
  const compile = await compileOf();
  const fails = (src) => { try { compile(src, { filename: 'J.clarity' }); return null; } catch (e) { return e; } };
  let e = fails('component A() {\n  state n: number = 0\n  render { <p>{ n }</p> }\n}');
  assert(e && e.line === 2 && e.col === 10 && /read as JavaScript/.test(e.message) && /npm i -D typescript/.test(e.message), 'a type on a state: ' + e?.message);
  e = fails('interface Row { id: number }\ncomponent A() { render { <p /> } }');
  assert(e && e.line === 1 && /is TypeScript/.test(e.message), 'an interface: ' + e?.message);
  assert(!fails('component A() {\n  state type = "a"\n  const declare = 1, interface_ = 2\n  render { <p>{ type }{ declare }</p> }\n}'), 'a state called type is not a type');
  const r = await render(`component Badge(tone = "warm", label?, count: number = 0, on: (e: Event) => void = null, ...rest) {
  render { <b class={ 'badge-' + tone } data-count={ count + 1 } data-on={ on === null ? "none" : "given" } {...rest}>{ label ?? "none" }</b> }
}
component Pair(a = 1, b = a * 2) {
  action bump() { a = a + 10 }
  render { <i on:click={ bump() }>{ a },{ b }</i> }
}
component App() {
  state tone = undefined
  state n = 5
  render { <div><Badge id="x" /><Badge id="y" tone={ tone } count={ n } label="L" /><Pair /><Pair a={ 3 } /><Pair bind:a={ n } /><u on:click={ tone = "cold" }>t</u></div> }
}`, { component: 'App' });
  assertEqual(r.$('#x').outerHTML, '<b data-count="1" data-on="none" id="x" class="badge-warm">none</b>');
  assertEqual(r.$('#y').outerHTML, '<b data-count="6" data-on="none" id="y" class="badge-warm">L</b>', 'a live value that is undefined counts as not handed over');
  assertEqual(r.$$('i').map((i) => i.textContent).join(' '), '1,2 3,6 5,10', 'a default may use an earlier parameter');
  click(r.$('u')); click(r.$$('i')[0]); click(r.$$('i')[2]); await flush();
  assertEqual(r.$('#y').className, 'badge-cold', 'and when a value arrives the default steps aside');
  assertEqual(r.$$('i').map((i) => i.textContent).join(' '), '1,2 3,6 15,30', 'assigning to a parameter writes the parent\'s state when it was bound (a plain default is a local: it is not followed)');
  assertEqual(r.$('#y').getAttribute('data-count'), '16');
  r.unmount();
});

// ─── in the tools ────────────────────────────────────────────────────────────

import os from 'node:os';

/** A project folder; with `typed`, one that is TypeScript: a tsconfig.json, and `typescript` in its node_modules. */
function project(typed) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-ts-'));
  fs.mkdirSync(path.join(dir, 'src/parts'), { recursive: true });
  if (typed) {
    fs.writeFileSync(path.join(dir, 'tsconfig.json'), '{ "compilerOptions": { "strict": true } }');
    fs.mkdirSync(path.join(dir, 'node_modules'));
    const at = ts && Object.keys(createRequire(import.meta.url).cache ?? {}).find((f) => /[\\/]typescript[\\/]lib[\\/]typescript\.js$/.test(f));
    fs.symlinkSync(path.resolve(at, '../..'), path.join(dir, 'node_modules/typescript'), 'junction');
  }
  return { dir, done: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

t('TS7: a tool reads a component by its project: TypeScript where a tsconfig.json is at or above the file and `typescript` is installed there, JavaScript anywhere else; and it can be told', async () => {
  if (!ts) return none();
  const { typescriptFor, typescriptProject, forgetTypescriptProjects } = await import(pathToFileURL(path.join(SRC, 'ts-find.js')).href);
  const { transformComponent } = await import(pathToFileURL(path.join(SRC, 'bundler.js')).href);
  const { lintCode, lintFile } = await import(pathToFileURL(path.join(SRC, 'linter.js')).href);
  const typed = project(true), plain = project(false);
  const SOURCE = `import type { Row } from './rows.js'\nimport { fmt } from './fmt.js'\ncomponent List(rows: Row[] = [], title?: string) {\n  state open: boolean = true\n  render { <ul class={ { open } }><li>{ title ?? fmt(rows.length as number) }</li></ul> }\n}\n<style scoped>\n  ul { margin: 0; }\n</style>\n`;
  try {
    forgetTypescriptProjects();
    const deep = path.join(typed.dir, 'src/parts/List.clarity');
    assertEqual(typescriptProject(deep).tsconfig, path.join(typed.dir, 'tsconfig.json'), 'the tsconfig.json above the file');
    assert(typeof typescriptFor(deep)?.createSourceFile === 'function', 'and the typescript installed there');
    assertEqual(typescriptFor(path.join(plain.dir, 'src/List.clarity')), null, 'no tsconfig.json: JavaScript'); assertEqual(typescriptFor(deep, false), null, 'told it is JavaScript'); assertEqual(typescriptFor('<anonymous>'), null);
    assert(typescriptFor(path.join(plain.dir, 'x.clarity'), ts) === ts, 'handed a typescript: that one');

    const made = transformComponent(SOURCE, deep);
    assert(/export function List\(\{ rows, title, children \}/.test(made.code) && !/Row\b/.test(made.code) && /_d_rows/.test(made.code) && /ul:is\(/.test(made.css), 'the bundler core compiles it, styles and all: ' + made.code.slice(0, 300));
    let err = null; try { transformComponent(SOURCE, path.join(plain.dir, 'src/List.clarity')); } catch (e) { err = e; }
    assert(err && err.line === 1 && /TypeScript|JavaScript/.test(err.message), 'in a JavaScript project the same file is refused, with what to do: ' + err?.message);
    err = null; try { transformComponent(SOURCE, deep, { typescript: false }); } catch (e) { err = e; }
    assert(err, 'and when told it is JavaScript');

    const said = (r) => r.issues.map((i) => `${i.line} ${i.rule}`).join('; ');
    assertEqual(said(lintCode(SOURCE, { typescript: ts })), '', 'the linter is silent about a right TypeScript component (a type import is used by a type)');
    const wrong = SOURCE.replace('fmt(rows.length as number)', 'rows.length').replace('title?: string', 'title?: string, extra: number = nope');
    assertEqual(said(lintCode(wrong, { typescript: ts })), '2 no-unused-import; 3 no-unused-prop; 3 no-undef', 'and still finds what is wrong, where it is: an import and a parameter never used, a default that reads nothing declared');
    assertEqual(lintCode(SOURCE).issues[0]?.rule, 'syntax', 'read as JavaScript, the linter says so once');
    fs.writeFileSync(deep, SOURCE);
    assertEqual(said(await lintFile(deep, { rules: {} })), '', 'lintFile goes by the file\'s project');
  } finally { typed.done(); plain.done(); forgetTypescriptProjects(); }
});

// ─── the declarations file ───────────────────────────────────────────────────

/** Type-check texts held in memory (name → text); the framework's own declarations stand in for the package. Returns what tsc objects to. */
export function typecheck(files, options = {}) {
  const names = Object.keys(files).map((n) => path.posix.join('/virtual', n));       // (these files are nowhere: their names are written one way on every system)
  const read = (f) => (f.startsWith('/virtual/') ? files[f.slice(9)] : fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : undefined);
  const settings = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, skipLibCheck: true, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'], types: [], ...options };
  const host = ts.createCompilerHost(settings);
  host.fileExists = (f) => read(f) !== undefined; host.readFile = read;
  const getSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (f, v, ...rest) => (f.startsWith('/virtual/') ? ts.createSourceFile(f, read(f) ?? '', v, true) : getSourceFile(f, v, ...rest));
  host.resolveModuleNameLiterals = (literals, containing) => literals.map((l) => {
    const core = /^@ozsarman\/clarityjs(?:\/([\w-]+))?$/.exec(l.text);
    if (core) return { resolvedModule: { resolvedFileName: path.join(ROOT, 'types/gen', (core[1] ?? 'index') + '.d.ts'), extension: '.d.ts', isExternalLibraryImport: false } };
    const local = l.text.startsWith('.') ? path.posix.join(path.posix.dirname(containing), l.text.replace(/\.js$/, '')) : null;
    for (const ext of ['.ts', '.d.ts']) if (local && read(local + ext) !== undefined) return { resolvedModule: { resolvedFileName: local + ext, extension: ext } };
    return { resolvedModule: undefined };
  });
  const program = ts.createProgram(names, settings, host);
  return ts.getPreEmitDiagnostics(program).map((d) => `${d.file ? path.basename(d.file.fileName) + ':' + (d.file.getLineAndCharacterOfPosition(d.start).line + 1) : '-'} TS${d.code} ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`);
}

t('TS8: the declarations a component gives are real TypeScript: optional props, the types as written, the file\'s interfaces and type imports, one default export; a caller that hands over the wrong thing is told', async () => {
  if (!ts) return none();
  const compile = await compileOf();
  const dts = (src, typed = true) => compile(src, { filename: '/virtual/C.clarity', types: true, typescript: typed ? ts : undefined }).dts;
  const d = dts(`import type { Extra } from './extra.js'
export interface Row { id: number; name: string }
type Tone = 'warm' | 'cold'
component Badge(tone: Tone = 'warm', label?: string, count = 0, rows: Array<Row> = [], extra: Extra, on: (row: Row) => void, ...rest) {
  state open: boolean = false
  computed n: number = rows.length
  render { <b {...rest}>{ label }{ n }{ open }</b> }
}
component Other(a: string) { render { <i>{ a }</i> } }`);
  for (const want of [`import type { Extra } from './extra.js';`, 'export interface Row { id: number; name: string }', `type Tone = 'warm' | 'cold'`, 'tone?: Tone;', 'label?: string;', 'count?: number;', 'rows?: Array<Row>;', 'extra: Extra;', 'on: (row: Row) => void;', '[attribute: string]: unknown;', 'open: Signal<boolean>;', 'n: Computed<number>;', 'a: string;']) assert(d.includes(want), `the declarations hold \`${want}\`:\n${d}`);
  assertEqual(d.match(/^export default /gm)?.length, 1, 'one default export'); assert(/export default Other;/.test(d), 'the last component');
  const files = { 'C.d.ts': d, 'extra.ts': 'export interface Extra { x: number }' };
  assertEqual(typecheck(files).join('\n'), '', 'tsc has nothing to say about them');
  const use = (body) => typecheck({ ...files, 'use.ts': `import Other, { Badge, type Row } from './C.js';\nconst row: Row = { id: 1, name: 'a' };\n${body}` }).map((x) => x.replace(/^use\.ts:/, '')).join(' | ');
  assertEqual(use(`Badge({ extra: { x: 1 }, on: (r) => r.id, id: 'b', 'aria-label': 'x' }); Badge({ tone: 'cold', count: 2, rows: [row], extra: { x: 1 }, on() {} }); Other({ a: 'x' });`), '', 'right calls pass (what may be left out is left out; the rest takes any attribute)');
  assert(/^3 TS2322/.test(use(`Badge({ tone: 'hot', extra: { x: 1 }, on() {} });`)), 'a tone that is not one: ' + use(`Badge({ tone: 'hot', extra: { x: 1 }, on() {} });`));
  assert(/TS2345|TS2741/.test(use(`Badge({ on() {} });`)), 'a prop that must be given and is not');
  assert(/TS2322/.test(use(`Other({ a: 1 });`)), 'a number where a string goes');

  // a JavaScript component: what it had before, now right too
  const js = dts('component Old(items: Array<{ id: number }>, title: String, n = 3, maybe?) { render { <p>{ title }{ n }{ maybe }{ items.length }</p> } }\ncomponent Two() { render { <p /> } }', false);
  for (const want of ['items: Array<{ id: number }>;', 'title: string;', 'n?: number;', 'maybe?: unknown;']) assert(js.includes(want), `\`${want}\`:\n${js}`);
  assertEqual(typecheck({ 'C.d.ts': js }).join('\n'), '');
});

// ─── the type check ──────────────────────────────────────────────────────────

const SETTINGS = { strict: true, target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', lib: ['ES2022', 'DOM', 'DOM.Iterable'], skipLibCheck: true, types: [] };

/** A TypeScript project on disk with these files in src/. */
function typedProject(files, compilerOptions = {}) {
  const p = project(true);
  fs.writeFileSync(path.join(p.dir, 'tsconfig.json'), JSON.stringify({ compilerOptions: { ...SETTINGS, ...compilerOptions }, include: ['src'] }));
  for (const [name, text] of Object.entries(files)) { const f = path.join(p.dir, 'src', name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); }
  return p;
}
/** What the check says, as `file:line:col TS…`; and where a piece of a file's text is, said the same way. */
const saidBy = (r, dir) => r.problems.map((p) => `${path.relative(path.join(dir, 'src'), p.file)}:${p.line}:${p.col} ${p.code}`);
const where = (files, name, needle, code, nth = 1) => {
  let at = -1;
  for (let i = 0; i < nth; i++) at = files[name].indexOf(needle, at + 1);
  assert(at >= 0, `the test's own text holds \`${needle}\``);
  const before = files[name].slice(0, at).split('\n');
  return `${name}:${before.length}:${before.at(-1).length + 1} ${code}`;
};
const checker = async () => import(pathToFileURL(path.join(SRC, 'ts-check.js')).href);

const TYPES_TS = `export interface Row { id: number; name: string; done?: boolean }
export function fmt(n: number): string { return n.toFixed(1); }
`;

const RIGHT = `import { fmt, type Row } from './types'

interface Filter { text: string; done: boolean | null }
type Tone = 'warm' | 'cold'

component Right(title: string, start: number = 0, tone: Tone = 'warm', rows: Row[] = [], onPick?: (row: Row) => void, ...rest) {
  state picked: Row | null = null
  state n = start
  state name = ''
  state open = true
  state filter: Filter = { text: '', done: null }
  computed total: number = rows.length + n
  computed label = picked ? picked.name : 'none'
  computed shown = rows.filter((r) => r.name.includes(filter.text) && (filter.done === null || !!r.done === filter.done))
  ref field: HTMLInputElement
  ref box
  const limit: number = 10

  function clamp<T extends number>(x: T): number { return Math.min(x, limit) }

  action pick(row: Row) {
    picked = row
    onPick?.(row)
  }
  action step(by = 1, note?: string) { n = clamp(n + by); return note }
  action async load(url: string): Promise<void> {
    const got = await fetch(url)
    rows = (await got.json()) as Row[]
  }
  effect { document.title = title + ' ' + fmt(total) }
  onMount {
    field?.focus()
    await load('/rows')
    if (box) box.scrollTop = 0
  }
  onCleanup { picked = null }

  render {
    <div ref={ box } class={ { open, [tone]: true } } {...rest}>
      <h1 title={ label }>{ title } { fmt(total) }</h1>
      <input ref={ field } bind:value={ name } on:input={ (e) => filter.text = e.currentTarget.value } on:change={ name = e.target.value } />
      <button on:click={ step() } on:keydown={ (e) => e.key === 'Enter' && step(2, 'x') } disabled={ open === false }>{ label }</button>
      <when test={ picked }>
        <p>{ picked.name } { (picked.done as boolean) ? 'done' : '' }</p>
        <else><p>{ rows.length! }</p></else>
      </when>
      <ul>
        <list items={ shown } as="row" index="i" key={ row.id }>
          <li on:click={ pick(row) } class={ row.done ? 'done' : '' }>{ i + 1 }. { row.name.toUpperCase() }</li>
        </list>
      </ul>
      <slot name="foot" :row={ picked } />
    </div>
  }
}
`;

const WRONG = `import { fmt, type Row } from './types'

component Wrong(title: string, size: number = 'big') {
  state rows: Row[] = [{ id: 'a', name: 'x' }]
  state count: number = 'zero'
  state on = true
  computed total: string = rows.length
  ref field: HTMLCanvasElement

  action pick(id: string) { count = id }
  action later() { await nothing() }

  effect { count = fmt(count) }

  render {
    <div>
      <h1>{ fmt(title) } { missing }</h1>
      <input ref={ field } on:input={ (e) => count = e.currentTarget.valeu } />
      <button on:click={ pick(1) } on:keydown={ pick }>{ on === 'yes' }</button>
      <list items={ rows } as="row" index="i">
        <p>{ row.nmae } { i.length }</p>
      </list>
      <list items={ count } as="n"><p>{ n }</p></list>
      <when test={ rows.lenght }><p>{ size }</p></when>
    </div>
  }
}
`;

t('TS9: the types of a component are checked: a right one draws no remark, and each wrong thing is told at its own line and column in the .clarity file (state, a computed, a default, an action, an effect, the template: text, attributes, handlers, a list\'s row, a ref)', async () => {
  if (!ts) return none();
  const { checkTypes, formatTypeProblems } = await checker();
  const files = { 'types.ts': TYPES_TS, 'Right.clarity': RIGHT, 'Wrong.clarity': WRONG };
  const p = typedProject(files);
  try {
    const r = checkTypes({ cwd: p.dir });
    const said = saidBy(r, p.dir);
    assertEqual(said.filter((x) => x.startsWith('Right')).join('\n'), '', 'nothing to say about the right one:\n' + formatTypeProblems(r.problems.filter((x) => /Right/.test(x.file)), { cwd: p.dir }));
    const w = (needle, code, nth) => where(files, 'Wrong.clarity', needle, code, nth);
    const want = [
      w(`size: number`, 'TS2322'),                 // a default of the wrong type: at the parameter
      w(`id: 'a'`, 'TS2322'),                      // inside a state's first value
      w(`count: number`, 'TS2322'),                // a state's first value
      w(`rows.length\n`, 'TS2322'),                // a computed that is not what it says
      w(`count = id`, 'TS2322'),                   // in an action
      w(`nothing()`, 'TS2304'),                    // an action that waits is async by itself; what it calls is still looked up
      w(`count = fmt(count)`, 'TS2322'),           // in an effect
      w(`title) }`, 'TS2345'),                     // an argument in the template's text
      w(`missing`, 'TS2304'),
      w(`ref={ field }`, 'TS2345'),                // a ref put on an element it cannot hold
      w(`valeu`, 'TS2551'),                        // the event knows its element
      w(`1) }`, 'TS2345'),                         // a handler's call
      w(`pick }`, 'TS2345'),                       // a handler that is a function of something else
      w(`on === 'yes'`, 'TS2367'),
      w(`nmae`, 'TS2339'), w(`length }`, 'TS2339'),  // a row is what the list holds; an index is a number
      w(`count }`, 'TS2345'),                      // a list of something that is no list
      w(`lenght`, 'TS2551'),
    ].sort();
    assertEqual(said.filter((x) => x.startsWith('Wrong')).sort().join('\n'), want.join('\n'), 'each at its place, and nothing else:\n' + formatTypeProblems(r.problems, { cwd: p.dir }));
    assert(r.components === 2 && r.tsconfig === path.join(p.dir, 'tsconfig.json') && r.typescript === ts.version, 'and it says what it read, with what');

    // text that is not on disk yet (an editor's): the same check, said only for the file asked about
    const right = path.join(p.dir, 'src/Right.clarity');
    const edited = { 'Right.clarity': RIGHT.replace(`state name = ''`, `state name: number = ''`) };
    const unsaved = checkTypes({ cwd: p.dir, sources: { [right]: edited['Right.clarity'] }, only: [right] });
    assertEqual(saidBy(unsaved, p.dir).join('\n'), [where(edited, 'Right.clarity', `name: number`, 'TS2322'), where(edited, 'Right.clarity', `name = e.target.value`, 'TS2322')].join('\n'), 'what an editor holds');
  } finally { p.done(); (await import(pathToFileURL(path.join(SRC, 'ts-find.js')).href)).forgetTypescriptProjects(); }
});

const ITEM = `import type { Row } from './types'

export type Tone = 'warm' | 'cold'

component Item(row: Row, tone: Tone = 'warm', onPick?: (id: number) => void, count = 0, note?: string) {
  render { <li class={ tone } on:click={ onPick?.(row.id) }>{ row.name } { count } { note }</li> }
}
`;

const TABLE = `interface Column<T> { key: keyof T; label: string }

component Table<T extends { id: number }>(rows: T[], columns: Column<T>[], empty = 'Nothing', ...rest) {
  render {
    <table {...rest}>
      <list items={ columns } as="col"><th>{ col.label }</th></list>
      <list items={ rows } as="row" key="id"><tr><slot name="cell" :row={ row } /></tr></list>
      <when test={ rows.length === 0 }><p>{ empty.toUpperCase() }</p></when>
    </table>
  }
}
`;

const SPARK_TS = `export function Spark(): HTMLElement { return document.createElement('i'); }
`;

const USES = `import type { Row } from './types'
import Item from './Item.clarity'
import Table from './Table.clarity'
import { Spark } from './spark'
import { Button, MenuSeparator } from '@clarity-js/ui'

component Uses(rows: Row[]) {
  state chosen = 0
  action choose(id: number) { chosen = id }
  action name(id: string) { return id }

  render {
    <div>
      <Item row={ rows[0] } tone="cold" on:pick={ choose } count={ chosen } note="first" />
      <Item row={ rows[0] } on:pick={ chosen = e } />
      <Table rows={ rows } columns={ [{ key: 'name', label: 'Name' }] } id="t" class="wide" on:sort={ chosen = e.detail }>
        <template slot="cell" let:row><td>{ row.name }</td></template>
      </Table>
      <Spark />
      <Button variant="accent" on:click={ choose(1) } disabled>Save</Button>
      <MenuSeparator />

      <Item row={ rows } />
      <Item row={ rows[0] } tone="hot" />
      <Item row={ rows[0] } on:pick={ name } />
      <Item row={ rows[0] } on:pick={ chosen = e.id } />
      <Item row={ rows[0] } colour="red" />
      <Item />
      <Table rows={ rows } columns={ [{ key: 'nope', label: 'x' }] } />
      <Button variant="accnt">Save</Button>
      <Missing />
    </div>
  }
}
`;

const MAIN_TS = `import Uses, { type UsesProps } from './Uses.clarity'
import { Item, type Tone } from './Item.clarity'
const tone: Tone = 'cold'
const props: UsesProps = { rows: [] }
Uses(props)
Item({ row: { id: 1, name: 'a' }, tone })
Uses({ rows: 1 })
Item({ tone: 'hot' })
`;

t('TS10: a component is checked against what uses it: another component (its tag is a call, its attributes the props: one of the wrong type, one that must be given, one it does not take, a handler of the wrong thing, a generic one), a .ts file, and a library\'s declarations', async () => {
  if (!ts) return none();
  const { checkTypes, formatTypeProblems } = await checker();
  const files = { 'types.ts': TYPES_TS, 'Item.clarity': ITEM, 'Table.clarity': TABLE, 'spark.ts': SPARK_TS, 'Uses.clarity': USES, 'main.ts': MAIN_TS };
  const p = typedProject(files, { paths: { '@clarity-js/ui': [path.join(ROOT, 'packages/clarity-ui/index.d.ts')] } });
  try {
    const r = checkTypes({ cwd: p.dir });
    const u = (needle, code, nth) => where(files, 'Uses.clarity', needle, code, nth);
    const m = (needle, code, nth) => where(files, 'main.ts', needle, code, nth);
    const want = [
      u(`row={ rows } />`, 'TS2739'),              // a list where one row goes: at the attribute
      u(`tone="hot"`, 'TS2322'),                   // not one of the two
      u(`on:pick={ name }`, 'TS2322'),             // a handler that takes something else
      u(`id }`, 'TS2339', 3),                      // `e` is what the component hands its handler: a number
      u(`colour=`, 'TS2353'),                      // an attribute the component does not take
      u(`Item />`, 'TS2345'),                      // nothing given where a row must be: at the tag
      u(`key: 'nope'`, 'TS2322'),                  // the generic one knows its rows
      u(`variant="accnt"`, 'TS2820'),              // a library's declarations ("did you mean 'accent'?")
      u(`Missing`, 'TS2304'),                      // a tag that is nothing
      m(`rows: 1`, 'TS2322'), m(`tone: 'hot'`, 'TS2322'),
    ].sort();
    assertEqual(saidBy(r, p.dir).sort().join('\n'), want.join('\n'), 'each at its place, and nothing about the right uses above them:\n' + formatTypeProblems(r.problems, { cwd: p.dir }));
    const missing = r.problems.find((x) => x.code === 'TS2345' && /Uses/.test(x.file));
    assert(/Property 'row' is missing/.test(missing.message) && missing.endCol - missing.col === 4, 'the remark names what is missing, and covers the tag\'s name: ' + missing.message);
  } finally { p.done(); (await import(pathToFileURL(path.join(SRC, 'ts-find.js')).href)).forgetTypescriptProjects(); }
});

const LOOSE = `component Card(title, tags, footer = null) {
  state on = true
  state picked = null
  state items = []

  action add(item, where) { items = [...items, item]; return where }
  action pick(row) { picked = row; on = !on }

  render {
    <div class={ on === false ? 'off' : 'on' }>
      <h2>{ title.toUpperCase() }</h2>
      <list items={ tags } as="tag"><b on:click={ add(tag) }>{ tag.label }</b></list>
      <list items={ items }><i on:click={ pick(item) }>{ item.name }</i></list>
      <when test={ picked }><p>{ picked.name }</p></when>
      { footer }
    </div>
  }
}

component Page() {
  render { <main><Card /><Card title="A" tags={ [1, 2] } /></main> }
}
`;

const NULLS = `import type { Row } from './types'

component Nulls(rows: Row[]) {
  state picked: Row | null = null
  ref field: HTMLInputElement
  ref box

  onMount {
    field.focus()
    field?.focus()
    box.scrollTop = 0
  }

  render {
    <div ref={ box }>
      <input ref={ field } />
      <p>{ picked.name }</p>
      <when test={ picked }><p>{ picked.name }</p><else><p>none</p></else></when>
      <p>{ picked?.id }</p>
      <when test={ picked !== null && picked.done }><p>{ picked.name }</p></when>
    </div>
  }
}
`;

t('TS11: what has no type is not asked for, and the project\'s own settings say how strict the rest is: a component written as JavaScript draws no remark in a loose project and is told where its types are missing in a strict one; what may be null is told where it is read, and a test in <when> narrows it', async () => {
  if (!ts) return none();
  const { checkTypes, formatTypeProblems } = await checker();
  const files = { 'types.ts': TYPES_TS, 'Loose.clarity': LOOSE, 'Nulls.clarity': NULLS };
  const loose = typedProject({ 'Loose.clarity': LOOSE }, { strict: false });
  const strict = typedProject(files);
  try {
    const l = checkTypes({ cwd: loose.dir });
    assertEqual(saidBy(l, loose.dir).join('\n'), '', 'loose: parameters that may be left out, an action called with fewer arguments, a state that starts as true, as null, as an empty list:\n' + formatTypeProblems(l.problems, { cwd: loose.dir }));

    const r = checkTypes({ cwd: strict.dir });
    const said = saidBy(r, strict.dir);
    const lo = (needle, code, nth) => where(files, 'Loose.clarity', needle, code, nth);
    for (const want of [lo(`title, tags`, 'TS7008'), lo(`tags, footer`, 'TS7008'), lo(`item, where`, 'TS7006'), lo(`where)`, 'TS7006'), lo(`row) {`, 'TS7006')]) assert(said.includes(want), `strict: ${want} (a parameter with no type)\n` + said.filter((x) => /Loose/.test(x)).join('\n'));

    const n = (needle, code, nth) => where(files, 'Nulls.clarity', needle, code, nth);
    const want = [n(`field.focus()`, 'TS18047'), n(`box.scrollTop`, 'TS18047'), n(`picked.name`, 'TS18047')].sort();
    assertEqual(said.filter((x) => x.startsWith('Nulls')).sort().join('\n'), want.join('\n'), 'a ref before its element is there, a state that may be null read outside a test; inside <when> and after `?.` nothing:\n' + formatTypeProblems(r.problems.filter((x) => /Nulls/.test(x.file)), { cwd: strict.dir }));
  } finally { loose.done(); strict.done(); (await import(pathToFileURL(path.join(SRC, 'ts-find.js')).href)).forgetTypescriptProjects(); }
});

t('TS12: `clarity check` is the project\'s type check: the whole project, a folder or one file; it fails on an error and says where; a file that does not compile is told once; a JavaScript project is checked as before, and asking for its types says what is missing', async () => {
  if (!ts) return none();
  const { spawnSync } = await import('node:child_process');
  const { checkTypes } = await checker();
  const files = { 'types.ts': TYPES_TS, 'Right.clarity': RIGHT, 'Wrong.clarity': WRONG };
  const p = typedProject(files), plain = project(false);
  const cli = (cwd, ...args) => { const r = spawnSync(process.execPath, [path.join(SRC, 'cli.js'), 'check', ...args], { cwd, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } }); return { code: r.status, out: r.stdout + r.stderr }; };
  try {
    const all = cli(p.dir);
    assert(all.code === 1 && all.out.includes('src/Wrong.clarity:5:9 - error TS2322: Type \'string\' is not assignable to type \'number\'.') && /18 errors/.test(all.out), 'the project: fails, with each place:\n' + all.out);
    const one = cli(p.dir, 'src/Right.clarity');
    assert(one.code === 0 && /No errors/.test(one.out) && one.out.includes(`Types checked with TypeScript ${ts.version}`), 'one right file: passes, and says the types were checked:\n' + one.out);
    assert(cli(p.dir, 'src/Wrong.clarity').code === 1, 'one wrong file fails');
    const without = cli(p.dir, 'src/Wrong.clarity', '--no-types');
    assert(without.code === 0 && !/TS\d/.test(without.out), '--no-types leaves the types alone:\n' + without.out);

    fs.writeFileSync(path.join(p.dir, 'src/Broken.clarity'), 'component Broken() {\n  state n: number = \n  render { <p>{ n }</p> }\n}\n');
    fs.writeFileSync(path.join(p.dir, 'src/UsesBroken.clarity'), `import Broken from './Broken.clarity'\ncomponent UsesBroken() { render { <Broken /> } }\n`);
    const broken = checkTypes({ cwd: p.dir }).problems.filter((x) => /Broken/.test(x.file));
    assert(broken.length === 1 && broken[0].code === 'clarity' && broken[0].line === 3 && /Broken\.clarity$/.test(broken[0].file), 'a file that does not compile: said once, where the compiler says it, and what imports it is not blamed: ' + JSON.stringify(broken));

    fs.writeFileSync(path.join(plain.dir, 'src/Plain.clarity'), 'component Plain(a) { render { <p>{ a }</p> } }\n');
    const js = cli(plain.dir);
    assert(js.code === 0 && !/Types checked/.test(js.out) && /1 component file/.test(js.out), 'a JavaScript project: compiled and linted, no types:\n' + js.out);
    let err = null; try { checkTypes({ cwd: plain.dir }); } catch (e) { err = e; }
    assert(/No tsconfig\.json/.test(err?.message ?? ''), 'asked for its types, it says what makes a project TypeScript: ' + err?.message);
  } finally { p.done(); plain.done(); (await import(pathToFileURL(path.join(SRC, 'ts-find.js')).href)).forgetTypescriptProjects(); }
});

// ─── in an editor ────────────────────────────────────────────────────────────

t('TS13: the language server in a TypeScript project: a typed component is read as TypeScript (no remark about the types themselves), what TypeScript says about it arrives after the linter\'s remarks with its place and code, follows the text as it is typed, and looks at the other open files as they are on screen', async () => {
  if (!ts) return none();
  const { spawn } = await import('node:child_process');
  const { installed, speak } = await import('./editor.js');
  const { dir, project: folder, server } = installed();
  fs.writeFileSync(path.join(folder, 'tsconfig.json'), JSON.stringify({ compilerOptions: SETTINGS, include: ['src'] }));
  fs.mkdirSync(path.join(folder, 'node_modules'), { recursive: true });
  const at = Object.keys(createRequire(import.meta.url).cache ?? {}).find((f) => /[\\/]typescript[\\/]lib[\\/]typescript\.js$/.test(f));
  fs.symlinkSync(path.resolve(at, '../..'), path.join(folder, 'node_modules/typescript'), 'junction');
  fs.mkdirSync(path.join(folder, 'node_modules/@ozsarman'), { recursive: true });
  fs.symlinkSync(ROOT, path.join(folder, 'node_modules/@ozsarman/clarityjs'), 'junction');
  const files = { 'types.ts': TYPES_TS, 'Item.clarity': ITEM };
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(folder, 'src', name), text);
  const LIST = `import type { Row } from './types'\nimport Item from './Item.clarity'\n\ncomponent List(rows: Row[]) {\n  state count: number = 0\n  render {\n    <ul on:click={ count++ }>\n      <list items={ rows } as="row"><Item row={ row } count={ count } /></list>\n    </ul>\n  }\n}\n`;

  const child = spawn(process.execPath, [server, '--stdio'], { stdio: ['pipe', 'pipe', 'pipe'] });
  let stderr = ''; child.stderr.on('data', (d) => { stderr += d; });
  const ended = new Promise((resolve) => child.on('exit', (code) => resolve(code)));
  try {
    const lsp = speak(child);
    const uri = pathToFileURL(path.join(folder, 'src/List.clarity')).href, item = pathToFileURL(path.join(folder, 'src/Item.clarity')).href;
    const init = await lsp.request('initialize', { processId: process.pid, rootUri: pathToFileURL(folder).href, capabilities: {} });
    assert(!init.error, JSON.stringify(init.error) + stderr);
    lsp.notify('initialized', {});
    const shown = (d) => d.diagnostics.map((x) => `${x.source} ${x.code} ${x.range.start.line + 1}:${x.range.start.character + 1}-${x.range.end.character + 1}`).join(' | ');
    const typed = (p) => p.diagnostics.some((x) => x.source === 'typescript');

    // a right component: read as TypeScript, nothing to say (twice: the linter's answer, then the types')
    let first = lsp.diagnostics(uri);
    lsp.notify('textDocument/didOpen', { textDocument: { uri, languageId: 'clarity', version: 1, text: LIST } });
    assertEqual(shown(await first), '', 'the linter reads the types as types');
    const outline = await lsp.request('textDocument/documentSymbol', { textDocument: { uri } });
    assertEqual(outline.result?.[0]?.name, 'List', 'and so do the outline and the rest');

    // typed wrong: TypeScript's remark, at its place
    let got = lsp.diagnostics(uri, typed);
    lsp.notify('textDocument/didChange', { textDocument: { uri, version: 2 }, contentChanges: [{ text: LIST.replace('count: number = 0', `count: number = 'none'`) }] });
    assertEqual(shown(await got), 'typescript TS2322 5:9-14', 'a state of the wrong type');
    // a mistake between two files (what was said before stays on screen until the new answer is there)
    got = lsp.diagnostics(uri, (p) => p.version === 3 && typed(p) && !/TS2322/.test(shown(p)));
    lsp.notify('textDocument/didChange', { textDocument: { uri, version: 3 }, contentChanges: [{ text: LIST.replace('row={ row }', 'row={ rows }') }] });
    assertEqual(shown(await got), 'typescript TS2739 8:43-46', 'a prop of the wrong type, at the attribute');
    // the repair
    got = lsp.diagnostics(uri, (p) => p.version === 4 && !typed(p));
    lsp.notify('textDocument/didChange', { textDocument: { uri, version: 4 }, contentChanges: [{ text: LIST }] });
    assertEqual(shown(await got), '');

    // the other file changes on screen (not on disk): List is checked against what is on screen
    lsp.notify('textDocument/didOpen', { textDocument: { uri: item, languageId: 'clarity', version: 1, text: ITEM.replace('count = 0', 'count: string') } });
    got = lsp.diagnostics(uri, (p) => p.version === 5 && typed(p));
    lsp.notify('textDocument/didChange', { textDocument: { uri, version: 5 }, contentChanges: [{ text: LIST + '\n' }] });
    assertEqual(shown(await got), 'typescript TS2322 8:55-60', 'the count is a number, and the open Item now wants a string');

    await lsp.request('shutdown', null);
    lsp.notify('exit', null);
    assertEqual(await ended, 0, 'a clean end: ' + stderr);
  } finally { child.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
});

t('TS14: the VS Code extension in a TypeScript project, packed as it is published: a typed component is read as TypeScript and its type mistakes are underlined from a thread of their own; in a folder that is not trusted the project\'s own typescript is not loaded, and the one the editor ships does the work', async () => {
  if (!ts) return none();
  const os = await import('node:os');
  const { pack } = await import(pathToFileURL(path.join(ROOT, 'packages/vscode-clarity/build.mjs')).href);
  // (its real path: on macOS the temporary folder is reached through a link, and Node remembers a loaded file by where it really is)
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-vscode-ts-')));
  // the folder of the very typescript these tests use (an earlier test may have loaded another one from a folder since removed)
  const cache = createRequire(import.meta.url).cache ?? {};
  const real = path.resolve(Object.keys(cache).find((f) => cache[f]?.exports === ts && /[\\/]typescript\.js$/.test(f)) ?? createRequire(path.join(ROOT, 'x.js')).resolve('typescript'), '../..');
  const LIST = `import type { Row } from './types'\n\ncomponent List(rows: Row[]) {\n  state count: number = 0\n  render { <ul on:click={ count++ }><list items={ rows } as="row"><li>{ row.name }</li></list><li>{ count }</li></ul> }\n}\n`;
  const said = (list) => (list ?? []).map((d) => `${d.source} ${d.code} ${d.range.start.line + 1}:${d.range.start.character + 1}`).join(' | ');
  const until = async (what, ms = 20000) => { const t0 = Date.now(); for (;;) { const got = what(); if (got) return got; if (Date.now() - t0 > ms) return null; await new Promise((r) => setTimeout(r, 60)); } };
  let extension = null;
  try {
    const bundle = await pack(path.join(dir, 'dist/extension.js'));
    assert(fs.existsSync(path.join(dir, 'dist/typecheck-worker.js')), 'the thread\'s file is packed beside the extension');
    fs.mkdirSync(path.join(dir, 'dist/node_modules/vscode'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'dist/node_modules/vscode/index.js'), 'module.exports = globalThis.__vscodeStandIn;');
    const { create } = createRequire(import.meta.url)('./vscode-stub.cjs');

    // a project whose own `typescript` must not be run: loading it leaves a mark
    const project = (name, typescriptAt) => {
      const folder = path.join(dir, name);
      fs.mkdirSync(path.join(folder, 'src'), { recursive: true }); fs.mkdirSync(path.join(folder, 'node_modules'), { recursive: true });
      fs.writeFileSync(path.join(folder, 'package.json'), '{ "name": "app" }');
      fs.writeFileSync(path.join(folder, 'tsconfig.json'), JSON.stringify({ compilerOptions: SETTINGS, include: ['src'] }));
      fs.writeFileSync(path.join(folder, 'src/types.ts'), TYPES_TS);
      typescriptAt(path.join(folder, 'node_modules/typescript'));
      return folder;
    };

    // ── trusted: the project's own TypeScript ──
    const trusted = project('trusted', (at) => fs.symlinkSync(real, at, 'junction'));
    let { vscode, state, editor } = create({ folder: trusted });
    globalThis.__vscodeStandIn = vscode;
    extension = createRequire(bundle)(bundle);
    extension.activate({ subscriptions: [] });
    const file = path.join(trusted, 'src/List.clarity');
    const doc = editor.open(file, LIST);
    const key = doc.uri.toString();
    assert(await until(() => state.types.has(key)), 'the types were looked at');
    assertEqual(said(state.diagnostics.get(key)) + said(state.types.get(key)), '', 'a right component: the types are read as types, and TypeScript has nothing to say');
    editor.change(doc, LIST.replace('count: number = 0', `count: number = 'none'`).replace('row.name', 'row.nmae'));
    assert(await until(() => state.types.get(key)?.length === 2), 'two mistakes: ' + said(state.types.get(key)) + state.messages.join('\n'));
    assertEqual(said(state.types.get(key)), 'typescript TS2322 4:9 | typescript TS2339 5:77');
    assertEqual(said(state.diagnostics.get(key)), '', 'and the linter keeps to its own');
    editor.change(doc, LIST);
    assert(await until(() => state.types.get(key)?.length === 0), 'repaired: gone');
    await extension.deactivate();

    // ── not trusted: the editor's own TypeScript, and nothing of the folder's is run ──
    delete globalThis.__clarityRanTheFoldersTypescript;
    const untrusted = project('untrusted', (at) => {
      fs.mkdirSync(path.join(at, 'lib'), { recursive: true });
      fs.writeFileSync(path.join(at, 'package.json'), '{ "name": "typescript", "version": "0.0.0", "main": "lib/typescript.js" }');
      fs.writeFileSync(path.join(at, 'lib/typescript.js'), 'globalThis.__clarityRanTheFoldersTypescript = true; module.exports = {};');
    });
    const appRoot = path.join(dir, 'editor');
    fs.mkdirSync(path.join(appRoot, 'extensions/node_modules'), { recursive: true });
    fs.symlinkSync(real, path.join(appRoot, 'extensions/node_modules/typescript'), 'junction');
    ({ vscode, state, editor } = create({ folder: untrusted, trusted: false, appRoot }));
    globalThis.__vscodeStandIn = vscode;
    for (const loaded of [bundle, path.join(dir, 'dist/node_modules/vscode/index.js')]) delete createRequire(bundle).cache[loaded];       // (a new editor: the extension and its `vscode` are loaded anew)
    extension = createRequire(bundle)(bundle);
    extension.activate({ subscriptions: [] });
    const other = editor.open(path.join(untrusted, 'src/List.clarity'), LIST.replace('count: number = 0', `count: number = 'none'`));
    assert(await until(() => state.types.get(other.uri.toString())?.length === 1), 'the mistake is found all the same: ' + state.messages.join('\n'));
    assertEqual(said(state.diagnostics.get(other.uri.toString())), '', 'and the file is read as TypeScript');
    assertEqual(globalThis.__clarityRanTheFoldersTypescript, undefined, 'the folder\'s typescript was not run');
  } finally {
    try { await extension?.deactivate(); } catch { /* the test is over */ }
    delete globalThis.__vscodeStandIn; delete globalThis.__clarityRanTheFoldersTypescript;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

t('TS15: eslint-plugin-clarity reads a component by its project too: a typed component draws no remark where the project is TypeScript, and is told to be JavaScript where it is not', async () => {
  if (!ts) return none();
  const { installed } = await import('./editor.js');
  const { forgetTypescriptProjects } = await import(pathToFileURL(path.join(SRC, 'ts-find.js')).href);
  const { dir, project: folder, eslintPlugin } = installed();
  const typed = 'component Typed(rows: string[] = [], title?: string) {\n  state open: boolean = true\n  render { <p class={ { open } }>{ title }{ (rows as string[]).length }</p> }\n}\n';
  try {
    forgetTypescriptProjects();
    const { processor } = await import(pathToFileURL(eslintPlugin).href);
    const said = (file) => { processor.preprocess(typed, file); return processor.postprocess([], file).map((m) => `${m.ruleId}:${m.line}`).join(); };
    assertEqual(said(path.join(folder, 'src/Typed.clarity')), 'clarity/syntax:2', 'a JavaScript project: the type on a state is told (a parameter could always name its type)');
    const ours = path.join(dir, 'typed');
    fs.mkdirSync(path.join(ours, 'src'), { recursive: true }); fs.mkdirSync(path.join(ours, 'node_modules'));
    fs.writeFileSync(path.join(ours, 'tsconfig.json'), JSON.stringify({ compilerOptions: SETTINGS }));
    const at = Object.keys(createRequire(import.meta.url).cache ?? {}).find((f) => /[\\/]typescript[\\/]lib[\\/]typescript\.js$/.test(f));
    fs.symlinkSync(path.resolve(at, '../..'), path.join(ours, 'node_modules/typescript'), 'junction');
    assertEqual(said(path.join(ours, 'src/Typed.clarity')), '', 'a TypeScript project: nothing to say');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); forgetTypescriptProjects(); }
});

t('TS16: a project whose `typescript` is TypeScript 7 (the native compiler: its package has a version and no JavaScript API): with the 6.0 API beside it under the name its makers gave it (@typescript/typescript6) a component is TypeScript as before; with nothing beside it the component is read as JavaScript, a type in it is told with what to install, and `clarity check` and the type check say why the types were not checked', async () => {
  if (!ts) return none();
  const { spawnSync } = await import('node:child_process');
  const { typescriptProject, forgetTypescriptProjects, hasCompilerApi } = await import(pathToFileURL(path.join(SRC, 'ts-find.js')).href);
  const { transformComponent } = await import(pathToFileURL(path.join(SRC, 'bundler.js')).href);
  const { checkTypes } = await import(pathToFileURL(path.join(SRC, 'ts-check.js')).href);
  // the folder of the very typescript these tests use (an earlier test may have loaded another one from a folder since removed)
  const cache = createRequire(import.meta.url).cache ?? {};
  const real = path.resolve(Object.keys(cache).find((f) => cache[f]?.exports === ts && /[\\/]typescript\.js$/.test(f)) ?? createRequire(path.join(ROOT, 'x.js')).resolve('typescript'), '../..');
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-ts7-')));
  const TYPED = 'component Typed(rows: string[] = []) {\n  state open: boolean = true\n  render { <p class={ { open } }>{ rows.length }</p> }\n}\n';
  const cli = (cwd = dir) => { const r = spawnSync(process.execPath, [path.join(SRC, 'cli.js'), 'check'], { cwd, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } }); return { code: r.status, out: r.stdout + r.stderr }; };
  // (a second project for the API beside it: Node 26 remembers a package.json it did not find, so the same folder would not see one put there later)
  const dir2 = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-ts7b-')));
  try {
    // a `typescript` as 7.0 publishes it: a version, and nothing to read a file with
    for (const d of [dir, dir2]) {
      fs.mkdirSync(path.join(d, 'src')); fs.mkdirSync(path.join(d, 'node_modules/typescript/lib'), { recursive: true });
      fs.writeFileSync(path.join(d, 'node_modules/typescript/package.json'), JSON.stringify({ name: 'typescript', version: '7.0.2', exports: { '.': './lib/version.cjs', './package.json': './package.json' } }));
      fs.writeFileSync(path.join(d, 'node_modules/typescript/lib/version.cjs'), "module.exports = { version: '7.0.2', versionMajorMinor: '7.0' };\n");
      fs.writeFileSync(path.join(d, 'tsconfig.json'), '{ "compilerOptions": { "strict": true, "noEmit": true, "target": "es2022", "module": "esnext", "moduleResolution": "bundler" }, "include": ["src"] }');
      fs.writeFileSync(path.join(d, 'package.json'), '{ "name": "on-seven", "type": "module" }');
      fs.writeFileSync(path.join(d, 'src/Typed.clarity'), TYPED);
    }
    assert(hasCompilerApi(ts) && !hasCompilerApi({ version: '7.0.2' }), 'what has an API, and what has not');

    // nothing beside it
    forgetTypescriptProjects();
    const alone = typescriptProject(path.join(dir, 'src/Typed.clarity'));
    assert(alone.typescript === null && alone.without === '7.0.2' && alone.tsconfig === path.join(dir, 'tsconfig.json'), 'no API here, and it is known why: ' + JSON.stringify({ ...alone, typescript: !!alone.typescript }));
    let told = '';
    try { transformComponent(TYPED, path.join(dir, 'src/Typed.clarity')); } catch (e) { told = String(e.message); }
    assert(/being read as JavaScript/.test(told) && /typescript@6/.test(told) && /@typescript\/typescript6/.test(told), 'a type is told, with what to install: ' + told);
    const said = cli();
    assert(/TypeScript 7\.0\.2, which has no JavaScript API yet/.test(said.out) && /@typescript\/typescript6/.test(said.out), '`clarity check` says why: ' + said.out);
    let thrown = '';
    try { checkTypes({ cwd: dir }); } catch (e) { thrown = String(e.message); }
    assert(/TypeScript 7\.0\.2, which has no JavaScript API yet/.test(thrown), 'and so does the type check asked from code: ' + thrown);

    // the 6.0 API beside it, under its own name
    fs.mkdirSync(path.join(dir2, 'node_modules/@typescript'));
    fs.symlinkSync(real, path.join(dir2, 'node_modules/@typescript/typescript6'), 'junction');
    forgetTypescriptProjects();
    const beside = typescriptProject(path.join(dir2, 'src/Typed.clarity'));
    assert(hasCompilerApi(beside.typescript) && beside.without === null && typeof beside.typescriptPath === 'string', 'the API beside TypeScript 7 is the one used: ' + beside.typescriptPath);
    assert(/open/.test(transformComponent(TYPED, path.join(dir2, 'src/Typed.clarity')).code), 'the component is TypeScript again');
    fs.writeFileSync(path.join(dir2, 'src/Wrong.clarity'), 'component Wrong() {\n  state n: number = "one"\n  render { <p>{ n }</p> }\n}\n');
    const checked = cli(dir2);
    assert(checked.code !== 0 && /src\/Wrong\.clarity:2:\d+ - error TS2322/.test(checked.out), 'and its types are checked: ' + checked.out);
  } finally { forgetTypescriptProjects(); for (const d of [dir, dir2]) fs.rmSync(d, { recursive: true, force: true }); }
});
