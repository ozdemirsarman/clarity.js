#!/usr/bin/env node
/**
 * Clarity.js language server: `.clarity` files in any editor that speaks the Language Server
 * Protocol (Neovim, Zed, Helix, Sublime, Emacs, …; VS Code has its own extension, vscode-clarity,
 * which needs no server).
 *
 *   clarity-language-server --stdio
 *
 * It gives: errors and warnings as you type (the compiler's and the linter's, with the rule's
 * name as the code), completion, hover, go to definition, the outline, formatting and quick fixes.
 *
 * Everything it knows about the language comes from `@ozsarman/clarityjs/language`: the one of
 * the project that is open when the project has Clarity.js installed (so it speaks the language
 * of the compiler that will build the file), the one this server was installed with otherwise.
 * The protocol itself (JSON-RPC over stdin and stdout) is written out here, so the server has
 * no dependency of its own but Clarity.js.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VERSION = JSON.parse(fs.readFileSync(path.join(HERE, '../package.json'), 'utf8')).version;

if (process.argv.includes('--version') || process.argv.includes('-v')) { console.log(VERSION); process.exit(0); }
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`clarity-language-server ${VERSION}\n\nUsage: clarity-language-server --stdio\n\nSpeaks the Language Server Protocol on stdin and stdout, for .clarity files.\nSet your editor to start it for the file type "clarity" (see the README for Neovim, Zed and Helix).`);
  process.exit(0);
}

// ─── the wire: Content-Length framed JSON-RPC ─────────────────────────────────

const send = (message) => {
  const body = Buffer.from(JSON.stringify({ jsonrpc: '2.0', ...message }), 'utf8');
  process.stdout.write(Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, 'ascii'), body]));
};
const notify = (method, params) => send({ method, params });
const log = (text) => notify('window/logMessage', { type: 3, message: `[clarity] ${text}` });

let pending = Buffer.alloc(0), queue = Promise.resolve();
process.stdin.on('data', (chunk) => {
  pending = Buffer.concat([pending, chunk]);
  for (;;) {
    const head = pending.indexOf('\r\n\r\n');
    if (head < 0) return;
    const length = /content-length: *(\d+)/i.exec(pending.subarray(0, head).toString('ascii'));
    if (!length) { pending = pending.subarray(head + 4); continue; }
    const end = head + 4 + Number(length[1]);
    if (pending.length < end) return;
    const body = pending.subarray(head + 4, end).toString('utf8');
    pending = pending.subarray(end);
    let message; try { message = JSON.parse(body); } catch { continue; }
    queue = queue.then(() => receive(message)).catch((e) => log(`failed: ${e?.stack ?? e}`));     // one at a time, in the order they came
  }
});
process.stdin.on('end', () => process.exit(shutDown ? 0 : 1));

// ─── what it knows ────────────────────────────────────────────────────────────

/** @type {typeof import('@ozsarman/clarityjs/language')} */
let language = null;
let linter = null, languageFrom = '', root = null, config = null, shutDown = false;
const documents = new Map();                      // uri → { text, version }
const timers = new Map();

/** The language module of the open project when it has one (1.1 or later), else the one beside this server. */
async function loadLanguage() {
  const tries = [];
  if (root) tries.push(() => { const r = createRequire(path.join(root, 'package.json')); return [r.resolve('@ozsarman/clarityjs/language'), r.resolve('@ozsarman/clarityjs/linter'), 'the project']; });
  tries.push(() => { const r = createRequire(import.meta.url); return [r.resolve('@ozsarman/clarityjs/language'), r.resolve('@ozsarman/clarityjs/linter'), 'the language server']; });
  for (const attempt of tries) {
    try {
      const [lang, lint, from] = attempt();
      language = await import(pathToFileURL(lang).href); linter = await import(pathToFileURL(lint).href); languageFrom = from;
      return;
    } catch { /* the next one */ }
  }
  throw new Error('@ozsarman/clarityjs (1.1 or later) was not found: install it in the project (npm i @ozsarman/clarityjs) or beside the language server.');
}
async function loadRules() {
  try { config = await linter.loadConfig(root ?? process.cwd()); } catch { config = null; }
}

