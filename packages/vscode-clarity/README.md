# Clarity.js for VS Code

Language support for [Clarity.js](https://clarity-js.com) `.clarity` files.

- **Highlighting**: the declarations of a component, the template, and the JavaScript and CSS inside them.
- **Errors and warnings as you type**: what the compiler refuses, and what it lets through but is
  almost surely a mistake: a name nobody declared, an assignment to a `computed`, an event modifier
  that does not exist, a `<list>` without `items`, a timer nobody clears, a state nobody reads.
  Every finding names its rule; the rules are set in `.clarity-lint.json`.
- **Completion** by where the caret is: declarations inside a component, names in an expression,
  tags, attributes, events and their modifiers.
- **Hover**: what a name is, where it comes from, and whether an AI agent may read or call it
  (`ai:readable`, `ai:actionable`, `ai:forbidden`).
- **Go to definition**, also into the file an imported component comes from; the **outline**.
- **Format Document**: whitespace only, and checked: a file is never changed into something that
  compiles differently.
- **Quick fixes**: the name that was probably meant; unused names out of an import.
- **TypeScript**: in a TypeScript project (a `tsconfig.json`, and `typescript` 5 or 6 installed, or the 6.0 API as `@typescript/typescript6` beside TypeScript 7) a
  component is read as TypeScript, and what TypeScript says about its types is underlined a moment
  after you stop typing: inside the component, and against the components and `.ts` files it uses.
  The check runs in a thread of its own.
- **Clarity: Show Compiled JavaScript**: the JavaScript the open file compiles to.
- **Clarity Agent** in the side bar (its icon is in the activity bar): say what to build or change, and an agent
  on your own model does it in the open folder. Its steps are shown as they happen; a file to write, a command to
  run or money to spend is asked first, with **Allow** and **Don't allow** (how much it may do unasked is a setting);
  **Stop** ends a task. Every file a step changes is listed with its diff, opens in the editor's own diff view, and
  **Undo from here** puts the files back. **Clarity Agent: Add a Key** takes a provider's key in the editor's own password box and keeps
  it on your computer; **Clarity Agent: Choose Model** picks the model. It works only in a folder you trust.

Nothing else is installed and no server is started: the extension asks
`@ozsarman/clarityjs/language` in its own process. When the open folder has Clarity.js (1.1 or
later) in its `node_modules`, that copy is asked, so the editor speaks the language of the
compiler that will build your files. The types are checked with the project's own TypeScript; in
a folder you have not trusted (Restricted Mode) nothing from the folder is run, and the TypeScript
that VS Code ships does the work.

## Settings

| Setting | Default | |
|---|---|---|
| `clarity.diagnostics.enabled` | `true` | errors and warnings as you type |
| `clarity.hover.enabled` | `true` | hover |
| `clarity.typeCheck.enabled` | `true` | in a TypeScript project, what TypeScript says about a component's types |
| `clarity.useProjectVersion` | `true` | ask the project's own Clarity.js when it has one |
| `clarity.agent.model` | | the model Clarity Agent talks to, as `provider:model`; empty: the first provider you have a key for |
| `clarity.agent.mode` | `ask` | what the agent may do unasked: `ask` (nothing), `edits` (edit files), `auto` (edit and run allowed commands) |

## Cursor, Windsurf, VSCodium

The extension is a plain VS Code extension and installs in the editors built on VS Code: download
[`clarity-vscode.vsix`](https://clarity-js.com/clarity-vscode.vsix) and run **Extensions: Install from VSIX…** from the
command palette (or drag the file onto the Extensions view). Those editors look for extensions in the Open VSX
registry; the extension is not published there yet.

## Other editors

Neovim, Helix and anything else that speaks the Language Server Protocol:
`npm i -g @clarity-js/language-server`, then see its README.

## Start a project

```
npm create clarity@latest my-app
```

In a folder you have not trusted (Restricted Mode) the extension works with the language service
packed inside it; the Clarity.js in the folder's own `node_modules` is used only after you trust
the folder.

MIT. Source: <https://github.com/ozdemirsarman/clarity.js/tree/master/packages/vscode-clarity>
