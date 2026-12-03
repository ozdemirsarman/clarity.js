/**
 * Clarity Agent in the editor's side bar.
 *
 * The panel is the same page the agent's own window shows (packages/clarity-agent/ui), in a webview; behind it
 * is the same conversation (createSession). What a page cannot do well the editor does itself: choosing a model
 * is a quick pick, a key is typed into the editor's own password box and goes straight to the key store, and a
 * change the agent made opens in the editor's own diff view (what the file held before the step, beside the file).
 *
 * The agent changes files and runs commands, so it works only in a folder the person has said they trust.
 */

import * as vscode from 'vscode';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { createSession } from '../../clarity-agent/src/session.js';

const BEFORE = 'clarity-agent-before';                       // a file as it was before a step: clarity-agent-before:/src/a.js?<checkpoint>
let factory = null;                                        // a test puts its own agent here
export const setAgentFactory = (make) => { factory = make; };
const agentKit = () => import('../../clarity-agent/src/index.js');

export function agentView(context) {
  let view = null, session = null, folder = null;
  const post = (message) => view?.webview.postMessage(message);
  const setting = (key) => vscode.workspace.getConfiguration('clarity').get(key);
  const root = () => vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? null;
  // Clarity's own tools (its reference, its checks) come from the project's copy of Clarity, where it has one
  const projectTools = async (dir) => {
    try {
      const { clarityTools } = await agentKit(), from = createRequire(path.join(dir, 'package.json'));
      return await clarityTools({ importer: (name) => import(pathToFileURL(from.resolve(name)).href) });
    } catch { return []; }
  };
  const open = async () => {
    const dir = root();
    if (session && folder === dir) return session;
    await session?.dispose();
    folder = dir;
    session = dir ? createSession({ root: dir, post, make: factory, model: setting('agent.model') || null, mode: setting('agent.mode') || 'ask', options: factory ? {} : { tools: await projectTools(dir) } }) : null;
    return session;
  };
  const blocked = () => (!root() ? 'Open a folder first: the agent works in a project.' : !vscode.workspace.isTrusted ? 'This folder is not trusted. The agent changes files and runs commands, so it works only in a folder you trust (Workspaces: Manage Workspace Trust).' : null);

  async function pickModel() {
    const s = await open(); if (!s) return;
    const { PROVIDERS, keyStore, envNameOf } = await agentKit(), keys = keyStore({ envName: envNameOf });
    const ready = Object.keys(PROVIDERS).filter((id) => { try { return keys.get(id); } catch { return false; } });
    const other = 'Another model…';
    const picked = await vscode.window.showQuickPick([...ready.map((id) => (PROVIDERS[id].model ? `${id}:${PROVIDERS[id].model}` : id)), other], { title: 'Clarity Agent: model', placeHolder: ready.length ? 'A provider you have a key for, or another' : 'No keys yet: name a model, then add its key' });
    if (!picked) return;
    const spec = picked === other || !picked.includes(':') ? await vscode.window.showInputBox({ title: 'Clarity Agent: model', prompt: 'provider:model', value: picked === other ? (s.state().model ?? '') : picked + ':', placeHolder: 'anthropic:claude-sonnet-5-5' }) : picked;
    if (spec) await s.handle({ type: 'model', spec: spec.trim() });
  }
  async function setKey() {
    const { PROVIDERS, keyStore, envNameOf } = await agentKit();
    const id = await vscode.window.showQuickPick(Object.keys(PROVIDERS), { title: 'Clarity Agent: a key for…' });
    if (!id) return;
    const key = await vscode.window.showInputBox({ title: `Clarity Agent: ${PROVIDERS[id].name ?? id}`, prompt: 'The key. It is kept on this computer (the system keychain, or a file only you can read) and sent only to that provider.', password: true, ignoreFocusOut: true });
    if (!key?.trim()) return;
    const where = keyStore({ envName: envNameOf }).set(id, key.trim());
    vscode.window.showInformationMessage(`Clarity Agent: the key for ${id} is kept in ${where === 'keychain' ? 'the system keychain' : 'a file only you can read'}.`);
    const s = await open(); if (s) await s.handle({ type: 'model', spec: s.state().model });
  }
  async function hear(message) {
    const stop = blocked();
    if (stop) { post({ type: 'state', root: root() ?? '', name: root() ? path.basename(root()) : '', items: [], busy: false, model: null, mode: 'ask', problem: stop, usage: { input: 0, output: 0 }, spent: null }); return; }
    if (message?.type === 'pick-model') return pickModel();
    if (message?.type === 'give-key') return setKey();
    if (message?.type === 'open-diff') {
      // only a file that step's checkpoint really holds: the page names it, the checkpoint decides
      const s = await open(), cp = s?.checkpoints.get(Number(message.checkpoint)), file = cp?.files.find((f) => f.path === message.path);
      if (!file) return;
      const before = vscode.Uri.from({ scheme: BEFORE, path: '/' + file.path, query: String(cp.id) });
      return vscode.commands.executeCommand('vscode.diff', before, vscode.Uri.file(path.join(folder, file.path)), `${file.path} (before the agent's step ↔ now)`);
    }
    return (await open())?.handle(message);
  }

  const provider = {
    resolveWebviewView(webviewView) {
      view = webviewView;
      const web = view.webview, dist = vscode.Uri.joinPath(context.extensionUri, 'dist'), nonce = crypto.randomBytes(16).toString('base64');
      web.options = { enableScripts: true, localResourceRoots: [dist] };
      web.html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${web.cspSource}; script-src 'nonce-${nonce}'; img-src ${web.cspSource} data:;">
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="${web.asWebviewUri(vscode.Uri.joinPath(dist, 'agent-panel.css'))}">
</head><body><div id="ca-root"></div><script nonce="${nonce}" src="${web.asWebviewUri(vscode.Uri.joinPath(dist, 'agent-panel.js'))}"></script></body></html>`;
      const heard = web.onDidReceiveMessage((m) => { hear(m).catch((e) => vscode.window.showErrorMessage('Clarity Agent: ' + String(e?.message ?? e).split('\n')[0])); });
      view.onDidDispose(() => { heard.dispose(); view = null; });
    },
  };
  const say = (type) => async () => { await vscode.commands.executeCommand('clarity.agent.focus'); (await open())?.handle({ type }); };
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('clarity.agent', provider, { webviewOptions: { retainContextWhenHidden: true } }),
    vscode.workspace.registerTextDocumentContentProvider(BEFORE, { provideTextDocumentContent: (uri) => session?.before(Number(uri.query), uri.path.replace(/^\//, '')) ?? '' }),
    vscode.commands.registerCommand('clarity.agent.new', say('new')),
    vscode.commands.registerCommand('clarity.agent.stop', say('stop')),
    vscode.commands.registerCommand('clarity.agent.pickModel', pickModel),
    vscode.commands.registerCommand('clarity.agent.setKey', setKey),
    vscode.workspace.onDidChangeConfiguration?.(async (e) => {
      if (!e?.affectsConfiguration?.('clarity.agent') || !session || session.busy) return;
      await session.handle({ type: 'mode', mode: setting('agent.mode') || 'ask' });
      if (setting('agent.model')) await session.handle({ type: 'model', spec: setting('agent.model') });
    }) ?? { dispose() {} },
    { dispose() { session?.dispose(); } },
  );
  return { provider };
}
