/**
 * Clarity.js for VS Code.
 *
 * Everything the editor is told about a `.clarity` file comes from `@ozsarman/clarityjs/language`,
 * called in this process: no language server is started and nothing else is installed. When the
 * folder that is open has Clarity.js itself (1.1 or later) in its node_modules, that copy is asked,
 * so the editor speaks the language of the compiler that will build the file; otherwise the copy
 * packed into this extension answers.
 *
 * In a TypeScript project (a tsconfig.json, and `typescript` installed in it) a component is read as
 * TypeScript, and what TypeScript says about its types is shown too: asked in a thread of its own,
 * with the project's TypeScript when the folder is trusted and with the editor's own when it is not.
 *
 * Clarity Agent has a view in the side bar: the conversation, in a folder the person trusts (agent-view.js).
 */

import * as vscode from 'vscode';
import { agentView, setAgentFactory } from './agent-view.js';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import * as packedLanguage from '../../../src/language.js';
import * as packedLinter from '../../../src/linter.js';
import { compile as packedCompile } from '../../../src/universal.js';
import { startTypeCheck as packedStartTypeCheck } from '../../../src/ts-check.js';

const SELECTOR = { language: 'clarity' };
const COMPLETION_KIND = { keyword: 'Keyword', snippet: 'Snippet', tag: 'Property', component: 'Class', attribute: 'Field', event: 'Event', modifier: 'EnumMember', state: 'Variable', 'async state': 'Variable', computed: 'Constant', ref: 'Reference', action: 'Function', function: 'Function', prop: 'Property', const: 'Constant', import: 'Module', store: 'Variable' };
const SYMBOL_KIND = { component: 'Class', state: 'Variable', 'async state': 'Variable', computed: 'Constant', ref: 'Variable', action: 'Function', function: 'Function', const: 'Constant', prop: 'Property' };

const tools = new Map();          // a folder → Promise<{ language, linter, compile, typecheck, from }>
const rules = new Map();          // a folder → { rules, format } (read again when a file is saved)
const typed = new Map();          // a file's folder → { typescript, tsconfig, typescriptPath } (looked up again when a tsconfig.json or package.json is saved)
let output = null, packedTypeCheck = null;

const NOT_TYPED = { typescript: null, tsconfig: null, typescriptPath: null };
const load = createRequire(typeof __filename === 'string' ? __filename : import.meta.url);

/**
 * What a file is read with: its project's TypeScript when the project is TypeScript (a tsconfig.json at
 * or above the file, and `typescript` installed there), nothing when it is JavaScript.
 * In a folder the user has not trusted the project's own copy is code from that folder and is not
 * loaded: the TypeScript that VS Code itself ships reads the file instead.
 */
function typedBy(document) {
  if (document.uri.scheme !== 'file') return NOT_TYPED;
  const folder = path.dirname(document.uri.fsPath);
  if (typed.has(folder)) return typed.get(folder);
  let found = NOT_TYPED;
  try {
    for (let dir = folder; ; dir = path.dirname(dir)) {
      const tsconfig = path.join(dir, 'tsconfig.json');
      if (fs.existsSync(tsconfig)) {
        // The folder's TypeScript, when it has a JavaScript API: `typescript` itself (5 or 6), or the 6.0 API
        // under the name its makers gave it, beside TypeScript 7 (whose package has no API). Found by its
        // version, without running anything of the folder's. With neither, the build reads the file as
        // JavaScript, and so does the editor.
        let own = null;
        const from = createRequire(tsconfig);
        for (const name of ['typescript', '@typescript/typescript6']) {
          try {
            const at = from.resolve(name);
            const major = Number(/^\d+/.exec(JSON.parse(fs.readFileSync(from.resolve(`${name}/package.json`), 'utf8')).version)?.[0]);
            if (name !== 'typescript' || major < 7) { own = at; break; }
          } catch { /* not installed */ }
        }
        const shipped = path.join(vscode.env?.appRoot ?? '', 'extensions/node_modules/typescript/lib/typescript.js');
        const typescriptPath = !own ? null : vscode.workspace.isTrusted !== false ? own : fs.existsSync(shipped) ? shipped : null;
        const loaded = typescriptPath ? load(typescriptPath) : null;
        if (typeof loaded?.createSourceFile === 'function' && typeof loaded?.createProgram === 'function') found = { typescript: loaded, tsconfig, typescriptPath };
        break;
      }
      if (path.dirname(dir) === dir) break;
    }
  } catch (e) { output?.appendLine(`TypeScript could not be loaded: ${e?.message ?? e}`); found = NOT_TYPED; }
  typed.set(folder, found);
  return found;
}
/** What the language functions are told about a file. */
const reading = (document, more = {}) => ({ ...more, typescript: typedBy(document).typescript ?? undefined });

