/**
 * Clarity.js Language Server
 *
 * Implements the Language Server Protocol (LSP) for .clarity files.
 * VS Code connects to this process via IPC (launched by the extension client).
 *
 * Capabilities:
 *   • textDocument/publishDiagnostics  — syntax errors as red squiggles
 *   • textDocument/hover               — docs for keywords, state, components
 *   • textDocument/completion          — keywords, snippets, component names
 *   • textDocument/definition          — go-to state / computed / component
 *   • clarity/compile                  — compile current file, write .js
 *   • clarity/ast                      — return parsed AST as JSON
 *   • clarity/generateTypes            — generate .d.ts declarations
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

'use strict';

const {
  createConnection,
  TextDocuments,
  DiagnosticSeverity,
  ProposedFeatures,
  TextDocumentSyncKind,
  CompletionItemKind,
  MarkupKind,
} = require('vscode-languageserver/node');
const { TextDocument } = require('vscode-languageserver-textdocument');
const fs   = require('fs');
const path = require('path');

// ─── Connection & Documents ───────────────────────────────────────────────────
const connection = createConnection(ProposedFeatures.all);
const documents  = new TextDocuments(TextDocument);

// ─── Compiler (loaded lazily so the server starts fast) ──────────────────────
let _compile      = null;
let _generateTypes = null;
let _compilerPath = null; // overridden by initializationOptions

async function getCompiler() {
  if (_compile) return { compile: _compile, generateTypes: _generateTypes };
  try {
    // Try configured path first, then node_modules relative to workspace
    const candidates = [
      _compilerPath,
      path.resolve(__dirname, '../../../src/index.js'),
      '@ozsarman/clarityjs',
    ].filter(Boolean);

    for (const candidate of candidates) {
      try {
        const mod = await import(candidate.endsWith('.js') ? `file://${candidate}` : candidate);
        _compile       = mod.compile;
        _generateTypes = mod.generateTypes;
        connection.console.log(`[Clarity LSP] compiler loaded from: ${candidate}`);
        return { compile: _compile, generateTypes: _generateTypes };
      } catch { /* try next */ }
    }
  } catch (e) {
    connection.console.error(`[Clarity LSP] failed to load compiler: ${e.message}`);
  }
  return null;
}

// ─── Initialization ───────────────────────────────────────────────────────────
connection.onInitialize((params) => {
  const opts = params.initializationOptions ?? {};
  if (opts.compilerPath) _compilerPath = opts.compilerPath;

  return {
    capabilities: {
      textDocumentSync:  TextDocumentSyncKind.Incremental,
      hoverProvider:     opts.hoverEnabled  !== false,
      completionProvider: {
        triggerCharacters: ['.', ':', '<', '{', ' '],
        resolveProvider:   false,
      },
      definitionProvider: true,
    },
  };
});

connection.onInitialized(() => {
  connection.console.log('[Clarity LSP] initialized');
  getCompiler().catch(console.error);
});

// ─── Diagnostics ─────────────────────────────────────────────────────────────
/**
 * Compile the document and push any parse/compile errors as diagnostics.
 */
async function validateDocument(textDocument) {
  const compiler = await getCompiler();
  if (!compiler) return; // compiler not available — no diagnostics

  const text     = textDocument.getText();
  const uri      = textDocument.uri;
  const filename = uri.replace('file://', '');

  const diagnostics = [];
  try {
    compiler.compile(text, { filename });
    // No errors — clear diagnostics
  } catch (e) {
    // Parse error: try to extract line/col from message
    const lineMatch = e.message.match(/line[: ]+(\d+)/i);
    const colMatch  = e.message.match(/col(?:umn)?[: ]+(\d+)/i);

    const line = lineMatch ? parseInt(lineMatch[1], 10) - 1 : 0;
    const col  = colMatch  ? parseInt(colMatch[1], 10)  - 1 : 0;

    diagnostics.push({
      severity: DiagnosticSeverity.Error,
      range: {
        start: { line: Math.max(0, line), character: Math.max(0, col) },
        end:   { line: Math.max(0, line), character: Math.max(0, col + 20) },
      },
      message: e.message,
      source:  'clarity',
    });
  }

  connection.sendDiagnostics({ uri, diagnostics });
}

