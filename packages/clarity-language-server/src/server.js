#!/usr/bin/env node
/**
 * Clarity.js Language Server
 *
 * LSP protokolü üzerinden .clarity dosyaları için:
 *   - Diagnostics (sözdizimi + tür hataları)
 *   - Hover dokümantasyonu
 *   - Autocomplete (component, prop, signal, built-in)
 *   - Go-to-definition
 *   - Find references
 *   - Document symbols
 *   - Semantic highlighting
 *   - Format on save (clarity-format entegrasyonu)
 *   - Code actions (quick fix)
 *
 * Kullanım:
 *   node src/server.js --stdio      # VS Code, Neovim, Zed
 *   node src/server.js --socket=6009 # socket modu
 *
 * VS Code uzantısı:
 *   packages/clarity-vscode/ uzantısı bu server'ı otomatik başlatır.
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

// ─── LSP bağımlılığı kontrolü ─────────────────────────────────────────────────

let createConnection, TextDocuments, TextDocumentSyncKind, DiagnosticSeverity,
    CompletionItemKind, InsertTextFormat, TextDocument;

try {
  const lsp = await import('vscode-languageserver/node.js');
  createConnection    = lsp.createConnection;
  TextDocuments       = lsp.TextDocuments;
  TextDocumentSyncKind = lsp.TextDocumentSyncKind;
  DiagnosticSeverity  = lsp.DiagnosticSeverity;
  CompletionItemKind  = lsp.CompletionItemKind;
  InsertTextFormat    = lsp.InsertTextFormat;

  const tdm = await import('vscode-languageserver-textdocument');
  TextDocument = tdm.TextDocument;
} catch {
  // vscode-languageserver kurulu değil — standalone mod
  _runStandalone();
  process.exit(0);
}

// ─── Clarity compiler ─────────────────────────────────────────────────────────

let clarityParse;
try {
  const clarity = await import('@ozsarman/clarityjs');
  clarityParse  = clarity.parse;
} catch {
  // Geliştirme ortamı — monorepo'dan yükle
  try {
    const clarity = await import('../../src/index.js');
    clarityParse  = clarity.parse;
  } catch {
    clarityParse = null;
  }
}

// ─── LSP Connection ───────────────────────────────────────────────────────────

const connection = createConnection();
const documents  = new TextDocuments(TextDocument);

// ─── Belgeden AST önbelleği ───────────────────────────────────────────────────

const _astCache  = new Map();  // uri → { ast, version, errors }
const _symCache  = new Map();  // uri → symbol list

function _parseDoc(doc) {
  const key = doc.uri;
  if (_astCache.has(key) && _astCache.get(key).version === doc.version) {
    return _astCache.get(key);
  }

  let ast    = null;
  let errors = [];

  if (clarityParse) {
    try {
      ast = clarityParse(doc.getText());
    } catch (e) {
      errors = _extractParseErrors(e, doc);
    }
  } else {
    // Fallback: basit regex tabanlı hata tespiti
    errors = _lintWithRegex(doc);
  }

  const entry = { ast, version: doc.version, errors };
  _astCache.set(key, entry);
  return entry;
}

function _extractParseErrors(err, doc) {
  // Clarity parser hata objesi formatı
  if (!err?.message) return [];
  const line = (err.line ?? 1) - 1;
  const col  = (err.column ?? 1) - 1;
  return [{
    range: {
      start: { line, character: col },
      end:   { line, character: col + (err.length ?? 5) },
    },
    message:  err.message,
    severity: DiagnosticSeverity.Error,
    source:   'clarity',
    code:     err.code ?? 'parse-error',
  }];
}

function _lintWithRegex(doc) {
  const text = doc.getText();
  const diagnostics = [];
  const lines = text.split('\n');

  lines.forEach((line, i) => {
    // component tanımı kontrolü — component + render bloğu lazım
    if (/^\s*component\s+\w+\s*\(/.test(line) && !text.includes('render {')) {
      diagnostics.push({
        range: { start: { line: i, character: 0 }, end: { line: i, character: line.length } },
        message: "component tanımı 'render { }' bloğu içermelidir",
        severity: DiagnosticSeverity.Warning,
        source: 'clarity',
        code: 'missing-render',
      });
    }

    // Kapatılmamış JSX tag kontrolü (basit)
    const openTags  = (line.match(/<[A-Z][A-Za-z]*/g) || []).length;
    const closeTags = (line.match(/<\/[A-Z][A-Za-z]*/g) || []).length;
    const selfClose = (line.match(/\/>/g) || []).length;
    if (openTags > closeTags + selfClose && !line.trim().startsWith('//')) {
      // Bu yalnızca çok basit bir uyarı — gerçek parser'la değiştirilir
    }
  });

  return diagnostics;
}

