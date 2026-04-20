/**
 * Clarity.js VS Code Extension — LSP Client
 *
 * Activates the Clarity Language Server and connects it to VS Code via the
 * Language Client protocol. This file is the VS Code extension entry point.
 *
 * Features:
 *   • Syntax highlighting (via TextMate grammar — no LSP needed)
 *   • Real-time diagnostics: syntax errors shown as red squiggles
 *   • Hover documentation for components, state, computed, effects
 *   • Go-to-definition for state variables and component names
 *   • Completion for Clarity keywords and known component names
 *   • Commands: Compile, Show AST, Generate Types
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

// @ts-check
'use strict';

const path   = require('path');
const vscode = require('vscode');
const { LanguageClient, TransportKind } = require('vscode-languageclient/node');

/** @type {LanguageClient | undefined} */
let client;

/**
 * Called by VS Code when the extension is activated.
 * @param {vscode.ExtensionContext} context
 */
async function activate(context) {
  // ── Start the language server ──────────────────────────────────────────────
  const serverModule = context.asAbsolutePath(path.join('server', 'server.js'));
  const debugOptions = { execArgv: ['--nolazy', '--inspect=6009'] };

  /** @type {import('vscode-languageclient/node').ServerOptions} */
  const serverOptions = {
    run:   { module: serverModule, transport: TransportKind.ipc },
    debug: { module: serverModule, transport: TransportKind.ipc, options: debugOptions },
  };

  const config = vscode.workspace.getConfiguration('clarity');

  /** @type {import('vscode-languageclient/node').LanguageClientOptions} */
  const clientOptions = {
    documentSelector: [{ scheme: 'file', language: 'clarity' }],
    synchronize: {
      fileEvents: vscode.workspace.createFileSystemWatcher('**/*.clarity'),
    },
    initializationOptions: {
      diagnosticsEnabled: config.get('diagnostics.enabled', true),
      hoverEnabled:       config.get('hover.enabled', true),
      compilerPath:       config.get('compiler.path', ''),
    },
  };

  client = new LanguageClient(
    'clarityLanguageServer',
    'Clarity Language Server',
    serverOptions,
    clientOptions,
  );

  await client.start();
  console.log('[Clarity] Language server started');

  // ── Register commands ──────────────────────────────────────────────────────
  context.subscriptions.push(
    vscode.commands.registerCommand('clarity.compileFile', compileCurrentFile),
    vscode.commands.registerCommand('clarity.showAST',     showAST),
    vscode.commands.registerCommand('clarity.generateTypes', generateTypes),
  );

  // ── Status bar item ────────────────────────────────────────────────────────
  const statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusItem.text  = '$(zap) Clarity';
  statusItem.tooltip = 'Clarity.js v0.3 — click to compile';
  statusItem.command = 'clarity.compileFile';
  context.subscriptions.push(statusItem);

  // Show status bar item when a .clarity file is active
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(editor => {
      if (editor && editor.document.languageId === 'clarity') {
        statusItem.show();
      } else {
        statusItem.hide();
      }
    }),
  );

  if (vscode.window.activeTextEditor?.document.languageId === 'clarity') {
    statusItem.show();
  }
}

/**
 * Called by VS Code when the extension is deactivated.
 */
async function deactivate() {
  if (client) {
    await client.stop();
    client = undefined;
  }
}

// ─── Command implementations ──────────────────────────────────────────────────

async function compileCurrentFile() {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.document.languageId !== 'clarity') {
    vscode.window.showWarningMessage('No .clarity file is currently open.');
    return;
  }

  const uri      = editor.document.uri;
  const filePath = uri.fsPath;

  try {
    const result = await client?.sendRequest('clarity/compile', { uri: uri.toString() });
    if (result?.success) {
      const outPath = filePath.replace(/\.clarity$/, '.js');
      vscode.window.showInformationMessage(
        `Clarity: compiled → ${path.basename(outPath)} (${result.bytes} bytes)`,
      );
    } else {
      vscode.window.showErrorMessage(`Clarity compile error: ${result?.error ?? 'unknown'}`);
    }
  } catch (e) {
    vscode.window.showErrorMessage(`Clarity: ${e.message}`);
  }
}

async function showAST() {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.document.languageId !== 'clarity') {
    vscode.window.showWarningMessage('No .clarity file is currently open.');
    return;
  }

  try {
    const result = await client?.sendRequest('clarity/ast', {
      uri: editor.document.uri.toString(),
    });
    if (result?.ast) {
      const doc = await vscode.workspace.openTextDocument({
        content:  JSON.stringify(result.ast, null, 2),
        language: 'json',
      });
      vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
    }
  } catch (e) {
    vscode.window.showErrorMessage(`Clarity AST: ${e.message}`);
  }
}

async function generateTypes() {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.document.languageId !== 'clarity') {
    vscode.window.showWarningMessage('No .clarity file is currently open.');
    return;
  }

  try {
    const result = await client?.sendRequest('clarity/generateTypes', {
      uri: editor.document.uri.toString(),
    });
    if (result?.success) {
      const dtsPath = editor.document.uri.fsPath.replace(/\.clarity$/, '.d.ts');
      vscode.window.showInformationMessage(
        `Clarity: types → ${path.basename(dtsPath)} (${result.bytes} bytes)`,
      );
    } else {
      vscode.window.showErrorMessage(`Clarity types error: ${result?.error ?? 'unknown'}`);
    }
  } catch (e) {
    vscode.window.showErrorMessage(`Clarity: ${e.message}`);
  }
}

module.exports = { activate, deactivate };
