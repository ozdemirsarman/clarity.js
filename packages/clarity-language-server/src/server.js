#!/usr/bin/env node
/**
 * Clarity.js language server: `.clarity` files in any editor that speaks the Language Server
 * Protocol (Neovim, Helix, Sublime, Emacs, …; VS Code has its own extension, vscode-clarity,
 * which needs no server).
 *
 *   clarity-language-server --stdio
 *
 * It gives: errors and warnings as you type (the compiler's and the linter's, with the rule's
 * name as the code), completion, hover, go to definition, the outline, formatting and quick fixes.
 * In a TypeScript project (a tsconfig.json, and `typescript` installed in it) a component is read
 * as TypeScript, and what the project's own TypeScript says about its types is shown too.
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
  console.log(`clarity-language-server ${VERSION}\n\nUsage: clarity-language-server --stdio\n\nSpeaks the Language Server Protocol on stdin and stdout, for .clarity files.\nSet your editor to start it for files ending in .clarity (the README shows Neovim and Helix).`);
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
let project = null, typecheck = null;             // from Clarity.js 1.4: what a file is read with, and the type check
const documents = new Map();                      // uri → { text, version, found?, typed? }
const timers = new Map(), typeTimers = new Map();
let typeWorker = null;                            // the type check, in a thread of its own (started when first asked)

/** The language module of the open project when it has one (1.1 or later), else the one beside this server. */
async function loadLanguage() {
  const tries = [];
  if (root) tries.push(() => { const r = createRequire(path.join(root, 'package.json')); return [r.resolve('@ozsarman/clarityjs/language'), r.resolve('@ozsarman/clarityjs/linter'), 'the project']; });
  tries.push(() => { const r = createRequire(import.meta.url); return [r.resolve('@ozsarman/clarityjs/language'), r.resolve('@ozsarman/clarityjs/linter'), 'the language server']; });
  for (const attempt of tries) {
    try {
      const [lang, lint, from] = attempt();
      language = await import(pathToFileURL(lang).href); linter = await import(pathToFileURL(lint).href); languageFrom = from;
      // TypeScript in a component came with 1.4: an older Clarity.js reads every file as JavaScript, as it did.
      try {
        const r = createRequire(from === 'the project' ? path.join(root, 'package.json') : import.meta.url);
        project = await import(pathToFileURL(r.resolve('@ozsarman/clarityjs/bundler')).href);
        typecheck = await import(pathToFileURL(r.resolve('@ozsarman/clarityjs/typecheck')).href);
        if (typeof project.typescriptProject !== 'function' || typeof typecheck.startTypeCheck !== 'function') project = typecheck = null;
      } catch { project = typecheck = null; }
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

/** The TypeScript a file is read with (its project's own), or nothing: the file is JavaScript. */
const typedBy = (uri) => {
  const file = toPath(uri);
  if (!file || !project) return { typescript: null, tsconfig: null, typescriptPath: null };
  try { return project.typescriptProject(file); } catch { return { typescript: null, tsconfig: null, typescriptPath: null }; }
};
/** What the language functions are told about a file. */
const reading = (uri, more = {}) => ({ ...more, typescript: typedBy(uri).typescript ?? undefined });

function publish(uri) {
  const doc = documents.get(uri);
  if (!doc) return;
  notify('textDocument/publishDiagnostics', {
    uri, version: doc.version,
    diagnostics: [
      ...(doc.found ?? []).map((i) => ({ range: range(i), severity: i.severity === 'error' ? 1 : 2, code: i.rule, source: 'clarity', message: i.message })),
      ...(doc.typed ?? []).map((p) => ({
        range: { start: { line: p.line - 1, character: p.col - 1 }, end: { line: p.endLine - 1, character: p.endCol - 1 } },
        severity: p.severity === 'error' ? 1 : p.severity === 'warning' ? 2 : 3, code: p.code, source: p.code === 'clarity' ? 'clarity' : 'typescript', message: p.message,
      })),
    ],
  });
}

function check(uri) {
  const doc = documents.get(uri);
  if (!doc || !language) return;
  doc.found = [];
  try { doc.found = language.diagnose(doc.text, reading(uri, { rules: config?.rules, filename: toPath(uri) ?? 'file.clarity' })); }
  catch (e) { log(`diagnose failed: ${e?.message ?? e}`); }
  publish(uri);
  checkTypesSoon(uri);
}
function checkSoon(uri, wait = 120) {
  clearTimeout(timers.get(uri));
  timers.set(uri, setTimeout(() => { timers.delete(uri); check(uri); }, wait));
}

/**
 * The types, a moment after the typing stops: the whole project is behind the answer, the open files
 * as they are on screen. Asked in a thread of its own (the first answer for a project may take
 * seconds), so completion and hover are answered meanwhile.
 */
async function checkTypes(uri) {
  const doc = documents.get(uri), file = toPath(uri);
  if (!doc || !file || !typecheck) return;
  const { tsconfig, typescriptPath } = typedBy(uri);
  if (!tsconfig || !typescriptPath) { if (doc.typed?.length) { doc.typed = []; publish(uri); } return; }
  const version = doc.version;
  let result = null;
  try {
    typeWorker ??= typecheck.startTypeCheck();
    const sources = {};
    for (const [u, d] of documents) { const f = toPath(u); if (f) sources[f] = d.text; }
    result = await typeWorker.check({ tsconfig, typescriptPath, sources, only: [file] });
  } catch (e) { log(`type check failed: ${e?.message ?? e}`); result = { problems: [] }; }
  const now = documents.get(uri);
  if (!result || !now || now.version !== version) return;                    // it has been typed in since: a later answer is on its way
  now.typed = result.problems.filter((p) => p.code !== 'clarity');           // (a file that does not compile is already told by the compiler's own remark)
  publish(uri);
}
function checkTypesSoon(uri, wait = 350) {
  clearTimeout(typeTimers.get(uri));
  if (!typecheck) return;
  typeTimers.set(uri, setTimeout(() => { typeTimers.delete(uri); checkTypes(uri).catch((e) => log(`type check failed: ${e?.message ?? e}`)); }, wait));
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
        completionProvider: { triggerCharacters: ['<', ':', '.', '['] },
        hoverProvider: true,
        definitionProvider: true,
        documentSymbolProvider: true,
        documentFormattingProvider: true,
        codeActionProvider: { codeActionKinds: ['quickfix'] },
      },
      serverInfo: { name: 'clarity-language-server', version: VERSION },
    };
  },
  async shutdown() { shutDown = true; await typeWorker?.stop().catch(() => {}); typeWorker = null; return null; },

  'textDocument/completion'({ textDocument, position }) {
    const doc = documents.get(textDocument.uri);
    if (!doc) return [];
    return language.complete(doc.text, place(position), reading(textDocument.uri)).map((item, i) => {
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
    const h = doc && language.hover(doc.text, place(position), reading(textDocument.uri));
    return h ? { contents: { kind: 'markdown', value: h.contents }, range: range({ line: h.line, column: h.column, endColumn: h.endColumn }) } : null;
  },
  'textDocument/definition'({ textDocument, position }) {
    const doc = documents.get(textDocument.uri);
    const d = doc && language.definition(doc.text, place(position), reading(textDocument.uri));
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
    return language.symbols(doc.text, reading(textDocument.uri)).map(one);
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
    return language.codeActions(doc.text, place(r.start), reading(textDocument.uri, { rules: config?.rules })).map((a) => ({
      title: a.title, kind: 'quickfix', isPreferred: a.safe,
      edit: { changes: { [textDocument.uri]: [{ range: range(a.edit), newText: a.edit.text }] } },
    }));
  },
};

const notifications = {
  initialized() { log(`Clarity.js language from ${languageFrom}${typecheck ? '' : ' (before 1.4: components are read as JavaScript, types are not checked)'}`); },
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
    project?.forgetTypescriptProjects?.();                                               // (or a tsconfig.json; or typescript was just installed)
    for (const uri of documents.keys()) checkSoon(uri, uri === textDocument.uri ? 0 : 60);
  },
  'textDocument/didClose'({ textDocument }) {
    documents.delete(textDocument.uri);
    clearTimeout(timers.get(textDocument.uri)); timers.delete(textDocument.uri);
    clearTimeout(typeTimers.get(textDocument.uri)); typeTimers.delete(textDocument.uri);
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
