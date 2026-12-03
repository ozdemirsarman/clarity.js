// A stand-in for the `vscode` module: enough of its shape to load the Clarity.js extension outside
// VS Code and call what it registers. It records; it draws nothing.
'use strict';

class Position { constructor(line, character) { this.line = line; this.character = character; } }
class Range {
  constructor(a, b, c, d) { if (a instanceof Position) { this.start = a; this.end = b; } else { this.start = new Position(a, b); this.end = new Position(c, d); } }
}
class Uri {
  constructor(fsPath, scheme = 'file') { this.fsPath = fsPath; this.scheme = scheme; }
  static file(p) { return new Uri(p); }
  static from(o) { const u = new Uri(o.path, o.scheme); u.path = o.path; u.query = o.query ?? ''; return u; }
  static joinPath(base, ...parts) { return new Uri(require('node:path').join(base.fsPath, ...parts), base.scheme); }
  toString() { return `${this.scheme}://${this.fsPath}`; }
}
class Location { constructor(uri, range) { this.uri = uri; this.range = range instanceof Position ? new Range(range, range) : range; } }
class Diagnostic { constructor(range, message, severity) { this.range = range; this.message = message; this.severity = severity; } }
class CompletionItem { constructor(label, kind) { this.label = label; this.kind = kind; } }
class SnippetString { constructor(value) { this.value = value; } }
class MarkdownString { constructor(value) { this.value = value; } }
class Hover { constructor(contents, range) { this.contents = contents; this.range = range; } }
class DocumentSymbol { constructor(name, detail, kind, range, selectionRange) { Object.assign(this, { name, detail, kind, range, selectionRange, children: [] }); } }
class TextEdit { constructor(range, newText) { this.range = range; this.newText = newText; } static replace(range, newText) { return new TextEdit(range, newText); } }
class WorkspaceEdit { constructor() { this.edits = []; } replace(uri, range, text) { this.edits.push({ uri, range, text }); } }
class CodeAction { constructor(title, kind) { this.title = title; this.kind = kind; } }
const names = (...list) => Object.fromEntries(list.map((n, i) => [n, n]));

/** A document as the extension sees one. */
class TextDocument {
  constructor(fsPath, text, languageId = 'clarity') { this.uri = Uri.file(fsPath); this.fileName = fsPath; this.languageId = languageId; this.version = 1; this._text = text; this.isDirty = false; }
  getText() { return this._text; }
  positionAt(offset) { const before = this._text.slice(0, offset).split('\n'); return new Position(before.length - 1, before[before.length - 1].length); }
}

function create({ folder = null, settings = {}, trusted = true, appRoot = '' } = {}) {
  const state = { providers: {}, commands: {}, diagnostics: new Map(), types: new Map(), listeners: {}, documents: [], shown: [], messages: [], settings, folder, trusted, views: {}, picks: [], inputs: [], asked: [], ran: [], contents: {} };
  const listen = (name) => (fn) => { (state.listeners[name] ??= []).push(fn); return { dispose() {} }; };
  const provide = (name) => (selector, provider, ...rest) => { state.providers[name] = { selector, provider, rest }; return { dispose() {} }; };
  const vscode = {
    Position, Range, Uri, Location, Diagnostic, CompletionItem, SnippetString, MarkdownString, Hover, DocumentSymbol, TextEdit, WorkspaceEdit, CodeAction,
    DiagnosticSeverity: { Error: 0, Warning: 1, Information: 2, Hint: 3 },
    CompletionItemKind: names('Text', 'Keyword', 'Snippet', 'Property', 'Class', 'Field', 'Event', 'EnumMember', 'Variable', 'Constant', 'Reference', 'Function', 'Module'),
    SymbolKind: names('Class', 'Variable', 'Constant', 'Function', 'Property'),
    CodeActionKind: { QuickFix: 'quickfix' },
    ViewColumn: { Beside: -2 },
    languages: {
      // (the compiler's and the linter's remarks in one collection, TypeScript's in another)
      createDiagnosticCollection: (name) => { const into = name === 'clarity' ? state.diagnostics : state.types; return { set: (uri, list) => into.set(uri.toString(), list), delete: (uri) => into.delete(uri.toString()), dispose() {} }; },
      registerCompletionItemProvider: provide('completion'), registerHoverProvider: provide('hover'), registerDefinitionProvider: provide('definition'),
      registerDocumentSymbolProvider: provide('symbols'), registerDocumentFormattingEditProvider: provide('formatting'), registerCodeActionsProvider: provide('actions'),
    },
    env: { appRoot },
    workspace: {
      get textDocuments() { return state.documents; },
      get isTrusted() { return state.trusted; }, onDidGrantWorkspaceTrust: listen('trust'),
      getWorkspaceFolder: () => (state.folder ? { uri: Uri.file(state.folder) } : undefined),
      get workspaceFolders() { return state.folder ? [{ uri: Uri.file(state.folder) }] : undefined; },
      getConfiguration: (section) => ({ get: (key) => state.settings[`${section}.${key}`] }),
      onDidOpenTextDocument: listen('open'), onDidChangeTextDocument: listen('change'), onDidCloseTextDocument: listen('close'), onDidSaveTextDocument: listen('save'), onDidChangeConfiguration: listen('configuration'),
      registerTextDocumentContentProvider: (scheme, provider) => { state.contents[scheme] = provider; return { dispose() {} }; },
      openTextDocument: async (o) => { const d = new TextDocument('untitled', o.content, o.language); state.shown.push(d); return d; },
    },
    window: {
      activeTextEditor: null,
      createOutputChannel: () => ({ lines: [], appendLine(l) { this.lines.push(l); state.messages.push(l); }, dispose() {} }),
      // a view in the side bar; what the person picks or types next is taken from state.picks and state.inputs (a function is given what was asked)
      registerWebviewViewProvider: (id, provider, options) => { state.views[id] = { provider, options }; return { dispose() {} }; },
      showQuickPick: async (items, options) => { state.asked.push({ pick: items, options }); const next = state.picks.shift(); return typeof next === 'function' ? next(items) : next; },
      showInputBox: async (options) => { state.asked.push({ input: options }); const next = state.inputs.shift(); return typeof next === 'function' ? next(options) : next; },
      showTextDocument: async (d) => d, showInformationMessage: async (m) => { state.messages.push(m); }, showErrorMessage: async (m) => { state.messages.push('ERROR ' + m); },
    },
    commands: { registerCommand: (name, fn) => { state.commands[name] = fn; return { dispose() {} }; }, executeCommand: async (name, ...args) => { state.ran.push(name); state.ranWith = args; return state.commands[name]?.(...args); } },
  };
  /** What an editor does: open a document, change it, close it, save one. */
  const editor = {
    open(fsPath, text) { const d = new TextDocument(fsPath, text); state.documents.push(d); for (const f of state.listeners.open ?? []) f(d); return d; },
    change(d, text) { d._text = text; d.version++; d.isDirty = true; for (const f of state.listeners.change ?? []) f({ document: d }); },
    close(d) { state.documents.splice(state.documents.indexOf(d), 1); for (const f of state.listeners.close ?? []) f(d); },
    save(d) { d.isDirty = false; for (const f of state.listeners.save ?? []) f(d); },
    trust() { state.trusted = true; for (const f of state.listeners.trust ?? []) f(); },
  };
  return { vscode, state, editor, TextDocument };
}

module.exports = { create };
