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
- **Clarity: Show Compiled JavaScript**: the JavaScript the open file compiles to.

Nothing else is installed and no server is started: the extension asks
`@ozsarman/clarityjs/language` in its own process. When the open folder has Clarity.js (1.1 or
later) in its `node_modules`, that copy is asked, so the editor speaks the language of the
compiler that will build your files.

## Settings

| Setting | Default | |
|---|---|---|
| `clarity.diagnostics.enabled` | `true` | errors and warnings as you type |
| `clarity.hover.enabled` | `true` | hover |
| `clarity.useProjectVersion` | `true` | ask the project's own Clarity.js when it has one |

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

MIT. Source: <https://gitlab.com/ozsarman/clarity.js/-/tree/master/packages/vscode-clarity>