documents.onDidChangeContent(change => {
  validateDocument(change.document);
});

documents.onDidOpen(event => {
  validateDocument(event.document);
});

// ─── Hover ────────────────────────────────────────────────────────────────────

/** Built-in hover docs for Clarity keywords / built-ins */
const HOVER_DOCS = {
  component: {
    label: '`component Name(props) { … }`',
    detail: 'Declares a Clarity component — a function that returns a DOM node.',
    example: 'component Counter() {\n  state count = 0\n  render { <div>{ count }</div> }\n}',
  },
  state: {
    label: '`state name = initialValue`',
    detail: 'Declares a reactive signal. Compiles to `const name = signal(initialValue)`.',
    example: 'state count = 0\nstate user = { name: "Ada" }',
  },
  computed: {
    label: '`computed name = expression`',
    detail: 'Derived reactive value. Recomputes only when dependencies change. Compiles to `computed(() => expression)`.',
    example: 'computed doubled = count * 2',
  },
  effect: {
    label: '`effect { … }`',
    detail: 'Side effect block. Runs when any reactive dependency changes. Compiles to `effect(() => { … })`.',
    example: 'effect {\n  document.title = count.get() + " items"\n}',
  },
  render: {
    label: '`render { <jsx> }`',
    detail: 'Component render block. Returns a DOM node tree. The root element becomes the component\'s DOM output.',
    example: 'render {\n  <div class="card">{ count }</div>\n}',
  },
  onMount: {
    label: '`onMount { … }`',
    detail: 'Lifecycle hook: runs after the component\'s root node is inserted into the DOM. Equivalent to useEffect(fn, []) in React.',
    example: 'onMount {\n  fetchData()\n}',
  },
  onCleanup: {
    label: '`onCleanup { … }`',
    detail: 'Lifecycle hook: runs when the component is removed from the DOM. Use to cancel timers, subscriptions, or fetch requests.',
    example: 'onCleanup {\n  clearInterval(timer)\n}',
  },
  action: {
    label: '`action name(params) { … }`',
    detail: 'Declares an AI-callable action. The function closes over component state signals and is exposed via the AI contract. Use ai:actionable to list which actions are callable.',
    example: 'action addItem(product, qty) {\n  items.set([...items, { product, qty }])\n}',
  },
  when: {
    label: '`<when test={condition}> … </when>`',
    detail: 'Conditional rendering. When `test` is truthy, renders children; otherwise renders the `<else>` branch (if provided).',
    example: '<when test={isLoggedIn}>\n  <Dashboard />\n  <else>\n    <Login />\n  </else>\n</when>',
  },
  list: {
    label: '`<list items={signal} key="field"> … </list>`',
    detail: 'Reactive list rendering with keyed reconciliation. Always provide a `key` attribute for stable diffing.',
    example: '<list items={users} key="id">\n  <li>{ item.name }</li>\n</list>',
  },
  store: {
    label: '`store name = signal(value)`',
    detail: 'Declares a global reactive store — a module-level signal shared across all components.',
    example: 'store cart = signal([])',
  },
  Route: {
    label: '`<Route path="/pattern"> … </Route>`',
    detail: 'Renders children only when the current hash path matches the pattern. Supports named params (`:id`).',
    example: '<Route path="/users/:id">\n  <UserProfile />\n</Route>',
  },
  Link: {
    label: '`<Link to="/path">label</Link>`',
    detail: 'Navigation link. Calls `navigate()` on click and adds `clarity-link-active` class when the current path matches.',
    example: '<Link to="/about">About</Link>',
  },
  Provider: {
    label: '`<Provider ctx={MyCtx} value={val}> … </Provider>`',
    detail: 'Provides a context value to all descendant components. Use with `createContext()` and `useContext()`.',
    example: '<Provider ctx={ThemeCtx} value={theme}>\n  <App />\n</Provider>',
  },
  Outlet: {
    label: '`<Outlet />`',
    detail: 'Renders the active nested child route. Place inside a layout component to show the matched sub-route.',
    example: '<div class="layout">\n  <Sidebar />\n  <main><Outlet /></main>\n</div>',
  },
  Suspense: {
    label: '`<Suspense fallback="…"> … </Suspense>`',
    detail: 'Suspense boundary for lazy-loaded components. Shows the fallback until all `lazy()` children have loaded.',
    example: '<Suspense fallback="Loading...">\n  <LazyChart />\n</Suspense>',
  },
  lazy: {
    label: '`lazy(() => import(\'./Component.clarity\'))`',
    detail: 'Lazily loads a component. Returns a wrapper component that shows a placeholder until the import resolves.',
    example: 'import { lazy } from \'./clarity-runtime.js\'\nconst Chart = lazy(() => import(\'./Chart.clarity\'))',
  },
  signal: {
    label: '`signal(initialValue) → Signal<T>`',
    detail: 'Creates a reactive value. Read with `.get()`, write with `.set(v)`, update with `.update(fn)`, peek with `.peek()`.',
    example: 'const count = signal(0)\ncount.get()    // 0 — tracked read\ncount.set(1)   // update\ncount.update(n => n + 1) // functional update',
  },
  reactive: {
    label: '`reactive(obj) → Proxy<T>`',
    detail: 'Creates a reactive proxy around a plain object. Every property is backed by a signal. Equivalent to Vue 3\'s `reactive()`.',
    example: 'const state = reactive({ count: 0, name: "Clarity" })\nstate.count++  // triggers reactive updates',
  },
  createContext: {
    label: '`createContext(defaultValue) → Context<T>`',
    detail: 'Creates a context token. Use `<Provider ctx={ctx} value={v}>` to provide a value and `useContext(ctx)` to consume it.',
    example: 'export const ThemeCtx = createContext("light")',
  },
  useContext: {
    label: '`useContext(ctx) → T`',
    detail: 'Reads the nearest provided context value. Returns the default if no Provider wraps the component.',
    example: 'const theme = useContext(ThemeCtx)  // "light" | "dark"',
  },
  navigate: {
    label: '`navigate(path) → Promise<void>`',
    detail: 'Programmatic navigation. Runs all registered `beforeEnter` guards. Cancels if a guard returns false.',
    example: 'navigate("/dashboard")',
  },
  beforeEnter: {
    label: '`beforeEnter(pattern, fn) → guardId`',
    detail: 'Register a navigation guard. `fn(to)` can return true/undefined (allow), false (cancel), or a string (redirect).',
    example: 'beforeEnter("/admin/*", ({ path }) => isAdmin.get() || "/login")',
  },
};

