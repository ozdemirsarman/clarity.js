/**
 * Clarity.js Language Server — VS Code Client
 *
 * VS Code uzantısında kullanılan client tarafı.
 * vscode-languageclient paketi gerektirir.
 *
 * Uzantı kayıt kodu (extension.js'e kopyala):
 *
 *   import { activate, deactivate } from '@clarity-js/language-server/client';
 *   export { activate, deactivate };
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

let client;

/**
 * VS Code uzantısı etkinleştirildiğinde çağrılır.
 * @param {import('vscode').ExtensionContext} context
 */
export async function activate(context) {
  let vscode, LanguageClient, TransportKind;

  try {
    vscode = await import('vscode');
    const lcc = await import('vscode-languageclient/node.js');
    LanguageClient = lcc.LanguageClient;
    TransportKind  = lcc.TransportKind;
  } catch {
    console.error('[clarity-lsp] vscode / vscode-languageclient bulunamadı');
    return;
  }

  const { workspace, window } = vscode;

  // Server çalıştırılabilir dosyasının yolu
  const serverModule = context.asAbsolutePath('node_modules/@clarity-js/language-server/src/server.js');

  const serverOptions = {
    run:   { module: serverModule, transport: TransportKind.ipc },
    debug: { module: serverModule, transport: TransportKind.ipc, options: { execArgv: ['--nolazy', '--inspect=6009'] } },
  };

  const clientOptions = {
    documentSelector: [
      { scheme: 'file', language: 'clarity' },
      { scheme: 'file', pattern: '**/*.clarity' },
    ],
    synchronize: {
      fileEvents: workspace.createFileSystemWatcher('**/*.clarity'),
    },
    outputChannelName: 'Clarity Language Server',
  };

  client = new LanguageClient(
    'clarity-language-server',
    'Clarity Language Server',
    serverOptions,
    clientOptions,
  );

  client.start();
  window.showInformationMessage('Clarity Language Server başlatıldı.');

  context.subscriptions.push({
    dispose: () => client?.stop(),
  });
}

/**
 * VS Code uzantısı devre dışı bırakıldığında çağrılır.
 */
export async function deactivate() {
  if (client) {
    await client.stop();
  }
}