const toPath = (uri) => { try { return fileURLToPath(uri); } catch { return null; } };
const place = (position) => ({ line: position.line + 1, column: position.character + 1 });
const range = (s) => ({ start: { line: s.line - 1, character: s.column - 1 }, end: { line: (s.endLine ?? s.line) - 1, character: (s.endColumn ?? s.column) - 1 } });

function check(uri) {
  const doc = documents.get(uri);
  if (!doc || !language) return;
  let found = [];
  try { found = language.diagnose(doc.text, { rules: config?.rules, filename: toPath(uri) ?? 'file.clarity' }); }
  catch (e) { log(`diagnose failed: ${e?.message ?? e}`); }
  notify('textDocument/publishDiagnostics', {
    uri, version: doc.version,
    diagnostics: found.map((i) => ({ range: range(i), severity: i.severity === 'error' ? 1 : 2, code: i.rule, source: 'clarity', message: i.message })),
  });
}
function checkSoon(uri, wait = 120) {
  clearTimeout(timers.get(uri));
  timers.set(uri, setTimeout(() => { timers.delete(uri); check(uri); }, wait));
}

// what the service calls a thing → the protocol's number for it
const COMPLETION_KIND = { keyword: 14, snippet: 15, tag: 10, component: 7, attribute: 5, event: 23, modifier: 20, state: 6, 'async state': 6, computed: 21, ref: 18, action: 3, function: 3, prop: 10, const: 21, import: 9, store: 6 };
const SYMBOL_KIND = { component: 5, state: 13, 'async state': 13, computed: 14, ref: 13, action: 12, function: 12, const: 14, prop: 7 };

const requests = {
  async initialize(params) {
    const folder = params.workspaceFolders?.[0]?.uri ?? params.rootUri ?? (params.rootPath ? pathToFileURL(params.rootPath).href : null);
    root = folder ? toPath(folder) : null;
    await loadLanguage();
    await loadRules();
    return {
      capabilities: {
        textDocumentSync: { openClose: true, change: 1, save: true },
        completionProvider: { triggerCharacters: ['<', ':', '.', '{', ' ', '['] },
        hoverProvider: true,
        definitionProvider: true,
        documentSymbolProvider: true,
        documentFormattingProvider: true,
        codeActionProvider: { codeActionKinds: ['quickfix'] },
      },
      serverInfo: { name: 'clarity-language-server', version: VERSION },
    };
  },
  shutdown() { shutDown = true; return null; },

  'textDocument/completion'({ textDocument, position }) {
    const doc = documents.get(textDocument.uri);
    if (!doc) return [];
    return language.complete(doc.text, place(position)).map((item, i) => {
      const out = { label: item.label, kind: COMPLETION_KIND[item.kind] ?? 1, detail: item.detail, sortText: String(i).padStart(4, '0') };
      if (item.documentation) out.documentation = { kind: 'markdown', value: item.documentation };
      const text = item.snippet ?? item.insertText;
      if (text !== undefined) {
        if (item.snippet) out.insertTextFormat = 2;
        // what is replaced runs from where the typed word began (on:cl… has a colon in it, which editors would cut at)
        if (item.from) out.textEdit = { range: { start: { line: position.line, character: item.from - 1 }, end: position }, newText: text };
        else out.insertText = text;
      }
      return out;
    });
  },
  'textDocument/hover'({ textDocument, position }) {
    const doc = documents.get(textDocument.uri);
    const h = doc && language.hover(doc.text, place(position));
    return h ? { contents: { kind: 'markdown', value: h.contents }, range: range({ line: h.line, column: h.column, endColumn: h.endColumn }) } : null;
  },
  'textDocument/definition'({ textDocument, position }) {
    const doc = documents.get(textDocument.uri);
    const d = doc && language.definition(doc.text, place(position));
    if (!d) return null;
    const here = toPath(textDocument.uri);
    if (d.source && here && /^\.\.?\//.test(d.source)) {
      const base = path.resolve(path.dirname(here), d.source);
      const file = [base, base + '.clarity', base + '.js', base + '.ts', path.join(base, 'index.js')].find((f) => { try { return fs.statSync(f).isFile(); } catch { return false; } });
      if (file) return { uri: pathToFileURL(file).href, range: { start: { line: 0, character: 0 }, end: { line: 0, character: 0 } } };
    }
    return { uri: textDocument.uri, range: range(d) };
  },
  'textDocument/documentSymbol'({ textDocument }) {
    const doc = documents.get(textDocument.uri);
    if (!doc) return [];
    const one = (s) => ({ name: s.name, detail: s.detail, kind: SYMBOL_KIND[s.kind] ?? 13, range: range(s), selectionRange: range(s.children ? { line: s.line, column: s.column, endColumn: s.column } : s), children: s.children?.map(one) });
    return language.symbols(doc.text).map(one);
  },
  'textDocument/formatting'({ textDocument, options }) {
    const doc = documents.get(textDocument.uri);
    if (!doc) return [];
    const wanted = { ...(config?.format ?? {}) };
    if (options?.insertSpaces === false) wanted.useTabs = true;
    if (Number(options?.tabSize) > 0 && config?.format?.indent === undefined) wanted.indent = options.tabSize;
    const out = language.format(doc.text, wanted);
    if (out === doc.text) return [];
    const lines = doc.text.split('\n');
    return [{ range: { start: { line: 0, character: 0 }, end: { line: lines.length - 1, character: lines[lines.length - 1].length } }, newText: out }];
  },
  'textDocument/codeAction'({ textDocument, range: r }) {
    const doc = documents.get(textDocument.uri);
    if (!doc) return [];
    return language.codeActions(doc.text, place(r.start), { rules: config?.rules }).map((a) => ({
      title: a.title, kind: 'quickfix', isPreferred: a.safe,
      edit: { changes: { [textDocument.uri]: [{ range: range(a.edit), newText: a.edit.text }] } },
    }));
  },
};