connection.onHover(async (params) => {
  const doc  = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const pos  = params.position;
  const text = doc.getText();
  const lines = text.split('\n');
  const line  = lines[pos.line] ?? '';

  // Find the word under the cursor
  let start = pos.character;
  let end   = pos.character;
  while (start > 0 && /[\w:$]/.test(line[start - 1])) start--;
  while (end < line.length && /[\w:$]/.test(line[end])) end++;
  const word = line.slice(start, end);

  // Strip leading < for JSX tags
  const keyword = word.replace(/^</, '');

  const doc_ = HOVER_DOCS[keyword];
  if (!doc_) return null;

  const content = [
    `**${doc_.label}**`,
    '',
    doc_.detail,
    '',
    '```clarity',
    doc_.example,
    '```',
  ].join('\n');

  return {
    contents: { kind: MarkupKind.Markdown, value: content },
    range: {
      start: { line: pos.line, character: start },
      end:   { line: pos.line, character: end   },
    },
  };
});

// ─── Completion ───────────────────────────────────────────────────────────────

const COMPLETION_KEYWORDS = [
  // DSL keywords
  { label: 'component', kind: CompletionItemKind.Keyword, detail: 'component declaration' },
  { label: 'state',     kind: CompletionItemKind.Keyword, detail: 'reactive state variable' },
  { label: 'computed',  kind: CompletionItemKind.Keyword, detail: 'derived computed value' },
  { label: 'effect',    kind: CompletionItemKind.Keyword, detail: 'side effect block' },
  { label: 'render',    kind: CompletionItemKind.Keyword, detail: 'render block' },
  { label: 'onMount',   kind: CompletionItemKind.Keyword, detail: 'mount lifecycle' },
  { label: 'onCleanup', kind: CompletionItemKind.Keyword, detail: 'cleanup lifecycle' },
  { label: 'action',    kind: CompletionItemKind.Keyword, detail: 'AI-callable action declaration' },
  { label: 'store',     kind: CompletionItemKind.Keyword, detail: 'global store' },
  // Built-in runtime
  { label: 'signal',        kind: CompletionItemKind.Function, detail: 'signal(value) → Signal' },
  { label: 'computed',      kind: CompletionItemKind.Function, detail: 'computed(fn) → Computed' },
  { label: 'effect',        kind: CompletionItemKind.Function, detail: 'effect(fn) → dispose' },
  { label: 'batch',         kind: CompletionItemKind.Function, detail: 'batch(fn) — batch updates' },
  { label: 'reactive',      kind: CompletionItemKind.Function, detail: 'reactive(obj) → Proxy' },
  { label: 'createContext', kind: CompletionItemKind.Function, detail: 'createContext(default) → Context' },
  { label: 'useContext',    kind: CompletionItemKind.Function, detail: 'useContext(ctx) → value' },
  { label: 'lazy',          kind: CompletionItemKind.Function, detail: 'lazy(() => import(...)) → Component' },
  { label: 'mount',         kind: CompletionItemKind.Function, detail: 'mount(Component, el) → unmount' },
  // Router
  { label: 'navigate',      kind: CompletionItemKind.Function, detail: 'navigate(path) → Promise' },
  { label: 'beforeEnter',   kind: CompletionItemKind.Function, detail: 'beforeEnter(pattern, fn) → id' },
  { label: 'removeGuard',   kind: CompletionItemKind.Function, detail: 'removeGuard(id)' },
  { label: 'currentPath',   kind: CompletionItemKind.Variable, detail: 'currentPath — reactive path signal' },
  { label: 'routeParams',   kind: CompletionItemKind.Variable, detail: 'routeParams — reactive params signal' },
  // JSX tags
  { label: 'Route',     kind: CompletionItemKind.Class,    detail: '<Route path="/x"> children </Route>' },
  { label: 'Link',      kind: CompletionItemKind.Class,    detail: '<Link to="/x">label</Link>' },
  { label: 'Outlet',    kind: CompletionItemKind.Class,    detail: '<Outlet /> — nested route slot' },
  { label: 'Provider',  kind: CompletionItemKind.Class,    detail: '<Provider ctx={} value={}> children </Provider>' },
  { label: 'Suspense',  kind: CompletionItemKind.Class,    detail: '<Suspense fallback="…"> lazy children </Suspense>' },
  { label: 'when',      kind: CompletionItemKind.Class,    detail: '<when test={condition}> … </when>' },
  { label: 'list',      kind: CompletionItemKind.Class,    detail: '<list items={signal} key="field"> … </list>' },
  { label: 'slot',      kind: CompletionItemKind.Class,    detail: '<slot /> or <slot name="header" />' },
  { label: 'portal',    kind: CompletionItemKind.Class,    detail: '<portal to="body"> … </portal>' },
  { label: 'catch',     kind: CompletionItemKind.Class,    detail: '<catch fallback="…"> … </catch>' },
];

