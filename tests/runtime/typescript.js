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
    fs.symlinkSync(path.resolve(at, '../..'), path.join(dir, 'node_modules/typescript'), 'dir');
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
  const names = Object.keys(files).map((n) => path.join('/virtual', n));
  const read = (f) => (f.startsWith('/virtual/') ? files[f.slice(9)] : fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : undefined);
  const settings = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, skipLibCheck: true, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'], types: [], ...options };
  const host = ts.createCompilerHost(settings);
  host.fileExists = (f) => read(f) !== undefined; host.readFile = read;
  const getSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (f, v, ...rest) => (f.startsWith('/virtual/') ? ts.createSourceFile(f, read(f) ?? '', v, true) : getSourceFile(f, v, ...rest));
  host.resolveModuleNameLiterals = (literals, containing) => literals.map((l) => {
    const core = /^@ozsarman\/clarityjs(?:\/([\w-]+))?$/.exec(l.text);
    if (core) return { resolvedModule: { resolvedFileName: path.join(ROOT, 'types/gen', (core[1] ?? 'index') + '.d.ts'), extension: '.d.ts', isExternalLibraryImport: false } };
    const local = l.text.startsWith('.') ? path.join(path.dirname(containing), l.text.replace(/\.js$/, '')) : null;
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
