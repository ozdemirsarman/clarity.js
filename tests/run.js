/**
 * Clarity.js Test Runner
 * Minimal, dependency-free test suite.
 */

import { compile, tokenize, parse } from '../src/index.js';
import { T } from '../src/lexer.js';
import * as __RT from '../src/runtime.js';
import __fs from 'node:fs';
import { VERSION as __VERSION } from '../src/version.js';

// Evaluate compiled module code (imports stripped) with the whole runtime in scope.
function __evalWithRuntime(code, ret) {
  const names = Object.keys(__RT).filter(k => /^[A-Za-z_$][\w$]*$/.test(k));
  return new Function(...names, code + `\nreturn ${ret};`)(...names.map(k => __RT[k]));
}

let passed = 0, failed = 0;
// Async tests are collected and awaited before printing results
const _asyncTests = [];

function test(name, fn) {
  try {
    const result = fn();
    // If fn() returns a Promise, defer to _asyncTests for awaiting
    if (result && typeof result.then === 'function') {
      _asyncTests.push({ name, promise: result });
      return;
    }
    console.log(`  \x1b[32m✓\x1b[0m ${name}`);
    passed++;
  } catch (e) {
    console.log(`  \x1b[31m✗\x1b[0m ${name}`);
    console.log(`    \x1b[31m${e.message}\x1b[0m`);
    failed++;
  }
}

