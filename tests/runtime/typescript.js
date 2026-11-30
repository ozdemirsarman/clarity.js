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
  const viaTsc = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext } }).outputText;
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