/** The language, the linter and the compiler for a file: the project's own when it has them, else the packed ones. */
function toolsFor(document) {
  const folder = vscode.workspace.getWorkspaceFolder(document.uri)?.uri.fsPath ?? null;
  const key = folder ?? '';
  if (!tools.has(key)) tools.set(key, (async () => {
    // (the type check's thread is a file of its own beside this one: build.mjs packs both)
    const packed = { language: packedLanguage, linter: packedLinter, compile: packedCompile, typecheck: (packedTypeCheck ??= packedStartTypeCheck({ worker: path.join(__dirname, 'typecheck-worker.js') })), from: 'the extension', folder };
    // A folder the user has not trusted (Restricted Mode): its own copy is code from that folder, so it is not loaded.
    if (!folder || vscode.workspace.isTrusted === false || vscode.workspace.getConfiguration('clarity').get('useProjectVersion') === false) return packed;
    try {
      const resolve = createRequire(path.join(folder, 'package.json')).resolve;
      const [language, linter, core] = await Promise.all(['@ozsarman/clarityjs/language', '@ozsarman/clarityjs/linter', '@ozsarman/clarityjs'].map((name) => import(pathToFileURL(resolve(name)).href)));
      if (typeof language.complete !== 'function' || typeof core.compile !== 'function') return packed;
      output?.appendLine(`${folder}: using the project's own Clarity.js`);
      // The type check came with 1.4: the project's own stand-ins when it has them (they are what its compiler reads), none before.
      let typecheck = null;
      try { const own = await import(pathToFileURL(resolve('@ozsarman/clarityjs/typecheck')).href); if (typeof own.startTypeCheck === 'function') typecheck = own.startTypeCheck(); } catch { /* before 1.4 */ }
      return { language, linter, compile: core.compile, typecheck, from: 'the project', folder };
    } catch { return packed; }                       // not installed there, or older than 1.1
  })());
  return tools.get(key);
}
async function rulesFor(t) {
  const key = t.folder ?? '';
  if (!rules.has(key)) { try { rules.set(key, await t.linter.loadConfig(t.folder ?? process.cwd())); } catch { rules.set(key, null); } }
  return rules.get(key);
}

const place = (position) => ({ line: position.line + 1, column: position.character + 1 });
const range = (s) => new vscode.Range(s.line - 1, s.column - 1, (s.endLine ?? s.line) - 1, (s.endColumn ?? s.column) - 1);
const markdown = (text) => new vscode.MarkdownString(text);