/**
 * Extract component names declared in the current document.
 * Used to offer completion for components defined in the same file.
 */
function extractComponentNames(text) {
  const names = [];
  const re = /\bcomponent\s+([A-Z][a-zA-Z0-9]*)/g;
  let m;
  while ((m = re.exec(text)) !== null) names.push(m[1]);
  return names;
}

connection.onCompletion(async (params) => {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return [];

  const text = doc.getText();
  const items = [...COMPLETION_KEYWORDS];

  // Add locally defined components
  const localComps = extractComponentNames(text);
  for (const name of localComps) {
    items.push({
      label:  name,
      kind:   CompletionItemKind.Class,
      detail: `Local component — <${name} />`,
    });
  }

  return items;
});

// ─── Go-to Definition ─────────────────────────────────────────────────────────
connection.onDefinition(async (params) => {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const pos  = params.position;
  const text = doc.getText();
  const lines = text.split('\n');
  const line  = lines[pos.line] ?? '';

  // Find word under cursor
  let start = pos.character;
  let end   = pos.character;
  while (start > 0 && /[\w$]/.test(line[start - 1])) start--;
  while (end < line.length && /[\w$]/.test(line[end])) end++;
  const word = line.slice(start, end);
  if (!word) return null;

  // Search for state/computed/component declaration of this name
  const patterns = [
    new RegExp(`\\bstate\\s+${word}\\b`),
    new RegExp(`\\bcomputed\\s+${word}\\b`),
    new RegExp(`\\bcomponent\\s+${word}\\b`),
    new RegExp(`\\bstore\\s+${word}\\b`),
  ];

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    for (const pat of patterns) {
      const match = pat.exec(l);
      if (match) {
        const col = match.index;
        return {
          uri: params.textDocument.uri,
          range: {
            start: { line: i, character: col },
            end:   { line: i, character: col + match[0].length },
          },
        };
      }
    }
  }

  return null;
});