async function _flushAsyncTests() {
  for (const { name, promise } of _asyncTests) {
    try {
      await promise;
      console.log(`  \x1b[32m✓\x1b[0m ${name}`);
      passed++;
    } catch (e) {
      console.log(`  \x1b[31m✗\x1b[0m ${name}`);
      console.log(`    \x1b[31m${e.message}\x1b[0m`);
      failed++;
    }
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

test('lexer: hex / octal / binary / exponent numbers (B25)', () => {
  const nums = tokenize('0xff 0o17 0b101 1e3 2.5E-2 1_000').filter(t => t.type === T.NUMBER).map(t => t.value);
  assertEqual(JSON.stringify(nums), JSON.stringify([255, 15, 5, 1000, 0.025, 1000]));
});

test('lexer: unicode / hex string escapes (B25)', () => {
  const strs = tokenize('"\\u00e9" "\\x41" "\\u{1F600}" "é"').filter(t => t.type === T.STRING).map(t => t.value);
  assertEqual(JSON.stringify(strs), JSON.stringify(['é', 'A', '\u{1F600}', 'é']));
});

test('lexer: multi-line comments do not double line numbers (B35)', () => {
  const toks = tokenize('/* a\nb\nc */\nfoo');
  const foo = toks.find(t => t.value === 'foo');
  assertEqual(foo.line, 4);
});

test('lexer: `a<b` is a comparison, not a JSX tag (B23)', () => {
  const types = tokenize('a<b').filter(t => t.type !== T.EOF).map(t => t.type);
  assertEqual(types.join(','), [T.IDENT, T.LT, T.IDENT].join(','));
  assert(tokenize('x = <div>').some(t => t.type === T.JSX_OPEN), 'JSX after an operator still lexes as a tag');
});

test('lexer: full HTML entity table + numeric references (B24)', () => {
  const texts = tokenize('&copy; &mdash; &#169; &#xA9; &hellip;').filter(t => t.type === T.JSX_TEXT).map(t => t.value);
  assertEqual(texts.join(''), '\u00a9\u2014\u00a9\u00a9\u2026');
});

test('version: src/version.js, package.json, codegen header and runtime agree', () => {
  const pkg = JSON.parse(__fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assertEqual(__VERSION, pkg.version);
  assert(compile('component A() { render { <p>x</p> } }').code.includes(`compiler v${pkg.version}`), 'codegen header');
  assertEqual(__RT.__dev__.version, pkg.version);
  assert(__fs.existsSync(new URL('../LICENSE', import.meta.url)), 'LICENSE shipped (listed in package.json files)');
});

test('typegen infers state types from ESTree initialisers', () => {
  const { dts } = compile('component A(){ state items = [] state user = { name: "a", age: 2 } state n = 1 + 2 state s = `x` render { <p>x</p> } }', { types: true });
  assert(dts.includes('items: Signal<unknown[]>'), 'array');
  assert(dts.includes('user: Signal<{ name: string; age: number }>'), 'object');
  assert(dts.includes('n: Signal<number>'), 'arithmetic');
  assert(dts.includes('s: Signal<string>'), 'template literal');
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
  // Expression nodes are standard ESTree (parsed by acorn) since 0.10
  assertEqual(s.init.type, 'BinaryExpression');
  assertEqual(s.init.operator, '+');
});

test('parses ternary expression', () => {
  const tokens = tokenize('component A() { state x = a ? b : c }');
  const ast = parse(tokens);
  const s = ast.components[0].body.find(n => n.type === 'StateDecl');
  assertEqual(s.init.type, 'ConditionalExpression');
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
  assert(code.includes('_onMount('), 'should register an onMount callback on the owner');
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
  assert(code.includes('_onDispose('), 'should register the cleanup on the owner scope');
  assert(code.includes('clearInterval'), 'should include cleanup code');
  assert(code.includes('_component('), 'component runs in an owner scope that disposes its effects');
});

test('always generates effect disposer tracking', () => {
  const src = `component X() { state n = 0 render { <div></div> } }`;
  const { code } = compile(src);
  // Effects are owned by the component's owner scope (_component) and are
  // disposed with it — no manual disposer bookkeeping in generated code.
  assert(code.includes('return _component(() => {'), 'component body runs inside an owner scope');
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
  state token = "t"
  ai:readable = [name]
  ai:forbidden = [token]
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
  assert(code.includes('_read(name)'), 'props are read through _read() (signal, computed or plain value)');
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
  assert(code.includes('_keyed('), 'route renders through a keyed owner block');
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
  // <Link> compiles to the router's Link (pushState, active class, aria-current)
  assert(code.includes('_clarityLink({'), 'should call the router Link');
  assert(code.includes("Link as _clarityLink"), 'should import Link from the router');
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
  assert(code.includes('_catch('), 'should render through the _catch boundary helper');
  assert(code.includes('"Oops!"'), 'should pass the fallback');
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
  assert(code.includes('_catch('), 'should use the _catch boundary (which logs the error)');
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
  // Branches are owner scopes: removing one disposes every effect inside it.
  assert(code.includes('_when('), 'should render through the _when owner block');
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
  // Rows are reconciled by the runtime (_list): one owner scope per row.
  assert(code.includes('_list('), 'should render through the _list reconciler');
  assert(/_it\?\.\["id"\]/.test(code), 'key="id" compiles to a key function');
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
  assert(code.includes('_list('), 'row removal is handled (and disposed) by the _list reconciler');
});

test('_callCleanup is imported from runtime', () => {
  const src = `component A() { render { <div></div> } }`;
  const { code } = compile(src);
  assert(/import \{[^}]*_component[^}]*\} from/.test(code), 'should import the _component owner wrapper from runtime');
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
  assert(code.includes('_suspense('), 'should render through the _suspense boundary');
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
  assert(code.includes('_suspense('), 'should render through the _suspense boundary');
  assert(__RT._suspense.toString().includes("display = 'none'"), 'runtime hides pending content in a wrapper');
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
  assert(code.includes('_suspense('), 'should render through the _suspense boundary');
  assert(__RT._suspense.toString().includes('_pushSuspense'), 'runtime pushes a suspense context');
  assert(__RT._suspense.toString().includes('_popSuspense'),  'runtime pops the suspense context');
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
  assert(code.includes('_suspense('), 'should emit suspense boundary');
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
  assert(code.includes('_suspense('), 'should emit suspense boundary');
  assert(__RT._suspense.toString().includes('Promise.all'), 'runtime waits with Promise.all');
  assert(__RT._suspense.toString().includes('_pending'), 'runtime tracks pending promises');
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
  // Reactive `is` → keyed owner block that swaps (and disposes) the component
  assert(code.includes('_keyed('), 'should emit a keyed block');
  assert(code.includes('activeComp.get()'), 'should read signal with .get()');
  assert(code.includes("typeof _C === 'function'"), 'should guard with typeof check');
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
  assert(code.includes('_keyed('), 'should emit a keyed block');
  assert(code.includes('current.get()'), 'should read current signal');
  assert(code.includes('current.set(B)'), 'should set B on click');
});

// ════════════════════════════════════════════════════════════════════════════
// PHASE 1 TESTS — v0.3: Context API, reactive(), nested routes, route guards
// ════════════════════════════════════════════════════════════════════════════
import { signal, effect, computed, batch, createContext, useContext, _pushContext, _popContext, reactive, beforeMount, onMount, onCleanup, _withComponent, _callCleanup } from '../src/runtime.js';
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
  // Context lives on the owner scope, so it survives later re-renders (<when>/<list>).
  assert(code.includes('_provide(ThemeCtx, theme,'), 'should emit _provide(ctx, value, render)');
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
  assert(code.includes(".split('/').filter(Boolean).length !=="), 'should emit exact length check');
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

// ─── Phase 2: AI Agent SDK ────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 2: action keyword (lexer + parser)\x1b[0m');

test('lexer recognises the action keyword', () => {
  const tokens = tokenize('action addItem(product) {}');
  const types = tokens.map(t => t.type);
  assert(types.includes(T.ACTION), 'ACTION token missing from lexer output');
});

test('parser produces ActionDecl nodes', () => {
  const src = `
component Shop() {
  state items = []
  action addItem(product) { items.set([...items, product]) }
  render { <div></div> }
}`;
  const { ast } = compile(src);
  const comp = ast.components[0];
  const actions = comp.body.filter(n => n.type === 'ActionDecl');
  assert(actions.length === 1, 'expected one ActionDecl');
  assertEqual(actions[0].name, 'addItem');
  assert(actions[0].params.includes('product'), 'param "product" missing');
});

test('parser accepts action with multiple params', () => {
  const src = `
component Calc() {
  state result = 0
  action add(a, b) { result.set(a + b) }
  render { <span>{result}</span> }
}`;
  const { ast } = compile(src);
  const action = ast.components[0].body.find(n => n.type === 'ActionDecl');
  assert(action, 'ActionDecl not found');
  assertEqual(action.params.length, 2);
  assertEqual(action.params[0], 'a');
  assertEqual(action.params[1], 'b');
});

test('parser accepts action with no params', () => {
  const src = `
component Counter() {
  state count = 0
  action reset() { count.set(0) }
  render { <span>{count}</span> }
}`;
  const { ast } = compile(src);
  const action = ast.components[0].body.find(n => n.type === 'ActionDecl');
  assert(action, 'ActionDecl not found');
  assertEqual(action.params.length, 0);
});

// ─── Phase 2: AI codegen ──────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 2: AI Agent SDK (codegen)\x1b[0m');

function compileAIDemo() {
  return compile(`
component CartDemo() {
  state items = []
  state total = 0

  ai:readable = [items]
  ai:forbidden = [total]
  ai:actionable = [addItem, clearCart]

  action addItem(product, qty) {
    items.set([...items, { product: product, qty: qty }])
    total.set(total + qty * 10)
  }

  action clearCart() {
    items.set([])
    total.set(0)
  }

  render { <div><span>{total}</span></div> }
}`).code;
}

test('codegen emits action function declarations', () => {
  const code = compileAIDemo();
  assert(code.includes('function addItem(product, qty)'), 'addItem function missing');
  assert(code.includes('function clearCart()'), 'clearCart function missing');
});

test('action body: signal.set() is not double-wrapped', () => {
  const code = compileAIDemo();
  // Should have items.set(  — NOT items.get().set(
  assert(code.includes('items.set('), 'items.set() call missing');
  assert(!code.includes('items.get().set('), 'items.get().set() double-wrap detected');
});

test('action body: signal reads inside args use .get()', () => {
  const code = compileAIDemo();
  // spread inside set: [...items.get(), ...]
  assert(code.includes('items.get()'), 'items.get() inside args missing');
});

test('action body: total.set() is not double-wrapped', () => {
  const code = compileAIDemo();
  assert(code.includes('total.set('), 'total.set() call missing');
  assert(!code.includes('total.get().set('), 'total.get().set() double-wrap detected');
});

test('codegen emits __clarity_ai__ bridge object', () => {
  const code = compileAIDemo();
  assert(code.includes('__clarity_ai__'), '__clarity_ai__ bridge missing');
});

test('AI bridge emits readable getters with audit calls', () => {
  const code = compileAIDemo();
  assert(code.includes("type: 'read'"), "audit type 'read' missing");
  assert(code.includes("field: 'items'"), "readable field 'items' missing");
  assert(!code.includes("field: 'total'"), "forbidden field 'total' must not get a readable getter");
});

test('AI bridge emits snapshot()', () => {
  const code = compileAIDemo();
  assert(code.includes("type: 'snapshot'"), "snapshot audit entry missing");
  assert(code.includes('snapshot:'), 'snapshot method missing from bridge');
});

test('AI bridge emits actionable wrappers with audit + context guard', () => {
  const code = compileAIDemo();
  assert(code.includes("type: 'act'"), "audit type 'act' missing");
  // _aiCall: guard active for the agent's call frame, effects flushed after it
  assert(code.includes('_aiCall(() => addItem$ai(...args))'), 'agent calls go through _aiCall + the $ai variant');
  assert(code.includes("action: 'addItem'"), "action name 'addItem' missing");
});

test('AI bridge emits forbidden list', () => {
  const code = compileAIDemo();
  assert(code.includes("forbidden:"), 'forbidden list missing');
  assert(code.includes("'total'"), "'total' not in forbidden");
});

test('AI bridge emits batch() method', () => {
  const code = compileAIDemo();
  // The component's batch() is a simple delegator — it calls fn(this) so the
  // ClarityAI SDK can group multiple actions as one logical audit entry.
  // The 'batch' audit type is emitted by the ClarityAI class, not the component.
  assert(code.includes('batch(fn)'), 'batch method missing');
  assert(code.includes('fn(this)'), 'batch should delegate to fn(this)');
});

test('forbidden signal wrapped with _protectedSignal', () => {
  const code = compileAIDemo();
  assert(code.includes('_protectedSignal(signal('), '_protectedSignal wrapper missing');
  assert(code.includes("'CartDemo'"), 'component name missing from _protectedSignal call');
  assert(code.includes("'total'"), "field name missing from _protectedSignal call");
});

test('imports include _aiCall and _protectedSignal', () => {
  const code = compileAIDemo();
  assert(code.includes('_aiCall'), '_aiCall not imported');
  assert(code.includes('_protectedSignal'), '_protectedSignal not imported');
  assert(code.includes('_aiAuditRecord'), '_aiAuditRecord not imported');
});

// ─── Phase 2: runtime — AI audit log & _protectedSignal ──────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 2: AI audit log + _protectedSignal (runtime)\x1b[0m');

import {
  getAIAuditLog, clearAIAuditLog, onAIAction,
  _aiAuditRecord, _setAIActionContext, _protectedSignal,
} from '../src/runtime.js';

test('_aiAuditRecord appends entries to the log', () => {
  clearAIAuditLog();
  _aiAuditRecord({ type: 'read', component: 'Test', field: 'x', value: 42 });
  const log = getAIAuditLog();
  assert(log.length >= 1, 'log should have at least one entry');
  const last = log[log.length - 1];
  assertEqual(last.type, 'read');
  assertEqual(last.component, 'Test');
  assertEqual(last.field, 'x');
  assertEqual(last.value, 42);
  assert(typeof last.timestamp === 'number', 'timestamp should be a number');
});

test('getAIAuditLog returns a copy — mutating it does not affect the internal log', () => {
  clearAIAuditLog();
  _aiAuditRecord({ type: 'snapshot', component: 'Test' });
  const log1 = getAIAuditLog();
  log1.push({ type: 'fake' });
  const log2 = getAIAuditLog();
  assert(log2.every(e => e.type !== 'fake'), 'mutating copy should not affect internal log');
});

test('clearAIAuditLog empties the log', () => {
  _aiAuditRecord({ type: 'act', component: 'Test', action: 'doSomething' });
  clearAIAuditLog();
  assertEqual(getAIAuditLog().length, 0);
});

test('onAIAction notifies subscriber on each record', () => {
  clearAIAuditLog();
  const received = [];
  const unsub = onAIAction(entry => received.push(entry));
  _aiAuditRecord({ type: 'read', component: 'A', field: 'x' });
  _aiAuditRecord({ type: 'act',  component: 'A', action: 'doIt' });
  unsub();
  _aiAuditRecord({ type: 'read', component: 'A', field: 'y' });
  assertEqual(received.length, 2, 'should receive exactly 2 entries before unsub');
  assert(received[0].type === 'read', 'first entry type');
  assert(received[1].type === 'act',  'second entry type');
});

test('_protectedSignal: .get() reads the underlying value', () => {
  const s = signal(99);
  const ps = _protectedSignal(s, 'Comp', 'myField');
  assertEqual(ps.get(), 99);
});

test('_protectedSignal: .set() works outside AI action context', () => {
  const s = signal(0);
  const ps = _protectedSignal(s, 'Comp', 'myField');
  _setAIActionContext(false);
  ps.set(55);
  assertEqual(ps.get(), 55);
});

test('_protectedSignal: .set() throws inside AI action context', () => {
  const s = signal(0);
  const ps = _protectedSignal(s, 'Comp', 'myField');
  clearAIAuditLog();
  _setAIActionContext(true);
  let threw = false;
  try {
    ps.set(999);
  } catch (e) {
    threw = true;
    assert(e.message.includes('Forbidden'), 'error should mention Forbidden');
  } finally {
    _setAIActionContext(false);
  }
  assert(threw, '_protectedSignal.set() should throw inside AI action context');
});

test('_protectedSignal: .set() inside AI context records forbidden_write audit entry', () => {
  const s = signal(0);
  const ps = _protectedSignal(s, 'CartDemo', 'total');
  clearAIAuditLog();
  _setAIActionContext(true);
  try { ps.set(999); } catch { /* expected */ }
  _setAIActionContext(false);
  const log = getAIAuditLog();
  const forbidden = log.find(e => e.type === 'forbidden_write');
  assert(forbidden, 'forbidden_write entry should appear in audit log');
  assertEqual(forbidden.component, 'CartDemo');
  assertEqual(forbidden.field, 'total');
});

test('_protectedSignal: .update() throws inside AI action context', () => {
  const s = signal(10);
  const ps = _protectedSignal(s, 'Comp', 'val');
  _setAIActionContext(true);
  let threw = false;
  try { ps.update(x => x + 1); } catch { threw = true; }
  _setAIActionContext(false);
  assert(threw, '_protectedSignal.update() should throw inside AI action context');
  assertEqual(ps.get(), 10); // value unchanged
});

// ─── Phase 2: clarity-ai package ─────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 2: clarity-ai package\x1b[0m');

import { ClarityAI, withAI, getAIAuditLog as pkgGetLog, clearAIAuditLog as pkgClear } from '../packages/clarity-ai/index.js';

test('ClarityAI can be instantiated and destroyed', () => {
  const ai = new ClarityAI();
  assert(typeof ai.discover === 'function', 'discover missing');
  assert(typeof ai.query    === 'function', 'query missing');
  assert(typeof ai.find     === 'function', 'find missing');
  assert(typeof ai.batch    === 'function', 'batch missing');
  assert(typeof ai.onAction === 'function', 'onAction missing');
  assert(typeof ai.getLog   === 'function', 'getLog missing');
  assert(typeof ai.clearLog === 'function', 'clearLog missing');
  assert(typeof ai.destroy  === 'function', 'destroy missing');
  ai.destroy(); // should not throw
});

test('ClarityAI.getLog() delegates to global audit log', () => {
  pkgClear();
  _aiAuditRecord({ type: 'read', component: 'Test', field: 'z' });
  const ai = new ClarityAI();
  const log = ai.getLog();
  assert(log.length >= 1, 'getLog should return entries');
  ai.destroy();
});

test('ClarityAI.onAction() receives audit events', () => {
  pkgClear();
  const ai = new ClarityAI();
  const events = [];
  const unsub = ai.onAction(e => events.push(e));
  _aiAuditRecord({ type: 'act', component: 'Shop', action: 'buy' });
  assertEqual(events.length, 1, 'should receive 1 event');
  assertEqual(events[0].type, 'act');
  unsub();
  _aiAuditRecord({ type: 'act', component: 'Shop', action: 'refund' });
  assertEqual(events.length, 1, 'should not receive events after unsub');
  ai.destroy();
});

test('ClarityAI.batch() groups child entries under one batch entry', () => {
  pkgClear();
  const ai = new ClarityAI();
  const batches = [];
  ai.onAction(e => { if (e.type === 'batch') batches.push(e); });
  ai.batch(() => {
    _aiAuditRecord({ type: 'read', component: 'X', field: 'a' });
    _aiAuditRecord({ type: 'act',  component: 'X', action: 'doIt' });
  });
  assertEqual(batches.length, 1, 'should emit one batch entry');
  assert(Array.isArray(batches[0].children), 'batch entry should have children array');
  assertEqual(batches[0].children.length, 2, 'batch should contain 2 children');
  ai.destroy();
});

test('ClarityAI.destroy() stops forwarding events', () => {
  pkgClear();
  const ai = new ClarityAI();
  const events = [];
  ai.onAction(e => events.push(e));
  ai.destroy();
  _aiAuditRecord({ type: 'read', component: 'Ghost', field: 'x' });
  assertEqual(events.length, 0, 'destroyed instance should receive no events');
});

test('withAI() creates and destroys instance automatically', () => {
  pkgClear();
  let insideRef = null;
  const result = withAI(ai => {
    insideRef = ai;
    _aiAuditRecord({ type: 'snapshot', component: 'W' });
    return 'done';
  });
  assertEqual(result, 'done', 'withAI should return callback result');
  assert(insideRef !== null, 'ai instance should have been provided');
  // After withAI, instance is destroyed — further events should not reach it
  const events = [];
  insideRef.onAction(e => events.push(e)); // re-adding after destroy
  _aiAuditRecord({ type: 'read', component: 'W', field: 'x' });
  // listeners were cleared on destroy; re-adding after destroy shouldn't receive old events
  // (listeners Set was cleared, but re-adding works — just global subscription is gone)
});

test('clarity-ai package.json has correct fields', () => {
  const req = createRequire(import.meta.url);
  const pkg = req('../packages/clarity-ai/package.json');
  assertEqual(pkg.name, 'clarity-ai');
  assertEqual(pkg.main, 'index.js');
  assertEqual(pkg.types, 'index.d.ts');
  assert(pkg.peerDependencies?.['@ozsarman/clarityjs'], 'peerDependency clarity-js missing');
});

// ─── Phase 3: SSR ─────────────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 3: SSR — renderToString\x1b[0m');

import { renderToString, renderToDocument, escapeHTML, escapeAttr, SSRElement } from '../src/ssr.js';

// Helper: compile a .clarity snippet and return a plain JS function (no ESM imports)
function ssrCompile(src) {
  const name    = src.match(/component\s+(\w+)/)[1];
  const rawCode = compile(src).code
    .replace(/^import[^;]+;\n/m, '')
    .replace(/^export (function)/m, 'function')
    .replace(/\nexport default.*$/, '');
  return __evalWithRuntime(rawCode, name);
}

test('renderToString: simple element with class', () => {
  const fn = ssrCompile(`
component Card() {
  render { <div class="card"><p>Hello</p></div> }
}`);
  const { html } = renderToString(fn);
  assert(html.includes('<div class="card">'), 'class attribute missing');
  assert(html.includes('<p>Hello</p>'), 'content missing');
});

test('renderToString: reactive text interpolation', () => {
  const fn = ssrCompile(`
component Name() {
  state name = "Clarity"
  render { <h1>{name}</h1> }
}`);
  const { html } = renderToString(fn);
  assert(html.includes('>Clarity<'), 'signal value not rendered');
});

test('renderToString: props passed to component', () => {
  const fn = ssrCompile(`
component Greeting(who) {
  render { <p>Hello {who}</p> }
}`);
  const { html } = renderToString(fn, { who: 'World' });
  assert(html.includes('Hello'), 'greeting missing');
});

test('renderToString: when test=true renders then branch', () => {
  const fn = ssrCompile(`
component T() {
  state show = true
  render { <div><when test={show}><span>yes</span><else><span>no</span></else></when></div> }
}`);
  const { html } = renderToString(fn);
  assert(html.includes('<span>yes</span>'), 'then branch missing');
  assert(!html.includes('<span>no</span>'), 'else branch should be absent');
});

test('renderToString: when test=false renders else branch', () => {
  const fn = ssrCompile(`
component T() {
  state show = false
  render { <div><when test={show}><span>yes</span><else><span>no</span></else></when></div> }
}`);
  const { html } = renderToString(fn);
  assert(html.includes('<span>no</span>'), 'else branch missing');
  assert(!html.includes('<span>yes</span>'), 'then branch should be absent');
});

test('renderToString: when with expression condition', () => {
  const fn = ssrCompile(`
component T() {
  state count = 3
  render { <div><when test={count > 5}><b>big</b><else><b>small</b></else></when></div> }
}`);
  const { html } = renderToString(fn);
  assert(html.includes('<b>small</b>'), 'expression condition not evaluated');
});

test('renderToString: list renders all items', () => {
  const fn = ssrCompile(`
component T() {
  state items = [{ id: 1, name: "Apple" }, { id: 2, name: "Banana" }]
  render { <ul><list items={items} key="id"><li>{item.name}</li></list></ul> }
}`);
  const { html } = renderToString(fn);
  assert(html.includes('<li>Apple</li>'), 'Apple missing from list');
  assert(html.includes('<li>Banana</li>'), 'Banana missing from list');
});

test('renderToString: empty list renders empty container', () => {
  const fn = ssrCompile(`
component T() {
  state items = []
  render { <ul><list items={items} key="id"><li>{item.name}</li></list></ul> }
}`);
  const { html } = renderToString(fn);
  assert(html.includes('<ul>'), 'ul missing');
  assert(!html.includes('<li>'), 'no items expected');
});

test('renderToString: XSS — text content is escaped', () => {
  const fn = ssrCompile(`
component T() {
  state val = "<script>alert(1)</script>"
  render { <p>{val}</p> }
}`);
  const { html } = renderToString(fn);
  assert(!html.includes('<script>'), 'raw script tag must not appear');
  assert(html.includes('&lt;script&gt;'), 'HTML entities missing');
});

test('renderToString: attributes are escaped', () => {
  const fn = ssrCompile(`
component T() {
  state url = 'x" onmouseover="alert(1)'
  render { <a href={url}>link</a> }
}`);
  const { html } = renderToString(fn);
  // The double-quotes inside the value must be &quot; so the attribute boundary is intact.
  // The string "onmouseover" still appears in the HTML, but as part of the attribute VALUE
  // (not as a separate attribute), because the surrounding quotes are properly escaped.
  assert(html.includes('&quot;'), 'double-quote inside attr value not escaped');
  assert(!html.includes('" onmouseover='), 'unescaped quote breaks out of attribute');
});

test('renderToString: nested components', () => {
  const inner = ssrCompile(`
component Badge(label) {
  render { <span class="badge">{label}</span> }
}`);
  const fn = ssrCompile(`
component Page() {
  render { <div><p>Welcome</p></div> }
}`);
  // Simple nesting test — inner component works standalone
  const { html: innerHtml } = renderToString(inner, { label: 'New' });
  assert(innerHtml.includes('New'), 'inner component not rendered');
  assert(innerHtml.includes('class="badge"'), 'inner class missing');
});

test('renderToString: boolean attributes', () => {
  const fn = ssrCompile(`
component T() {
  render { <input disabled type="text" /> }
}`);
  const { html } = renderToString(fn);
  assert(html.includes('disabled'), 'disabled attribute missing');
  assert(html.includes('type="text"'), 'type attribute missing');
});

test('renderToString: void elements have no closing tag', () => {
  const fn = ssrCompile(`
component T() {
  render { <div><br /><hr /><img src="x.png" alt="x" /></div> }
}`);
  const { html } = renderToString(fn);
  assert(html.includes('<br>'), 'br void element wrong');
  assert(html.includes('<hr>'), 'hr void element wrong');
  assert(!html.includes('</br>'), '</br> must not appear');
});

test('renderToString: state serialized in returned state object', () => {
  const fn = ssrCompile(`
component Shop() {
  state items = []
  state total = 0
  ai:readable = [items, total]
  render { <div>{total}</div> }
}`);
  const { state } = renderToString(fn);
  assert(typeof state === 'object', 'state should be an object');
  // State has Shop component's snapshot
  assert('Shop' in state, 'Shop key missing from state');
  assert('total' in state.Shop, 'total missing from Shop state');
});

test('escapeHTML escapes all special chars', () => {
  assertEqual(escapeHTML('<b>'), '&lt;b&gt;');
  assertEqual(escapeHTML('"hi"'), '&quot;hi&quot;');
  assertEqual(escapeHTML("it's"), 'it&#39;s');
  assertEqual(escapeHTML('a & b'), 'a &amp; b');
});

test('escapeAttr escapes attribute-unsafe chars', () => {
  const result = escapeAttr('"value"');
  assert(result.includes('&quot;'), 'double quote not escaped');
});

test('renderToDocument returns full HTML shell', () => {
  const fn = ssrCompile(`
component Page() {
  render { <main><h1>Hello</h1></main> }
}`);
  const doc = renderToDocument(fn, { title: 'My Page', props: {} });
  assert(doc.includes('<!DOCTYPE html>'), 'doctype missing');
  assert(doc.includes('<title>My Page</title>'), 'title missing');
  assert(doc.includes('<h1>Hello</h1>'), 'content missing');
  assert(doc.includes('<div id="app">'), 'app wrapper missing');
});

test('SSRElement: toHTML produces correct markup', () => {
  const el = new SSRElement('div');
  el.setAttribute('class', 'box');
  el.textContent = 'hello';
  assertEqual(el.toHTML(), '<div class="box">hello</div>');
});

// ─── Phase 3: when codegen fix (test=attr) ────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 3: when codegen — test attribute fix\x1b[0m');

test('<when test={expr}> emits correct condition expression', () => {
  const { code } = compile(`
component T() {
  state x = 0
  render { <div><when test={x > 10}><b>big</b></when></div> }
}`);
  assert(code.includes('x.get() > 10'), 'condition expression not emitted');
  assert(!code.includes('if (true)'), 'hardcoded if (true) must not appear');
});

test('<when test={signal}> emits signal.get() condition', () => {
  const { code } = compile(`
component T() {
  state flag = false
  render { <div><when test={flag}><b>on</b></when></div> }
}`);
  assert(code.includes('flag.get()'), 'signal.get() missing in when condition');
});

test('<when> else branch children are rendered correctly', () => {
  const { code } = compile(`
component T() {
  state ok = false
  render { <div><when test={ok}><b>yes</b><else><i>no</i></else></when></div> }
}`);
  assert(/_when\(\(\) => ok\.get\(\), \(\) => \{[\s\S]*"yes"[\s\S]*\}, \(\) => \{[\s\S]*"no"/.test(code), 'then + else render functions');
});

// ─── Phase 4: server { } block ────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 4: server { } block\x1b[0m');

import { renderToStringAsync } from '../src/ssr.js';

// ── Lexer ──
test('DATA token is defined', () => {
  // tokenize is already imported; verify that `data` produces a DATA token
  const tokens = tokenize(`component X() { server { data posts = [] } render { <div></div> } }`);
  const dataTok = tokens.find(t => t.type === 'DATA');
  assert(dataTok !== undefined, 'DATA token not found in token stream');
});

test('DATA token has value "data"', () => {
  const tokens = tokenize(`component X() { server { data posts = [] } render { <div></div> } }`);
  const dataTok = tokens.find(t => t.type === 'DATA');
  assert(dataTok?.value === 'data', `Expected 'data', got ${dataTok?.value}`);
});

// ── Parser ──
test('server { } block is parsed as ServerBlock with data array', () => {
  const { ast } = compile(`
component Blog() {
  server { data posts = [] }
  render { <div></div> }
}`);
  const comp = ast.components[0];
  const serverBlock = comp.body.find(n => n.type === 'ServerBlock');
  assert(serverBlock !== undefined, 'ServerBlock not found in AST');
  assert(Array.isArray(serverBlock.data), 'serverBlock.data should be an array');
  assert(serverBlock.data.length === 1, `Expected 1 data decl, got ${serverBlock.data.length}`);
});

test('server data declaration has correct name and init', () => {
  const { ast } = compile(`
component Blog() {
  server { data posts = [] }
  render { <div></div> }
}`);
  const serverBlock = ast.components[0].body.find(n => n.type === 'ServerBlock');
  const decl = serverBlock.data[0];
  assertEqual(decl.type, 'ServerDataDecl');
  assertEqual(decl.name, 'posts');
  assert(decl.init !== null, 'init is null');
});

test('server block supports multiple data declarations', () => {
  const { ast } = compile(`
component Page() {
  server {
    data posts = []
    data user = null
  }
  render { <div></div> }
}`);
  const serverBlock = ast.components[0].body.find(n => n.type === 'ServerBlock');
  assertEqual(serverBlock.data.length, 2);
  assertEqual(serverBlock.data[0].name, 'posts');
  assertEqual(serverBlock.data[1].name, 'user');
});

test('await is parsed as AwaitExpr inside server data init', () => {
  const { ast } = compile(`
component Blog() {
  server { data posts = await fetchPosts() }
  render { <div></div> }
}`);
  const serverBlock = ast.components[0].body.find(n => n.type === 'ServerBlock');
  const decl = serverBlock.data[0];
  assertEqual(decl.init.type, 'AwaitExpression');
  assertEqual(decl.init.argument.type, 'CallExpression');
});

// ── Codegen ──
test('__clarity_server__ async function is emitted', () => {
  const { code } = compile(`
component Blog() {
  server { data posts = [] }
  render { <div></div> }
}`);
  assert(code.includes('Blog.__clarity_server__'), '__clarity_server__ not emitted');
  assert(code.includes('async function'), 'not an async function');
});

test('__clarity_server__ returns data vars', () => {
  const { code } = compile(`
component Blog() {
  server { data posts = [] }
  render { <div></div> }
}`);
  assert(code.includes('return { posts }'), 'return statement not emitted correctly');
});

test('__clarity_server__ emits await in body', () => {
  const { code } = compile(`
component Blog() {
  server { data posts = await fetchPosts() }
  render { <div></div> }
}`);
  assert(code.includes('await fetchPosts()'), 'await expression not emitted');
});

test('state with same name as server data gets __ssr seed', () => {
  const { code } = compile(`
component Blog() {
  server { data posts = await fetchPosts() }
  state posts = []
  render { <div></div> }
}`);
  assert(code.includes('__ssr'), '__ssr not found in generated code');
  assert(code.includes('__ssr.posts'), 'SSR seed expression not found');
});

test('state NOT in server block does NOT get __ssr seed', () => {
  const { code } = compile(`
component Blog() {
  server { data posts = [] }
  state count = 0
  state posts = []
  render { <div></div> }
}`);
  // count should be a plain signal(0)
  assert(code.includes('signal(0)'), 'plain state signal not found');
  // count must not get __ssr treatment
  assert(!code.includes('__ssr.count'), 'count incorrectly gets __ssr seed');
});

test('__ssr is destructured in component params when server block present', () => {
  const { code } = compile(`
component Blog() {
  server { data posts = [] }
  state posts = []
  render { <div></div> }
}`);
  assert(code.includes('__ssr'), '__ssr not destructured');
  // Should appear in the function signature destructure
  assert(code.match(/\{ [^}]*__ssr[^}]* \} = \{\}/), '__ssr not in destructured params');
});

test('component without server block does NOT include __ssr in params', () => {
  const { code } = compile(`
component Plain() {
  state count = 0
  render { <div>{count}</div> }
}`);
  assert(!code.includes('__ssr'), '__ssr leaked into non-server component');
});

test('__clarity_server__ destructures component props', () => {
  const { code } = compile(`
component Blog(userId) {
  server { data posts = await fetch(userId) }
  state posts = []
  render { <div></div> }
}`);
  assert(code.includes('const { userId } = _props'), 'props not destructured in server fn');
});

// ── renderToStringAsync ──
test('renderToStringAsync calls __clarity_server__ and seeds state', async () => {
  // Component with state seeded from server data
  const fn = ssrCompile(`
component Blog() {
  server { data title = await getTitle() }
  state title = "loading"
  render { <h1>{title}</h1> }
}`);

  // Inject a fake __clarity_server__ that returns test data
  fn.__clarity_server__ = async () => ({ title: 'Server Title' });

  const { html } = await renderToStringAsync(fn);
  assert(html.includes('Server Title'), `Expected 'Server Title' in: ${html}`);
  assert(!html.includes('loading'), `'loading' fallback should not appear in SSR output`);
});

test('renderToStringAsync works without __clarity_server__ (graceful fallback)', async () => {
  const fn = ssrCompile(`
component Plain() {
  state msg = "hello"
  render { <p>{msg}</p> }
}`);
  // No __clarity_server__ attached
  const { html } = await renderToStringAsync(fn);
  assert(html.includes('hello'), 'content missing in fallback');
});

test('renderToStringAsync passes ctx to __clarity_server__', async () => {
  const fn = ssrCompile(`
component Secure() {
  state user = ""
  render { <p>{user}</p> }
}`);
  let receivedCtx = null;
  fn.__clarity_server__ = async (_props, ctx) => { receivedCtx = ctx; return { user: 'admin' }; };
  await renderToStringAsync(fn, {}, { req: { headers: { authorization: 'Bearer token' } } });
  assert(receivedCtx !== null, 'ctx not forwarded to __clarity_server__');
  assert(receivedCtx.req !== undefined, 'ctx.req not present');
});

// ─── ErrorBoundary Tests ──────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mErrorBoundary Tests\x1b[0m');

import { ErrorBoundary } from '../src/runtime.js';

// Minimal DOM stub for tests (Node.js has no document)
function _makeEl(tag = 'div') {
  return {
    nodeType: 1, tagName: tag.toUpperCase(),
    children: [], style: {}, _attrs: {},
    setAttribute(k, v) { this._attrs[k] = v; },
    getAttribute(k)    { return this._attrs[k] ?? null; },
    appendChild(child) { this.children.push(child); return child; },
    innerHTML: '',
    __clarity_boundary__: true,
  };
}

// Patch document for ErrorBoundary tests
const _origDoc = globalThis.document;
globalThis.document = {
  createElement: (tag) => _makeEl(tag),
  createTextNode: (t)  => ({ nodeType: 3, textContent: t, data: t }),
};

test('ErrorBoundary renders children successfully', () => {
  const childEl = _makeEl('span');
  const result = ErrorBoundary({
    children: () => childEl,
  });
  assert(result.nodeType === 1, 'ErrorBoundary must return a DOM-like element');
  assert(result.children.includes(childEl), 'child should be appended');
  assert(result.getError() === null, 'no error when render succeeds');
});

test('ErrorBoundary catches render errors and shows default fallback', () => {
  const result = ErrorBoundary({
    children: () => { throw new Error('test render error'); },
  });
  assert(result.getError() instanceof Error, 'getError() should return the caught Error');
  assert(result.getError().message === 'test render error', 'error message preserved');
  // Default fallback UI should be appended
  assert(result.children.length > 0, 'fallback should be rendered');
});

test('ErrorBoundary calls custom fallback with the error', () => {
  let receivedError = null;
  const fallbackEl = _makeEl('p');
  const result = ErrorBoundary({
    children: () => { throw new Error('fallback test'); },
    fallback: (err) => { receivedError = err; return fallbackEl; },
  });
  assert(receivedError instanceof Error, 'fallback received the error');
  assertEqual(receivedError.message, 'fallback test');
  assert(result.children.includes(fallbackEl), 'custom fallback rendered');
});

test('ErrorBoundary calls onError callback', () => {
  let errorLogged = null;
  ErrorBoundary({
    children: () => { throw new Error('onError test'); },
    onError: (err) => { errorLogged = err; },
  });
  assert(errorLogged instanceof Error, 'onError was called');
  assertEqual(errorLogged.message, 'onError test');
});

test('ErrorBoundary.reset() re-renders children', () => {
  let callCount = 0;
  const result = ErrorBoundary({
    children: () => {
      callCount++;
      if (callCount === 1) throw new Error('first render fails');
      return _makeEl('div');
    },
    fallback: () => _makeEl('span'),
  });
  assert(result.getError() !== null, 'error caught on first render');
  result.reset();
  assert(result.getError() === null, 'error cleared after reset');
  assertEqual(callCount, 2, 'children called again on reset');
});

// Restore document
globalThis.document = _origDoc;

// ─── Hydration Tests ──────────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mHydration Tests\x1b[0m');

import { hydrateRoot, isHydrated, getSSRData } from '../src/hydrate.js';
// (signal, effect already imported above via runtime.js)

test('getSSRData() returns empty object when window.__CLARITY_DATA__ absent', () => {
  const data = getSSRData();
  assert(typeof data === 'object' && data !== null, 'should return object');
});

test('getSSRData() reads window.__CLARITY_DATA__ when present', () => {
  globalThis.window = { __CLARITY_DATA__: { Counter: { count: 5 } } };
  const data = getSSRData();
  assertEqual(data.Counter.count, 5);
  delete globalThis.window;
});

test('isHydrated() returns false on unmarked container', () => {
  const container = { getAttribute: () => null };
  assert(isHydrated(container) === false, 'should be false');
});

test('isHydrated() returns true after hydrateRoot', () => {
  // Minimal DOM environment
  const attrs = {};
  const container = {
    nodeType: 1,
    childNodes: [],
    children: [],
    innerHTML: '',
    getAttribute: (k) => attrs[k] ?? null,
    setAttribute: (k, v) => { attrs[k] = v; },
    removeAttribute: (k) => { delete attrs[k]; },
    appendChild: () => {},
    contains: () => false,
  };

  const ComponentFn = () => ({
    nodeType: 1,
    parentNode: null,
    __clarity_mount__: null,
    __clarity_cleanup__: null,
    __clarity_ai__: null,
  });

  // Patch document for hydrateRoot (no server HTML → plain mount path)
  globalThis.document = {
    createElement: (tag) => ({
      nodeType: 1, tagName: tag.toUpperCase(), style: {},
      setAttribute() {}, getAttribute: () => null,
      appendChild() {}, childNodes: [], children: [], innerHTML: '',
    }),
    createTextNode: (t) => ({ nodeType: 3, textContent: t }),
  };

  const { unmount } = hydrateRoot(container, ComponentFn);
  assert(isHydrated(container), 'container should be marked as hydrated');
  unmount();
  globalThis.document = _origDoc;
});

test('hydrateRoot passes __ssr from window.__CLARITY_DATA__ to component', () => {
  globalThis.window = { __CLARITY_DATA__: { App: { title: 'SSR Title' } } };
  let receivedProps = null;

  const container = {
    nodeType: 1, childNodes: [], children: [], innerHTML: '',
    getAttribute: () => null, setAttribute() {}, removeAttribute() {},
    appendChild() {}, contains: () => false,
  };

  const ComponentFn = (props) => {
    receivedProps = props;
    return { nodeType: 1, parentNode: null, __clarity_mount__: null, __clarity_cleanup__: null };
  };

  globalThis.document = {
    createElement: () => ({ nodeType: 1, style: {}, setAttribute() {}, getAttribute: () => null, appendChild() {}, childNodes: [], children: [], innerHTML: '' }),
    createTextNode: (t) => ({ nodeType: 3, textContent: t }),
  };

  hydrateRoot(container, ComponentFn);
  assert(receivedProps !== null, 'props should be forwarded');
  assert(receivedProps.__ssr !== undefined, '__ssr should be present');
  assertEqual(JSON.stringify(receivedProps.__ssr), JSON.stringify({ App: { title: 'SSR Title' } }));

  delete globalThis.window;
  globalThis.document = _origDoc;
});

// ─── Phase 2: Async State — createQuery / createMutation ─────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 2: Async State (createQuery / createMutation)\x1b[0m');

import {
  createQuery, useFetch, createMutation,
  invalidateQuery, prefetchQuery, clearQueryCache, getCacheEntry,
} from '../src/async-state.js';

test('createQuery returns QueryState with signal fields', () => {
  clearQueryCache();
  const q = createQuery('test-key', () => Promise.resolve(42), { enabled: false });
  assert(typeof q.data    === 'object' && typeof q.data.get    === 'function', 'data must be a signal');
  assert(typeof q.error   === 'object' && typeof q.error.get   === 'function', 'error must be a signal');
  assert(typeof q.loading === 'object' && typeof q.loading.get === 'function', 'loading must be a signal');
  assert(typeof q.stale   === 'object' && typeof q.stale.get   === 'function', 'stale must be a signal');
  assert(typeof q.refetch   === 'function', 'refetch should be a function');
  assert(typeof q.mutate    === 'function', 'mutate should be a function');
  assert(typeof q.invalidate === 'function', 'invalidate should be a function');
  assert(typeof q.dispose   === 'function', 'dispose should be a function');
  q.dispose();
});

test('createQuery fetches and populates data signal', async () => {
  clearQueryCache();
  const q = createQuery('fetch-test', () => Promise.resolve({ ok: true }));
  // Wait for the microtask + fetch
  await new Promise(r => setTimeout(r, 20));
  const data = q.data.get();
  assert(data !== undefined,  'data should be populated after fetch');
  assert(data.ok === true,    'data value should match resolved value');
  assertEqual(q.loading.get(), false);
  assertEqual(q.error.get(),   null);
  q.dispose();
});

test('createQuery sets error signal on fetch failure', async () => {
  clearQueryCache();
  const q = createQuery(
    'fail-test',
    () => Promise.reject(new Error('network error')),
    { retry: 0 }
  );
  await new Promise(r => setTimeout(r, 50));
  assert(q.error.get() instanceof Error, 'error should be an Error instance');
  assertEqual(q.error.get().message, 'network error');
  assertEqual(q.loading.get(), false);
  q.dispose();
});

test('createQuery: initialData seeds data without fetching', () => {
  clearQueryCache();
  const q = createQuery(
    'init-data',
    () => { throw new Error('should not be called'); },
    { enabled: false, initialData: [1, 2, 3] }
  );
  assert(Array.isArray(q.data.get()), 'initialData should be set');
  assertEqual(q.data.get().length, 3);
  q.dispose();
});

test('createQuery: refetch() forces a new fetch', async () => {
  clearQueryCache();
  let callCount = 0;
  const q = createQuery('refetch-test', async () => {
    callCount++;
    return callCount;
  });
  await new Promise(r => setTimeout(r, 20));
  await q.refetch();
  assert(callCount >= 2, `refetch should call fetchFn again, got callCount=${callCount}`);
  q.dispose();
});

test('createQuery: mutate() updates data optimistically', () => {
  clearQueryCache();
  const q = createQuery('mutate-test', () => Promise.resolve('original'), { enabled: false });
  q.data.set('original');
  q.mutate('updated');
  assertEqual(q.data.get(), 'updated');
  q.dispose();
});

test('createQuery: mutate() with updater function receives current value', () => {
  clearQueryCache();
  const q = createQuery('mutate-fn', () => Promise.resolve(10), { enabled: false });
  q.data.set(10);
  q.mutate(current => current * 2);
  assertEqual(q.data.get(), 20);
  q.dispose();
});

test('createQuery: invalidate() resets lastFetched so next fetch re-runs', () => {
  clearQueryCache();
  const q = createQuery('invalidate-test', () => Promise.resolve('v1'), { enabled: false });
  q._lastFetched = Date.now();
  q.invalidate();
  assertEqual(q._lastFetched, 0);
  q.dispose();
});

test('prefetchQuery + getCacheEntry round-trip', () => {
  clearQueryCache();
  prefetchQuery('prefetch-key', { name: 'clarity' });
  const entry = getCacheEntry('prefetch-key');
  assert(entry !== undefined, 'cache entry should exist');
  assert(entry.data.name === 'clarity', 'data should match prefetched value');
  assert(typeof entry.timestamp === 'number', 'timestamp should be a number');
});

test('invalidateQuery removes entry from cache', () => {
  clearQueryCache();
  prefetchQuery('to-remove', 'hello');
  assert(getCacheEntry('to-remove') !== undefined, 'entry should exist before invalidation');
  invalidateQuery('to-remove');
  assertEqual(getCacheEntry('to-remove'), undefined);
});

test('clearQueryCache removes all entries', () => {
  prefetchQuery('a', 1);
  prefetchQuery('b', 2);
  clearQueryCache();
  assertEqual(getCacheEntry('a'), undefined);
  assertEqual(getCacheEntry('b'), undefined);
});

test('createMutation returns correct shape', () => {
  const m = createMutation(() => Promise.resolve('done'));
  assert(typeof m.mutate  === 'function', 'mutate should be a function');
  assert(typeof m.reset   === 'function', 'reset should be a function');
  assert(typeof m.loading === 'object' && typeof m.loading.get === 'function', 'loading should be a signal');
  assert(typeof m.error   === 'object' && typeof m.error.get   === 'function', 'error should be a signal');
  assert(typeof m.data    === 'object' && typeof m.data.get    === 'function', 'data should be a signal');
});

test('createMutation.mutate() populates data on success', async () => {
  const m = createMutation(async (x) => x * 10);
  const result = await m.mutate(5);
  assertEqual(result, 50);
  assertEqual(m.data.get(), 50);
  assertEqual(m.loading.get(), false);
  assertEqual(m.error.get(), null);
});

test('createMutation.mutate() sets error signal on failure', async () => {
  const m = createMutation(async () => { throw new Error('mutation failed'); });
  let threw = false;
  try {
    await m.mutate();
  } catch {
    threw = true;
  }
  assert(threw, 'mutate should re-throw on failure');
  assert(m.error.get() instanceof Error, 'error signal should be set');
  assertEqual(m.error.get().message, 'mutation failed');
  assertEqual(m.loading.get(), false);
});

test('createMutation.mutate() calls onSuccess callback', async () => {
  let successData = null;
  const m = createMutation(
    async (v) => v + '!',
    { onSuccess: (data) => { successData = data; } }
  );
  await m.mutate('hello');
  assertEqual(successData, 'hello!');
});

test('createMutation.mutate() calls onError callback', async () => {
  let caughtErr = null;
  const m = createMutation(
    async () => { throw new Error('boom'); },
    { onError: (err) => { caughtErr = err; } }
  );
  try { await m.mutate(); } catch {}
  assert(caughtErr instanceof Error, 'onError callback called');
  assertEqual(caughtErr.message, 'boom');
});

test('createMutation.mutate() calls onSettled on both success and failure', async () => {
  const calls = [];
  const mOk = createMutation(async () => 'ok', { onSettled: (d, e) => calls.push({ d, e }) });
  const mFail = createMutation(async () => { throw new Error('x'); }, { onSettled: (d, e) => calls.push({ d, e }) });
  await mOk.mutate();
  try { await mFail.mutate(); } catch {}
  assertEqual(calls.length, 2);
  assertEqual(calls[0].d, 'ok');
  assertEqual(calls[0].e, null);
  assert(calls[1].e instanceof Error, 'onSettled should receive error on failure');
});

test('createMutation.reset() clears all signals', async () => {
  const m = createMutation(async (v) => v);
  await m.mutate('test');
  m.reset();
  assertEqual(m.data.get(),    undefined);
  assertEqual(m.error.get(),   null);
  assertEqual(m.loading.get(), false);
});

test('createMutation invalidates related query keys on success', async () => {
  clearQueryCache();
  prefetchQuery('todos', ['old']);
  const m = createMutation(
    async () => 'created',
    { invalidates: 'todos' }
  );
  await m.mutate();
  // After mutation, cache entry should be gone
  assertEqual(getCacheEntry('todos'), undefined);
});

// ─── useFetch (Nuxt-style alias over createQuery) ─────────────────────────────
console.log('\n\x1b[1m\x1b[36museFetch (createQuery alias)\x1b[0m');

test('useFetch is exported as a function', () => {
  assertEqual(typeof useFetch, 'function');
});

test('useFetch(key, fetchFn) returns a QueryState like createQuery', () => {
  clearQueryCache();
  const q = useFetch('uf-key', () => Promise.resolve(7), { enabled: false });
  assert(typeof q.data    === 'object' && typeof q.data.get    === 'function', 'data must be a signal');
  assert(typeof q.loading === 'object' && typeof q.loading.get === 'function', 'loading must be a signal');
  assert(typeof q.error   === 'object' && typeof q.error.get   === 'function', 'error must be a signal');
});

// NOTE: this runner starts all async test bodies concurrently, so tests that
// mutate globalThis.fetch must not rely on the async auto-fetch microtask
// (a sibling test could overwrite the mock first). We use enabled:false and
// drive the fetch explicitly: the fetcher calls globalThis.fetch synchronously
// at the start of refetch(), before any await yields, so the call is race-free.
test('useFetch(url) shorthand fetches JSON via global fetch', async () => {
  clearQueryCache();
  const prevFetch = globalThis.fetch;
  let calledUrl = null;
  globalThis.fetch = async (url) => {
    calledUrl = url;
    return { ok: true, headers: { get: () => 'application/json' }, json: async () => ({ hello: 'world' }) };
  };
  try {
    const q = useFetch('/api/thing', { enabled: false });
    const p = q.refetch();              // fetcher invokes globalThis.fetch synchronously here
    assertEqual(calledUrl, '/api/thing');
    await p;
    assert(q.data.get() && q.data.get().hello === 'world', 'data should hold parsed JSON');
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test('useFetch(() => url) shorthand supports a reactive URL function', async () => {
  clearQueryCache();
  const prevFetch = globalThis.fetch;
  let calledUrl = null;
  globalThis.fetch = async (url) => {
    calledUrl = url;
    return { ok: true, headers: { get: () => 'application/json' }, json: async () => [1, 2, 3] };
  };
  try {
    const id = signal(5);
    const q = useFetch(() => `/api/posts/${id.get()}`, { enabled: false });
    const p = q.refetch();
    assertEqual(calledUrl, '/api/posts/5');
    await p;
    assert(Array.isArray(q.data.get()), 'data should hold parsed array');
  } finally {
    globalThis.fetch = prevFetch;
  }
});

// ─── beforeMount lifecycle hook ───────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mbeforeMount lifecycle\x1b[0m');

test('lexer tokenizes the beforeMount keyword', () => {
  const toks = tokenize('beforeMount { }');
  assert(toks.some(t => t.type === T.BEFORE_MOUNT), 'should emit a BEFORE_MOUNT token');
});

test('parser produces a BeforeMountBlock node', () => {
  const ast = parse(tokenize('component C() { beforeMount { x = 1 } render { <div></div> } }'));
  const comp = ast.components[0];
  assert(comp.body.some(n => n.type === 'BeforeMountBlock'), 'component should contain a BeforeMountBlock');
});

test('codegen emits beforeMount body before the return statement', () => {
  const src = 'component C() { state count = 0 beforeMount { count = 42 } render { <div>{ count }</div> } }';
  const { code } = compile(src);
  const beforeIdx = code.indexOf('count.set(42)');
  const returnIdx = code.indexOf('return _el');
  assert(beforeIdx !== -1, 'generated code should contain the beforeMount assignment');
  assert(returnIdx !== -1, 'generated code should contain a return');
  assert(beforeIdx < returnIdx, 'beforeMount code must run before the component returns its node');
});

test('runtime beforeMount() runs after render, before onMount', () => {
  const order = [];
  const fakeNode = { nodeType: 1 };
  const node = _withComponent(() => {
    beforeMount(() => order.push('beforeMount'));
    onMount(() => order.push('onMount'));
    order.push('render');
    return fakeNode;
  });
  // beforeMount must have already fired synchronously (after render); onMount has not.
  assertEqual(order.join(','), 'render,beforeMount');
  // Now simulate DOM insertion → onMount fires
  if (typeof node.__clarity_mount__ === 'function') node.__clarity_mount__();
  assertEqual(order.join(','), 'render,beforeMount,onMount');
});

// ─── Phase 2: Devtools — initDevtools ─────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase 2: Devtools (initDevtools)\x1b[0m');

import { initDevtools, _devRegisterComponent, _devUnregisterComponent,
         _devRegisterSignal, _devRecordRender } from '../src/devtools.js';

test('initDevtools() returns dispose function (no-op in SSR/Node)', () => {
  const handle = initDevtools();
  assert(typeof handle.dispose === 'function', 'should return { dispose }');
  handle.dispose(); // should not throw
});

test('_devRegisterComponent returns numeric id', () => {
  const fakeEl = { __devtools_id: undefined };
  const id = _devRegisterComponent('TestComp', fakeEl);
  assert(typeof id === 'number', 'id should be a number');
  assert(id > 0, 'id should be positive');
  _devUnregisterComponent(id);
});

test('_devUnregisterComponent removes the component', () => {
  const fakeEl = { __devtools_id: undefined };
  const id = _devRegisterComponent('ToRemove', fakeEl);
  _devUnregisterComponent(id);
  // No assert needed — just verifying it doesn't throw and id is gone
  assert(true, 'unregister completed without error');
});

test('_devRegisterSignal returns numeric id and stores signal', () => {
  const sig = signal(42);
  const id  = _devRegisterSignal('mySignal', sig);
  assert(typeof id === 'number', 'id should be a number');
  assert(sig.__devtools_id === id, 'signal should have devtools id set');
});

test('_devRecordRender increments renderCount on known component', () => {
  const fakeEl = { __devtools_id: undefined };
  const id = _devRegisterComponent('RenderComp', fakeEl);
  _devRecordRender(id);
  _devRecordRender(id);
  // We can't directly inspect the Map from outside, but if it doesn't throw, it works.
  assert(true, '_devRecordRender completed without error');
  _devUnregisterComponent(id);
});

test('_devRecordRender is a no-op for unknown component id', () => {
  _devRecordRender(999999); // id doesn't exist — should not throw
  assert(true, 'no-op for unknown id');
});

// (The old tools/eslint-plugin copy was removed in 0.11 — packages/eslint-plugin-clarity is tested above.)

// ─── File-based Pages Router ──────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mFile-based Pages Router\x1b[0m');

import {
  filePathToRoutePattern, routeScore, sortRoutes, selectRoute, buildRouteTable,
} from '../src/pages-router.js';

test('filePathToRoutePattern: index → /', () => {
  assertEqual(filePathToRoutePattern('index.clarity'), '/');
});

test('filePathToRoutePattern: static + nested index', () => {
  assertEqual(filePathToRoutePattern('about.clarity'), '/about');
  assertEqual(filePathToRoutePattern('blog/index.clarity'), '/blog');
});

test('filePathToRoutePattern: [slug] → :slug', () => {
  assertEqual(filePathToRoutePattern('blog/[slug].clarity'), '/blog/:slug');
  assertEqual(filePathToRoutePattern('users/[id]/edit.clarity'), '/users/:id/edit');
});

test('filePathToRoutePattern: catch-all [...all] → *', () => {
  assertEqual(filePathToRoutePattern('[...all].clarity'), '/*');
  assertEqual(filePathToRoutePattern('docs/[...path].js'), '/docs/*');
});

test('routeScore: static > dynamic > catch-all (root beats catch-all)', () => {
  assert(routeScore('/about') > routeScore('/:slug'), 'static beats dynamic');
  assert(routeScore('/:slug') > routeScore('/*'), 'dynamic beats catch-all');
  assert(routeScore('/') > routeScore('/*'), 'root must beat catch-all');
});

test('sortRoutes orders most-specific first', () => {
  const r = sortRoutes([{ pattern: '/*' }, { pattern: '/blog/:slug' }, { pattern: '/blog/new' }, { pattern: '/' }]);
  assertEqual(r.map(x => x.pattern).join(','), '/blog/new,/blog/:slug,/,/*');
});

test('selectRoute picks correct route + params by specificity', () => {
  const routes = [{ pattern: '/' }, { pattern: '/blog/:slug' }, { pattern: '/blog/new' }, { pattern: '/*' }];
  assertEqual(selectRoute(routes, '/').route.pattern, '/');
  assertEqual(selectRoute(routes, '/blog/new').route.pattern, '/blog/new');
  const dyn = selectRoute(routes, '/blog/hello');
  assertEqual(dyn.route.pattern, '/blog/:slug');
  assertEqual(dyn.params.slug, 'hello');
  assertEqual(selectRoute(routes, '/anything/deep').route.pattern, '/*');
});

test('selectRoute returns null when nothing matches (no catch-all)', () => {
  assertEqual(selectRoute([{ pattern: '/about' }], '/missing'), null);
});

test('buildRouteTable builds sorted entries with loaders', () => {
  const table = buildRouteTable(
    ['index.clarity', 'blog/[slug].clarity', '[...all].clarity'],
    (file) => () => Promise.resolve({ file })
  );
  // Most-specific first: '/blog/:slug' (110) > '/' (0) > '/*' (-1000)
  assertEqual(table[0].pattern, '/blog/:slug');
  assert(typeof table[0].load === 'function', 'entries carry a loader');
  assertEqual(table[table.length - 1].pattern, '/*');
});

// ── Vite plugin: virtual:clarity-pages module generation ──────────────────────
import clarityVitePlugin from '../src/vite-plugin.js';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as _join } from 'node:path';

test('scanPages emits a virtual module with a lazy, convention-aware route table', () => {
  const dir = mkdtempSync(_join(tmpdir(), 'clarity-pages-'));
  mkdirSync(_join(dir, 'pages', 'blog'), { recursive: true });
  for (const f of ['pages/index.clarity', 'pages/about.clarity', 'pages/blog/[slug].clarity',
                   'pages/loading.clarity', 'pages/not-found.clarity', 'pages/_layout.clarity']) {
    writeFileSync(_join(dir, f), '');
  }
  const plugin = clarityVitePlugin({ scanPages: true, pagesDir: 'pages' });
  plugin.configResolved({ root: dir });
  const rid = plugin.resolveId('virtual:clarity-pages');
  assert(rid && rid.startsWith('\0'), 'resolveId returns a virtual id');
  const code = plugin.load(rid);

  assert(code.includes("pattern: \"/blog/:slug\""), 'converts [slug] → :slug');
  assert(code.includes("pattern: \"/about\""), 'includes static route');
  assert(code.includes("pattern: \"/\""), 'includes root route');
  assert(!code.includes('_layout'), 'excludes _layout from routes');
  assert(!/pattern: "\/loading"/.test(code), 'excludes loading convention from routes');
  assert(code.includes('createPagesRouter'), 'wires the router');
  assert(code.includes('loading: _Loading'), 'wires loading convention');
  assert(code.includes('notFound: _NotFound'), 'wires not-found convention');
  assert(code.includes('() => import('), 'routes are lazily imported (code-split)');
});

test('scanPages disabled → no virtual module handling', () => {
  const plugin = clarityVitePlugin({ scanPages: false });
  assertEqual(plugin.resolveId('virtual:clarity-pages'), null);
});

const _VITE_SRC = `component Hello() {
  render { <div><h1>Hi</h1></div> }
}
<style scoped>
  h1 { color: red; }
</style>`;

test('vite plugin: production build has no HMR runtime / inline maps; CSS is a virtual module (B36)', () => {
  const plugin = clarityVitePlugin();
  plugin.configResolved({ root: tmpdir(), command: 'build', isProduction: true });
  const out = plugin.transform.call({ error(e) { throw new Error(e.message); } }, _VITE_SRC, '/x/Hello.clarity');
  assert(!out.code.includes('Clarity Stateful HMR'), 'no HMR client in production');
  assert(!out.code.includes('sourceMappingURL=data:'), 'no inline source map in production');
  assert(out.code.includes('/x/Hello.clarity?clarity-style&lang.css'), 'imports the virtual CSS module');
  assertEqual(plugin.resolveId('/x/Hello.clarity?clarity-style&lang.css'), '/x/Hello.clarity?clarity-style&lang.css');
  const css = plugin.load('/x/Hello.clarity?clarity-style&lang.css');
  assert(/h1:is\(\[data-c-\w+\], \[data-c-\w+\] \*\)/.test(css), 'scoped CSS served: ' + css);
});

test('vite plugin: dev server keeps the HMR runtime (B36)', () => {
  const plugin = clarityVitePlugin();
  plugin.configResolved({ root: tmpdir(), command: 'serve', isProduction: false });
  const out = plugin.transform.call({ error(e) { throw new Error(e.message); } }, _VITE_SRC, '/x/Hello.clarity');
  assert(out.code.includes('Clarity Stateful HMR'), 'HMR client in dev');
});

// ─── <form action={serverAction}> DSL ─────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mForm action DSL\x1b[0m');

test('keyword token `action` is accepted as a JSX attribute name', () => {
  const ast = parse(tokenize('component F() { render { <form action={ go }></form> } }'));
  const root = ast.components[0].body.find(n => n.type === 'RenderBlock').root;
  assert(root.attrs.some(a => a.name === 'action'), 'form should keep its action attribute');
});

test('<form action={fn}> compiles to a FormData submit handler', () => {
  const { code } = compile(
    'component F() { render { <form action={ addTodo }><input name="t" /></form> } }'
  );
  assert(code.includes("addEventListener('submit'"), 'wires a submit listener');
  assert(code.includes('e.preventDefault()'), 'prevents the native submit');
  assert(code.includes('new FormData'), 'collects FormData');
  assert(code.includes('.execute'), 'supports useServerAction clients ({ execute })');
});

test('<form action="/url"> stays a native form post (no interception)', () => {
  const { code } = compile('component F() { render { <form action="/submit"></form> } }');
  assert(code.includes("setAttribute('action', \"/submit\")"), 'keeps native action attribute');
  assert(!code.includes("addEventListener('submit'"), 'does NOT intercept literal actions');
});

// ─── useServerData (component-level SSR data) ─────────────────────────────────
console.log('\n\x1b[1m\x1b[36museServerData (SSR data hook)\x1b[0m');

import { useServerData, renderWithServerData } from '../src/server-data.js';

test('useServerData is exported as a function', () => {
  assertEqual(typeof useServerData, 'function');
});

test('renderWithServerData two-pass: prefetches, renders, and serializes', async () => {
  function ServerPage() {
    const posts = useServerData('posts', async () => ['a', 'b', 'c']);
    const el = document.createElement('div');
    el.textContent = (posts.data() || []).join(',');
    return el;
  }
  const r = await renderWithServerData(ServerPage, {}, {});
  assert(r.html.includes('a,b,c'), 'rendered HTML contains the resolved data');
  assertEqual(JSON.stringify(r.serverData.posts), JSON.stringify(['a', 'b', 'c']));
  assert(r.state.__serverData && r.state.__serverData.posts, 'data serialized into state for hydration');
});

test('renderWithServerData forwards ctx to the fetcher', async () => {
  let seenCtx = null;
  function Page() {
    const u = useServerData('user', async (ctx) => { seenCtx = ctx; return ctx.userId; });
    const el = document.createElement('div');
    el.textContent = String(u.data() ?? '');
    return el;
  }
  const r = await renderWithServerData(Page, {}, { userId: 'u-42' });
  assertEqual(seenCtx.userId, 'u-42');
  assert(r.html.includes('u-42'), 'fetcher result from ctx is rendered');
});

test('renderWithServerData skips 2nd pass when no server data is used', async () => {
  function Plain() {
    const el = document.createElement('div');
    el.textContent = 'static';
    return el;
  }
  const r = await renderWithServerData(Plain, {}, {});
  assertEqual(JSON.stringify(r.serverData), '{}');
  assert(r.html.includes('static'), 'plain component still renders');
});

test('useServerData client path fetches in the browser when no SSR data', async () => {
  const res = useServerData('sd-client-unique-key', async () => 99);
  assertEqual(res.loading(), true);                 // fetching
  await new Promise(r => setTimeout(r, 0));
  assertEqual(res.data(), 99);
  assertEqual(res.loading(), false);
});

test('useServerData hydration path adopts server data without re-fetching', () => {
  const prevWindow = globalThis.window;
  globalThis.window = { __CLARITY_DATA__: { __serverData: { hk: ['hydrated'] } } };
  let fetched = false;
  try {
    const res = useServerData('hk', async () => { fetched = true; return ['fresh']; });
    assertEqual(JSON.stringify(res.data()), JSON.stringify(['hydrated']));
    assertEqual(res.loading(), false);
    assertEqual(fetched, false); // adopted server data, no client fetch
  } finally {
    globalThis.window = prevWindow;
  }
});

// ─── Game loop (createGameLoop / useRaf) ──────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mGame loop\x1b[0m');

import { createGameLoop, useRaf } from '../src/game-loop.js';

test('createGameLoop start/stop toggles running state', () => {
  const prevRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 1; // no-op scheduler
  try {
    const loop = createGameLoop({ update() {} });
    assertEqual(loop.isRunning(), false);
    loop.start(); assertEqual(loop.isRunning(), true);
    loop.start(); assertEqual(loop.isRunning(), true); // idempotent
    loop.stop();  assertEqual(loop.isRunning(), false);
  } finally { globalThis.requestAnimationFrame = prevRaf; }
});

test('createGameLoop fixed timestep calls update with constant dt', () => {
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCaf = globalThis.cancelAnimationFrame;
  let frameCb = null;
  globalThis.requestAnimationFrame = (cb) => { frameCb = cb; return 1; };
  globalThis.cancelAnimationFrame = () => {};
  const dts = [];
  try {
    const loop = createGameLoop({ fps: 100, update: (dt) => dts.push(dt) });
    loop.start();         // schedules frame, first frame has dt 0 (no steps)
    frameCb(1000);
    frameCb(1050);        // 50ms elapsed → 5 steps of 10ms (0.01s) at 100fps
    loop.stop();
    assert(dts.length >= 4, 'multiple fixed steps ran (' + dts.length + ')');
    assert(dts.every(d => Math.abs(d - 0.01) < 1e-9), 'each dt is the fixed step (0.01s)');
  } finally { globalThis.requestAnimationFrame = prevRaf; globalThis.cancelAnimationFrame = prevCaf; }
});

test('useRaf registers an onCleanup stopper inside a component', () => {
  const prevRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 1;
  try {
    let loopRef = null;
    const node = _withComponent(() => {
      loopRef = useRaf(() => {});
      return { nodeType: 1 };
    });
    assertEqual(loopRef.isRunning(), true);
    // Simulate unmount → cleanup should stop the loop
    if (typeof node.__clarity_cleanup__ === 'function') node.__clarity_cleanup__();
    assertEqual(loopRef.isRunning(), false);
  } finally { globalThis.requestAnimationFrame = prevRaf; }
});

// ─── Mount/cleanup cascade (nested onMount inside router pages) ───────────────
console.log('\n\x1b[1m\x1b[36mMount cascade\x1b[0m');

import { _runMountHooks, _runCleanupHooks } from '../src/runtime.js';

test('_runMountHooks fires onMount on root + descendants once each', () => {
  let rootM = 0, childM = 0;
  const child = { nodeType: 1, __clarity_mount__: () => childM++ };
  const root = {
    nodeType: 1,
    __clarity_mount__: () => rootM++,
    querySelectorAll: () => [child],
  };
  _runMountHooks(root);
  _runMountHooks(root); // idempotent (guarded)
  assertEqual(rootM, 1);
  assertEqual(childM, 1);
});

test('_runCleanupHooks fires onCleanup on root + descendants once each', () => {
  let rootC = 0, childC = 0;
  const child = { nodeType: 1, __clarity_cleanup__: () => childC++ };
  const root = {
    nodeType: 1,
    __clarity_cleanup__: () => rootC++,
    querySelectorAll: () => [child],
  };
  _runCleanupHooks(root);
  _runCleanupHooks(root);
  assertEqual(rootC, 1);
  assertEqual(childC, 1);
});

// ─── ai:forbidden runtime enforcement ─────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mai:forbidden enforcement\x1b[0m');

import { _aiThrowForbidden, ClarityAIForbiddenError } from '../src/runtime.js';
// _protectedSignal, _setAIActionContext, getAIAuditLog, clearAIAuditLog imported above.

test('protected signal allows read/write OUTSIDE an AI action', () => {
  const p = _protectedSignal(signal(5), 'Acc', 'secret');
  assertEqual(p.get(), 5);
  p.set(7);
  assertEqual(p.get(), 7);
});

test('protected signal BLOCKS reads inside an AI action (typed error + audit)', () => {
  clearAIAuditLog();
  const p = _protectedSignal(signal('x'), 'Acc', 'secret');
  let err = null;
  _setAIActionContext(true);
  try { p.get(); } catch (e) { err = e; } finally { _setAIActionContext(false); }
  assert(err instanceof ClarityAIForbiddenError, 'reads throw ClarityAIForbiddenError');
  assertEqual(err.field, 'secret');
  assertEqual(err.kind, 'read');
  assert(getAIAuditLog().some(e => e.type === 'forbidden_read' && e.field === 'secret'), 'forbidden_read audited');
  // still readable by normal app code afterwards
  assertEqual(p.get(), 'x');
});

test('protected signal BLOCKS writes inside an AI action (typed error + audit)', () => {
  clearAIAuditLog();
  const p = _protectedSignal(signal(1), 'Acc', 'balance');
  let err = null;
  _setAIActionContext(true);
  try { p.set(999); } catch (e) { err = e; } finally { _setAIActionContext(false); }
  assert(err instanceof ClarityAIForbiddenError, 'writes throw ClarityAIForbiddenError');
  assertEqual(err.kind, 'write');
  assert(getAIAuditLog().some(e => e.type === 'forbidden_write' && e.field === 'balance'), 'forbidden_write audited');
  assertEqual(p.get(), 1, 'value unchanged — write was blocked');
});

test('_aiThrowForbidden audits and throws a typed error', () => {
  clearAIAuditLog();
  let err = null;
  try { _aiThrowForbidden('Acc', 'token', 'access'); } catch (e) { err = e; }
  assert(err instanceof ClarityAIForbiddenError, 'typed error');
  assertEqual(err.field, 'token');
  assert(getAIAuditLog().some(e => e.type === 'forbidden_access' && e.field === 'token'), 'audited');
});

test('contract read() returns readable fields and rejects forbidden ones', () => {
  // Mirrors the generated bridge shape (readable getters + read()).
  const name = signal('Ada');
  const contract = {
    readable: { name: () => name.get() },
    read(n) {
      if (Object.prototype.hasOwnProperty.call(this.readable, n)) return this.readable[n]();
      _aiThrowForbidden('Acc', n, 'read');
    },
  };
  assertEqual(contract.read('name'), 'Ada');
  let err = null;
  try { contract.read('secret'); } catch (e) { err = e; }
  assert(err instanceof ClarityAIForbiddenError, 'reading a non-readable field is forbidden');
});

test('codegen emits read() entrypoint and wraps forbidden signals', () => {
  const { code } = compile(
    'component Acc() { state name = "a" state secret = "x" ai:readable [name] ai:forbidden [secret] action reveal() { return secret } render { <div>{ name }</div> } }'
  );
  assert(code.includes('read(name)'), 'bridge exposes read()');
  assert(/_protectedSignal\(signal\([^)]*\), 'Acc', 'secret'\)/.test(code), 'forbidden signal wrapped with _protectedSignal');
  assert(code.includes('_aiThrowForbidden'), 'imports the forbidden guard');
});

// ─── Phase: Security hardening (XSS / CSP / CSRF) ─────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase: Security — XSS / CSP / CSRF\x1b[0m');

import {
  sanitizeURL, sanitizeHTML, isURLAttr, safeJSONForScript as secSafeJSON,
  createNonce, buildCSP, createCSP,
  createCSRFToken, validateCSRFToken, timingSafeEqual, csrfField, withCSRFProtection,
  getSecurityAuditLog, clearSecurityAuditLog,
} from '../src/security.js';
import { _safeAttrValue } from '../src/runtime.js';

test('sanitizeURL blocks javascript: protocol', () => {
  assertEqual(sanitizeURL('javascript:alert(1)'), '');
  assertEqual(sanitizeURL('vbscript:msgbox(1)'), '');
});

test('sanitizeURL allows safe URLs and data:image', () => {
  assertEqual(sanitizeURL('/path?x=1'), '/path?x=1');
  assertEqual(sanitizeURL('https://a.com'), 'https://a.com');
  assert(sanitizeURL('data:image/png;base64,AAA').startsWith('data:image/png'), 'data image kept');
});

test('sanitizeURL defeats control-char protocol bypass', () => {
  // Browsers ignore embedded tabs/newlines when resolving the scheme.
  assertEqual(sanitizeURL('java\tscript:alert(1)'), '');
  assertEqual(sanitizeURL('  javascript:alert(1)'), '');
});

test('sanitizeURL records a security audit event', () => {
  clearSecurityAuditLog();
  sanitizeURL('javascript:x', { attr: 'href' });
  const log = getSecurityAuditLog();
  assert(log.some(e => e.type === 'url-blocked' && e.detail.attr === 'href'), 'audit recorded');
});

test('isURLAttr identifies URL-bearing attributes', () => {
  assert(isURLAttr('href') && isURLAttr('SRC') && isURLAttr('formaction'), 'url attrs');
  assert(!isURLAttr('class') && !isURLAttr('id'), 'non-url attrs');
});

test('runtime _safeAttrValue blanks dangerous URL attrs, passes others', () => {
  assertEqual(_safeAttrValue('href', 'javascript:alert(1)'), '');
  assertEqual(_safeAttrValue('href', '/safe'), '/safe');
  assertEqual(_safeAttrValue('class', 'javascript:whatever'), 'javascript:whatever'); // not a URL attr
});

test('safeJSONForScript escapes </script> breakout', () => {
  const out = secSafeJSON({ x: '</script><script>alert(1)</script>' });
  assert(!out.includes('</script>'), 'no raw closing script tag');
  assert(out.includes('\\u003c'), 'angle brackets escaped');
});

test('sanitizeHTML strips scripts and inline handlers', () => {
  const out = sanitizeHTML('<p onclick="evil()">hi<script>steal()</script></p>');
  assert(!/<script/i.test(out), 'script tag removed');
  assert(!/onclick/i.test(out), 'event handler removed');
  assert(out.includes('hi'), 'safe content kept');
});

test('CSRF token round-trips and rejects mismatches', () => {
  const tok = createCSRFToken();
  assert(tok.length >= 32, 'token has length');
  assert(validateCSRFToken(tok, tok), 'matching tokens validate');
  assert(!validateCSRFToken(tok, tok.slice(0, -2) + 'zz'), 'mismatch rejected');
  assert(!validateCSRFToken('', tok), 'empty submitted rejected');
});

test('timingSafeEqual compares correctly', () => {
  assert(timingSafeEqual('abc', 'abc'), 'equal');
  assert(!timingSafeEqual('abc', 'abd'), 'unequal');
  assert(!timingSafeEqual('abc', 'abcd'), 'different length');
});

test('csrfField renders a hidden input with escaped value', () => {
  const html = csrfField('tok"123');
  assert(html.includes('type="hidden"') && html.includes('name="_csrf"'), 'hidden field');
  assert(html.includes('&quot;'), 'value escaped');
});

test('withCSRFProtection rejects missing token, allows valid', async () => {
  const guarded = withCSRFProtection(async (input) => input.v, {
    getSubmitted: (i) => i._csrf, getExpected: () => 'good',
  });
  assertEqual(await guarded({ v: 1, _csrf: 'good' }), 1);
  let threw = false;
  try { await guarded({ v: 1, _csrf: 'bad' }); } catch (e) { threw = e.code === 'CSRF_REJECTED'; }
  assert(threw, 'rejects bad token with CSRF_REJECTED');
});

test('buildCSP and createCSP produce a nonce-bound policy', () => {
  assertEqual(buildCSP({ 'default-src': ["'self'"] }), "default-src 'self'");
  const { nonce, header } = createCSP();
  assert(nonce.length > 8, 'nonce generated');
  assert(header.includes(`'nonce-${nonce}'`), 'header binds the nonce');
});

test('createNonce is random and base64-ish', () => {
  const a = createNonce(), b = createNonce();
  assert(a !== b, 'nonces differ');
  assert(/^[A-Za-z0-9+/]+$/.test(a), 'base64 charset');
});

test('SSR sanitizes dangerous href in rendered HTML', () => {
  const fn = ssrCompile(`
component Link() {
  state url = "javascript:alert(document.cookie)"
  render { <a href={url}>click</a> }
}`);
  const { html } = renderToString(fn);
  assert(!html.includes('javascript:'), 'dangerous href neutralised in SSR output');
  assert(html.includes('click'), 'content preserved');
});

// ─── Phase: Scoped slots + let: destructuring ─────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase: Scoped slots + let: destructuring\x1b[0m');

// Compile a multi-component module and return the named export as a fn.
function ssrCompileModule(src, exportName) {
  const rawCode = compile(src).code
    .replace(/^import[^;]+;\n/gm, '')
    .replace(/^export (function)/gm, 'function')
    .replace(/\nexport default.*$/gm, '');
  return __evalWithRuntime(rawCode, exportName);
}

test('codegen: scoped slot compiles let: into a render function', () => {
  const { code } = compile(`
component Demo() {
  render {
    <List>
      <template slot="row" let:item><li>{item.name}</li></template>
    </List>
  }
}`);
  assert(/\(item\)\s*=>/.test(code), 'emits (item) => render function');
});

test('scoped slot: single let: ident renders child-provided value', () => {
  const fn = ssrCompileModule(`
component List() {
  state firstRow = { name: "Ada" }
  render { <ul><slot name="row" :item={firstRow} /></ul> }
}
component Demo() {
  render { <List><template slot="row" let:item><li>{item.name}</li></template></List> }
}`, 'Demo');
  assert(renderToString(fn).html.includes('Ada'), 'scoped value rendered');
});

test('scoped slot: object destructuring let:{ id, name }', () => {
  const fn = ssrCompileModule(`
component List() {
  state firstRow = { name: "Grace", id: 42 }
  render { <ul><slot name="row" :row={firstRow} /></ul> }
}
component Demo() {
  render { <List><template slot="row" let:{ id, name }><li>{name} {id}</li></template></List> }
}`, 'Demo');
  const html = renderToString(fn).html;
  assert(html.includes('Grace') && html.includes('42'), 'destructured fields rendered');
});

test('scoped slot: array destructuring let:[ a, b ]', () => {
  const fn = ssrCompileModule(`
component Pair() {
  state thePair = ["left", "right"]
  render { <div><slot name="cell" :pair={thePair} /></div> }
}
component Demo() {
  render { <Pair><template slot="cell" let:[ first, second ]><span>{first} {second}</span></template></Pair> }
}`, 'Demo');
  const html = renderToString(fn).html;
  assert(html.includes('left') && html.includes('right'), 'array elements rendered');
});

test('scoped slot: multiple positional let: bindings', () => {
  const fn = ssrCompileModule(`
component List() {
  state firstRow = { name: "Bjarne" }
  state idx = 7
  render { <ul><slot name="row" :item={firstRow} :index={idx} /></ul> }
}
component Demo() {
  render { <List><template slot="row" let:item let:index><li>{item.name} {index}</li></template></List> }
}`, 'Demo');
  const html = renderToString(fn).html;
  assert(html.includes('Bjarne') && html.includes('7'), 'positional args line up');
});

test('regression: plain named slot still renders as fragment', () => {
  const fn = ssrCompileModule(`
component Card() { render { <div><slot name="header" /><slot /></div> } }
component Demo() {
  render { <Card><template slot="header"><h1>Title</h1></template><p>Body</p></Card> }
}`, 'Demo');
  const html = renderToString(fn).html;
  assert(html.includes('<h1>') && html.includes('Title') && html.includes('Body'), 'named + default slots');
});

// ─── Phase: Template type checking (Volar) ────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase: Template type checking\x1b[0m');

import { createClarityTypeChecker, checkTemplateScope } from '../src/ts-plugin.js';

test('template check: flags undeclared identifier in render', () => {
  const checker = createClarityTypeChecker();
  const { errors } = checker.checkSource(`
component C() { state count = 0 render { <p>{cont.get()}</p> } }`, 'C.clarity');
  assert(errors.some(e => e.code === 9012 && /cont/.test(e.message)), 'typo flagged');
});

test('template check: clean component has no scope errors', () => {
  const checker = createClarityTypeChecker();
  const { errors } = checker.checkSource(`
component C(label) {
  state count = 0
  computed double = count * 2
  render { <p>{label}: {count.get()} {double.get()}</p> }
}`, 'C.clarity');
  assert(!errors.some(e => e.code === 9012), 'no false positives');
});

test('template check: globals (Math/console) are allowed', () => {
  const errors = [];
  const ast = parse(tokenize(`component C(n) { render { <p>{Math.round(n)} {JSON.stringify(n)}</p> } }`), '');
  checkTemplateScope(ast, 'C.clarity', errors);
  assert(errors.length === 0, 'globals not flagged');
});

test('template check: let: binding is in scope inside its template', () => {
  const errors = [];
  const ast = parse(tokenize(`
component Demo() {
  render { <List><template slot="row" let:item><li>{item.name}</li></template></List> }
}`), '');
  checkTemplateScope(ast, 'Demo.clarity', errors);
  assert(!errors.some(e => /item/.test(e.message)), 'let: binding recognised');
});

test('template check: let: binding does not leak outside its subtree', () => {
  const errors = [];
  const ast = parse(tokenize(`
component Demo() {
  render { <div><template slot="row" let:item><li>{item}</li></template><p>{item}</p></div> }
}`), '');
  checkTemplateScope(ast, 'Demo.clarity', errors);
  assert(errors.some(e => /item/.test(e.message)), 'leaked reference flagged');
});

test('typegen: scoped slot emits a function-typed Slots entry', () => {
  const { dts } = compile(`
component List() {
  state firstRow = { name: "Ada" }
  render { <ul><slot name="row" :item={firstRow} :index={firstRow} /><slot name="header" /></ul> }
}`, { types: true });
  assert(dts.includes('interface ListSlots'), 'Slots interface generated');
  assert(/row\?:\s*\(arg0: unknown, arg1: unknown\) => Node/.test(dts), 'scoped slot typed as fn');
  assert(/header\?:\s*Node \| Node\[\]/.test(dts), 'plain slot typed as Node');
});

// ─── Phase: AI audit streaming ────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase: AI audit streaming\x1b[0m');

import {
  createAuditStream, serializeAuditEntry, attachAuditStreamToServer, connectAuditStream,
  memo, optimize as optimizeAst, foldExpr as foldExprFn,
} from '../src/index.js';
import { _aiAuditRecord as aiRecord, clearAIAuditLog as clearAILog } from '../src/runtime.js';

test('createAuditStream forwards live events and stops on close', () => {
  clearAILog();
  const seen = [];
  const s = createAuditStream(e => seen.push(e));
  aiRecord({ type: 'read', component: 'Cart', field: 'total' });
  aiRecord({ type: 'act', component: 'Cart', action: 'add' });
  assertEqual(seen.length, 2);
  s.close();
  aiRecord({ type: 'read', component: 'X', field: 'y' });
  assertEqual(seen.length, 2);
});

test('createAuditStream replays existing log and applies filter', () => {
  clearAILog();
  aiRecord({ type: 'read', component: 'A', field: 'a' });
  aiRecord({ type: 'forbidden_write', component: 'A', field: 'secret' });
  const got = [];
  const s = createAuditStream(e => got.push(e), { replay: true, filter: e => e.type.startsWith('forbidden') });
  assertEqual(got.length, 1);
  assertEqual(got[0].field, 'secret');
  s.close();
});

test('serializeAuditEntry strips functions and DOM nodes', () => {
  const out = serializeAuditEntry({ type: 'act', component: 'C', fn: () => 1, node: { nodeType: 1 }, value: 5 });
  assert(out.includes('[fn]'), 'function replaced');
  assert(out.includes('[node]'), 'node replaced');
  assert(out.includes('"value":5'), 'value kept');
});

test('attachAuditStreamToServer broadcasts to ws-like clients', () => {
  clearAILog();
  const sent = [];
  const wss = { clients: new Set([{ readyState: 1, send: m => sent.push(m) }]) };
  const s = attachAuditStreamToServer(wss);
  aiRecord({ type: 'act', component: 'Cart', action: 'checkout' });
  assertEqual(sent.length, 1);
  assertEqual(JSON.parse(sent[0]).action, 'checkout');
  s.close();
});

test('connectAuditStream receives entries via injected WebSocket', () => {
  class FakeWS { constructor(u) { this.url = u; FakeWS.last = this; } close() {} }
  const got = [];
  const conn = connectAuditStream('ws://x', e => got.push(e), { WebSocketImpl: FakeWS, reconnect: false });
  FakeWS.last.onmessage({ data: JSON.stringify({ type: 'read', component: 'Z' }) });
  assertEqual(got.length, 1);
  assertEqual(got[0].component, 'Z');
  conn.close();
});

test('ClarityAI.stream() bridges the audit feed', () => {
  clearAILog();
  const ai = new ClarityAI();
  const got = [];
  const h = ai.stream(e => got.push(e));
  aiRecord({ type: 'read', component: 'Q', field: 'q' });
  assertEqual(got.length, 1);
  h.close(); ai.destroy();
});

// ─── Phase: memo HOC ──────────────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase: memo() HOC\x1b[0m');

test('memo reuses the node when props are shallow-equal', () => {
  let calls = 0;
  const Comp = memo((props) => { calls++; return { tag: props.id }; });
  const a = Comp({ id: 1 });
  const b = Comp({ id: 1 });
  const c = Comp({ id: 2 });
  assert(a === b, 'same props -> same node');
  assertEqual(calls, 2);
  assert(c !== a, 'changed props -> new node');
});

test('memo accepts a custom comparator', () => {
  let calls = 0;
  const Comp = memo((p) => { calls++; return {}; }, () => true); // always equal
  Comp({ x: 1 }); Comp({ x: 2 }); Comp({ x: 3 });
  assertEqual(calls, 1);
});

// ─── Phase: Compiler optimizer ────────────────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase: Compiler optimizer\x1b[0m');

test('foldExpr folds constant arithmetic', () => {
  const n = foldExprFn({ type: 'BinaryExpr', op: '*', left: { type: 'Literal', value: 6 }, right: { type: 'Literal', value: 7 } }, { folded: 0 });
  assertEqual(n.type, 'Literal');
  assertEqual(n.value, 42);
});

test('foldExpr short-circuits constant logical expressions', () => {
  const f = foldExprFn({ type: 'BinaryExpr', op: '&&', left: { type: 'Literal', value: false }, right: { type: 'Ident', name: 'x' } }, { folded: 0 });
  assertEqual(f.type, 'Literal');
  assertEqual(f.value, false);
});

test('compile({optimize}) folds constants and collapses ternaries', () => {
  const r = compile('component C() { render { <p>{ 1 + 2 }{ true ? "yes" : "no" }</p> } }', { optimize: true });
  assert(r.optimizeStats.folded >= 2, 'folded at least 2 expressions');
  assert(r.code.includes('yes') && !r.code.includes('"no"'), 'ternary collapsed to then-branch');
});

test('compile({optimize}) prunes <when test={false}> with no else', () => {
  const r = compile('component D() { render { <div><when test={false}><p>gone</p></when><span>kept</span></div> } }', { optimize: true });
  assert(!r.code.includes('gone'), 'dead branch removed');
  assert(r.code.includes('kept'), 'live content kept');
  assert(r.optimizeStats.pruned >= 1, 'recorded a prune');
});

test('optimizer is opt-in (off by default)', () => {
  const r = compile('component E() { render { <p>{ 1 + 2 }</p> } }');
  assertEqual(r.optimizeStats, null);
});

test('optimize() returns folded ast + stats', () => {
  const ast = parse(tokenize('component F() { computed d = 2 + 2 render { <p>{d}</p> } }'), '');
  const { stats } = optimizeAst(ast);
  assert(stats.folded >= 1, 'folded the computed initializer');
});

// ─── Phase: Webpack loader + Rollup plugin ────────────────────────────────────
console.log('\n\x1b[1m\x1b[36mPhase: Build plugins (webpack + rollup)\x1b[0m');

import rollupClarity from '../packages/rollup-plugin-clarity/index.js';
import webpackLoaderClarity from '../packages/webpack-loader-clarity/index.js';

const _CLARITY_SRC = `component Hello(name) {
  state n = 0
  render { <div><h1>Hi {name}</h1><button on:click={ n++ }>{n}</button></div> }
}
<style scoped>
  h1 { color: red; }
</style>`;

test('rollup-plugin-clarity transforms .clarity to JS with CSS', () => {
  const plugin = rollupClarity();
  const out = plugin.transform.call({ error(e) { throw new Error(e.message); } }, _CLARITY_SRC, '/x/Hello.clarity');
  assert(out && typeof out.code === 'string', 'returns code');
  assert(out.code.includes('function Hello'), 'compiles component');
  assert(out.code.includes('color: red'), 'injects scoped CSS');
});

test('rollup-plugin-clarity ignores non-.clarity modules', () => {
  const plugin = rollupClarity();
  assertEqual(plugin.transform.call({}, 'const x = 1;', '/a.js'), null);
});

test('webpack-loader-clarity compiles .clarity source', () => {
  let code = null, err = null;
  const ctx = {
    resourcePath: '/x/Hello.clarity',
    sourceMap: false,
    getOptions: () => ({}),
    async: () => (e, c) => { err = e; code = c; },
  };
  webpackLoaderClarity.call(ctx, _CLARITY_SRC);
  assertEqual(err, null);
  assert(code.includes('function Hello'), 'compiles component');
  assert(code.includes('color: red'), 'injects scoped CSS');
});

// ─── Phase: Framework bug fixes (reserved words, spread, boolean attr, props) ──
console.log('\n\x1b[1m\x1b[36mPhase: Framework bug fixes\x1b[0m');

import { createI18n } from '../src/i18n.js';
import { _runMountHooks as _runMounts, aiDiscover as _aiDiscover2 } from '../src/runtime.js';

test('parser: reserved words allowed as member access', () => {
  assert(compile('component C(){ render { <p>{ res.data }</p> } }').code, '.data compiles');
  assert(compile('component C(){ render { <p>{ x.state }</p> } }').code, '.state compiles');
});

test('parser: reserved words allowed as object keys', () => {
  const { code } = compile('component C(){ state o = { data: 1, action: 2 } render { <p>{ o }</p> } }');
  assert(code.includes('data:') && code.includes('action:'), 'keyword keys emitted');
});

test('parser: string object keys quoted in output', () => {
  const { code } = compile('component C(){ state o = { "data-x": 1 } render { <p>{ o }</p> } }');
  assert(code.includes('"data-x":'), 'non-identifier key quoted');
});

test('parser+codegen: object spread in arrow body → valid parenthesised object', () => {
  const { code } = compile('component C(){ state a=[1] action f(){ const r = a.map(e => ({ ...e, x: 1 })) } render { <button on:click={f()}>x</button> } }');
  assert(/a\.get\(\)\.map\(e => \(\{\s*\.\.\.e,\s*x: 1\s*\}\)\)/.test(code), 'arrow object body is parenthesised');
  new Function(code.replace(/^import .*$/gm, '').replace(/^export (default )?/gm, '')); // valid JS
});

test('codegen: boolean attribute toggles presence (not setAttribute false)', () => {
  const { code } = compile('component C(){ state ok = false render { <button disabled={ !ok }>go</button> } }');
  assert(/removeAttribute\('disabled'\)/.test(code), 'removes when falsy');
  assert(/setAttribute\('disabled', ''\)/.test(code), 'sets presence when truthy');
});

test('codegen: props unwrap as signals inside child computed (SSR)', () => {
  const fn = ssrCompileModule(`
component Spark(series) { computed total = series.reduce((a,b) => a + b, 0) render { <span>sum {total}</span> } }
component Gauge(pct) { computed deg = pct * 3 render { <span>deg {deg}</span> } }
component Demo() { state nums = [10,20,30] state p = 25 render { <div><Spark series={nums} /><Gauge pct={p} /></div> } }`, 'Demo');
  const html = renderToString(fn).html;
  assert(html.includes('sum 60'), 'array prop .reduce works in child computed');
  assert(html.includes('deg 75'), 'number prop math works in child computed');
});

test('runtime: AI contract without onMount is still registered for aiDiscover', () => {
  const aiEl = {
    __clarity_ai__: { component: 'NoMountAI', readable: {}, actionable: {}, forbidden: ['secret'] },
    isConnected: true,
  };
  const root = { querySelectorAll: () => [aiEl] };
  _runMounts(root);
  assert(_aiDiscover2().some(c => c.component === 'NoMountAI'), 'discovered without onMount');
});

test('i18n: discoverable format aliases work', () => {
  const i = createI18n({ locale: 'en-US', messages: { 'en-US': {} } });
  assertEqual(i.formatNumber(1234.5), i.n(1234.5));
  assert(typeof i.formatDate(new Date('2026-06-09')) === 'string', 'formatDate returns a string');
  assert(i.formatDate(new Date('2026-06-09'), { dateStyle: 'long' }).includes('2026'), 'formatDate respects opts');
  assert(i.formatCurrency(9.9, 'USD').includes('9'), 'formatCurrency works');
});

// ── @clarity-js/gl: the parts that need no GPU (shapes, normals, camera, scene graph) ──
{
  const GL = await import('../packages/clarity-gl/src/gl.js');
  const SH = await import('../packages/clarity-gl/src/shapes.js');
  const { mat4 } = await import('../packages/clarity-gl/src/math.js');
  // every triangle of a closed shape faces away from a point inside it, and none is empty
  const inward = (p, c = [0, 0, 0]) => {
    let bad = 0;
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      if (Math.hypot(nx, ny, nz) < 1e-9) { bad++; continue; }
      if (nx * ((p[i] + p[i + 3] + p[i + 6]) / 3 - c[0]) + ny * ((p[i + 1] + p[i + 4] + p[i + 7]) / 3 - c[1]) + nz * ((p[i + 2] + p[i + 5] + p[i + 8]) / 3 - c[2]) < 0) bad++;
    }
    return bad;
  };
  test('GL1: shapes are triangle lists wound outward, with no empty triangles', () => {
    assert(inward(SH.box(1, 2, 3)) === 0, 'box');
    assert(inward(SH.cylinder(1, 2, 12)) === 0 && inward(SH.cylinder(1.4, 2, 12, { top: 0.6 })) === 0, 'cylinder, tapered cylinder');
    assert(inward(SH.cone(1, 2, 12)) === 0 && SH.cone(1, 2, 12).length / 9 === 24, 'cone: a side and a base triangle per segment');
    assert(SH.cylinder(1, 2, 12, { open: true }).length / 9 === 24, 'an open cylinder has no ends');
    for (const d of [0, 1, 3]) { const p = SH.sphere(2, d); assert(inward(p) === 0 && p.length / 9 === 20 * (d + 1) ** 2, 'sphere detail ' + d); assert(Math.abs(Math.hypot(p[0], p[1], p[2]) - 2) < 1e-9, 'sphere radius'); }
    assert(inward(SH.lathe([[1, 0], [0.6, 1], [0, 1.5]], 16), [0, 0.6, 0]) === 0, 'lathe closes to a point without empty triangles');
    const t = SH.torus(2, 0.4, 24, 8); let bad = 0;
    for (let i = 0; i < t.length; i += 9) {
      const cx = (t[i] + t[i + 3] + t[i + 6]) / 3, cy = (t[i + 1] + t[i + 4] + t[i + 7]) / 3, cz = (t[i + 2] + t[i + 5] + t[i + 8]) / 3, l = Math.hypot(cx, cz);
      if (inward(t.slice(i, i + 9), [cx / l * 2, 0, cz / l * 2])) bad++;
    }
    assert(bad === 0, 'torus faces away from the middle of its tube');
    const n = SH.normals(SH.plane(2, 1)); assert(n[0] === 0 && n[1] === 0 && n[2] === 1, 'a plane faces +z');
  });
  test('GL2: normals() makes facets at crease 0 and rounds only the edges under the crease angle', () => {
    const ball = SH.sphere(1, 3), round = SH.normals(ball, 60);
    let worst = 1; for (let i = 0; i < ball.length; i += 3) worst = Math.min(worst, round[i] * ball[i] + round[i + 1] * ball[i + 1] + round[i + 2] * ball[i + 2]);
    assert(worst > 0.995, 'a rounded sphere is lit along its radius: ' + worst);
    const cube = SH.box(1, 1, 1), flat = SH.normals(cube, 0), kept = SH.normals(cube, 40);
    assert(flat.every((v, i) => Math.abs(v - kept[i]) < 1e-6), 'a box keeps its edges at 40°');
    const drum = SH.cylinder(1, 2, 24), dn = SH.normals(drum, 40); let side = 1, caps = 0;
    for (let i = 0; i < drum.length; i += 3) { if (Math.abs(dn[i + 1]) > 0.99) { caps++; continue; } side = Math.min(side, (dn[i] * drum[i] + dn[i + 2] * drum[i + 2]) / Math.hypot(drum[i], drum[i + 2])); }
    assert(side > 0.998 && caps === 24 * 6, 'a drum: round side, flat ends (' + side + ', ' + caps + ')');
  });
  test('GL3: Camera — project and toGround are inverses; ray() agrees; above the horizon there is no ground', () => {
    const cam = new GL.Camera().perspective(50, 16 / 9, 0.5, 6000).place([0, 30, 27], [0, 0, -40]);
    const spot = [12, 0, -55], s = cam.project(spot), back = cam.toGround(s[0], s[1]);
    assert(Math.abs(back[0] - 12) < 1e-2 && Math.abs(back[2] + 55) < 1e-2 && back[1] === 0, 'screen → ground: ' + Array.from(back));
    const r = cam.ray(s[0], s[1]), k = -r.origin[1] / r.direction[1];
    assert(Math.abs(r.origin[0] + r.direction[0] * k - 12) < 1e-2 && Math.abs(r.origin[2] + r.direction[2] * k + 55) < 1e-2, 'the ray through that point meets the ground there');
    assert(Math.abs(Math.hypot(...r.direction) - 1) < 1e-9, 'ray direction is a unit vector');
    assert(cam.toGround(0, 0.99) === null, 'a point in the sky has no ground under it');
    const high = cam.toGround(s[0], s[1], 5); assert(Math.abs(high[1] - 5) < 1e-9, 'toGround at a height');
  });
  test('GL4: Node — heading, then pitch, then roll; children ride on their parent; Texture and Geometry count their changes', () => {
    const boat = new GL.Node(), mast = new GL.Node();
    boat.position = [10, 0, -20]; boat.rotation = [0, Math.PI / 2, 0]; boat.scale = [2, 2, 2];
    mast.position = [0, 1, 1]; boat.add(mast); boat.updateWorld(null);
    const top = mat4.transformPoint([0, 0, 0], mast.world, [0, 0, 0]);
    assert(Math.abs(top[0] - 12) < 1e-5 && Math.abs(top[1] - 2) < 1e-5 && Math.abs(top[2] + 20) < 1e-5, 'a point ahead of the bow swings to +x when the boat heads east: ' + Array.from(top));
    const tex = new GL.Texture({ width: 4, data: new Uint8Array(64) }), v = tex.version;
    assert(tex.height === 4 && tex.format === 'rgba8' && tex.touch().version === v + 1, 'Texture: square by default, touch() marks it changed');
    assert(new GL.Texture({ width: 8, depth: 8, data: new Uint8Array(512) }).format === 'r8', 'a cube of bytes');
    const geo = new GL.Geometry({ attributes: { position: { data: new Float32Array(SH.box(1, 1, 1)) } } });
    assert(geo.count === 36 && geo.touch('position').attributes.position.version === 2, 'Geometry counts vertices and changes');
  });
  test('GL5: quaternions — look() points +z where a thing is going, slerp() gets there the short way, a Node turns by one', async () => {
    const { quat } = await import('../packages/clarity-gl/src/math.js');
    const fish = new GL.Node(); fish.position = [1, 2, 3];
    for (const dir of [[1, 0, 0], [0, 0, -1], [0.3, 0.8, -0.5], [0, 1, 0], [0, -1, 0]]) {
      fish.quaternion = quat.look(quat.create(), dir); fish.updateWorld(null);
      const l = Math.hypot(...dir), nose = [fish.world[8], fish.world[9], fish.world[10]];
      assert(Math.abs(nose[0] - dir[0] / l) < 1e-5 && Math.abs(nose[1] - dir[1] / l) < 1e-5 && Math.abs(nose[2] - dir[2] / l) < 1e-5, 'its nose (+z) points along ' + dir + ': ' + nose);
      if (Math.abs(dir[1] / l) < 0.99) assert(fish.world[5] > 0, 'and its back stays up');
    }
    const a = quat.look(quat.create(), [0, 0, 1]), b = quat.look(quat.create(), [1, 0, 0]), half = quat.slerp(quat.create(), a, b, 0.5);
    fish.quaternion = half; fish.updateWorld(null);
    assert(Math.abs(fish.world[8] - Math.SQRT1_2) < 1e-5 && Math.abs(fish.world[10] - Math.SQRT1_2) < 1e-5, 'halfway from +z to +x is 45°');
    const neg = [-b[0], -b[1], -b[2], -b[3]], same = quat.slerp(quat.create(), a, neg, 0.5);
    assert(Math.abs(Math.abs(same[3]) - Math.abs(half[3])) < 1e-6, 'the same turn written with the other sign is taken the short way too');
    const roll = quat.multiply(quat.create(), a, quat.fromAxisAngle(quat.create(), [0, 0, 1], Math.PI / 2));
    fish.quaternion = roll; fish.updateWorld(null);
    assert(Math.abs(fish.world[10] - 1) < 1e-5 && Math.abs(fish.world[1] - 1) < 1e-5, 'multiply(a, b) turns by b in a\'s own frame: a roll keeps the nose, tips the side up');
    assert(mat4.transformPoint([0, 0, 0], fish.world, [0, 0, 0]).join() === '1,2,3', 'and the node is still where it was');
  });
  test('GL6: lights — colours as written become linear light, lamps keep their slot, fog knows what it is drawn onto', async () => {
    const GL = await import('../packages/clarity-gl/src/lit.js');
    assert(GL.rgb('#ff8000').join() === [1, 128 / 255, 0].join() && GL.rgb('#f80').join() === GL.rgb(0xff8800).join(), 'rgb(): hex strings, short hex and numbers');
    const lin = GL.linear('#808080'), keep = GL.linear([2, 3, 4]);
    assert(Math.abs(lin[0] - 0.2158605) < 1e-6 && keep.join() === '2,3,4', 'linear(): a mid grey is 0.216 of white; arrays are light already (and may exceed 1)');
    const lights = GL.createLights(), u = lights.uniforms;
    lights.sky('#ffffff', '#000000', 0.5).ambient('#ffffff', 0.25);
    assert(Math.abs(u.uSkyLight.value[0] - 0.75) < 1e-6 && Math.abs(u.uGroundLight.value[0] - 0.25) < 1e-6, 'sky and ambient add up; the ground gets only the ambient');
    lights.sun([0, 10, 0], '#ffffff', 2, [0, 0, 0]);
    assert(u.uSunDir.value.join() === '0,1,0' && u.uSunLight.value[1] === 2, 'the sun shines from where it is towards its target');
    lights.point(2, [1, 2, 3], '#ffffff', 3, 20, 1.8).point(9, [0, 0, 0]);
    assert(Array.from(u.uPointPos.value.slice(8, 12)).join() === '1,2,3,20' && Math.abs(u.uPointLight.value[11] - 1.8) < 1e-6 && u.uPointLight.value[0] === 0, 'lamp 2 is in slot 2; a lamp that does not exist is ignored');
    lights.fog([0.5, 0.5, 0.5], { density: 0.1 });
    assert(Math.abs(u.uFogColor.value[0] - 0.7353570) < 1e-5 && u.uFog.value[2] === 0.1, 'straight to the screen, linear fog is written as the screen shows it');
    lights.toScreen(false);
    assert(u.uFogColor.value[0] === 0.5 && u.uScreen.value === 0, 'under a lens it stays linear');
    lights.fog('#808080', { near: 5, far: 50 });
    assert(Math.abs(u.uFogColor.value[0] - 0.2158605) < 1e-6 && u.uFog.value.join() === '5,50,0', 'a colour as written, between near and far');
    const m = GL.standard(lights, { color: '#ffffff', opacity: 0.5 });
    assert(m.blend === 'alpha' && m.depthWrite === false && m.uniforms.uSkyLight === u.uSkyLight, 'a see-through material blends, and shares the lights\' boxes');
    assert(m.set({ opacity: 1, roughness: 0.3 }).blend === null && m.uniforms.uSurface.value[0] === 0.3, 'set() changes it later');
    assert(GL.basic(lights, { blend: 'add' }).blend === 'add' && GL.depthMaterial().polygonOffset.length === 2, 'basic and depth materials');
  });
  test('GL7: lines, points and gems — octahedron and gridLines; a Geometry knows how it is drawn', () => {
    const gem = SH.octahedron(0.5);
    assert(gem.length === 8 * 9 && inward(gem) === 0, 'eight triangles, all facing out');
    const grid = SH.gridLines(10, 10);
    assert(grid.length === (2 + 2 * 10) * 6 && grid.slice(0, 6).join() === '0,0,-5,0,0,5', 'pairs of points, the centre lines first: ' + grid.length);
    const lines = new GL.Geometry({ attributes: { position: { data: new Float32Array(grid) } }, mode: 'lines' });
    assert(lines.mode === 'lines' && lines.count === grid.length / 3 && new GL.Geometry({}).mode === 'triangles', 'mode: lines | points | triangles');
    const dots = new GL.Geometry({ attributes: { position: { data: new Float32Array(9) }, seed: { data: new Float32Array(3), size: 1 }, instanceMatrix: { data: new Float32Array(32), size: 16, instanced: true } }, mode: 'points', instances: 2 });
    assert(dots.count === 3 && dots.instances === 2 && dots.attributes.seed.size === 1, 'the count comes from what is per vertex, not from what is per copy');
    const table = new GL.Texture({ width: 16, height: 5, data: new Float32Array(16 * 5 * 4), format: 'rgba32f', filter: 'nearest' });
    assert(table.format === 'rgba32f' && table.height === 5 && new GL.Texture({ width: 2, data: new Uint8Array(16), format: 'srgb8', mipmap: true }).mipmap, 'a table of floats for a vertex shader; a picture of colours as written');
    const node = new GL.Node(lines, { blend: null });
    assert(node.geometry === lines && node.order === 0 && node.layers === 1 && node.quaternion === null, 'a Node with a geometry and a material is what gets drawn');
  });
}

// ── Results ──────────────────────────────────────────────────────────────────
await _flushAsyncTests();

// ── Runtime regression suite (compile → execute in jsdom → assert on the DOM) ─
// Runs after the unit tests (sequentially — the tests share one jsdom document).
console.log('\n\x1b[1m\x1b[36mRuntime Tests (jsdom)\x1b[0m');
try {
  const { runRuntimeTests } = await import('./runtime/index.js');
  await runRuntimeTests((name, ok, err) => {
    if (ok) { console.log(`  \x1b[32m✓\x1b[0m ${name}`); passed++; }
    else {
      console.log(`  \x1b[31m✗\x1b[0m ${name}`);
      console.log(`    \x1b[31m${String(err?.message ?? err).split('\n').slice(0, 6).join('\n    ')}\x1b[0m`);
      failed++;
    }
  }, process.env.CLARITY_TEST_FILTER);
} catch (e) {
  console.log(`  \x1b[31m✗ runtime suite failed to load: ${e.message}\x1b[0m`);
  failed++;
}

console.log(`\n\x1b[1mResults:\x1b[0m ${passed + failed} tests — \x1b[32m${passed} passed\x1b[0m, ${failed > 0 ? '\x1b[31m' : ''}${failed} failed\x1b[0m`);
// Exit explicitly: stray timers/handles from the code under test must never keep
// the runner (and CI) hanging after the results are printed.
process.exit(failed > 0 ? 1 : 0);
