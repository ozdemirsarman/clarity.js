# Clarity.js for JetBrains IDEs

For IntelliJ IDEA, WebStorm, PhpStorm, PyCharm, GoLand, Rider and the rest (2024.3 or later).

- **`.clarity` files are coloured**, by the grammar the VS Code extension uses (it is copied in when the plugin is
  built: one grammar for every editor).
- **Clarity Agent** in a tool window on the right: say what to build or change, and an agent on your own model does
  it in the project. Its steps are shown as they happen, with the diff of every file it changes; a file to write, a
  command to run or money to spend is asked first; a step can be undone. The window is the agent's own page: the
  plugin starts `npx clarity agent app --no-open` in the project and shows the address it prints in the IDE's
  built-in browser. So the project needs the agent: `npm i -D @clarity-js/agent`. It starts only in a project you
  trust.

## Errors, completion, hover

They come from Clarity's language server, `@clarity-js/language-server`, which any editor that speaks LSP can use:

```sh
npm i -D @clarity-js/language-server
```

- **Every JetBrains IDE, free ones too:** install the plugin [LSP4IJ](https://plugins.jetbrains.com/plugin/23257-lsp4ij),
  then Settings → Languages & Frameworks → Language Servers → `+` → *New Language Server*: name `Clarity`, command
  `npx clarity-language-server --stdio`, and under *Mappings → File name patterns* `*.clarity` with the language id
  `clarity`.

This plugin does not start the language server itself yet.

## Build and install

```sh
cd packages/jetbrains-clarity
gradle buildPlugin          # build/distributions/clarity-jetbrains-<version>.zip
```

In the IDE: Settings → Plugins → ⚙ → *Install Plugin from Disk…* and choose that zip.

## What has been tried

The plugin compiles against IntelliJ IDEA Community 2024.3.5 and is packed by Gradle (8.14, with version 2.10.5 of
the IntelliJ Platform Gradle Plugin; its newest versions want Gradle 9), and the build's own check of the plugin's
structure passes (`gradle verifyPluginStructure`). **It has not been run in an IDE**: that the tool window shows the
agent, and that `.clarity` files are coloured, is still to be seen there.

MIT. Source: <https://github.com/ozdemirsarman/clarity.js/tree/master/packages/jetbrains-clarity>