export function activate(context) {
  output = vscode.window.createOutputChannel('Clarity.js');
  const diagnostics = vscode.languages.createDiagnosticCollection('clarity');
  const types = vscode.languages.createDiagnosticCollection('clarity-types');
  const timers = new Map(), typeTimers = new Map();

  async function check(document) {
    if (document.languageId !== 'clarity') return;
    if (vscode.workspace.getConfiguration('clarity').get('diagnostics.enabled') === false) { diagnostics.delete(document.uri); return; }
    const version = document.version;
    try {
      const t = await toolsFor(document), config = await rulesFor(t);
      const found = t.language.diagnose(document.getText(), reading(document, { rules: config?.rules, filename: document.uri.fsPath }));
      if (document.version !== version) return;                                          // it has been typed in since
      diagnostics.set(document.uri, found.map((i) => {
        const d = new vscode.Diagnostic(range(i), i.message, i.severity === 'error' ? vscode.DiagnosticSeverity.Error : vscode.DiagnosticSeverity.Warning);
        d.source = 'clarity'; d.code = i.rule;
        return d;
      }));
    } catch (e) { output.appendLine(`diagnose failed: ${e?.stack ?? e}`); }
    checkTypesSoon(document);
  }
  const checkSoon = (document, wait = 150) => {
    const key = document.uri.toString();
    clearTimeout(timers.get(key));
    timers.set(key, setTimeout(() => { timers.delete(key); check(document); }, wait));
  };

  // The types, a moment after the typing stops: the whole project is behind the answer, and what is
  // open and not saved is read as it is on screen.
  async function checkTypes(document) {
    if (document.languageId !== 'clarity' || document.uri.scheme !== 'file') return;
    const settings = vscode.workspace.getConfiguration('clarity');
    if (settings.get('diagnostics.enabled') === false || settings.get('typeCheck.enabled') === false) { types.delete(document.uri); return; }
    const version = document.version;
    try {
      const t = await toolsFor(document), { tsconfig, typescriptPath } = typedBy(document);
      if (!t.typecheck || !tsconfig) { types.delete(document.uri); return; }
      const sources = { [document.uri.fsPath]: document.getText() };
      for (const d of vscode.workspace.textDocuments) if (d.uri.scheme === 'file' && d.isDirty) sources[d.uri.fsPath] = d.getText();
      const result = await t.typecheck.check({ tsconfig, typescriptPath, sources, only: [document.uri.fsPath] });
      if (!result || document.version !== version) return;                               // it has been typed in since: a later answer is on its way
      types.set(document.uri, result.problems.filter((p) => p.code !== 'clarity').map((p) => {       // (what does not compile is already told above)
        const d = new vscode.Diagnostic(new vscode.Range(p.line - 1, p.col - 1, p.endLine - 1, p.endCol - 1), p.message, p.severity === 'error' ? vscode.DiagnosticSeverity.Error : p.severity === 'warning' ? vscode.DiagnosticSeverity.Warning : vscode.DiagnosticSeverity.Information);
        d.source = 'typescript'; d.code = p.code;
        return d;
      }));
    } catch (e) { output.appendLine(`type check failed: ${e?.stack ?? e}`); }
  }
  const checkTypesSoon = (document, wait = 400) => {
    const key = document.uri.toString();
    clearTimeout(typeTimers.get(key));
    typeTimers.set(key, setTimeout(() => { typeTimers.delete(key); checkTypes(document); }, wait));
  };
  const again = () => { for (const d of vscode.workspace.textDocuments) checkSoon(d, 0); };

  context.subscriptions.push(
    output, diagnostics, types,
    vscode.workspace.onDidOpenTextDocument(check),
    vscode.workspace.onDidChangeTextDocument((e) => checkSoon(e.document)),
    vscode.workspace.onDidCloseTextDocument((document) => { const key = document.uri.toString(); diagnostics.delete(document.uri); types.delete(document.uri); clearTimeout(timers.get(key)); clearTimeout(typeTimers.get(key)); }),
    vscode.workspace.onDidSaveTextDocument((saved) => {
      // the rules may be what was saved (.clarity-lint.json, package.json), or what makes the project TypeScript: read them again, look at every open file again
      if (/(\.clarity-lint\.json|\.clarityrc(\.json)?|package\.json|tsconfig[^/\\]*\.json)$/.test(saved.fileName)) { rules.clear(); typed.clear(); again(); }
      // another file was saved: what is open may read it
      else if (saved.languageId !== 'clarity' || vscode.workspace.textDocuments.length > 1) for (const d of vscode.workspace.textDocuments) if (d !== saved) checkTypesSoon(d);
    }),
    vscode.workspace.onDidChangeConfiguration((e) => { if (e.affectsConfiguration('clarity')) { tools.clear(); rules.clear(); typed.clear(); again(); } }),
    // trusted now: the project's own Clarity.js and TypeScript may be used from here on
    vscode.workspace.onDidGrantWorkspaceTrust(() => { tools.clear(); rules.clear(); typed.clear(); again(); }),

    vscode.languages.registerCompletionItemProvider(SELECTOR, {
      async provideCompletionItems(document, position) {
        const t = await toolsFor(document);
        return t.language.complete(document.getText(), place(position), reading(document)).map((item, i) => {
          const out = new vscode.CompletionItem(item.label, vscode.CompletionItemKind[COMPLETION_KIND[item.kind]] ?? vscode.CompletionItemKind.Text);
          out.detail = item.detail; out.sortText = String(i).padStart(4, '0');
          if (item.documentation) out.documentation = markdown(item.documentation);
          if (item.snippet) out.insertText = new vscode.SnippetString(item.snippet);
          else if (item.insertText !== undefined) out.insertText = item.insertText;
          if (item.from) out.range = new vscode.Range(position.line, item.from - 1, position.line, position.character);
          return out;
        });
      },
    }, '<', ':', '.', '['),

    vscode.languages.registerHoverProvider(SELECTOR, {
      async provideHover(document, position) {
        if (vscode.workspace.getConfiguration('clarity').get('hover.enabled') === false) return null;
        const t = await toolsFor(document), h = t.language.hover(document.getText(), place(position), reading(document));
        return h ? new vscode.Hover(markdown(h.contents), range({ line: h.line, column: h.column, endColumn: h.endColumn })) : null;
      },
    }),

    vscode.languages.registerDefinitionProvider(SELECTOR, {
      async provideDefinition(document, position) {
        const t = await toolsFor(document), d = t.language.definition(document.getText(), place(position), reading(document));
        if (!d) return null;
        if (d.source && /^\.\.?\//.test(d.source) && document.uri.scheme === 'file') {
          const base = path.resolve(path.dirname(document.uri.fsPath), d.source);
          const file = [base, base + '.clarity', base + '.js', base + '.ts', path.join(base, 'index.js')].find((f) => { try { return fs.statSync(f).isFile(); } catch { return false; } });
          if (file) return new vscode.Location(vscode.Uri.file(file), new vscode.Position(0, 0));
        }
        return new vscode.Location(document.uri, range(d));
      },
    }),

    vscode.languages.registerDocumentSymbolProvider(SELECTOR, {
      async provideDocumentSymbols(document) {
        const t = await toolsFor(document);
        const one = (s) => {
          const out = new vscode.DocumentSymbol(s.name, s.detail ?? '', vscode.SymbolKind[SYMBOL_KIND[s.kind]] ?? vscode.SymbolKind.Variable, range(s), range(s.children ? { line: s.line, column: s.column, endColumn: s.column } : s));
          out.children = (s.children ?? []).map(one);
          return out;
        };
        return t.language.symbols(document.getText(), reading(document)).map(one);
      },
    }),

    vscode.languages.registerDocumentFormattingEditProvider(SELECTOR, {
      async provideDocumentFormattingEdits(document, options) {
        const t = await toolsFor(document), config = await rulesFor(t), text = document.getText();
        const wanted = { ...(config?.format ?? {}) };
        if (options?.insertSpaces === false) wanted.useTabs = true;
        const out = t.language.format(text, wanted);
        if (out === text) return [];
        return [vscode.TextEdit.replace(new vscode.Range(document.positionAt(0), document.positionAt(text.length)), out)];
      },
    }),

    vscode.languages.registerCodeActionsProvider(SELECTOR, {
      async provideCodeActions(document, where) {
        const t = await toolsFor(document), config = await rulesFor(t);
        return t.language.codeActions(document.getText(), place(where.start), reading(document, { rules: config?.rules })).map((a) => {
          const action = new vscode.CodeAction(a.title, vscode.CodeActionKind.QuickFix);
          action.edit = new vscode.WorkspaceEdit();
          action.edit.replace(document.uri, range(a.edit), a.edit.text);
          action.isPreferred = a.safe;
          return action;
        });
      },
    }, { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }),

    vscode.commands.registerCommand('clarity.showCompiled', async () => {
      const document = vscode.window.activeTextEditor?.document;
      if (!document || document.languageId !== 'clarity') { vscode.window.showInformationMessage('Open a .clarity file first.'); return; }
      const t = await toolsFor(document);
      try {
        const { code } = t.compile(document.getText(), reading(document, { filename: document.uri.fsPath }));
        const shown = await vscode.workspace.openTextDocument({ language: 'javascript', content: code });
        await vscode.window.showTextDocument(shown, { viewColumn: vscode.ViewColumn.Beside, preview: true });
      } catch (e) { vscode.window.showErrorMessage(String(e?.message ?? e).split('\n')[0]); }
    }),
  );

  for (const document of vscode.workspace.textDocuments) check(document);

  // Clarity Agent in the side bar (agent-view.js)
  agentView(context);
}

export { setAgentFactory };

export async function deactivate() {
  const started = await Promise.all([...tools.values()].map((t) => t.catch(() => null)));
  tools.clear(); rules.clear(); typed.clear();
  await Promise.all([...new Set([packedTypeCheck, ...started.map((t) => t?.typecheck)])].filter(Boolean).map((c) => c.stop().catch(() => {})));
  packedTypeCheck = null;
}
