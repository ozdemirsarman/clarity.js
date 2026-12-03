---
name: clarity
description: Build web apps, sites, dashboards, tools and games with Clarity.js - .clarity components, signals, routing, server rendering, data, forms, and the ai: contract that says what an AI agent may read and do on a page. Use it when a project has .clarity files or @ozsarman/clarityjs in its package.json, when someone asks for something to be built with Clarity.js, and to port a React, Vue or Svelte component to it. The person asking does not have to know Clarity.js - this skill is how you do. For 3D scenes it hands on to clarity-gl, for whole games to clarity-game.
---

# clarity: build with Clarity.js for someone who has not learnt it

Clarity.js is a compiled framework. A `.clarity` file holds components written in a small
language; the compiler turns them into plain JavaScript that updates the DOM through signals
(no virtual DOM). One package covers what is usually assembled from several: components,
a router, server rendering, data, forms, a game loop, and (in `@clarity-js/gl`) a 3D renderer.
A component can also say what an AI agent may read and do on the page: the `ai:` contract.

The person you are working for may never have seen this language. That is fine: you write it,
they say what they want. Two rules make that work.

1. **Do not invent syntax.** The language is small and all of it is in
   [`references/language.md`](references/language.md). If something is not there, it does not
   exist: look for how it is done instead of guessing from React, Vue or Svelte.
2. **Check before you say it is done.** `npx clarity check path/File.clarity` after every file
   you write or change. It compiles the file and lints it. An error names the line and column:
   fix it and check again. A warning names something that compiles and is almost surely not what
   you meant (a name nobody declared, a state nobody reads, a timer nobody clears): fix those too.

## Start

```sh
npm create clarity@latest my-app            # asks: a page app (SPA), server rendering (SSR), or a 3D game
npm create clarity@latest my-app -- --spa --router --testing --yes
npm create clarity@latest my-app -- --ssr --yes
npm create clarity@latest my-game -- --game # a small 3D game with rules, tests, sound and input
cd my-app && npm install && npm run dev
```

In a project that exists: `npm i @ozsarman/clarityjs`, and in `vite.config.js`

```js
import { defineConfig } from 'vite'
import clarity from '@ozsarman/clarityjs/vite'
export default defineConfig({ plugins: [clarity()] })
```

Then `import { App } from './App.clarity'` and `mount(App, document.getElementById('app'))` with
`mount` from `@ozsarman/clarityjs/runtime`.

Not on Vite: webpack 5 takes one rule, `{ test: /\.clarity$/, loader: 'webpack-loader-clarity' }`
(`npm i -D webpack-loader-clarity`); Rollup takes `import clarity from 'rollup-plugin-clarity'` and
`plugins: [clarity()]`. Both compile to the same module as Vite. CSS options and pages:
https://clarity-js.com/docs/bundlers.

## A component, whole

```clarity
component TodoList(title) {
  state todos = []
  state draft = ""
  state filter = "all"
  computed left = todos.filter((t) => !t.done).length
  computed shown = filter === "open" ? todos.filter((t) => !t.done) : todos

  ai:readable   = [left, filter]
  ai:actionable = [add, toggle]

  action add(text) {
    if (!text) return
    todos = [...todos, { id: Date.now(), text, done: false }]
    draft = ""
  }
  action toggle(id) {
    todos = todos.map((t) => t.id === id ? { ...t, done: !t.done } : t)
  }

  style {
    .todo { max-width: 420px; }
    .done { text-decoration: line-through; opacity: 0.6; }
  }

  render {
    <section class="todo">
      <h2>{ title }</h2>
      <form on:submit.prevent={ add(draft) }>
        <input bind:value={ draft } placeholder="What needs doing?" />
        <button disabled={ !draft }>Add</button>
      </form>
      <when test={ todos.length === 0 }>
        <p>Nothing yet.</p>
        <else>
          <list items={ shown } key="id">
            <label class={ { done: item.done } }>
              <input type="checkbox" checked={ item.done } on:change={ toggle(item.id) } />
              { item.text }
            </label>
          </list>
          <p>{ left } left</p>
        </else>
      </when>
    </section>
  }
}
```

What that shows, and what goes wrong most often:

- **Props are parameters** (`component TodoList(title)`), passed as named attributes:
  `<TodoList title="Today" />`. A component that wraps one element takes everything else the
  caller wrote with a rest parameter, last in the list, and hands it on:
  `component Chip(tone, ...rest)` + `<button class="chip" {...rest}>` (`id`, `disabled`, `aria-*`,
  `on:click`, `class` and `ref` then reach the button; [language](references/language.md) §21).
- **`state` is read and assigned like a variable** (`draft = ""`, `count++`). No `setX`, no `.value`.
- **Arrays and objects in `state` can be changed in place or replaced**: `todos.push(x)`,
  `todos[i].done = true`, `user.name = n` all update the page, and so does `todos = [...todos, x]`.
  A change made by a helper in a plain `.js` file is not seen: assign what it returns.
- **`computed` is derived and read-only.** Never assign to it.
- **Conditions are `<when test={ … }>` with `<else>` inside it**; lists are
  `<list items={ … } key="id">` and the row is **`item`** (`as="todo"` renames it, `index="i"`
  gives the index). There is no `{ cond && <x/> }` and no `.map()` to markup.
- **Events are `on:click={ … }`**; the event is `e`. Several statements in one handler are
  separated by **commas**: `on:click={ count = 0, note = "reset" }`. Modifiers: `.prevent .stop
  .self .enter .escape .space .tab .up .down`.
- **`bind:value={ x }`** is two-way on inputs, selects, ranges and checkboxes.
- **`render` has one root element**, and every declaration comes before it.
- **Timers, listeners and library instances** are made in `onMount { … }` and undone in
  `onCleanup { … }`. Declare the handle: `let timer = null`.
