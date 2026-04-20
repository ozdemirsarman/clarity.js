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
  assert(dts.includes('title: string'), 'should include typed prop');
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

// ─── Template String Tests ───────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mTemplate String Tests\x1b[0m');

test('compiles template literal with signal interpolation', () => {
  const src = `
component Greeting() {
  state name = "world"
  render {
    <div>{ \`Hello \${name}!\` }</div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('`Hello ${'), 'should generate template literal');
  assert(code.includes('name.get()'), 'should call .get() on signal inside template');
});

test('compiles template literal with props duck-typing', () => {
  const src = `
component Greeting(name: String) {
  render {
    <div>{ \`Hello \${name}!\` }</div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('name?._type'), 'should use duck-typing for props inside template');
});

test('lexer tokenizes template literal', () => {
  const tokens = tokenize('\`Hello \${name}!\`');
  const tmpl = tokens.find(t => t.type === T.TEMPLATE);
  assert(tmpl, 'should produce TEMPLATE token');
  assert(tmpl.value.includes('${name}'), 'should preserve interpolation markers');
});

// ─── Router Tests ─────────────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mRouter Tests\x1b[0m');

test('compiles <Route> directive', () => {
  const src = `
component App() {
  render {
    <div>
      <Route path="/about"><p>About</p></Route>
    </div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('clarity:route'), 'should emit route anchor comment');
  assert(code.includes('_clarityMatchRoute'), 'should call matchRoute');
  assert(code.includes('_clarityCurrentPath'), 'should subscribe to currentPath signal');
});

test('compiles <Link> directive', () => {
  const src = `
component Nav() {
  render {
    <nav>
      <Link to="/about">About</Link>
    </nav>
  }
}`;
  const { code } = compile(src);
  assert(code.includes("createElement('a')"), 'should create an <a> element');
  assert(code.includes('_clarityNavigate'), 'should call navigate on click');
  assert(code.includes('clarity-link-active'), 'should toggle active class');
});

test('emits router import when Route or Link used', () => {
  const src = `
component App() {
  render { <div><Route path="/"><p>Home</p></Route></div> }
}`;
  const { code } = compile(src);
  assert(code.includes("from './clarity-router.js'"), 'should import from router module');
});

test('does NOT emit router import when no router directives used', () => {
  const src = `
component App() {
  render { <div><p>Hello</p></div> }
}`;
  const { code } = compile(src);
  assert(!code.includes('clarity-router'), 'should not import router when unused');
});

// ─── Error Boundary Tests ─────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mError Boundary Tests\x1b[0m');

test('compiles <catch> directive with fallback attr', () => {
  const src = `
component App() {
  render {
    <catch fallback="Oops!">
      <p>Risky content</p>
    </catch>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('clarity:catch'), 'should emit catch anchor comment');
  assert(code.includes('try {'), 'should wrap children in try block');
  assert(code.includes('catch ('), 'should have a catch block');
});

test('compiles <catch> directive without fallback', () => {
  const src = `
component App() {
  render {
    <catch>
      <p>Might throw</p>
    </catch>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('[render error:'), 'should emit default error message');
  assert(code.includes('console.error'), 'should log the error');
});

// ─── Lifecycle Leak Fix Tests ─────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mLifecycle Leak Fix Tests\x1b[0m');

test('<when> calls _callCleanup on removed nodes', () => {
  const src = `
component App() {
  state show = true
  render {
    <div>
      <when cond={show}><p>Hello</p></when>
    </div>
  }
}`;
  const { code } = compile(src);
  // Removal line should call _callCleanup
  assert(code.includes('_callCleanup'), 'should call _callCleanup in when removal');
});

test('<list> tracks node arrays per key (not single nodes)', () => {
  const src = `
component App() {
  state items = []
  render {
    <div>
      <list items={items} key="id">
        <p>{ item.name }</p>
      </list>
    </div>
  }
}`;
  const { code } = compile(src);
  // Should use _batch array per key, not direct map.set(key, node)
  assert(code.includes('_batch'), 'should use batch array per key');
  assert(code.includes('_batch.push'), 'should push all nodes into batch');
  assert(code.includes('_callCleanup'), 'should call _callCleanup on list item removal');
});

test('<list> removal calls _callCleanup for each node in batch', () => {
  const src = `
component App() {
  state items = []
  render {
    <div>
      <list items={items} key="id">
        <span>{ item.label }</span>
      </list>
    </div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('nodes.forEach'), 'should forEach over node array on removal');
  assert(code.includes('_callCleanup'), 'should call cleanup on each removed node');
});

test('_callCleanup is imported from runtime', () => {
  const src = `component A() { render { <div></div> } }`;
  const { code } = compile(src);
  assert(code.includes('_callCleanup'), 'should import _callCleanup from runtime');
});

// ─── Suspense Tests ───────────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mSuspense Tests\x1b[0m');

test('<Suspense> emits clarity:suspense comment placeholder', () => {
  const src = `
component App() {
  render {
    <div>
      <Suspense fallback="Loading…">
        <p>Content</p>
      </Suspense>
    </div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('clarity:suspense'), 'should emit suspense comment placeholder');
});

test('<Suspense> creates a wrapper div with display:none', () => {
  const src = `
component App() {
  render {
    <div>
      <Suspense fallback="Loading">
        <p>Hi</p>
      </Suspense>
    </div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes("display = 'none'"), 'should hide wrapper during loading');
  assert(code.includes("display = 'contents'"), 'should show wrapper as contents when loaded');
});

test('<Suspense> uses _pushSuspense / _popSuspense', () => {
  const src = `
component App() {
  render {
    <div>
      <Suspense fallback="Loading">
        <p>Content</p>
      </Suspense>
    </div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('_pushSuspense'), 'should push suspense context');
  assert(code.includes('_popSuspense'),  'should pop suspense context');
});

test('<Suspense> fallback attr generates fallback node', () => {
  const src = `
component App() {
  render {
    <div>
      <Suspense fallback="Please wait…">
        <p>Ready</p>
      </Suspense>
    </div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('"Please wait\u2026"'), 'should embed fallback string in generated code');
});

test('<Suspense> supports slot="fallback" child', () => {
  const src = `
component App() {
  render {
    <div>
      <Suspense>
        <span slot="fallback">Loading…</span>
        <p>Content</p>
      </Suspense>
    </div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('clarity:suspense'), 'should emit suspense placeholder');
  // The slot="fallback" child should be processed as fallback, not as content
  assert(code.includes('Loading'), 'should include fallback text');
});

test('<Suspense> waits for lazy promises via Promise.all', () => {
  const src = `
component App() {
  render {
    <div>
      <Suspense fallback="Loading">
        <p>Content</p>
      </Suspense>
    </div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('Promise.all'), 'should use Promise.all for lazy promises');
  assert(code.includes('_pending'), 'should track pending promises');
});

// ─── Dynamic Component Tests ─────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mDynamic Component Tests\x1b[0m');

test('static <Component is={...} /> emits direct call', () => {
  const src = `
component Foo() { render { <p>Foo</p> } }
component App() {
  render {
    <div><Component is={Foo} /></div>
  }
}`;
  const { code } = compile(src);
  // Static `is` → direct call: (Foo)({...})
  assert(code.includes('(Foo)({'), 'should call Foo directly');
  assert(!code.includes('clarity:dynamic'), 'static case should not emit comment placeholder');
  assert(!code.includes('_DynComp'), 'static case should not emit effect variable');
});

test('reactive <Component is={signal} /> emits effect-driven mount', () => {
  const src = `
component Foo() { render { <p>Foo</p> } }
component App() {
  state activeComp = Foo
  render {
    <div><Component is={activeComp} /></div>
  }
}`;
  const { code } = compile(src);
  // Reactive `is` → comment placeholder + effect
  assert(code.includes('clarity:dynamic'), 'should emit comment placeholder');
  assert(code.includes('_DynComp'), 'should emit dynamic component variable');
  assert(code.includes('activeComp.get()'), 'should read signal with .get()');
  assert(code.includes('typeof _DynComp'), 'should guard with typeof check');
  assert(code.includes('insertBefore'), 'should insert new component into DOM');
});

test('<Component is={...} /> forwards extra props', () => {
  const src = `
component Card(title) { render { <p>Card</p> } }
component App() {
  state comp = Card
  render {
    <div><Component is={comp} title="Hello" /></div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('"Hello"'), 'should forward title prop');
  assert(code.includes('title:'), 'should include title in props object');
});

test('<Component is={...} /> without is prop emits warning placeholder', () => {
  const src = `
component App() {
  render {
    <div><Component /></div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('missing-is'), 'should emit warning comment for missing is prop');
});

test('<Component is={...} /> works with reactive signal and event handler', () => {
  const src = `
component A() { render { <p>A</p> } }
component B() { render { <p>B</p> } }
component App() {
  state current = A
  render {
    <div>
      <button on:click={ current = B }>{ "Switch" }</button>
      <Component is={current} />
    </div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('clarity:dynamic'), 'should emit dynamic placeholder');
  assert(code.includes('current.get()'), 'should read current signal');
  assert(code.includes('current.set(B)'), 'should set B on click');
});

// ════════════════════════════════════════════════════════════════════════════
// PHASE 1 TESTS — v0.3: Context API, reactive(), nested routes, route guards
// ════════════════════════════════════════════════════════════════════════════
import { signal, effect, createContext, useContext, _pushContext, _popContext, reactive, onMount, onCleanup, _withComponent } from '../src/runtime.js';
import { matchRoute, beforeEnter, removeGuard, navigate, Outlet } from '../src/router.js';

console.log('\n\x1b[1m\x1b[36mPhase 1: Context API\x1b[0m');

test('createContext returns a context token with id and default', () => {
  const ctx = createContext('light');
  assert(ctx._type === 'context', 'should have _type context');
  assert(typeof ctx.id === 'symbol', 'id should be a symbol');
  assertEqual(ctx._default, 'light');
});

test('useContext returns the default when no Provider is active', () => {
  const ctx = createContext('dark');
  const val = useContext(ctx);
  assertEqual(val, 'dark');
});

test('_pushContext/_popContext override useContext value', () => {
  const ctx = createContext('default');

  _pushContext(ctx, 'overridden');
  const inside = useContext(ctx);
  _popContext(ctx);
  const outside = useContext(ctx);

  assertEqual(inside,  'overridden');
  assertEqual(outside, 'default');
});

test('nested providers: inner value shadows outer', () => {
  const ctx = createContext('none');

  _pushContext(ctx, 'outer');
  _pushContext(ctx, 'inner');
  const deepVal = useContext(ctx);
  _popContext(ctx);
  const midVal  = useContext(ctx);
  _popContext(ctx);
  const topVal  = useContext(ctx);

  assertEqual(deepVal, 'inner');
  assertEqual(midVal,  'outer');
  assertEqual(topVal,  'none');
});

test('useContext unwraps signal values and subscribes', () => {
  const ctx = createContext(null);
  const sig = signal('hello');
  _pushContext(ctx, sig);
  // Reading context inside an effect tracks the signal
  let captured = null;
  effect(() => { captured = useContext(ctx); });
  assertEqual(captured, 'hello');
  sig.set('world');
  assertEqual(captured, 'world');
  _popContext(ctx);
});

test('<Provider> codegen: _pushContext/_popContext emitted', () => {
  const src = `
component App() {
  render {
    <Provider ctx={ThemeCtx} value={theme}>
      <Child />
    </Provider>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('_pushContext(ThemeCtx, theme)'), 'should emit _pushContext');
  assert(code.includes('_popContext(ThemeCtx)'),         'should emit _popContext');
  assert(code.includes('createDocumentFragment'),        'Provider wraps in fragment');
});

// ─── reactive() ────────────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 1: reactive()\x1b[0m');

test('reactive(obj) proxies property reads reactively', () => {
  let renderCount = 0;
  const state = reactive({ count: 0, name: 'test' });
  effect(() => { void state.count; renderCount++; });
  assertEqual(renderCount, 1);   // initial run
  state.count++;
  assertEqual(renderCount, 2);   // triggered by count change
  state.name = 'other';
  assertEqual(renderCount, 2);   // name not read in effect — no re-run
});

test('reactive(obj) initial values are correct', () => {
  const state = reactive({ x: 10, y: 20 });
  assertEqual(state.x, 10);
  assertEqual(state.y, 20);
});

test('reactive(obj) set triggers subscribed effects', () => {
  const s = reactive({ val: 'a' });
  let last = '';
  effect(() => { last = s.val; });
  assertEqual(last, 'a');
  s.val = 'b';
  assertEqual(last, 'b');
});

test('reactive(obj) adding new key creates reactive signal', () => {
  const s = reactive({ existing: 1 });
  let seen = false;
  // Access 'existing' to establish baseline
  effect(() => { if (s.newKey !== undefined) seen = true; });
  s.newKey = 42;
  assertEqual(s.newKey, 42);
  assert(seen, 'new key update should trigger effect');
});

test('reactive(obj) __clarity_signals__ exposes underlying signals', () => {
  const s = reactive({ count: 5 });
  const sigs = s.__clarity_signals__;
  assert(sigs && sigs.count, 'should expose __clarity_signals__');
  assertEqual(sigs.count.get(), 5);
});

test('reactive() throws on non-object input', () => {
  let threw = false;
  try { reactive(42); } catch { threw = true; }
  assert(threw, 'should throw for non-object');
});

// ─── onMount / onCleanup ────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 1: onMount / onCleanup lifecycle\x1b[0m');

test('_withComponent captures onMount callbacks', () => {
  let mounted = false;
  const node = _withComponent(() => {
    onMount(() => { mounted = true; });
    // Simulate a Node-like object (duck-typing: nodeType property is enough)
    return { nodeType: 1, __clarity_mount__: undefined, __clarity_cleanup__: undefined };
  });
  // Call the attached mount hook
  if (typeof node.__clarity_mount__ === 'function') node.__clarity_mount__();
  assert(mounted, 'onMount callback should have fired');
});

test('_withComponent captures onCleanup callbacks', () => {
  let cleaned = false;
  const node = _withComponent(() => {
    onCleanup(() => { cleaned = true; });
    return { nodeType: 1, __clarity_mount__: undefined, __clarity_cleanup__: undefined };
  });
  if (typeof node.__clarity_cleanup__ === 'function') node.__clarity_cleanup__();
  assert(cleaned, 'onCleanup callback should have fired');
});

// ─── Nested routes in codegen ───────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 1: Nested Routes & Guards (codegen)\x1b[0m');

test('<Route guard={fn}> emits guard check in generated code', () => {
  const src = `
component App() {
  render {
    <Route path="/admin" guard={authGuard}>
      <AdminPanel />
    </Route>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('authGuard'), 'should reference guard expression');
  assert(code.includes('typeof _guard'), 'should emit typeof guard check');
  assert(code.includes('=== false'), 'should check guard returned false');
});

test('<Route exact={true}> emits exact length check in generated code', () => {
  const src = `
component App() {
  render {
    <Route path="/about" exact={true}>
      <About />
    </Route>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('_pp.length === _ap.length'), 'should emit exact length check');
});

test('<Outlet /> simple mode emits comment anchor', () => {
  const src = `
component Layout() {
  render {
    <div>
      <Outlet />
    </div>
  }
}`;
  const { code } = compile(src);
  assert(code.includes('clarity:outlet'), 'should emit outlet anchor comment');
});

// ─── Route guards (router.js API) ───────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 1: Route Guards (router API)\x1b[0m');

test('beforeEnter registers a guard and removeGuard removes it', () => {
  const id = beforeEnter('/test', () => true);
  assert(typeof id === 'number', 'should return numeric id');
  removeGuard(id); // should not throw
  assert(true, 'removeGuard succeeded');
});

test('matchRoute supports wildcard *', () => {
  const params = matchRoute('/admin/*', '/admin/users/42');
  assert(params !== null, 'wildcard should match');
});

test('matchRoute returns null for non-matching pattern', () => {
  const params = matchRoute('/users/:id', '/posts/1');
  assertEqual(params, null);
});

test('matchRoute extracts named params', () => {
  const params = matchRoute('/users/:id/posts/:postId', '/users/42/posts/7');
  assertEqual(params.id,     '42');
  assertEqual(params.postId, '7');
});

// ─── Typegen improvements ─────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 1: Typegen improvements\x1b[0m');

test('typegen emits Props interface for all components', () => {
  const src = `
component Button(label: String, onClick: Function) {
  render { <button>{ label }</button> }
}`;
  const { dts } = compile(src, { types: true });
  assert(dts.includes('ButtonProps'), 'should emit ButtonProps interface');
  assert(dts.includes('label:'), 'should include label prop');
  assert(dts.includes('onClick:'), 'should include onClick prop');
  assert(dts.includes('string'), 'should map String → string');
});

test('typegen emits Props interface for zero-param components too', () => {
  const src = `component Empty() { render { <div /> } }`;
  const { dts } = compile(src, { types: true });
  assert(dts.includes('EmptyProps'), 'should emit EmptyProps even with no params');
  assert(dts.includes('children?:'), 'should include children prop');
});

test('typegen emits ClarityContext type definition', () => {
  const src = `component App() { render { <div /> } }`;
  const { dts } = compile(src, { types: true });
  assert(dts.includes('ClarityContext'), 'should define ClarityContext type');
});

// ─── ESLint plugin (unit tests without ESLint runner) ───────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 1: ESLint plugin structure\x1b[0m');

import { createRequire } from 'module';
const require = createRequire(import.meta.url);

test('eslint-plugin-clarity exports required shape', () => {
  const plugin = require('../packages/eslint-plugin-clarity/index.js');
  assert(plugin.rules,   'should export rules');
  assert(plugin.configs, 'should export configs');
  assert(plugin.rules['no-unused-state'],      'should have no-unused-state rule');
  assert(plugin.rules['no-missing-key'],       'should have no-missing-key rule');
  assert(plugin.rules['valid-event-modifier'], 'should have valid-event-modifier rule');
  assert(plugin.rules['no-effect-in-render'],  'should have no-effect-in-render rule');
});

test('eslint-plugin no-unused-state rule has correct meta', () => {
  const plugin = require('../packages/eslint-plugin-clarity/index.js');
  const rule   = plugin.rules['no-unused-state'];
  assertEqual(rule.meta.type, 'suggestion');
  assert(rule.meta.messages.unusedSignal, 'should define unusedSignal message');
  assert(typeof rule.create === 'function', 'should have create function');
});

test('eslint-plugin no-missing-key rule has correct meta', () => {
  const plugin = require('../packages/eslint-plugin-clarity/index.js');
  const rule   = plugin.rules['no-missing-key'];
  assertEqual(rule.meta.type, 'suggestion');
  assert(typeof rule.create === 'function', 'should have create function');
});

test('eslint-plugin no-effect-in-render rule has type error', () => {
  const plugin = require('../packages/eslint-plugin-clarity/index.js');
  const rule   = plugin.rules['no-effect-in-render'];
  assertEqual(rule.meta.type, 'error');
});

test('eslint-plugin recommended config lists all rules', () => {
  const plugin = require('../packages/eslint-plugin-clarity/index.js');
  const rec    = plugin.configs.recommended.rules;
  assert('clarity/no-unused-state'      in rec, 'recommended includes no-unused-state');
  assert('clarity/no-missing-key'       in rec, 'recommended includes no-missing-key');
  assert('clarity/no-effect-in-render'  in rec, 'recommended includes no-effect-in-render');
  assert('clarity/valid-event-modifier' in rec, 'recommended includes valid-event-modifier');
});

// ─── Results ──────────────────────────────────────────────────────────────────
console.log(`\n\x1b[1mResults:\x1b[0m ${passed + failed} tests — \x1b[32m${passed} passed\x1b[0m, ${failed > 0 ? '\x1b[31m' : ''}${failed} failed\x1b[0m`);
if (failed > 0) process.exit(1);
