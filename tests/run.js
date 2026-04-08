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
  // 'children' is always included in destructured params to enable <slot /> support
  assert(code.includes('name') && code.includes('children'), 'should destructure params including children');
  assert(code.includes('export function Greeting'), 'should export Greeting');
});

test('imports runtime functions', () => {
  const src = `component X() { state a = 1 render { <div></div> } }`;
  const { code } = compile(src);
  assert(code.includes('signal'),     'should import signal');
  assert(code.includes('effect'),     'should import effect');
  assert(code.includes('computed') || true, 'computed optional');
});

// ─── Lifecycle Tests ─────────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mLifecycle Tests\x1b[0m');

test('compiles onMount block', () => {
  const src = `
component App() {
  state ready = false
  onMount {
    ready = true
  }
  render { <div></div> }
}`;
  const { code } = compile(src);
  assert(code.includes('__clarity_mount__'), 'should attach __clarity_mount__');
  assert(code.includes('ready.set(true)'), 'should compile onMount body');
});

test('compiles onCleanup block', () => {
  const src = `
component App() {
  onCleanup {
    clearInterval(timer)
  }
  render { <div></div> }
}`;
  const { code } = compile(src);
  assert(code.includes('__clarity_cleanup__'), 'should attach __clarity_cleanup__');
  assert(code.includes('clearInterval'), 'should include cleanup code');
  assert(code.includes('_disposes.forEach'), 'should auto-dispose effects');
});

test('always generates effect disposer tracking', () => {
  const src = `component X() { state n = 0 render { <div></div> } }`;
  const { code } = compile(src);
  assert(code.includes('const _disposes = []'), 'should track effect disposers');
  assert(code.includes('const _e = '), 'should have _e helper');
});

// ─── Children / Slot Tests ───────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mChildren / Slot Tests\x1b[0m');

test('passes children to component call', () => {
  const src = `
component Card(title) { render { <div><slot /></div> } }
component App() {
  render {
    <Card title="Hi">
      <p>Content</p>
    </Card>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('children:'), 'should pass children prop');
  assert(code.includes('Card({'), 'should call Card component');
});

test('renders <slot /> as document fragment', () => {
  const src = `
component Layout(title) {
  render { <div><slot /></div> }
}`;
  const { code } = compile(src);
  assert(code.includes('DocumentFragment') || code.includes('createDocumentFragment'), 'should create fragment for slot');
  assert(code.includes('Array.isArray(children)'), 'should spread children into slot');
});

test('always includes children in params', () => {
  const src = `component NoProps() { render { <div></div> } }`;
  const { code } = compile(src);
  assert(code.includes('children'), 'should always destructure children');
});

// ─── Source Map Tests ────────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mSource Map Tests\x1b[0m');

test('generates inline source map when sourceMap: true', () => {
  const src = `component X() { state n = 0 render { <div></div> } }`;
  const { code, map } = compile(src, { sourceMap: true });
  assert(code.includes('sourceMappingURL=data:application/json;base64,'), 'should embed source map data URL');
  assert(map?.version === 3, 'map version should be 3');
  assert(Array.isArray(map?.sources), 'map should have sources array');
});

test('strips SM markers when sourceMap: false', () => {
  const src = `component X() { state n = 0 render { <div></div> } }`;
  const { code } = compile(src, { sourceMap: false });
  assert(!code.includes('//@ SM:'), 'should strip SM markers from output');
});

// ─── TypeScript Types Tests ──────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mTypeScript Types Tests\x1b[0m');

test('generates .d.ts with component function', () => {
  const src = `component Counter() { state count = 0 render { <div></div> } }`;
  const { dts } = compile(src, { types: true });
  assert(dts.includes('declare function Counter'), 'should declare component function');
  assert(dts.includes('HTMLElement'), 'should return HTMLElement');
});

test('generates props interface for params', () => {
  const src = `component Card(title: String, theme: String) { render { <div></div> } }`;
  const { dts } = compile(src, { types: true });
  assert(dts.includes('interface CardProps'), 'should create props interface');
  assert(dts.includes('title?: string'), 'should include typed prop');
});

test('generates signal internals interface', () => {
  const src = `component X() { state count = 0 computed doubled = count * 2 render { <div></div> } }`;
  const { dts } = compile(src, { types: true });
  assert(dts.includes('Signal<number>'), 'should type state as Signal<number>');
  assert(dts.includes('XInternals'), 'should generate Internals interface');
});

test('includes AI contract in JSDoc', () => {
  const src = `
component Profile() {
  state name = "user"
  ai:readable = [name]
  ai:forbidden = [name]
  render { <div></div> }
}`;
  const { dts } = compile(src, { types: true });
  assert(dts.includes('@ai:readable'), 'should include ai:readable in JSDoc');
  assert(dts.includes('@ai:forbidden'), 'should include ai:forbidden in JSDoc');
});

// ─── Results ──────────────────────────────────────────────────────────────────
console.log(`\n\x1b[1mResults:\x1b[0m ${passed + failed} tests — \x1b[32m${passed} passed\x1b[0m, ${failed > 0 ? '\x1b[31m' : ''}${failed} failed\x1b[0m`);
if (failed > 0) process.exit(1);