const notifications = {
  initialized() { log(`Clarity.js language from ${languageFrom}`); },
  exit() { process.exit(shutDown ? 0 : 1); },
  async 'textDocument/didOpen'({ textDocument }) {
    documents.set(textDocument.uri, { text: textDocument.text, version: textDocument.version });
    await loadRules();
    check(textDocument.uri);
  },
  'textDocument/didChange'({ textDocument, contentChanges }) {
    const doc = documents.get(textDocument.uri);
    if (!doc) return;
    for (const c of contentChanges) if (c.range === undefined) doc.text = c.text;        // (it asked for whole documents)
    doc.version = textDocument.version;
    checkSoon(textDocument.uri);
  },
  async 'textDocument/didSave'({ textDocument }) {
    await loadRules();                                                                   // (.clarity-lint.json may be what was saved)
    for (const uri of documents.keys()) checkSoon(uri, uri === textDocument.uri ? 0 : 60);
  },
  'textDocument/didClose'({ textDocument }) {
    documents.delete(textDocument.uri);
    clearTimeout(timers.get(textDocument.uri)); timers.delete(textDocument.uri);
    notify('textDocument/publishDiagnostics', { uri: textDocument.uri, diagnostics: [] });
  },
};

async function receive(message) {
  if (message.method === undefined) return;                                              // an answer to something of ours: there is nothing we ask
  const isRequest = message.id !== undefined && message.id !== null;
  const handler = (isRequest ? requests : notifications)[message.method];
  if (!isRequest) { if (handler) await handler(message.params ?? {}); return; }
  if (!handler) { send({ id: message.id, error: { code: -32601, message: `Not supported: ${message.method}` } }); return; }
  if (!language && message.method !== 'initialize') { send({ id: message.id, error: { code: -32002, message: 'Not initialized' } }); return; }
  try { send({ id: message.id, result: (await handler(message.params ?? {})) ?? null }); }
  catch (e) { send({ id: message.id, error: { code: -32603, message: String(e?.message ?? e) } }); }
}