- **`style { … }` is scoped to the component.**
- **`effect { … }`** runs again when anything it reads changes; `effect on (a, b) { … }` only
  when `a` or `b` does.

## The ai: contract

```clarity
component Checkout() {
  state email = ""
  state total = 0
  state paymentToken = ""

  ai:readable   = [email, total]      // an agent may read these
  ai:actionable = [applyCoupon]       // an agent may call this, and nothing else
  ai:forbidden  = [paymentToken]      // an agent can never read or write this

  action applyCoupon(code) {
    if (code === "SAVE10") total = total * 0.9
  }

  render {
    <form>
      <input bind:value={ email } />
      <p>{ total }</p>
    </form>
  }
}
```

- Add a contract to every component a person would want an assistant to operate: what it may
  see, what it may do. Leave out what it should not touch, and put secrets in `ai:forbidden`.
- `ai:actionable` is the whole list: an action that is not in it cannot be called by an agent.
- Inside an agent's call, forbidden state cannot be read or written, also not through an
  action that is allowed. Every read, act and refusal goes into a log: `getAIAuditLog()`,
  `onAIAction(cb)`.
- It governs agents that come through the contract. It is not a sandbox against a script that
  drives the page's buttons.
- To let a real agent use the page: `import { connectAgent } from '@ozsarman/clarityjs/agent'`,
  call `connectAgent()`, and run `npx clarity mcp --open http://localhost:5173`. The agent gets
  tools to read, act, hold the clock, wait, describe the page and take a picture.

## Where the rest is

| You need | Read | Import from |
|---|---|---|
| The whole language: every declaration, every built-in tag, the gotchas | [language](references/language.md) §2 to §9 | — |
| Pages and routes, links, guards | [recipes](references/recipes.md) | `@ozsarman/clarityjs/router` |
| Data from a server, with a cache; mutations | [recipes](references/recipes.md) | `/async-state` |
| A store shared by the app; the page's title and meta | [recipes](references/recipes.md) | `@ozsarman/clarityjs`, `/head` |
| Server rendering, static pages, forms that post to the server | [recipes](references/recipes.md) | `/server-data` `/hydrate` `/server-actions` |
| Forms with rules, async checks and a schema | [recipes](references/recipes.md) | `@clarity-js/forms` |
| Translations: ICU plural and select, a check for missing keys | [recipes](references/recipes.md) | `@clarity-js/i18n` |
| A whole server: pages, loaders, API routes, redirects, streaming, prerender | [recipes](references/recipes.md) | `@clarity-js/ssr` |
| Tests | [recipes](references/recipes.md) | `/test`, or `@clarity-js/testing` (queries by role, a person's clicks) |
| A record of what agents did that can be verified; a security pass before shipping | [recipes](references/recipes.md) | `@clarity-js/ai`, `@clarity-js/secure` |
| A game loop, input, rules that can be replayed | [language](references/language.md) §12 and §13 | `/game-loop` `/input` `/sim` `/replay` |
| Bodies that fall, stack and collide; a character that walks among them | [language](references/language.md) §27 | `/physics`, and `<Body>` from `@clarity-js/gl` |
| Your own interface on a surface of a 3D scene; decals; solid letters | [language](references/language.md) §28 | `<Panel>`, `<Decal>`, `textShape` from `@clarity-js/gl` |
| Anything 3D | the `clarity-gl` skill | `@clarity-js/gl` |
| A whole game, start to shipped | the `clarity-game` skill | — |
| A game from one sentence, played by bots before it is handed over (puzzle-grid, platformer) | [language](references/language.md) §30 | `npx clarity game new`, `@clarity-js/engine` |
| Buttons, fields, a dialog, tabs, a menu, toasts, a table: ready-made and accessible | [language](references/language.md) §21 | `@clarity-js/ui` |
| Types in a component (a TypeScript project), and checking them | [language](references/language.md) §22 | — |
| A component written for React, Vue or Svelte, or a three.js scene | [porting](references/porting.md) | `npx @clarity-js/port` ports React and three.js by rule: run it first |

## The order to work in

1. **Say back what you will build** in one or two sentences, and what the page's agent contract
   will allow. Then build; do not ask the person to choose between things they have no way to judge.
2. **One component per concern**, small. Start with the state and the actions, then the markup.
3. **`npx clarity check`** each file (`npx clarity check` with no file does the whole project,
   and in a TypeScript project it checks the types too). Then run it: `npm run dev`, open the page,
   use it.
4. **Test what has rules.** Rules kept in plain functions are tested without a page; a component
   is mounted in a test with `render` from `@ozsarman/clarityjs/test` under Vitest
   ([recipes](references/recipes.md), Tests). `npm test` if the project has it.
5. **Say what you checked and what you did not**: compiled, ran in a browser, tried on a phone,
   or none of those.

## When something is not there

For buttons, fields, dialogs, tabs, menus, toasts and tables, use `@clarity-js/ui`
(`npm i @clarity-js/ui`, then `import '@clarity-js/ui/styles.css'` once): do not write those
again, and do not bring a React or Vue kit. A `.clarity` file holds JavaScript; where the project
is TypeScript (it has a `tsconfig.json`, and `typescript` is installed) it may hold TypeScript:
types on parameters, state and actions, interfaces in the file ([language](references/language.md)
§22). Look for the `tsconfig.json` first: in a JavaScript project a type is a compile error. For anything the library
does not have, write the component you need: it is short. A JavaScript library that works on the DOM
(a chart, a map, an editor) is wrapped with `ref` + `onMount` + `onCleanup`
([language](references/language.md) §6 shows one). Do not add React, Vue or three.js to a Clarity project to get one
widget.
