# @clarity-js/language-server

[Clarity.js](https://clarity-js.com) `.clarity` files in any editor that speaks the Language
Server Protocol. (VS Code has its own extension, *Clarity.js*, which needs no server.)

```
npm i -g @clarity-js/language-server
clarity-language-server --stdio
```

What it gives the editor:

- **errors and warnings as you type**: what the compiler refuses, and what it lets through but is
  almost surely a mistake (a name nobody declared, an assignment to a `computed`, an event modifier
  that does not exist, a `<list>` without `items`, a timer nobody clears, …). Each one carries the
  rule's name as its code; the rules are set in the project's `.clarity-lint.json`
- **completion** by where the caret is: declarations, names in scope, tags, attributes, events and
  their modifiers
- **hover**: what a name is, and whether an AI agent may read or call it
- **go to definition** (into another file for an imported component), the **outline**
- **formatting** (whitespace only; never changes what the file compiles to) and **quick fixes**
- **types**: in a TypeScript project (a `tsconfig.json`, and `typescript` installed; Clarity.js 1.4
  or later) a component is read as TypeScript, and what the project's own TypeScript says about it
  arrives as diagnostics with `typescript` as the source and `TS2322`-style codes, a moment after
  the typing stops, from a thread of its own

It asks `@ozsarman/clarityjs/language` for everything it knows: the copy in the open project's
`node_modules` when the project has Clarity.js 1.1 or later, the copy it was installed with
otherwise. So the editor speaks the language of the compiler that will build the file. The protocol
(JSON-RPC over stdin and stdout) is written out in the server itself: it has no dependency but
Clarity.js.

## Neovim (0.10 or later)

```lua
vim.filetype.add({ extension = { clarity = 'clarity' } })

vim.api.nvim_create_autocmd('FileType', {
  pattern = 'clarity',
  callback = function(args)
    vim.lsp.start({
      name = 'clarity',
      cmd = { 'clarity-language-server', '--stdio' },
      root_dir = vim.fs.root(args.buf, { 'package.json', '.git' }),
    })
  end,
})
```

## Helix

`~/.config/helix/languages.toml`:

```toml
[language-server.clarity]
command = "clarity-language-server"
args = ["--stdio"]

[[language]]
name = "clarity"
scope = "source.clarity"
file-types = ["clarity"]
roots = ["package.json"]
comment-token = "//"
language-servers = ["clarity"]
```

## Any other client

Start `clarity-language-server --stdio` for files ending in `.clarity`, with the project's folder
as the root. The server asks for whole documents on change and offers: diagnostics, completion
(trigger characters `<` `:` `.` `[`), hover, definition, document symbols, formatting, code actions.

MIT. Source: <https://github.com/ozdemirsarman/clarity.js/tree/master/packages/clarity-language-server>