// ─── Custom requests ──────────────────────────────────────────────────────────

connection.onRequest('clarity/compile', async ({ uri }) => {
  const compiler = await getCompiler();
  if (!compiler) return { success: false, error: 'compiler not available' };

  const doc = documents.get(uri);
  if (!doc) return { success: false, error: 'document not found' };

  const filePath = uri.replace('file://', '');
  try {
    const { code } = compiler.compile(doc.getText(), { filename: filePath });
    const outPath  = filePath.replace(/\.clarity$/, '.js');
    fs.writeFileSync(outPath, code, 'utf8');
    return { success: true, bytes: code.length };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

connection.onRequest('clarity/ast', async ({ uri }) => {
  const compiler = await getCompiler();
  if (!compiler) return { ast: null };

  const doc = documents.get(uri);
  if (!doc) return { ast: null };

  const filePath = uri.replace('file://', '');
  try {
    const { ast } = compiler.compile(doc.getText(), { filename: filePath });
    return { ast };
  } catch (e) {
    return { ast: null, error: e.message };
  }
});

connection.onRequest('clarity/generateTypes', async ({ uri }) => {
  const compiler = await getCompiler();
  if (!compiler?.generateTypes) return { success: false, error: 'typegen not available' };

  const doc = documents.get(uri);
  if (!doc) return { success: false, error: 'document not found' };

  const filePath = uri.replace('file://', '');
  try {
    const { dts } = compiler.compile(doc.getText(), { filename: filePath, types: true });
    const outPath = filePath.replace(/\.clarity$/, '.d.ts');
    fs.writeFileSync(outPath, dts, 'utf8');
    return { success: true, bytes: dts?.length ?? 0 };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────
documents.listen(connection);
connection.listen();
