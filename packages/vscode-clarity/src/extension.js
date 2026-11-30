/**
 * Clarity.js for VS Code.
 *
 * Everything the editor is told about a `.clarity` file comes from `@ozsarman/clarityjs/language`,
 * called in this process: no language server is started and nothing else is installed. When the
 * folder that is open has Clarity.js itself (1.1 or later) in its node_modules, that copy is asked,
 * so the editor speaks the language of the compiler that will build the file; otherwise the copy
 * packed into this extension answers.
 */

import * as vscode from 'vscode';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import * as packedLanguage from '../../../src/language.js';
import * as packedLinter from '../../../src/linter.js';
import { compile as packedCompile } from '../../../src/universal.js';

const SELECTOR = { language: 'clarity' };
const COMPLETION_KIND = { keyword: 'Keyword', snippet: 'Snippet', tag: 'Property', component: 'Class', attribute: 'Field', event: 'Event', modifier: 'EnumMember', state: 'Variable', 'async state': 'Variable', computed: 'Constant', ref: 'Reference', action: 'Function', function: 'Function', prop: 'Property', const: 'Constant', import: 'Module', store: 'Variable' };
const SYMBOL_KIND = { component: 'Class', state: 'Variable', 'async state': 'Variable', computed: 'Constant', ref: 'Variable', action: 'Function', function: 'Function', const: 'Constant', prop: 'Property' };

const tools = new Map();          // a folder → Promise<{ language, linter, compile, from }>
const rules = new Map();          // a folder → { rules, format } (read again when a file is saved)
let output = null;

/** The language, the linter and the compiler for a file: the project's own when it has them, else the packed ones. */
function toolsFor(document) {
  const folder = vscode.workspace.getWorkspaceFolder(document.uri)?.uri.fsPath ?? null;
  const key = folder ?? '';
  if (!tools.has(key)) tools.set(key, (async () => {
    const packed = { language: packedLanguage, linter: packedLinter, compile: packedCompile, from: 'the extension', folder };
    // A folder the user has not trusted (Restricted Mode): its own copy is code from that folder, so it is not loaded.
    if (!folder || vscode.workspace.isTrusted === false || vscode.workspace.getConfiguration('clarity').get('useProjectVersion') === false) return packed;
    try {
      const resolve = createRequire(path.join(folder, 'package.json')).resolve;
      const [language, linter, core] = await Promise.all(['@ozsarman/clarityjs/language', '@ozsarman/clarityjs/linter', '@ozsarman/clarityjs'].map((name) => import(pathToFileURL(resolve(name)).href)));
      if (typeof language.complete !== 'function' || typeof core.compile !== 'function') return packed;
      output?.appendLine(`${folder}: using the project's own Clarity.js`);
      return { language, linter, compile: core.compile, from: 'the project', folder };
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
  const timers = new Map();

  async function check(document) {
    if (document.languageId !== 'clarity') return;
    if (vscode.workspace.getConfiguration('clarity').get('diagnostics.enabled') === false) { diagnostics.delete(document.uri); return; }
    const version = document.version;
    try {
      const t = await toolsFor(document), config = await rulesFor(t);
      const found = t.language.diagnose(document.getText(), { rules: config?.rules, filename: document.uri.fsPath });
      if (document.version !== version) return;                                          // it has been typed in since
      diagnostics.set(document.uri, found.map((i) => {
        const d = new vscode.Diagnostic(range(i), i.message, i.severity === 'error' ? vscode.DiagnosticSeverity.Error : vscode.DiagnosticSeverity.Warning);
        d.source = 'clarity'; d.code = i.rule;
        return d;
      }));
    } catch (e) { output.appendLine(`diagnose failed: ${e?.stack ?? e}`); }
  }
  const checkSoon = (document, wait = 150) => {
    const key = document.uri.toString();
    clearTimeout(timers.get(key));
    timers.set(key, setTimeout(() => { timers.delete(key); check(document); }, wait));
  };

  context.subscriptions.push(
    output, diagnostics,
    vscode.workspace.onDidOpenTextDocument(check),
    vscode.workspace.onDidChangeTextDocument((e) => checkSoon(e.document)),
    vscode.workspace.onDidCloseTextDocument((document) => { diagnostics.delete(document.uri); clearTimeout(timers.get(document.uri.toString())); }),
    vscode.workspace.onDidSaveTextDocument((saved) => {
      // the rules may be what was saved (.clarity-lint.json, package.json): read them again, look at every open file again
      if (/(\.clarity-lint\.json|\.clarityrc(\.json)?|package\.json)$/.test(saved.fileName)) { rules.clear(); for (const d of vscode.workspace.textDocuments) checkSoon(d, 0); }
    }),
    vscode.workspace.onDidChangeConfiguration((e) => { if (e.affectsConfiguration('clarity')) { tools.clear(); rules.clear(); for (const d of vscode.workspace.textDocuments) checkSoon(d, 0); } }),
    // trusted now: the project's own Clarity.js may be used from here on
    vscode.workspace.onDidGrantWorkspaceTrust(() => { tools.clear(); rules.clear(); for (const d of vscode.workspace.textDocuments) checkSoon(d, 0); }),

    vscode.languages.registerCompletionItemProvider(SELECTOR, {
      async provideCompletionItems(document, position) {
        const t = await toolsFor(document);
        return t.language.complete(document.getText(), place(position)).map((item, i) => {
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
        const t = await toolsFor(document), h = t.language.hover(document.getText(), place(position));
        return h ? new vscode.Hover(markdown(h.contents), range({ line: h.line, column: h.column, endColumn: h.endColumn })) : null;
      },
    }),

    vscode.languages.registerDefinitionProvider(SELECTOR, {
      async provideDefinition(document, position) {
        const t = await toolsFor(document), d = t.language.definition(document.getText(), place(position));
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
        return t.language.symbols(document.getText()).map(one);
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
        return t.language.codeActions(document.getText(), place(where.start), { rules: config?.rules }).map((a) => {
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
        const { code } = t.compile(document.getText(), { filename: document.uri.fsPath });
        const shown = await vscode.workspace.openTextDocument({ language: 'javascript', content: code });
        await vscode.window.showTextDocument(shown, { viewColumn: vscode.ViewColumn.Beside, preview: true });
      } catch (e) { vscode.window.showErrorMessage(String(e?.message ?? e).split('\n')[0]); }
    }),
  );

  for (const document of vscode.workspace.textDocuments) check(document);
}

export function deactivate() { tools.clear(); rules.clear(); }
