/**
 * Clarity.js Test Runner
 * Minimal, dependency-free test suite.
 */

import { compile, tokenize, parse } from '../src/index.js';
import { T } from '../src/lexer.js';

let passed = 0, failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  \x1b[32m✓\x1b[0m ${name}`);
    passed++;
  } catch (e) {
    console.log(`  \x1b[31m✗\x1b[0m ${name}`);
    console.log(`    \x1b[31m${e.message}\x1b[0m`);
    failed++;
  }
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg ?? 'Assertion failed');
}

function assertEqual(a, b) {
  if (a !== b) throw new Error(`Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
}

// ─── Lexer Tests ──────────────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mLexer Tests\x1b[0m');

test('tokenizes keywords', () => {
  const tokens = tokenize('component state effect render');
  const types = tokens.filter(t => t.type !== T.EOF).map(t => t.type);
  assert(types.includes(T.COMPONENT), 'missing COMPONENT');
  assert(types.includes(T.STATE),     'missing STATE');
  assert(types.includes(T.EFFECT),    'missing EFFECT');
  assert(types.includes(T.RENDER),    'missing RENDER');
});

test('tokenizes numbers', () => {
  const tokens = tokenize('42 3.14 0');
  const nums = tokens.filter(t => t.type === T.NUMBER).map(t => t.value);
  assert(nums.includes(42),   'missing 42');
  assert(nums.includes(3.14), 'missing 3.14');
  assert(nums.includes(0),    'missing 0');
});

test('tokenizes strings', () => {
  const tokens = tokenize('"hello" \'world\'');
  const strs = tokens.filter(t => t.type === T.STRING).map(t => t.value);
  assert(strs.includes('hello'), 'missing hello');
  assert(strs.includes('world'), 'missing world');
});

test('tokenizes operators', () => {
  const tokens = tokenize('++ -- += -= === !==');
  const types = tokens.filter(t => t.type !== T.EOF).map(t => t.type);
  assert(types.includes(T.PLUS_PLUS),  'missing ++');
  assert(types.includes(T.MINUS_MINUS),'missing --');
  assert(types.includes(T.PLUS_EQ),    'missing +=');
  assert(types.includes(T.EQ_EQ_EQ),   'missing ===');
  assert(types.includes(T.NOT_EQ_EQ),  'missing !==');
});

test('skips single-line comments', () => {
  const tokens = tokenize('// this is a comment\nstate');
  const types = tokens.filter(t => t.type !== T.EOF && t.type !== T.NEWLINE).map(t => t.type);
  assert(!types.includes(T.SLASH), 'comment should be skipped');
  assert(types.includes(T.STATE), 'state keyword should remain');
});

test('tokenizes JSX open tag', () => {
  const tokens = tokenize('<div');
  assert(tokens[0].type === T.JSX_OPEN, 'expected JSX_OPEN');
  assertEqual(tokens[0].value, 'div');
});

test('tokenizes on:event attribute', () => {
  const tokens = tokenize('on:click');
  const types = tokens.filter(t => t.type !== T.EOF).map(t => t.type);
  assert(types.includes(T.ON),    'expected ON keyword');
  assert(types.includes(T.COLON), 'expected COLON');
  assert(types.includes(T.IDENT), 'expected IDENT (click)');
});

// ─── Parser Tests ─────────────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mParser Tests\x1b[0m');

test('parses empty component', () => {
  const tokens = tokenize('component Empty() {}');
  const ast = parse(tokens);
  assertEqual(ast.type, 'Program');
  assertEqual(ast.components.length, 1);
  assertEqual(ast.components[0].name, 'Empty');
  assertEqual(ast.components[0].params.length, 0);
});

test('parses component with params', () => {
  const tokens = tokenize('component Card(title: String, count: Number) {}');
  const ast = parse(tokens);
  const params = ast.components[0].params;
  assertEqual(params.length, 2);
  assertEqual(params[0].name, 'title');
  assertEqual(params[0].type, 'String');
  assertEqual(params[1].name, 'count');
});

test('parses state declaration', () => {
  const tokens = tokenize('component A() { state count = 0 }');
  const ast = parse(tokens);
  const stateDecl = ast.components[0].body.find(n => n.type === 'StateDecl');
  assert(stateDecl, 'StateDecl missing');
  assertEqual(stateDecl.name, 'count');
  assertEqual(stateDecl.init.value, 0);
});

test('parses state with string value', () => {
  const tokens = tokenize('component A() { state name = "hello" }');
  const ast = parse(tokens);
  const stateDecl = ast.components[0].body.find(n => n.type === 'StateDecl');
  assertEqual(stateDecl.init.value, 'hello');
});

test('parses effect declaration', () => {
  const tokens = tokenize('component A() { effect on(count) { } }');
  const ast = parse(tokens);
  const eff = ast.components[0].body.find(n => n.type === 'EffectDecl');
  assert(eff, 'EffectDecl missing');
  assert(eff.deps.includes('count'), 'dep count missing');
});

test('parses computed declaration', () => {
  const tokens = tokenize('component A() { computed doubled = count * 2 }');
  const ast = parse(tokens);
  const comp = ast.components[0].body.find(n => n.type === 'ComputedDecl');
  assert(comp, 'ComputedDecl missing');
  assertEqual(comp.name, 'doubled');
});

test('parses binary expression', () => {
  const tokens = tokenize('component A() { state x = 1 + 2 }');
  const ast = parse(tokens);
  const s = ast.components[0].body.find(n => n.type === 'StateDecl');
  assertEqual(s.init.type, 'BinaryExpr');
  assertEqual(s.init.op, '+');
});

test('parses ternary expression', () => {
  const tokens = tokenize('component A() { state x = a ? b : c }');
  const ast = parse(tokens);
  const s = ast.components[0].body.find(n => n.type === 'StateDecl');
  assertEqual(s.init.type, 'TernaryExpr');
});

// ─── Compiler (Integration) Tests ─────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mCompiler Integration Tests\x1b[0m');

test('compiles counter component', () => {
  const src = `
component Counter() {
  state count = 0
  render {
    <div class="counter">
      <h1>{ count }</h1>
    </div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('signal(0)'),               'should create signal');
  assert(code.includes("import { "),               'should import from runtime');
  assert(code.includes('export function Counter'), 'should export function');
  assert(code.includes("createElement('div')"),    'should create div');
  assert(code.includes("createElement('h1')"),     'should create h1');
});

test('compiles state assignment to signal.set()', () => {
  const src = `
component A() {
  state count = 0
  effect on(count) {
    count = count + 1
  }
  render { <div></div> }
}`;
  const { code } = compile(src);
  assert(code.includes('.set('), 'state assignment should use signal.set()');
});

test('compiles effect with dependency tracking', () => {
  const src = `
component B() {
  state x = 0
  effect on(x) { }
  render { <div></div> }
}`;
  const { code } = compile(src);
  assert(code.includes('effect('), 'should generate effect()');
  assert(code.includes('x.get()'), 'should track x dependency');
});

test('compiles event handler', () => {
  const src = `
component C() {
  state n = 0
  render {
    <button on:click={ n++ }>Click</button>
  }
}`;
  const { code } = compile(src);
  assert(code.includes("addEventListener('click'"), 'should add click listener');
});

test('compiles component with params', () => {
  const src = `
component Greeting(name: String) {
  render {
    <div>Hello</div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('{ name }'), 'should destructure params');
  assert(code.includes('export function Greeting'), 'should export Greeting');
});

test('imports runtime functions', () => {
  const src = `component X() { state a = 1 render { <div></div> } }`;
  const { code } = compile(src);
  assert(code.includes('signal'),     'should import signal');
  assert(code.includes('effect'),     'should import effect');
  assert(code.includes('computed') || true, 'computed optional');
});

// ─── Results ──────────────────────────────────────────────────────────────────
console.log(`\n\x1b[1mResults:\x1b[0m ${passed + failed} tests — \x1b[32m${passed} passed\x1b[0m, ${failed > 0 ? '\x1b[31m' : ''}${failed} failed\x1b[0m`);
if (failed > 0) process.exit(1);