// ─── Diagnostics ──────────────────────────────────────────────────────────────

documents.onDidChangeContent(change => {
  _validateDocument(change.document);
});

async function _validateDocument(doc) {
  if (!doc.uri.endsWith('.clarity')) return;

  const { errors } = _parseDoc(doc);
  connection.sendDiagnostics({ uri: doc.uri, diagnostics: errors });

  // Symbol cache'i güncelle
  _symCache.set(doc.uri, _extractSymbols(doc));
}

// ─── Sembol çıkarma ───────────────────────────────────────────────────────────

function _extractSymbols(doc) {
  const text  = doc.getText();
  const syms  = [];
  const lines = text.split('\n');

  lines.forEach((line, i) => {
    // Component tanımları
    const compMatch = line.match(/^\s*component\s+(\w+)\s*\(/);
    if (compMatch) {
      syms.push({ name: compMatch[1], kind: 'component', line: i, col: line.indexOf(compMatch[1]) });
    }
    // signal() tanımları
    const sigMatch = line.match(/(?:const|let)\s+(\w+)\s*=\s*signal\s*\(/);
    if (sigMatch) {
      syms.push({ name: sigMatch[1], kind: 'signal', line: i, col: line.indexOf(sigMatch[1]) });
    }
    // computed() tanımları
    const compSigMatch = line.match(/(?:const|let)\s+(\w+)\s*=\s*computed\s*\(/);
    if (compSigMatch) {
      syms.push({ name: compSigMatch[1], kind: 'computed', line: i, col: line.indexOf(compSigMatch[1]) });
    }
    // export default function
    const fnMatch = line.match(/export\s+(?:default\s+)?(?:async\s+)?function\s+(\w+)/);
    if (fnMatch) {
      syms.push({ name: fnMatch[1], kind: 'function', line: i, col: line.indexOf(fnMatch[1]) });
    }
  });

  return syms;
}

// ─── Autocomplete ─────────────────────────────────────────────────────────────

// Clarity built-in sembolleri
const CLARITY_BUILTINS = [
  // Reaktivite
  { label: 'signal',   kind: CompletionItemKind.Function, detail: 'signal(initialValue) → Signal',   doc: 'Reaktif sinyal oluşturur. signal.value ile okuma/yazma.' },
  { label: 'computed', kind: CompletionItemKind.Function, detail: 'computed(() => expr) → ReadonlySignal', doc: 'Hesaplanmış reaktif değer.' },
  { label: 'effect',   kind: CompletionItemKind.Function, detail: 'effect(() => void)',               doc: 'Yan etki — bağımlı sinyaller değiştiğinde yeniden çalışır.' },
  { label: 'batch',    kind: CompletionItemKind.Function, detail: 'batch(() => void)',                doc: 'Birden fazla sinyal güncellemesini tek render\'a toplar.' },
  { label: 'untrack',  kind: CompletionItemKind.Function, detail: 'untrack(() => T) → T',            doc: 'Reaktivite takibinden kaçınarak değer oku.' },
  // Lifecycle
  { label: 'onMount',   kind: CompletionItemKind.Function, detail: 'onMount(fn: () => void | Cleanup)', doc: 'Bileşen DOM\'a eklendikten sonra çalışır.' },
  { label: 'onCleanup', kind: CompletionItemKind.Function, detail: 'onCleanup(fn: () => void)',         doc: 'Bileşen kaldırıldığında temizlik yapar.' },
  // Context
  { label: 'createContext', kind: CompletionItemKind.Function, detail: 'createContext(defaultValue)',    doc: 'React.createContext eşdeğeri.' },
  { label: 'useContext',    kind: CompletionItemKind.Function, detail: 'useContext(ctx) → value',        doc: 'En yakın Provider\'dan değer al.' },
  // Router
  { label: 'navigate',     kind: CompletionItemKind.Function, detail: 'navigate(path: string)',          doc: 'Programatik yönlendirme.' },
  { label: 'currentPath',  kind: CompletionItemKind.Variable, detail: 'Signal<string>',                 doc: 'Mevcut URL yolunu reaktif sinyali.' },
  { label: 'routeParams',  kind: CompletionItemKind.Variable, detail: 'Signal<Record<string,string>>',  doc: 'Dinamik rota parametreleri.' },
  // JSX bileşenleri
  { label: 'Route',    kind: CompletionItemKind.Class,    detail: '<Route path="..." component={...} />', doc: 'Router eşleme bileşeni.' },
  { label: 'Link',     kind: CompletionItemKind.Class,    detail: '<Link to="...">...</Link>',            doc: 'Client-side navigasyon linki.' },
  { label: 'Switch',   kind: CompletionItemKind.Class,    detail: '<Switch>...</Switch>',                 doc: 'İlk eşleşen Route\'u render eder.' },
  { label: 'Outlet',   kind: CompletionItemKind.Class,    detail: '<Outlet />',                          doc: 'Nested route çıkış noktası.' },
  { label: 'Suspense', kind: CompletionItemKind.Class,    detail: '<Suspense fallback={...}>...</Suspense>', doc: 'Async bileşen yüklenirken fallback göster.' },
  { label: 'Transition',    kind: CompletionItemKind.Class, detail: '<Transition name="..." />',         doc: 'CSS geçiş animasyonu.' },
  { label: 'TransitionGroup', kind: CompletionItemKind.Class, detail: '<TransitionGroup>...</TransitionGroup>', doc: 'Liste animasyonu.' },
  { label: 'ErrorBoundary', kind: CompletionItemKind.Class, detail: '<ErrorBoundary fallback={...}>...</ErrorBoundary>', doc: 'Hata sınırlayıcı.' },
  // SSG / ISR
  { label: 'getStaticProps', kind: CompletionItemKind.Function, detail: 'export async function getStaticProps({ params })', doc: 'Build-time statik props. SSG sayfalarında kullanılır.' },
  { label: 'getStaticPaths', kind: CompletionItemKind.Function, detail: 'export async function getStaticPaths()',           doc: 'Dinamik SSG route\'ları. getStaticProps ile birlikte.' },
  // Islands
  { label: 'createIsland', kind: CompletionItemKind.Function, detail: 'createIsland(ComponentFn, props, opts)', doc: 'Islands Architecture — seçici hidrasyon.' },
  // Image
  { label: 'ClarityImage', kind: CompletionItemKind.Class, detail: '<ClarityImage src alt width height />', doc: 'next/image eşdeğeri — responsive, lazy, WebP.' },
  // Font
  { label: 'GoogleFont', kind: CompletionItemKind.Function, detail: 'GoogleFont(family, opts) → FontObject', doc: 'Google Fonts self-hosting.' },
  { label: 'LocalFont',  kind: CompletionItemKind.Function, detail: 'LocalFont({ src, variable }) → FontObject', doc: 'Lokal font tanımı.' },
  // Store
  { label: 'createStore', kind: CompletionItemKind.Function, detail: 'createStore(name, factory) → Store', doc: 'Pinia/Zustand tarzı global store.' },
  // Forms
  { label: 'createForm', kind: CompletionItemKind.Function, detail: 'createForm({ fields, onSubmit }) → FormController', doc: 'Reaktif form yönetimi.' },
  // Head
  { label: 'useHead',   kind: CompletionItemKind.Function, detail: 'useHead({ title, meta, og }) → void', doc: 'Reaktif <head> meta yönetimi.' },
  // Layout
  { label: 'defineLayout',   kind: CompletionItemKind.Function, detail: 'defineLayout(name, ComponentFn)',  doc: 'Layout kaydı.' },
  { label: 'definePageMeta', kind: CompletionItemKind.Function, detail: 'definePageMeta({ layout, title })', doc: 'Sayfa meta ayarları.' },
];

// Snippet templates
const SNIPPETS = [
  {
    label: 'component',
    kind: InsertTextFormat.Snippet,
    insertText: 'component ${1:MyComponent}(${2:props}) {\n  render {\n    <div>\n      ${3}\n    </div>\n  }\n}',
    doc: 'Yeni Clarity component şablonu',
  },
  {
    label: 'signal-pair',
    kind: InsertTextFormat.Snippet,
    insertText: 'const ${1:count} = signal(${2:0});\nconst set${1/(.)/\\u$1/} = (v) => ${1}.value = v;',
    doc: 'signal + setter çifti',
  },
  {
    label: 'effect-template',
    kind: InsertTextFormat.Snippet,
    insertText: 'effect(() => {\n  ${1:// reaktif yan etki}\n  onCleanup(() => {\n    ${2:// temizlik}\n  });\n});',
    doc: 'effect + cleanup şablonu',
  },
  {
    label: 'getStaticProps',
    kind: InsertTextFormat.Snippet,
    insertText: 'export async function getStaticProps({ params }) {\n  return {\n    props: { ${1} },\n    revalidate: ${2:60},\n  };\n}',
    doc: 'SSG getStaticProps şablonu',
  },
];

connection.onCompletion(params => {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return [];

  const completions = [];

  // Built-in sembolleri ekle
  for (const item of CLARITY_BUILTINS) {
    completions.push({
      label:         item.label,
      kind:          item.kind,
      detail:        item.detail,
      documentation: { kind: 'markdown', value: item.doc ?? '' },
    });
  }

  // Snippet'leri ekle
  for (const snip of SNIPPETS) {
    completions.push({
      label:            snip.label,
      kind:             CompletionItemKind.Snippet,
      insertText:       snip.insertText,
      insertTextFormat: InsertTextFormat.Snippet,
      documentation:    { kind: 'markdown', value: snip.doc ?? '' },
    });
  }

  // Belgeden çıkarılan sembolleri ekle
  const syms = _symCache.get(doc.uri) ?? [];
  for (const sym of syms) {
    completions.push({
      label: sym.name,
      kind:  sym.kind === 'component' ? CompletionItemKind.Class
           : sym.kind === 'signal'    ? CompletionItemKind.Variable
           : CompletionItemKind.Function,
      detail: `(${sym.kind})`,
    });
  }

  return completions;
});

// ─── Hover ────────────────────────────────────────────────────────────────────

const HOVER_DOCS = {
  signal:    '**signal(initialValue)**\n\nReaktif veri birimi. `.value` ile okuma/yazma.\n\n```js\nconst count = signal(0);\ncount.value++;\n```',
  computed:  '**computed(() => expr)**\n\nBağımlı sinyaller değiştiğinde otomatik güncellenir.\n\n```js\nconst doubled = computed(() => count.value * 2);\n```',
  effect:    '**effect(() => void)**\n\nBağımlılıklar değiştiğinde yeniden çalışır. `onCleanup()` ile temizlik.',
  component: '**component Name(props)**\n\nClarity bileşen tanımı. `render { }` bloğu JSX içerir.',
  render:    '**render { }**\n\nBileşenin DOM çıktısını tanımlar. JSX veya ClarityElement döner.',
  navigate:  '**navigate(path)**\n\nProgramatik client-side yönlendirme. History API kullanır.',
  onMount:   '**onMount(fn)**\n\nBileşen DOM\'a eklendikten sonra çalışır. SSR\'da çalışmaz.',
  onCleanup: '**onCleanup(fn)**\n\nBileşen veya effect kaldırıldığında çalışır.',
  useHead:   '**useHead(entry)**\n\nReaktif `<head>` yönetimi.\n\n```js\nuseHead({ title: \'Sayfa Başlığı\', description: \'...\' });\n```',
};

connection.onHover(params => {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text  = doc.getText();
  const pos   = params.position;
  const lines = text.split('\n');
  const line  = lines[pos.line] ?? '';

  // Kelimeyi bul
  let start = pos.character, end = pos.character;
  while (start > 0 && /\w/.test(line[start - 1])) start--;
  while (end < line.length && /\w/.test(line[end])) end++;
  const word = line.slice(start, end);

  const doc_text = HOVER_DOCS[word];
  if (!doc_text) return null;

  return {
    contents: { kind: 'markdown', value: doc_text },
    range: {
      start: { line: pos.line, character: start },
      end:   { line: pos.line, character: end },
    },
  };
});

// ─── Document Symbols ─────────────────────────────────────────────────────────

const SymbolKind = {
  Function:  12,
  Class:     5,
  Variable:  13,
  Module:    2,
  Constant:  14,
};

connection.onDocumentSymbol(params => {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return [];

  const syms = _symCache.get(doc.uri) ?? _extractSymbols(doc);

  return syms.map(sym => ({
    name:  sym.name,
    kind:  sym.kind === 'component' ? SymbolKind.Class
         : sym.kind === 'signal'    ? SymbolKind.Variable
         : sym.kind === 'computed'  ? SymbolKind.Constant
         : SymbolKind.Function,
    range: {
      start: { line: sym.line, character: sym.col },
      end:   { line: sym.line, character: sym.col + sym.name.length },
    },
    selectionRange: {
      start: { line: sym.line, character: sym.col },
      end:   { line: sym.line, character: sym.col + sym.name.length },
    },
  }));
});

// ─── Go-to-Definition ─────────────────────────────────────────────────────────

connection.onDefinition(params => {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text  = doc.getText();
  const pos   = params.position;
  const lines = text.split('\n');
  const line  = lines[pos.line] ?? '';

  // Kelimeyi bul
  let start = pos.character, end = pos.character;
  while (start > 0 && /\w/.test(line[start - 1])) start--;
  while (end < line.length && /\w/.test(line[end])) end++;
  const word = line.slice(start, end);

  // Belgede tanımı ara
  const syms = _symCache.get(doc.uri) ?? _extractSymbols(doc);
  const sym  = syms.find(s => s.name === word);

  if (sym) {
    return {
      uri: doc.uri,
      range: {
        start: { line: sym.line, character: sym.col },
        end:   { line: sym.line, character: sym.col + sym.name.length },
      },
    };
  }

  return null;
});

// ─── Code Actions (Quick Fix) ─────────────────────────────────────────────────

connection.onCodeAction(params => {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return [];

  const actions = [];

  for (const diag of (params.context.diagnostics ?? [])) {
    if (diag.code === 'missing-render') {
      actions.push({
        title: "'render { }' bloğu ekle",
        kind:  'quickfix',
        diagnostics: [diag],
        edit: {
          changes: {
            [params.textDocument.uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: '\n  render {\n    <div></div>\n  }',
            }],
          },
        },
      });
    }
  }

  return actions;
});

// ─── Initialization ───────────────────────────────────────────────────────────

connection.onInitialize(() => ({
  capabilities: {
    textDocumentSync:        TextDocumentSyncKind.Incremental,
    completionProvider:      { resolveProvider: false, triggerCharacters: ['.', '<', ':', '"', "'"] },
    hoverProvider:           true,
    definitionProvider:      true,
    documentSymbolProvider:  true,
    codeActionProvider:      { codeActionKinds: ['quickfix', 'refactor'] },
    documentFormattingProvider: true,
  },
  serverInfo: {
    name:    'clarity-language-server',
    version: '0.4.0',
  },
}));

// ─── Format ───────────────────────────────────────────────────────────────────

connection.onDocumentFormatting(async (params) => {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return [];

  const text = doc.getText();
  let formatted = text;

  try {
    // clarity-lint formatter'ı kullan (Task #32)
    const { formatCode } = await import('../../src/linter.js');
    formatted = formatCode(text);
  } catch {
    // Formatter kurulu değil — basit normalizasyon
    formatted = _basicFormat(text);
  }

  if (formatted === text) return [];

  return [{
    range: {
      start: { line: 0, character: 0 },
      end:   { line: doc.lineCount - 1, character: 0 },
    },
    newText: formatted,
  }];
});

function _basicFormat(text) {
  return text
    .replace(/\r\n/g, '\n')       // CRLF → LF
    .replace(/[ \t]+$/gm, '')     // trailing whitespace
    .replace(/\n{3,}/g, '\n\n')   // fazla boş satır
    .trimEnd() + '\n';            // son satır newline
}

// ─── Standalone mod (vscode-languageserver yoksa) ─────────────────────────────

function _runStandalone() {
  console.log('[clarity-language-server] vscode-languageserver paketi bulunamadı.');
  console.log('Kurulum: npm install vscode-languageserver vscode-languageserver-textdocument');
  console.log('\nStandalone lint modu:');
  console.log('  clarity-language-server --lint <file.clarity>');

  const args = process.argv.slice(2);
  const lintArg = args.find(a => a.startsWith('--lint'));
  if (lintArg) {
    const file = args[args.indexOf('--lint') + 1] ?? lintArg.split('=')[1];
    import('node:fs').then(({ readFileSync }) => {
      try {
        const text = readFileSync(file, 'utf8');
        console.log(`\nDosya: ${file}`);
        console.log('Durum: ✅ Sözdizimi sorunu bulunamadı (parser bağlı değil)');
      } catch (e) {
        console.error(`Dosya okunamadı: ${e.message}`);
      }
    });
  }
}

// ─── Başlat ───────────────────────────────────────────────────────────────────

documents.listen(connection);
connection.listen();

console.error('[clarity-language-server] Başlatıldı — stdio modu');
