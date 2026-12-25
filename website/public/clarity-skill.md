<!-- Made by scripts/check-skills.mjs from skills/clarity. Do not edit: change the skill and run it with --write. -->

> **For an AI assistant.** This file is everything you need to build with Clarity.js for someone
> who has not learnt it: the skill, then its three references (recipes, porting, the whole
> language). Read it before you write a line, and follow its two rules: do not invent syntax,
> and compile before you say it is done. For 3D and for whole games there are seven more
> skills: `npx skills add https://github.com/ozdemirsarman/clarity.js`.

# clarity: build with Clarity.js for someone who has not learnt it

Clarity.js is a compiled framework. A `.clarity` file holds components written in a small
language; the compiler turns them into plain JavaScript that updates the DOM through signals
(no virtual DOM). One package covers what is usually assembled from several: components,
a router, server rendering, data, forms, a game loop, and (in `@clarity-js/gl`) a 3D renderer.
A component can also say what an AI agent may read and do on the page: the `ai:` contract.

The person you are working for may never have seen this language. That is fine: you write it,
they say what they want. Two rules make that work.

1. **Do not invent syntax.** The language is small and all of it is in
   [`references/language.md`](#language). If something is not there, it does not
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
  `on:click`, `class` and `ref` then reach the button; [language](#language) §21).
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
| The whole language: every declaration, every built-in tag, the gotchas | [language](#language) §2 to §9 | — |
| Pages and routes, links, guards | [recipes](#recipes) | `@ozsarman/clarityjs/router` |
| Data from a server, with a cache; mutations | [recipes](#recipes) | `/async-state` |
| A store shared by the app; the page's title and meta | [recipes](#recipes) | `@ozsarman/clarityjs`, `/head` |
| Server rendering, static pages, forms that post to the server | [recipes](#recipes) | `/server-data` `/hydrate` `/server-actions` |
| Forms with rules, async checks and a schema | [recipes](#recipes) | `@clarity-js/forms` |
| Translations: ICU plural and select, a check for missing keys | [recipes](#recipes) | `@clarity-js/i18n` |
| A whole server: pages, loaders, API routes, redirects, streaming, prerender | [recipes](#recipes) | `@clarity-js/ssr` |
| Tests | [recipes](#recipes) | `/test`, or `@clarity-js/testing` (queries by role, a person's clicks) |
| A record of what agents did that can be verified; a security pass before shipping | [recipes](#recipes) | `@clarity-js/ai`, `@clarity-js/secure` |
| A game loop, input, rules that can be replayed | [language](#language) §12 and §13 | `/game-loop` `/input` `/sim` `/replay` |
| Bodies that fall, stack and collide; a character that walks among them | [language](#language) §27 | `/physics`, and `<Body>` from `@clarity-js/gl` |
| Your own interface on a surface of a 3D scene; decals; solid letters | [language](#language) §28 | `<Panel>`, `<Decal>`, `textShape` from `@clarity-js/gl` |
| Anything 3D | the `clarity-gl` skill | `@clarity-js/gl` |
| A whole game, start to shipped | the `clarity-game` skill | — |
| A game from one sentence, played by bots before it is handed over (puzzle-grid, platformer) | [language](#language) §30 | `npx clarity game new`, `@clarity-js/engine` |
| Buttons, fields, a dialog, tabs, a menu, toasts, a table: ready-made and accessible | [language](#language) §21 | `@clarity-js/ui` |
| Types in a component (a TypeScript project), and checking them | [language](#language) §22 | — |
| A component written for React, Vue or Svelte, or a three.js scene | [porting](#porting) | `npx @clarity-js/port` ports React and three.js by rule: run it first |

## The order to work in

1. **Say back what you will build** in one or two sentences, and what the page's agent contract
   will allow. Then build; do not ask the person to choose between things they have no way to judge.
2. **One component per concern**, small. Start with the state and the actions, then the markup.
3. **`npx clarity check`** each file (`npx clarity check` with no file does the whole project,
   and in a TypeScript project it checks the types too). Then run it: `npm run dev`, open the page,
   use it.
4. **Test what has rules.** Rules kept in plain functions are tested without a page; a component
   is mounted in a test with `render` from `@ozsarman/clarityjs/test` under Vitest
   ([recipes](#recipes), Tests). `npm test` if the project has it.
5. **Say what you checked and what you did not**: compiled, ran in a browser, tried on a phone,
   or none of those.

## When something is not there

For buttons, fields, dialogs, tabs, menus, toasts and tables, use `@clarity-js/ui`
(`npm i @clarity-js/ui`, then `import '@clarity-js/ui/styles.css'` once): do not write those
again, and do not bring a React or Vue kit. A `.clarity` file holds JavaScript; where the project
is TypeScript (it has a `tsconfig.json`, and `typescript` is installed) it may hold TypeScript:
types on parameters, state and actions, interfaces in the file ([language](#language)
§22). Look for the `tsconfig.json` first: in a JavaScript project a type is a compile error. For anything the library
does not have, write the component you need: it is short. A JavaScript library that works on the DOM
(a chart, a map, an editor) is wrapped with `ref` + `onMount` + `onCleanup`
([language](#language) §6 shows one). Do not add React, Vue or three.js to a Clarity project to get one
widget.

---

<a id="recipes"></a>

# Recipes: the app around the components

Short, working shapes for what an app needs besides components. Every import below is a real
export of `@ozsarman/clarityjs` 1.0 (a test in the repository checks them). The language itself
is in [`language.md`](#language).

## Pages and routes

File-based: a file under `pages/` is a route.

```
pages/
  index.clarity            ->  /
  about.clarity            ->  /about
  blog/[slug].clarity      ->  /blog/:slug
  not-found.clarity        ->  the 404 page
```

```js
// vite.config.js
import clarity from '@ozsarman/clarityjs/vite'
export default { plugins: [clarity({ scanPages: true })] }

// src/main.js
import { mount } from '@ozsarman/clarityjs'
import { Routes } from 'virtual:clarity-pages'
mount(Routes, document.getElementById('app'))
```

A page with a parameter takes `params`:

```clarity
component Post(params) {
  render {
    <article>
      <h1>Post: { params.slug }</h1>
    </article>
  }
}
```

Links and moving on from code:

```clarity
import { Link, navigate } from '@ozsarman/clarityjs/router'

component Menu() {
  action leave() { navigate("/") }
  render {
    <nav>
      <Link to="/about" class="nav">About</Link>
      <button on:click={ leave() }>Home</button>
    </nav>
  }
}
```

`currentPath`, `currentQuery` and `routeParams` are signals; `beforeEnter(fn)` is a guard;
`back()` and `forward()` move through history. By hand, without files: `<Route path="/u/:id">`
inside the markup.

## Data from a server

A query keeps what it fetched, shares it between components and fetches again when it is stale.

```clarity
import { createQuery } from '@ozsarman/clarityjs/async-state'

component Users() {
  const users = createQuery(() => fetch("/api/users").then((r) => r.json()))

  render {
    <section>
      <when test={ users.loading.get() }>
        <p>Loading…</p>
        <else>
          <list items={ users.data.get() || [] } key="id">
            <p>{ item.name }</p>
          </list>
        </else>
      </when>
      <button on:click={ users.refetch() }>Again</button>
    </section>
  }
}
```

`users.error.get()`, `users.stale.get()`, `users.mutate(next, { revalidate: true })` (show it now,
confirm with the server), `users.invalidate()`. `createMutation(fn)` is the same for POST, PUT
and DELETE.

For one component that only needs a list once, `async state` is enough: `async state users = []`
gives `usersLoading` and `usersError` as well; fill them in `onMount`.

## State shared by the whole app

```js
// stores/cart.js
import { createStore } from '@ozsarman/clarityjs'

export const useCart = createStore('cart', {
  state: () => ({ items: [] }),
  getters: { count: (state) => state.items.length },
  actions: { add(item) { this.items = [...this.items, item] } },
})
```

In a component: `const cart = useCart()`, then `cart.count`, `cart.add(x)`, `cart.$reset()`.
For a value handed down one subtree, use `createContext` / `<Provider ctx={ C } value={ v }>` /
`useContext(C)`.

## The page's title and meta

```js
import { useHead } from '@ozsarman/clarityjs/head'
// in a component body:
useHead({ title: () => `${product.name} — My Shop`, og: { image: product.picture } })
```

## Server rendering

```js
import { renderToDocumentWithData } from '@ozsarman/clarityjs/server-data'
import { Posts } from './pages/posts.clarity'

app.get('/posts', async (req, res) => {
  res.send(await renderToDocumentWithData(Posts, { ctx: { db: req.db }, clientScript: '/assets/main.js' }))
})
```

In the component, `const posts = useServerData('posts', () => fetch('/api/posts').then((r) => r.json()))`
(from `@ozsarman/clarityjs/server-data`): fetched on the server, embedded in the page, not
fetched again in the browser. In the browser: `hydrateRoot(container, App)` from
`@ozsarman/clarityjs/hydrate`. `npm create clarity@latest my-app -- --ssr` sets all of this up.

Static pages: `npx clarity ssg pages/ --out dist --base https://mysite.com`.

A whole server — pages with their loaders, API routes, server actions, redirects and 404s, one
handler in the Web standard for Node, Bun, Deno, Workers and Hono — is `@clarity-js/ssr`:

```js
// pages/blog/[slug].js: a page module may export the page, a loader, head tags, and GET/POST… handlers
import { notFound } from '@clarity-js/ssr'
export { default } from './Post.clarity'
export async function loader(ctx) {        // ctx.params, ctx.query, ctx.cookies, ctx.locals, ctx.setHeader
  const post = await db.post(ctx.params.slug)
  if (!post) throw notFound()              // also: throw redirect('/login')
  return post                              // the page gets it as `data`
}
```

```js
// server.js
import { createHandler } from '@clarity-js/ssr'
import { serve, scanRoutes } from '@clarity-js/ssr/node'
const handler = createHandler({ routes: await scanRoutes('dist/server/pages'), document: { title: 'Shop', clientScript: '/assets/app.js' } })
serve(handler, { port: 3000 })             // Bun, Deno, Workers: export default { fetch: handler }
```

## A form that posts to the server

```clarity
import { useServerAction, createServerClient } from '@ozsarman/clarityjs/server-actions'

component NewTodo() {
  const server = createServerClient()
  const add = useServerAction(server, "todo/create")

  render {
    <form action={ add }>
      <input name="title" required />
      <button type="submit" disabled={ add.loading.get() }>Add</button>
      <when test={ add.error.get() }>
        <p class="error">{ add.error.get().message }</p>
      </when>
    </form>
  }
}
```

A form whose `action` is a server action does not reload the page: on submit its fields are
sent as one object (`{ title: "…" }`). `add.loading`, `add.error` and `add.data` are signals;
`add.execute(input)` calls it from code.

On the server, in a file the browser never loads:

```js
import { defineServerAction, createActionRouter } from '@ozsarman/clarityjs/server-actions'

defineServerAction('todo/create', async (input) => {
  if (!input.title) throw new Error('A todo needs a title')
  return { id: Date.now(), title: input.title }
})

const actions = createActionRouter()
app.post('/_clarity/actions/:name', actions.express())      // Express, Fastify
// export default { fetch: actions.fetch() }                // Bun, Deno, Workers
```

## A form with rules

`@clarity-js/forms`: each field is a signal to bind, with its error, whether it was touched, and
whether an async rule is still checking; the form adds them up.

```clarity
import { createForm, required, email, minLength } from '@clarity-js/forms'

component SignUp() {
  const form = createForm({
    fields: {
      email: { initial: "", rules: [required(), email()] },
      password: { initial: "", rules: [required(), minLength(8)] },
    },
    onSubmit: (values) => createAccount(values),
  })
  const mail = form.fields.email

  render {
    <form on:submit={ form.submit }>
      <input type="email" bind:value={ mail.value } on:blur={ mail.touch() } />
      <when test={ mail.shownError.get() }>
        <p class="error">{ mail.shownError.get() }</p>
      </when>
      <button type="submit" disabled={ form.submitting.get() }>Sign up</button>
    </form>
  }
}
```

`shownError` stays empty until the field was touched or the form submitted; `form.valid`,
`form.values`, `form.dirty`, `form.submitting` are signals. Rules: `required`, `minLength`,
`maxLength`, `email`, `url`, `pattern`, `min`, `max`, `matches('password')`, `custom(test, message)`,
`asyncRule(test, message, { debounce })`. `schema:` takes a Zod, Valibot, ArkType or Yup schema
instead. A server's `{ errors: { email: '…' } }` answer lands on the fields.

## Translations

```js
import { createI18n } from '@clarity-js/i18n'
export const i18n = createI18n({
  locale: 'en', fallbackLocale: 'en',
  messages: { en: { inbox: '{n, plural, =0 {No mail} one {# message} other {# messages}}' } },
})
```

In a component, `{ t('inbox', { n: count }) }` (import `t` from `@clarity-js/i18n`) changes with
the locale: `await i18n.setLocale('tr')`. Messages are ICU (plural, select, selectordinal, number,
date); plain `'Hello {name}'` works too. `npx clarity-i18n check --src src --locales locales` fails
when a locale lacks a key the code uses.

## Tests

Vitest runs tests through the project's own Vite config, so a test imports a `.clarity` file
like any other module. `npm create clarity@latest my-app -- --testing` sets this up; by hand:
`npm i -D vitest jsdom`, `"test": "vitest run"` in `package.json`, and

```js
// vite.config.js
import { defineConfig } from 'vitest/config'
import clarity from '@ozsarman/clarityjs/vite'

export default defineConfig({
  plugins: [clarity()],
  test: { environment: 'jsdom' },
})
```

```js
// test/counter.test.js
import { test, expect, afterEach } from 'vitest'
import { render, query, click, type, cleanup } from '@ozsarman/clarityjs/test'
import { Counter } from '../src/Counter.clarity'

afterEach(cleanup)

test('a click counts', () => {
  const { container } = render(Counter, { start: 2 })
  click(query(container, 'button'))
  expect(container.textContent).toContain('3')
})
```

`type(input, "text")` fills a field, `keyEvent(el, "keydown", "Enter")` presses a key,
`waitFor(() => …)` waits for something that comes later. Rules kept in plain functions
(prices, scores, a game's step) are tested with no page at all, and that is the better place
for them. Without Vitest, `await setupDOM()` from the same module gives plain Node a page
(it needs `jsdom`), for components compiled beforehand.

`@clarity-js/testing` finds things the way a person does and needs no bundler:

```js
// node --import @clarity-js/testing/register --test   (compiles .clarity imports, gives a document)
import { render, screen, user } from '@clarity-js/testing'
import { Counter } from '../src/Counter.clarity'

test('a click counts', async () => {
  render(Counter, { start: 2 })
  await user.click(screen.getByRole('button', { name: 'Add one' }))
  assert.equal(screen.getByRole('status').textContent, '3')
})
```

Queries: `getBy`/`queryBy`/`findBy` (and `All`) × `Role`, `Text`, `LabelText`, `PlaceholderText`,
`DisplayValue`, `AltText`, `Title`, `TestId`. `user`: `click`, `type` (with `{Enter}`), `clear`,
`selectOptions`, `tab`, `hover`, `upload`.

## Letting an agent in

```js
// src/main.js
import { connectAgent } from '@ozsarman/clarityjs/agent'
connectAgent()                         // does nothing until the page is opened with ?agent
```

```sh
npx clarity mcp --open http://localhost:5173
```

The agent sees the components that have an `ai:` contract, what each lets it read and what
each lets it do. `getAIAuditLog()` (from `@ozsarman/clarityjs`) is the record of what it did
and of what it was refused. To keep that record so it can be trusted, `@clarity-js/ai`:

```js
import { attachSignedAudit } from '@clarity-js/ai'
const audit = attachSignedAudit({ key: sessionKey })   // each entry hashed with the one before it
// later: audit.verify(), or send audit.export() to the server and check it there
// with verifyChain from '@clarity-js/ai/verify'
```

Before shipping a page that holds anything secret: `npx clarity-secure check src` (from
`@clarity-js/secure`) fails when an `ai:forbidden` field reaches `render()` or a component writes
`innerHTML`; `npx clarity-secure build src` keeps forbidden fields' written values out of the bundle.

---

<a id="porting"></a>

# Porting to Clarity.js from React, Vue or Svelte

**From React or three.js, run the tool first.** `npx @clarity-js/port src/` ports React
components, React Three Fiber scenes and three.js scene scripts by rule (`references/language.md`
§23): it writes a `.clarity` file beside each source, compiles and lints it, and lists what no
rule reached. Each of those is a `// TODO(port):` remark in the file, with the line of the
original. Finish those with the table below; do not port by hand what a rule already ports. Then
read each file once:

- A `<name>Before` constant at the top of an action keeps what React did (a read after a set gave
  the old value). If the new value was meant, read the state and delete the line.
- An `own…` name (`ownRows`) is the component's own `rows`, moved out of the way of a prop that
  is called `rows`: give it a name that says what it is.
- Parameters the tool left without types (their type lives in another file): write them.
- A ported scene stands in a `<div>` as tall as the window (a three.js script) or fills the
  element it is in (React Three Fiber): give it the size the page wants.
- Light strengths are not on the same scale as three.js's. Look at the picture and adjust.
- A statement kept as a comment in a ported scene names something that is not in it (an object
  made in a loop, a raycaster, a material's setting): write it as a `<list>` of `<Mesh>`, as
  `on:click` on the mesh, or as a prop bound to a `state` (the `clarity-gl` skill).

From Vue or Svelte, and for what the tool leaves: port the behaviour, not the lines. Read the
component, list its state, what is derived from it, what happens on each event and what it
fetches; then write that as a `.clarity` component.

| In React | In Vue | In Svelte 5 | In Clarity |
|---|---|---|---|
| `const [n, setN] = useState(0)` | `const n = ref(0)` | `let n = $state(0)` | `state n = 0`, then `n = n + 1` |
| `useMemo(() => a * 2, [a])` | `computed(() => a.value * 2)` | `$derived(a * 2)` | `computed twice = a * 2` |
| `useEffect(() => { … }, [a])` | `watch(a, …)` | `$effect(() => { … })` | `effect on (a) { … }`, or `effect { … }` to follow whatever it reads |
| `useEffect(() => { start(); return stop }, [])` | `onMounted` / `onUnmounted` | `onMount` | `onMount { … }` and `onCleanup { … }` |
| `useRef()` on an element | `ref` + `ref="el"` | `bind:this` | `ref el`, then `<input ref={ el } />` |
| `props.title` | `defineProps` | `$props()` | `component Card(title)` |
| `{ ok && <p>…</p> }` | `v-if` | `{#if ok}` | `<when test={ ok }>…</when>` |
| `{ ok ? <A/> : <B/> }` | `v-if` / `v-else` | `{:else}` | `<when test={ ok }><A /><else><B /></else></when>` |
| `items.map((it) => <li key={it.id}>…</li>)` | `v-for` | `{#each items as it (it.id)}` | `<list items={ items } key="id"><li>{ item.name }</li></list>` |
| `onClick={() => save(id)}` | `@click="save(id)"` | `onclick={() => save(id)}` | `on:click={ save(id) }` |
| `value={v} onChange={e => setV(e.target.value)}` | `v-model="v"` | `bind:value={v}` | `bind:value={ v }` |
| `className={cx("btn", on && "on")}` | `:class="{ on }"` | `class:on` | `class={ ["btn", on && "on"] }` or `class={ { on } }` |
| `children` | `<slot />` | `{@render children()}` | `<slot />` |
| context | `provide` / `inject` | `setContext` | `createContext`, `<Provider ctx={ C } value={ v }>`, `useContext(C)` |
| an error boundary class | `onErrorCaptured` | `<svelte:boundary>` | `<catch fallback={ "Something broke" }>…</catch>` |
| `createPortal` | `<Teleport>` | — | `<portal target="#modal">…</portal>` |
| React Query / SWR | Pinia Colada | — | `createQuery`, `createMutation` |
| Zustand / Redux | Pinia | stores | `createStore` |
| React Router | Vue Router | SvelteKit routes | files under `pages/`, `<Link>`, `navigate()` |
| Next.js server actions | Nuxt server routes | form actions | `defineServerAction`, `useServerAction` |
| React Three Fiber + three.js | TresJS | Threlte | `<Scene>` and `<Mesh>` from `@clarity-js/gl` (the `clarity-gl` skill); from React Three Fiber and three.js, `npx @clarity-js/port` writes them |

What does not carry over:

- **No hooks rules, no dependency arrays to keep right.** `computed` and `effect { }` follow
  what they read.
- **No `key` prop on elements**: the key is on `<list>`.
- **A handler is a statement, not a function you must wrap**: `on:click={ n++ }`. Passing a
  function (`on:click={ save }`) works too and gets the event.
- **Component libraries do not come along.** For buttons, fields, dialogs, tabs, menus, toasts
  and tables use `@clarity-js/ui` (`references/language.md` §21); rewrite what else the page uses;
  wrap a DOM library (a chart, a map) with `ref`, `onMount` and `onCleanup`.
- **TypeScript comes along where the project is TypeScript** (a `tsconfig.json`, and `typescript`
  installed; `references/language.md` §22): a props interface becomes the parameters' types
  (`component Card(title: string, tone?: Tone)`), `useState<Row | null>(null)` becomes
  `state row: Row | null = null`, a typed handler a typed `action`. In a JavaScript project leave
  the types out, or keep them in `.ts` modules beside the component.

After porting: give the component an `ai:` contract. It is the one thing the original could not say.

---

<a id="language"></a>

# Clarity.js — LLM Context File (llms.txt)

> Single-file, complete reference for writing **`.clarity`** components correctly from scratch.
> Package: `@ozsarman/clarityjs` v1.23.0 (sections 12 to 34 list what is new in 0.12, 0.13, 0.14, 0.15, 0.16, 0.17, 1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 1.10, 1.11, 1.12 to 1.16, 1.17, 1.18 to 1.22 and 1.23). AI-native, permission-aware frontend framework + DSL.
> If you read only this file, you can write valid Clarity. Do not invent APIs not listed here.
> The app around the components (routes, data from a server, server rendering, forms, tests) and a
> porting table from React, Vue and Svelte are in the `clarity` skill: this file plus those, as one
> file, is https://clarity-js.com/clarity-skill.txt (in an installed project:
> `node_modules/@ozsarman/clarityjs/skills/clarity/`).

---

## 0. What Clarity is (one paragraph)

Clarity is a compiled UI framework. You write `.clarity` files in a small DSL; the compiler turns
them into plain JavaScript that drives the DOM with fine-grained **signals** (no virtual DOM, no
diffing). Its signature feature: components declare, at the source level, what AI agents may **read**,
**act on**, and **never touch** (`ai:readable` / `ai:actionable` / `ai:forbidden`). Reactivity model is
signal-based like Solid/Svelte 5: `state` is a writable signal, `computed` is a derived signal, and the
DOM updates surgically when signals change.

---

## 1. File type & compiling

- Extension: **`.clarity`**
- Compile programmatically:
  ```js
  import { compile } from '@ozsarman/clarityjs';
  const { code, map, dts, ast, tokens } = compile(source, { filename: 'X.clarity', types: true });
  // code = JS string. Pass { types:true } to also get a .d.ts (dts).
  ```
- Compile via CLI: `clarity build File.clarity` (or `clarity build dir/` for a whole folder).
- Vite plugin: `import clarity from '@ozsarman/clarityjs/vite'`.
- Runtime primitives (if you ever need them in raw JS): `signal, computed, effect, batch, mount, h`
  exported from `@ozsarman/clarityjs`.

---

## 2. Component anatomy (THE most important section)

A file is zero or more `import`s followed by one or more `component` blocks.

```clarity
component Name(propA, propB) {          // props are declared as parameters, passed as named attributes
  // ── declarations (any order, but all BEFORE render) ──
  state count = 0                        // writable reactive signal
  async state users = []                 // auto-creates usersLoading + usersError signals
  computed doubled = count * 2           // derived signal, auto-tracks deps
  ref inputEl                            // signal(null), auto-bound to a DOM node via ref={inputEl}
  const TAX = 0.2                        // 0.10: plain JS declarations (const/let/function/class) are locals
  function fmt(n) { return n.toFixed(2) }
  action increment(by) { count = count + (by ?? 1) }   // a named handler: on:click={ increment() }; also what an agent may invoke

  ai:readable   = [count, doubled]       // state an AI agent may READ
  ai:actionable = [increment]            // handlers/actions an AI agent may INVOKE
  ai:forbidden  = [secretToken]          // state an AI agent must NEVER see

  effect on (count) {                    // re-runs ONLY when a listed dep changes (body reads are untracked)
    console.log("count is", count)
  }
  effect { document.title = `${count}` }  // 0.10: auto-tracking effect — re-runs when anything it reads changes

  onMount {                              // runs once after the component (incl. <when>/<list> content) is in the document
    // start timers, fetch, init 3rd-party libs here
    // 0.10: `return () => …` registers a cleanup
  }

  onCleanup {                            // runs on unmount — clear timers, destroy libs here
    // teardown
  }

  style {                                // component-scoped CSS (multiple style{} blocks allowed)
    .name-box { padding: 12px; }
  }

  render {                               // REQUIRED. Exactly one root expression of JSX-like markup.
    <div class="name-box">{ count }</div>
  }
}
```

### Declaration reference

| Declaration | Syntax | Notes |
|---|---|---|
| State | `state x = expr` | Writable signal. Read/assign as a plain variable: `x`, `x = x + 1`. |
| Async state | `async state x = []` | ALSO creates `xLoading` (bool, starts true) and `xError` (string, starts "") — assign them yourself in fetch `.then/.catch`. |
| Computed | `computed y = expr` | Read-only derived signal. Auto-tracks any signals used in `expr`. Never assign to it. |
| Deferred | `deferred y = expr` | **1.11.** A computed that lags: takes each new value at low priority (after typing and clicks); `y.pending` is true while it is behind. |
| Ref | `ref el` | Creates `signal(null)`. Bind with `<tag ref={el} />`. Then use `el.focus()`, `el.value`, `el.scrollIntoView()`, `el.getContext('2d')`, etc. |
| Effect | `effect on (a, b) { ... }` | Re-runs only when a listed dep changes; reads inside the body do not subscribe. |
| Auto effect | `effect { ... }` | **0.10.** Re-runs whenever any signal it reads changes. |
| JS declarations | `const x = …` / `let t = null` / `function f() {}` | **0.10.** Plain locals in the component body (not reactive). Use `let timer` for interval handles. |
| Action | `action name(a, b) { ... }` / `action async name() { ... }` | Component function; AI-callable when listed in `ai:actionable` (actions are always callable by `act()`). |
| onMount | `onMount { ... }` | After insertion into DOM. Use for fetch, timers, canvas/chart libs. |
| onCleanup | `onCleanup { ... }` | On unmount. Pair every timer/listener/lib instance created in onMount with teardown here. |
| AI readable | `ai:readable = [a, b]` | List of state signals exposed to AI agents (read). |
| AI actionable | `ai:actionable = [fn1, fn2]` | List of actions/handlers an AI agent may call. |
| AI forbidden | `ai:forbidden = [secret]` | Never exposed to AI. Highest priority — overrides readable. |
| Style | `style { ...css... }` | Scoped to the component. You may have several `style{}` blocks. |
| Server | `server { ... }` | Advanced: server-only code block. Not needed for client components. |
| Render | `render { <jsx> }` | Required; the template. One root element. |

---

## 3. Template (JSX-like) syntax

Inside `render { ... }`:

- **Interpolation**: `{ expr }` — any JavaScript expression (parsed by acorn): `{ user.name }`, `{ a + b }`,
  `{ ok ? "Y" : "N" }`, template literals, `{ u?.name ?? "anon" }`, `{ s.replace(/-/g, " ") }`,
  `{ Math.max(...xs) }`, `{ typeof v }`. `null`/`undefined` render nothing; a DOM Node is inserted.
  Invalid JS is a compile error with line/col (never silently `null`).
- **Text vs expression**: bare text is literal; wrap dynamic values in `{ }`. Both `Label` and
  `{ "Label" }` work. Text may contain apostrophes, URLs and HTML entities (`Don't`, `https://x`,
  `&copy;`, `&#8226;`). `{/* comment */}` and `<!-- comment -->` render nothing.
- **Whitespace**: HTML-like. Runs collapse to one space; indentation-only text between tags is
  dropped; a single space between `{ a }` and an inline element on the same line is kept.
- **Attributes**: `class="..."`, `id="..."`, `type="range"`, etc. Dynamic attr via `{ }`:
  `style={ \`width:${pct}%\` }` or `style={ { width: pct + "%" } }`, `disabled={ isBusy }`,
  `class={ ["btn", active && "on"] }` / `class={ { on: active } }`. `null`/`false` removes an attribute;
  `value`/`checked` are set as DOM properties; `href`/`src` with `javascript:` URLs are blanked.
  Void elements need no `/>` (`<br>`, `<input …>`); mismatched closing tags are compile errors.
- **SVG**: `<svg>` subtrees (and SVG-only component roots like `<circle>`) are created in the SVG
  namespace; `<foreignObject>` switches back to HTML.
- **Two-way binding**: `bind:value={x}` on inputs/selects/range/checkbox. Updates `x` on user input.
- **Events**: `on:click={ stmt }`, `on:input={ text = e.target.value }` (`e` is the event),
  `on:click={ (e) => save(e) }` or `on:click={ save }` (function values/references are called with
  the event — **0.10**). Modifiers: `.prevent .stop .self .enter .escape .space .tab .up .down`.
  - **Multiple statements in one handler are separated by COMMAS** (not semicolons):
    `on:click={ count = count + 1, log = "clicked" }`
- **Conditionals**: `<when test={expr}> ...markup... <else> ...otherwise... </else> </when>`
  (`cond=` is accepted too). The branch is re-created only when the condition's truthiness flips;
  everything inside it (effects, nested components, their onCleanup) is disposed when it goes away.
- **Lists**: `<list items={arr} key="id"> ...markup using item... </list>`
  - The loop variable is **`item`** (rename with `as="todo"`); `index="i"` exposes the row index (**0.10**).
  - `key` names the unique field (`key="id"`, `key="user.id"`) or is an expression (`key={item.id}`);
    without it rows are keyed by item identity. Rows are moved, not re-created, and a row whose key
    is unchanged updates in place. `items={ todos.filter(t => !t.done) }` works.
  - Example:
    ```clarity
    <list items={todos} key="id">
      <div class="row">{ item.text }</div>
    </list>
    ```
- **Children / composition**: define a slot with `<slot />` in the child component; pass markup
  between tags when using it. A component that wraps one element takes the caller's other
  attributes with a rest parameter and hands them on: `component Chip(tone, ...rest)` +
  `<button {...rest}>` (1.3, section 21).
- **Using child components**: `<Badge label="Hi" color="#f00" />` — props map to params by NAME
  (`component Badge(label, color)`), passed as attributes. Dynamic prop: `value={count}` (passed
  live); a derived expression `value={count * 2}` is passed as a computed — the child always reads
  the current value.
- **Other built-ins**: `<catch fallback={"Oops"}>…</catch>` (error boundary), `<Provider ctx={C}
  value={v}>…</Provider>` + `useContext(C)` (survives later `<when>`/`<list>` re-renders),
  `<portal target="#modal">…</portal>`, `<Component is={comp} />`, `<Route path="/u/:id">`,
  `<Link to="/about" class="nav">` (pushState, `aria-current="page"` when active).

---

## 4. Reactivity rules (avoid the common traps)

- `state` and `computed` are read like plain variables in expressions; the compiler tracks them.
  Scoping is real JS scoping: a local/param with the same name shadows the state.
- Assign to `state` to update: `count = count + 1`, `count++`, `count *= 2`, `name ??= "x"` all work.
- Calling methods on a state value works: `chart && chart.update()`, `stops.forEach(f => f())`.
- The explicit signal API is also allowed: `count.get()`, `count.set(v)`, `count.update(fn)`,
  `count.peek()` (`m.get(k)` / `m.set(k, v)` on a Map held in state still call the Map).
- `state c = someProp` copies the prop's current value.
- **Arrays and objects in `state` can be changed in place (0.11) or replaced.** Both update the view:
  - in place: `cards.push(newCard)`, `cards.splice(i, 1)`, `cards[i].col = "done"`, `user.name = n`,
    `m.set(k, v)`, `tags.add(t)`, `delete cfg.k`, `pos.x++`. Inside `<list>`, `item.done = true`
    updates the row and the list's source state.
  - replaced: `cards = [...cards, newCard]`, `cards = cards.filter(c => c.id !== id)`,
    `cards = cards.map(c => c.id === id ? { ...c, col: "done" } : c)`
  - The compiler sees a change where the state's name starts the chain (`cards[i].col = …`). A change
    made through another reference (a helper in a plain `.js` module that was handed the array) is
    not seen: assign the result back (`cards = sort(cards)`).
- Never assign to a `computed`.
- In `effect on (...)`, list the signals you depend on inside the parentheses (or use `effect { }`).
- Updates are glitch-free: an effect never sees a stale computed and runs once per change.

---

## 5. AI permission directives (the differentiator)

```clarity
ai:readable   = [name, email, role]   // agent may read these
ai:actionable = [promote, resetLog]   // agent may call these actions
ai:forbidden  = [balance, apiToken]   // agent may NEVER read these (wins over readable)
```
These compile into runtime metadata so an AI runtime bridge can introspect a component
(`aiQuery(element)`) and is prevented from reading forbidden fields or calling non-actionable code.
- Several `ai:*` lines of the same kind are merged.
- `ai:readable = [user.name]` exposes only that field (never the whole `user`).
- A name that is both readable and forbidden (or a readable object containing a forbidden path)
  is a **compile error**. Computeds derived from forbidden state are forbidden too.
- Inside agent calls (`act()`), forbidden state cannot be read or written — also after an
  `await` in an async action. The app's own rendering is never blocked by an agent action.
- `read()` and `snapshot()` return copies, so an agent cannot change state by mutating a value
  it read.
- **0.13: `ai:actionable` is the whole list.** `act()` runs only what is listed there. An
  `action` that is not listed is the page's own: calling it through the contract throws, runs
  nothing, and leaves an `unknown_action` entry (`reason: 'not in ai:actionable'`) in the audit
  trail. A component with no `ai:actionable` line offers agents no actions. List every action an
  agent may call.
Audit helpers exported from the package: `getAIAuditLog()`, `clearAIAuditLog()`, `onAIAction(cb)`.

---

## 6. Complete worked example (copy this mental model)

```clarity
component Counter(start) {
  state count = start
  computed parity = count % 2 === 0 ? "even" : "odd"

  ai:readable   = [count, parity]
  ai:actionable = [increment, reset]

  action increment() { count = count + 1 }
  action reset() { count = start }

  style {
    .counter { display:flex; gap:8px; align-items:center; }
    .val { font-size:2rem; font-weight:700; }
  }

  render {
    <div class="counter">
      <button on:click={ count = count - 1 }>{ "−" }</button>
      <span class="val">{ count }</span>
      <button on:click={ increment() }>{ "+" }</button>
      <button on:click={ reset() }>Reset</button>
      <span>{ parity }</span>
      <when cond={ count > 10 }>
        <strong>{ "High!" }</strong>
      </when>
    </div>
  }
}
```

Wrapping a canvas-based 3rd-party library (e.g. Chart.js) — the lifecycle pattern:

```clarity
component LineChart(series) {
  ref canvasEl
  state chart = null

  onMount {
    chart = new Chart(canvasEl, { type: "line", data: series })
  }
  effect on (series) {
    chart && (chart.data = series, chart.update())
  }
  onCleanup {
    chart && chart.destroy()
  }

  render {
    <canvas ref={canvasEl}></canvas>
  }
}
```

---

## 7. Type story

- **A component may be written in TypeScript** (1.4): typed parameters, state, computed, refs and
  actions, interfaces in the file, and `clarity check` checks the types of the whole project,
  components included. Section 22 has all of it. It is on where the project is TypeScript (a
  `tsconfig.json`, and `typescript` installed); anywhere else a component is JavaScript.
- The compiler can emit a `.d.ts` per file: `compile(src, { types: true }).dts`, or `clarity types File.clarity`.
- In a JavaScript project nothing is asked of you: write no types.

---

## 8. Gotchas checklist (read before you write)

1. Multiple statements in an event handler use **commas**, not semicolons.
2. `<else>` lives inside `<when>`: `<when test={x}>…<else>…</else></when>`.
3. List loop variable is **`item`** (or `as="name"`); use `index="i"` for the index.
4. `render` takes **one** root element.
5. Arrays/objects in `state` update the view when changed in place (`list.push(x)`, `obj.k = v`) or
   replaced. A change made by code outside the component (a helper in a `.js` module) must be assigned back.
6. Props are **positional params** on `component Name(a, b)`, passed as **named attributes**.
7. `async state x` gives you `xLoading` and `xError` for free — use them, don't redeclare.
8. Pair `onMount` resource creation with `onCleanup` teardown (timers, listeners, lib instances).
9. `ref` gives a real DOM node after mount; access it in handlers/onMount, not at top level.
10. Don't assign to `computed`.

## 9. Reserved words (0.10 — only at the start of a component-body declaration)

DSL keywords (`state`, `computed`, `deferred`, `effect`, `render`, `action`, `ai`, `style`, `server`, `ref`,
`onMount`, `onCleanup`, `beforeMount`, `data`, …) are only special where a component-body
declaration starts. Everywhere else — props, variables, parameters, object keys, member names —
they are ordinary JavaScript identifiers: `component C(data)`, `const state = …`, `obj.data` all
work. Computed keys `{ [expr]: v }` work too (all of modern JS is supported inside `{ }` and in
action / effect / lifecycle bodies).

**3rd-party libraries (Chart.js, etc.) now work inline** — `data:` config keys and `.data`
access compile directly:

```clarity
component LineChart(series) {
  ref el
  state chart = null
  onMount  { chart = new Chart(el, { type: "line", data: { datasets: [] } }) }
  effect on (series) { if (chart) { chart.data = series; chart.update() } }
  onCleanup { if (chart) chart.destroy() }
  render { <canvas ref={el}></canvas> }
}
```
(A plain-JS adapter module is still a fine pattern for large lib configs, but no longer required.)

## 10. Compiler quirks — FIXED in v0.8.1

The patterns that previously needed workarounds now compile correctly:

- ✅ **Bare `return`** (`if (x) return`) — emits valid JS. Use it freely.
- ✅ **Object-literal arrow bodies** — `arr.map(e => ({ ...e, k: v }))` compiles to a correct
  parenthesised object (object spread `...e` is supported).
- ✅ **Boolean attributes** — `disabled={ !ok }`, `checked={x}` toggle the attribute's presence
  (falsy → removed), so the element actually enables/disables.
- ✅ **Props inside a child `computed`** — `component Spark(series){ computed pts = series.map(…) }`
  now unwraps the prop signal automatically, same as local state.
- ✅ **AI contracts without `onMount`** — a component declaring `ai:readable/forbidden` with no
  `onMount` is still found by `aiDiscover()`.

Remaining nit: declare interval handles — `let timer = null` (0.10) or `state timer = 0` — rather than
assigning an undeclared `timer` (an undeclared assignment throws in a strict module).

## 11. 0.10 compiler notes

- Embedded JavaScript is parsed with acorn; expression nodes in `compile().ast` are ESTree
  (`BinaryExpression`, `ConditionalExpression`, …).
- `import X from "…"`, `import { a as b } from "…"`, `import * as ns from "…"` all work.
- Scoped `style { }` rules also match the component root (`.card` on the root element) and the
  scope class includes a hash of the file path (`_c-Card-1a2b3c`); `@keyframes` are untouched.

## 12. New in 0.12

**Frame clock** (`@ozsarman/clarityjs/game-loop`):
```clarity
import { frame, clock } from '@ozsarman/clarityjs/game-loop'
component Mover() {
  state x = 0
  onMount { frame((dt) => { x += 60 * dt }) }   // one shared rAF loop; stops on unmount
  render { <div style={ `transform:translateX(${x}px)` }>{ "→" }</div> }
}
// clock.pause() · clock.resume() · clock.step(1/60) · clock.advance(seconds) · clock.timeScale = 0.5
```

**Input** (`@ozsarman/clarityjs/input`): `const input = createInput()` (in a component body; disposed
on unmount) → `input.axis('x')` / `input.axis('y')` computed -1…1 (arrows, WASD, left stick, on-screen
joystick), `input.key('Space')` computed boolean, `input.onPress('KeyP', fn)`, `input.joystick(el)`,
`input.pointer`, `input.gamepads`. Read inside `frame()` with `.peek()`.

**3D** (`@clarity-js/gl`: Clarity's own WebGL2 renderer, no dependencies, no three.js): components `Scene`, `Mesh`,
`Group`, `Primitive`, `AmbientLight`, `HemisphereLight`, `DirectionalLight`, `PointLight`, `SpotLight`
(`target`, `angle` in degrees to the cone's edge, `penumbra`). Eight lamps (point and spot) without asking; any number with
`<Scene manyLamps={ manyLamps }>` (the picture is cut into cells and a surface adds up the lamps of its own cell; hundreds
cost about what the few that reach a point cost). A lamp with `castShadow` throws shadows in `<Scene shadows lamps={ lampShadows }>`:
every lamp can have one (a cone takes one tile of the shadow map, a lamp that shines all round takes six; all eight lamps fit, the map
shrinking its tiles to stay within `most` texels a side, 4096); with manyLamps the casting lamps nearest the eye get the tiles.
More surfaces (each only in a page that uses it): `physical(lights, { clearcoat, clearcoatRoughness, sheen, sheenRoughness, iridescence, iridescenceIOR, iridescenceThickness /* nm */, anisotropy, anisotropyRotation, anisotropyMap, … })`,
`toon(lights, { steps, rim, rimWidth })`, `matcap(lights, { matcap })`, `normalMaterial(lights)`; a `<Mesh>` takes a maker:
`<Mesh material={ toon } params={ { steps: 3 } } color="#f80" />`. `wires(shape, angle)` → a geometry of lines (a wireframe; with an angle, an outline).
```clarity
import { Scene, Mesh, DirectionalLight } from '@clarity-js/gl'
component World() {
  state enemies = [{ id: 1, x: 0, z: 0 }]
  render {
    <Scene camera={ { position: [0, 8, 10], lookAt: [0, 0, 0] } } background="#0b1020" shadows>
      <DirectionalLight position={ [5, 10, 5] } castShadow />
      <Mesh geometry="ground" args={ [20, 20] } color="#22304a" receiveShadow />
      <list items={ enemies } key="id">
        <Mesh name={ "enemy-" + item.id } geometry="box" color="#ff6347" position={ [item.x, 0.5, item.z] } castShadow />
      </list>
    </Scene>
  }
}
```
- Every prop may be reactive; `position`/`rotation`/`scale` take `[x, y, z]`; `rotation-y={ a }` sets one axis
  (rotation is `[pitch, heading, roll]` in radians).
- `geometry`: box sphere icosahedron octahedron plane ground cylinder cone torus (or a triangle list, or a
  `Geometry`) + `args`; `material`: `standard` (lit, default), `basic` (its own colour) or one you made with
  `material({ vertex, fragment, uniforms })`; material props: `color emissive emissiveIntensity roughness
  metalness flatShading receiveShadow opacity`. Colours are hex strings (`"#ff6347"`), not CSS names.
- `<Scene>` props: `camera { fov, near, far, position, lookAt }`, `background`, `fog { color, near, far, density }`,
  `shadows`, `antialias`, `dpr`, `frameloop` (`auto` | `always` | `demand`), `effects` (a lens that draws the
  picture itself: bloom, grading), `onCreated={ (api) => … }` → `api.camera`, `api.scene`, `api.lights`,
  `api.renderer`, `api.stats`, `api.invalidate()`, `api.screenshot()`.
- To move many objects per frame, keep positions in state and replace list items immutably
  (`enemies = enemies.map(e => ({ ...e, x: e.x + dt }))`), or use `ref` + mutate the `Node` inside `frame()`
  (`node.position[0] += dt`): the scene draws while frame callbacks run.
- More shapes (plain triangle lists; pass them as `geometry={ capsule(0.4, 1.2) }`, they are not names for `geometry="…"`):
  `capsule(radius, height)`, `ring(inner, outer)`, `disc(radius)` (upright, facing +z), `tube(pointsOrCurve, radius)`,
  `torusKnot()`, `tetrahedron(r)`, `icosahedron(r)`, `dodecahedron(r)`, `polygon(outline, holes)`, `extrude(outline, depth, { holes, bevel, bevelSegments })` (bevel: how far the edges are cut back,
  front and back; bevelSegments 1 cuts them straight, more round them).
  Curves: `catmullRom(points, { closed })`, `bezier(a, b, c, d?)`, `polyline(points)`, `path(...curves)` → `curve.at(t)`,
  `curve.along(u)` (even speed), `curve.tangent(t)`, `curve.length`, `curve.points(n)`.
- Lines with a width: `<Line points={ pointsOrCurve } width={ 3 } color="#ffcc00" dash={ 0.4 } closed />` (CSS pixels; `worldUnits` for
  the scene's units; `points={ wires(box(1, 1, 1), 1) }` for a shape's edges). `mode: 'lines'` geometry is always one pixel wide.
  `<Sprite map={ tex } size={ 0.6 } />` faces the eye (`attenuate={ false }`: size is a part of the picture's height).
  `<LOD distances={ [12, 40] }>` draws one child by distance, finest first. `clip(material, [[0, -1, 0, 1.2]])` cuts a surface open
  (keeps x·px + y·py + z·pz + d ≥ 0; give the material `side: 'double'`): `<Mesh material={ (lights, p) => clip(standard(lights, p), planes) } />`.
- Many copies of one shape (a geometry with an `instanceMatrix` attribute of 16 numbers a copy, and `instances`): put `<Culling />`
  in the scene and only the copies that can be seen are drawn. With `<Scene backend={ webgpu }>` a compute pass decides (outside the
  view, or hidden behind the scene's solid meshes) and nothing comes back to the page; with WebGL2 only what is outside the view is
  left out. By hand: `const hides = occluders(renderer), cull = cullCopies(renderer, node)`; before each picture
  `hides.draw(root, camera); cull.update(camera, hides)`; `await cull.drawn()` is how many were drawn.
- A very large mesh (hundreds of thousands of triangles: a scan, a terrain, a statue): `const data = buildClusters(trianglesOrGeometry)`
  once (about a second per 150,000 triangles; plain typed arrays, can be made in a worker or a build), then
  `<VirtualMesh data={ data } color="#8a8f98" error={ 1 } />`. It is drawn with as many triangles as the picture needs (clusters with
  coarser clusters over them, no holes); with `<Scene backend={ webgpu }>` a compute pass chooses, with WebGL2 the page does.
  `error` is the pixels of difference allowed. Corners are welded: no hard edges, no UV pictures (colour by corner); one material.
  By hand: `createVirtual(renderer, data, material)`, `.update(camera)` before each picture, `.drawn()`.
  Streaming: `packClusters(data)` → one file (Uint8Array, coarsest first; write it in a build step); in the page `const data = await loadClusters('/rock.clusters')`
  (head + first page now, the rest by HTTP byte range as the eye needs it; whole surface at every moment); `data.stream` → { loaded, pages, bytes, total, idle, whole() }.
- Mirrors that show the scene itself: `<ReflectionProbe position={ [0, 1.2, 0] } refresh={ anyValue } />` inside `<Scene>` looks at the scene
  from that point (once, and whenever `refresh` changes) and makes it the surroundings of all lit materials (metal mirrors it, rough
  metal blurs it, matte surfaces are lit by it). `<ReflectionProbe live every={ 2 } />` takes it again as the scene runs (on the GPU: six looks,
  blurred by roughness, and the light from all round worked out there; `every`: every how many pictures), so a moving thing is in the mirror.
  By hand: `reflectionProbe(lights, { position })` → `.capture(renderer, scene)` once, or `.update(renderer, scene)` for each picture.
  Several probes in one scene (one in each room): each thing mirrors the probe nearest to it; nothing to set up (all `live`, or none).
- A light with an area (a glowing rectangle, disc or tube: a window, a screen, a light box, a strip light; `shape="disc" radius={ 1 }`,
  `shape="tube" length={ 2 } radius={ 0.05 }`, a tube lying along the way to `target` and lighting all round): `<AreaLight position={ [0, 3, 0] } target={ [0, 0, 0] } width={ 2 } height={ 1 } color="#fff1dd" intensity={ 4 } />`
  inside `<Scene>`; it faces `target` and glows to that side only. `intensity` is the light its face shows. Lights standard/textured/physical
  surfaces, up to 4; it draws nothing itself (put a `basic` plane there to see it). Soft shadows (sharp where things touch, wider with distance and the light's size): `<AreaLight shadows={ areaShadows } mapSize={ 512 } />` (import `areaShadows`; meshes cast with `castShadow`). By hand: `areaLight(lights, { … })` → `.set()`, `.corners()`, `.dispose()`; `areaShadows(lights, renderer, root, { which: [panel], size, bias, samples })` before drawing.
- A video on a surface: `const film = videoTexture(videoElement, { onFrame: () => api.invalidate('video') })`, then `map={ film }`;
  `film.dispose()` when done. The video must be started by the page (muted, after a click).
- Glass that bends what is behind it: `glass(material, { ior: 1.5, thickness: 0.4, tint: '#d8f0ff', frost: 0 })` on a material (dark colour,
  low roughness, low opacity: the material is the glass's own surface) and `refraction()` among the lens passes (after `transparency()`).
  Screen-space; `refraction({ layers: 4 })` draws glass from the far pane to the near one, so glass is seen through glass (1: the old way,
  one bend); `glass(material, { dispersion: 1 })` spreads the colours at an edge as a prism does. Without the pass the material is drawn as it is.
- See-through things that overlap or cross (glass in glass, many drifting shards): put `transparency()` first in `createLens({ passes })`.
  It draws every mesh whose material blends (`opacity < 1`, alpha pictures, text, sprites) so that the picture is the same whatever order
  they come in (weighted sums; one surface alone is unchanged, overlapping colours are mixed by nearness). Nothing else to change.
  `transparency({ range: 20 })`: about how far from the camera the see-through part reaches. Additive meshes are left as they are.
- Light that bounces (dynamic global illumination, one bounce, nothing baked): two more passes for `createLens({ passes })`.
  `bounce({ radius = 1.5, strength = 1, samples = 16, scale = 0.5, bias, most, only })` reads the picture and its depth: lit surfaces light
  what is beside them, in the same frame, any material; nothing from what is off screen or hidden.
  `const probes = lightProbes({ bounds: { min, max }, grid: [4, 2, 4], perFrame: 1, size: 16, strength, sky, only })`: a grid of points that
  keep the light arriving from six sides; `perFrame` of them are redrawn each frame (six small scene draws each), all on the first
  picture and after `probes.refresh()`; also carries what is behind the camera; walls hold it back. `further: 0.5` → more than one bounce
  (the probes see each other's light; the share a surface sends on; settles at 1 / (1 − further) × the first bounce in a closed room). Put them before
  `ambientOcclusion()`. The added light takes the hue of the pixel it lands on (no albedo is known): lower `strength` for dark scenes.
- A lens: `<Scene effects={ createLens({ bloom: 0.5, passes: [ambientOcclusion({ radius: 0.5 }), depthOfField({ focus: 6 }),
  outline({ of: picked, colour: '#ffb020' }), fxaa(), grade({ saturation: 1.1, lut: loadLUT('/looks/dusk.cube') })] }) }>`.
  Passes run in the order given. `ambientOcclusion({ radius, strength, bias, samples, scale, only })`;
  `depthOfField({ focus, aperture, most, samples })` (focus: distance from the camera; aperture/most: parts of the
  picture's height); `outline({ of, colour, width, hidden, hiddenColour, fill })` (of: a Node, an array or Set of
  Nodes, or a signal/function giving one; a node stands for all under it); `reflections({ of, strength, fresnel, roughness, reach, thickness, steps, fade })` (screen-space reflections on the named surfaces, or on all when `of` is not given; fresnel 0.04 = water, 1 = mirror; only what is in the picture is mirrored); `motionBlur({ strength, most, samples, objects })` (the camera's movement; with `objects: true` also each thing's own: a spinning wheel is smeared in a still picture); `fxaa()`; `grade({ brightness, contrast,
  saturation, tint, lut, strength })` with `cubeLUT(text)` / `loadLUT('/x.cube' | strip picture)`. Numbers and
  colours may be signals or functions (read for every picture). Your own: `lensPass(fragment, { uniforms, stage:
  'light' | 'screen', depth, update })`: the shader reads `tColor` (and, with `depth: true` and `${LENS_DEPTH}` pasted in,
  `viewZ(uv)` = minus the distance and `viewAt(uv)`). Do not hand-write an AO/DOF/outline/FXAA/LUT pass: use these.
- By hand, shader and all: `new Node(geometry, material)`, `new Geometry({ attributes, index, instances })`,
  `createLights()`, the `LIGHTS` GLSL chunk, `createPass` / `createBloom`; put the result in the scene with
  `<Primitive object={ node } />` or `<Scene root={ node }>`.
- Models: `<Model src="/models/fox.glb" animation={ gait } castShadow />` inside `<Scene>`, or by hand
  `const model = await loadGLTF(url, { lights }); root.add(model.scene); const anim = createAnimator(model); anim.play('Run'); frame((dt) => anim.update(dt))`.
  glTF 2.0 (`.glb` / `.gltf`): meshes, materials with their pictures (`textured()`: `map`, `normalMap`, `surfaceMap`, `emissiveMap`, `occlusionMap`; a `Texture` takes `anisotropy` 1 … 16), skins (`Skin`, bones in every lit
  material and in the shadow pass), animations of position / rotation / scale with fades between clips. `model.bounds`,
  `model.names`, `model.find(name)`. Morph targets: `model.morphs` (names), `model.morph('smile', 0.8)`, clips of weights;
  `blendShapes(geometry, weights)`. `model.cameras`, `model.lights` (KHR_lights_punctual): data with their nodes. Read too: models packed by meshoptimizer
  (gltfpack: EXT_/KHR_meshopt_compression, KHR_mesh_quantization), KHR_texture_transform, the numbers of clearcoat / sheen / iridescence /
  anisotropy (→ `physical()`), KHR_materials_transmission + ior + volume (→ glass, shown bent by the `refraction()` lens pass), and
  EXT_mesh_gpu_instancing (one draw call). Pictures in KTX2 files (KHR_texture_basisu): call `useKTX2()` once first (UASTC and ETC1S both read). Meshes packed by Draco (KHR_draco_mesh_compression) are read too: own decoder, fetched only when a model needs it, nothing to set up; point clouds as well, packed in order or as a k-d tree.
  Also read: KHR_materials_specular and ior on what is not glass, the pictures of clearcoat and iridescence, KHR_materials_dispersion (→ glass), and
  KHR_materials_variants: `model.variants` (their names) and `model.variant('name' | null)`.
- KTX2 pictures: `const t = await loadKTX2(url, { renderer })` → a Texture (`map={ t }`). Read: levels plain or squeezed with Zstandard / zlib; R8, RG8, RGB8,
  RGBA8 (colours or numbers), RGBA16F / 32F, R11G11B10 and RGB9E5 on every GPU; BC1, BC3, BC4, BC5, BC6H, BC7, ETC2 and ASTC (every block size) kept packed where the GPU reads them (BC4 and BC5 opened elsewhere); Basis Universal, both kinds, opened to
  RGBA8 pixels (UASTC: `decodeUASTC(blocks, w, h)`; ETC1S / BasisLZ: `decodeETC1S(books, colour, second, w, h)`); kept packed instead where `renderer`'s GPU reads the kind and the levels are in the file: UASTC as ASTC 4×4 blocks (`packUASTC`, 1/4 the memory, exact) or, where it reads BC7 and not ASTC (desktops), as BC7 blocks (`bc7UASTC`, 1/4, near not exact: about 47–52 dB), ETC1S colours as ETC1 blocks where it reads ETC2 (`packETC1S`, 1/8, exact; with alpha ETC2 RGBA blocks, 1/4, alpha near) or, where it reads BC and not ETC2 (desktops), as BC1 blocks (`bcETC1S`, 1/8, near: about 42–58 dB; with alpha BC3, 1/4); two numbers ('rg') are opened; `{ pixels: true }` always opens. `textureSupport(renderer)` → { bc, etc, astc, bc7 }. NOT read: BC4, BC5, ASTC in other block sizes, cube maps, texture video: refused by name. `useKTX2()` once → models read their
  KTX2 pictures. `parseKTX2(bytes)` header only; `readKTX2(bytes)` levels; `openKTX2(bytes)` → { width, height, format, data }; `unzstd(bytes)`.
- Other formats, same result as `loadGLTF` (`<Model src={ model } />` shows it): `await loadOBJ(url, { lights })` (fetches its .mtl and pictures
  from beside it; `mtl: text | false`, `material`, `bumpIsNormal`, `model.missing`), `await loadSTL(url, { lights, color, roughness, metalness, smooth: 30, up: 'z' })`,
  `await loadPLY(url, { lights, pointSize })` (corners' colours kept; no faces → a cloud of points), `await loadDRC(url, { lights, pointSize })` (a Draco .drc on its own: a mesh, or a point cloud told in order; own decoder, fetched on first call; k-d tree clouds refused by name). Readers alone, no GPU: `parseOBJ(text)`,
  `parseMTL(text)`, `parseSTL(bytes)`, `parsePLY(bytes)`. In a `<Scene>` pass `lights: api.lights`.
- Building 3D with an agent: the repository's `skills/` folder is a pack of seven Agent Skills for this renderer
  (`clarity-gl`, `-shaders`, `-vfx`, `-models`, `-game`, `-polish`) with ready recipes (particles, lightning,
  flames, ripples, an HDR lens, shake and hit-stop, shader chunks, model building, seeded random, Web Audio
  sound, a template game, a stepped-screenshot script). `npx skills add https://github.com/ozdemirsarman/clarity.js`.

## 13. New in 0.13

**The simulation kit** (`@ozsarman/clarityjs/sim`): the rules of a game apart from its page — plain
numbers, seeded chance, no DOM. The same seed plays the same game in the browser, in a Node test
and under `clarity balance`.
```js
import { createSim, createRng, runSim, balance } from '@ozsarman/clarityjs/sim'

export const createGarden = ({ seed = 1 } = {}) => createSim({
  seed,
  setup: ({ rng }) => ({ water: 3, plants: [], rain: rng.range(4, 9) }),          // the state: plain data
  step(s, dt, { rng, emit }) { s.rain -= dt; if (s.rain <= 0) { s.water++; s.rain = rng.range(4, 9); emit({ type: 'rain' }) } },
  actions: { plant(s, { emit }, x) { if (s.water > 0) { s.water--; s.plants.push({ x, size: 0 }) } } },
  report: (s) => ({ water: s.water, plants: s.plants.length }),                  // what is shown and read
})
export const advise = (report, t) => (report.water > 0 ? { act: 'plant', x: report.plants } : null)   // a player, for tests
```
- `sim.step(dt)`, `sim.report()`, `sim.plant(2)` / `sim.act('plant', 2)`, `sim.events`, `sim.on(fn)`, `sim.log`,
  `sim.snapshot()` / `sim.restore(snap)`, `sim.rng`, `sim.t`. Rule functions: `setup(ctx)`,
  `step(state, dt, ctx)`, `action(state, ctx, ...args)`, `report(state, ctx)`; `ctx = { rng, seed, t, emit }`.
- `createRng(seed)`: `rng()`, `.range(a, b)`, `.int(n)` / `.int(a, b)`, `.chance(p)`, `.pick(list)`, `.shuffle(list)`,
  `.sign()`, `.fork(label)`, `.state`. Never use `Math.random()` in rules.
- In a page: `const sim = createGarden({ seed })`, then `frame((dt) => { sim.step(dt); view = sim.report() })`;
  actions of the component call the simulation's.
- `runSim(make, { seed, seconds, dt, policy, every, until })` plays one game with no page;
  `balance(make, { seeds: 24, … })` plays one a seed and returns how many reached the end and in what time.
- CLI: `clarity balance rules.js --seeds 24 --seconds 120 --until "grown >= 5" [--measure a,b] [--min-rate 1] [--json]`.
  The module exports `createSim` (or a default) and may export `advise` and `done(report)`.
  A simulation is anything with `step(dt)` and `report()`; one written by hand works too.

**`ai:actionable` is the whole list** (see section 5). **`@clarity-js/gl`** ships types (`index.d.ts`) and
recovers by itself when the WebGL context is lost and given back (`renderer.onRestore(fn)`).

**Hydration**: `hydrateRoot(container, App, props, { onMismatch })` returns `{ unmount, mismatches, restored }`;
differences are reported with paths; typed input and focus survive. Server: `renderToString(App)` disposes
everything the render created. Pages router: `await Routes.preload(url)` before rendering on the server
and before `hydrateRoot` on the client.

**Router a11y**: after navigation focus moves to `[data-route-focus]` / `main h1` / `h1` / `main` and the page
is announced (`createRouter({ focus, announce })`). **Reduced motion**: `reducedMotion` signal,
`setReducedMotion(bool|null)`; `<Transition>` skips animations while it is on.

**Browser entry**: bundlers load `src/browser.js` (no Node-only SSG/ISR), so importing
`@ozsarman/clarityjs` in client code never pulls in `node:fs`.

## 14. New in 0.14

**Pointer events on meshes, picking, an orbit control** (`@clarity-js/gl`). A scene hears the pointer when it is
given `events={ pointerEvents }`; then meshes and groups take `on:click`, `on:dblclick`, `on:contextmenu`,
`on:pointerdown`, `on:pointerup`, `on:pointermove`, `on:pointerover`, `on:pointerout`.
```clarity
import { Scene, Mesh, Group, Orbit, pointerEvents } from '@clarity-js/gl'
<Scene events={ pointerEvents } camera={ { position: [4, 3, 6] } }>
  <Orbit target={ [0, 1, 0] } minDistance={ 2 } maxDistance={ 20 } />
  <Group on:click={ picked = "the shelf" }>
    <Mesh name="jar" on:click={ picked = e.object.name, e.stopPropagation() } on:pointerover={ warm = e.object.name } on:pointerout={ warm = "" } />
    <Mesh name="glass" opacity={ 0.2 } pickable={ false } />
  </Group>
</Scene>
```
- In a handler: `e.object` (the node it is on), `e.target` (the mesh hit), `e.point`, `e.normal`, `e.distance`,
  `e.nativeEvent`, `e.stopPropagation()`. Several statements in one `on:` handler are joined with commas.
- The nearest mesh under the pointer is the target even with no handler (a wall hides a button), unless it is
  `pickable={ false }`. The event rises through parents. over/out go to the nearest listening node and do not rise.
- By hand: `raycast(root, origin, direction)` → `[{ node, point, normal, distance, triangle }]` nearest first, with
  `camera.ray(x, y)`; `node.on = { click(e) {} }`; `createOrbit(camera, canvas, options)` + `orbit.update(dt)`.
- Editing in the scene: `<Handle of={ picked } mode="move|turn|scale" space="world|local" snap turnSnap size onChange />` draws arrows,
  rings or sticks on the node `of` holds (e.g. `e.object` from a click) and moves/turns/scales it under the pointer; a camera control
  beside it stays still while a part is held. `<Draggable plane="ground|view" snap limit onMove> …meshes… </Draggable>` is a group dragged
  by any of its meshes. `<Handle of={ [a, b, c] } />` is one handle on several things, at their middle: they move by as much, turn about the
  middle and scale away from it (`pivot="each"`: each where it stands); onChange is told the first and, second, all.
  Helpers: `<Axes size />`, `<Grid size divisions />`, `<Bounds of={ picked } />`, `<Frustum camera />`, `<Bones of={ model } />` (a skeleton:
  a line from each joint to the one above it; of a loaded model, a skinned mesh or a node over them) and `<Lamps size />` (the sun, lamps,
  cones of light and area lights drawn where they are, in their own colours), `boundsOf(node)` → `{ min, max }`.
  By hand: `createHandle(camera, canvas, lights, options)` + `handle.update()` each frame, `drag(camera, canvas, node, options)`,
  `createBones(lights, of)` and `createLamps(lights, { size })` (each `.update()` before a picture).
- Other cameras, as children of `<Scene>`: `<Orthographic />` (no perspective; `height` = half the picture's height in units, or none to
  follow the zoom of an `<Orbit>`/`<MapControls>` beside it); `<Walk eye={ 1.7 } speed={ 4 } ground={ (x, z) => y } lock />` (W A S D, drag
  or locked mouse to look, Shift runs, left half of a touch screen is a stick); `<Fly speed={ 8 } />` (moves the way it looks, Space/E up,
  Q/C down); `<MapControls target minDistance maxDistance rotate limit />` (drag slides the ground under the pointer, wheel zooms to the
  pointer, right-drag turns). By hand: `orthographic(camera, { height })`, `createWalk|createFly|createMap(camera, canvas, options)`
  + `.update(dt)`.
  With `events`, the scene api has `pick(clientX, clientY)`.
- Not picked: copies drawn by instancing, lines, points.

**One quality dial**: `const quality = createQuality()` (`'low' | 'medium' | 'high'`), `<Scene quality={ quality }>`.
Resolution, shadows, the shadow map and the lens follow its level; `quality.use('steps')` is a computed for
anything else (a prop, or a shader uniform), `quality.set('low')` / `lower()` / `raise()` move it, and while
`auto` is on it steps down when pictures come slower than `fps`. `levels: { low: { fish: 40 }, high: { fish: 400 } }`
adds your own keys.

**Uniforms that follow state**: a uniform may be `{ value }`, a signal or computed, or a function:
`material({ …, uniforms: { uHeat: heat, uTime: () => clock.elapsed } })`; in markup,
`<Mesh material={ glow } uniforms={ { uHeat: heat } } />`. A change asks for one new picture.

**Recording and replay** (`@ozsarman/clarityjs/replay`). A tape is plain JSON.
```js
import { recordSim, replaySim, recordPage, replayPage } from '@ozsarman/clarityjs/replay'
const rec = recordSim(sim); /* …play… */ const tape = rec.stop()
const again = replaySim(createGarden, tape)        // throws if it does not end where the recording did
// a game that reads createInput() in frame(): the clock's frames and every change of input
clock.pause(); const rec2 = recordPage({ input }); clock.resume(); /* … */ const tape2 = rec2.stop()
await replayPage(tape2, { input, speed: 1 })       // on a page in the same state; speed 0: all at once
```
- Exact when time comes from the clock and chance from `createRng(seed)`. `Math.random()` and `Date.now()` are not on the tape.
- `rec.note('start', level)` puts something of your own on a page tape; `replayPage(tape, { on: { start: (level) => … } })` hands it back.
- Input: `input.press(code)`, `input.release(code)`, `input.listen(fn)`, `input.feed(kind, …)`, `input.mute(on)`. `clock.elapsed` can be set.

**Golden frames** (`@ozsarman/clarityjs/golden`, Node): `matchGolden(file.png, frame, { threshold, tolerance })` compares
a frame with the picture kept in `file` (the first run, or `CLARITY_UPDATE_GOLDEN=1`, writes it; a failure leaves
`.actual.png` and `.diff.png`). `compareFrames(a, b, options)`, `encodePNG`, `decodePNG`. In the page:
`packFrame(readFrame(sceneApi))` from `@clarity-js/gl`, at a moment fixed with `clock.pause()` and `clock.step()`.

**Hot reload** (Vite plugin, dev only). An edited `.clarity` component is mounted again with the state it had
(an edited child is passed up to the file that holds the root). An edited shader is swapped into the running
scene with no re-mount: a `.glsl` / `.vert` / `.frag` file (imported, it is its text) or a text exported from a
module that marks its shaders with `/* glsl */`; one that does not compile is refused and the old one keeps drawing.

## 15. New in 0.15

Everything here is in `@clarity-js/gl` unless a line says otherwise. A scene that does not use a
feature does not carry its code.

**A world of blocks** (voxels):
```clarity
import { Scene, Voxels, DirectionalLight, createVoxels, pointerEvents } from '@clarity-js/gl'

component Field() {
  const world = createVoxels({ blocks: { grass: "#5b8c3a", stone: "#8a8a8a", water: { color: "#3b82f6", opacity: 0.6 } } })
  onMount { world.fill([-8, 0, -8], [7, 0, 7], "grass") }
  render {
    <Scene events={ pointerEvents } shadows camera={ { position: [10, 12, 14], lookAt: [0, 0, 0] } }>
      <DirectionalLight position={ [6, 12, 4] } castShadow />
      <Voxels world={ world } castShadow on:click={ world.set(e.place[0], e.place[1], e.place[2], "stone") } />
    </Scene>
  }
}
```
Also `world.set(x, y, z, name)`, `world.get(x, y, z)`, `world.pick(origin, direction)`. A changed block re-meshes its own chunk only. `world.move(position, half, delta)` slides a box through it
(`{ position, hit, grounded }`); `save()` / `load()`; `loadVox(url)` reads MagicaVoxel.

**Cloud, smoke, fire**: `<Volume data={ cloudVolume({ seed: 2 }) } scale={ [6, 2, 6] } density={ 6 } wind={ [0.3, 0, 0] } />`.
`makeVolume(size, (x, y, z) => density)` makes one; `loadVDB(url, { grid, heat })` reads an OpenVDB file.

**Gaussian splats**: `<Splats data={ await loadSplats("/garden.ply") } />` (3DGS `.ply`, `.splat`), beside meshes.

**Upscaling**: `<Scene quality={ quality } upscale={ upscaler() }>` draws small and shows sharp;
`upscaler({ mode: "temporal", scale: 0.5 })`. A quality level may say `upscale: 'spatial' | 'temporal' | 'off'`.
It takes the place of `effects`.

**Light from the surroundings**: `<Environment sky={ { top: "#3d6fd8", horizon: "#dfeaff", ground: "#3b352c", sun: [4, 6, 3] } } background />`
or `<Environment src="/studio.hdr" intensity={ 1.2 } rotation={ turn } />`. Every lit material mirrors it and is lit
by it; `metalness` and `roughness` decide how.

**Particles on the GPU**:
```clarity
<Particles count={ 20000 } rate={ 8000 } lifetime={ [0.6, 1.4] } position={ [0, 1, 0] } velocity={ [0, 4, 0] } velocitySpread={ 1.5 }
           gravity={ [0, -6, 0] } size={ [0.12, 0] } color={ ["#ffd27a", "#ff3b00"] } ref={ (p) => { burst = p } } />
```
`rate={ 0 }` and `burst.emit(40)` for a burst; `burst.node.position = [x, y, z]` moves where it happens. Also
`drag`, `turbulence`, `floor` + `bounce`, `stretch`, `blend="alpha"`, `emitting`, and
`force="vel += (uTarget - pos) * 6.0 * dt;"` with `uniforms={ { uTarget: { value: [0, 2, 0] } } }`.

**Words in the scene**: `<Text text={ "Level " + level } size={ 0.6 } color="#ffffff" billboard />`, or the words
as content: `<Text size={ 1 } outlineWidth={ 0.06 }>GAME OVER</Text>`. Any CSS font (`font`, `weight`); `maxWidth`,
`align`, `anchorX`, `anchorY`. Score and lives belong in the page's HTML; `<Text>` is for words in the world.

**Accessible 3D**: `<Scene events={ pointerEvents } a11y={ accessible } label="A room" announce={ message }>` and a
`label` on a mesh. With `on:click` it is a button (Tab, Enter, Space, a screen reader); alone it is read as a
picture. `role`, `focusable`, `aria={ { valuenow: v } }`, `on:focus`, `on:blur`, `on:keydown`, `on:keyup`.
`describeView(sceneApiOrElement).text` says what is in the picture in words.

**Sound** (`@clarity-js/audio`, a package of its own, no dependencies):
```clarity
import { audio, sfx } from '@clarity-js/audio'

component Sounds() {
  state volume = 0.8
  const coin = audio.sound(sfx.coin())                 // from numbers; also jump, laser, hit, explosion, powerup, hurt, blip, step
  const jump = audio.sound("/sfx/jump.ogg")            // a file: loads in the background
  const theme = audio.music("/music/theme.ogg")
  effect { audio.volume = volume }
  onMount { theme.play({ fade: 1 }) }
  render {
    <div>
      <button on:click={ coin.play() }>Coin</button>
      <button on:click={ jump.play({ rate: [0.95, 1.05] }) }>Jump</button>
      <button on:click={ audio.muted = !audio.muted }>Mute</button>
    </div>
  }
}
```
Also `audio.bus("music").volume = 0.4`, `tune("C5 E5 G5")`. Sound waits for the first touch of the page by itself. `audio.heard("coin")` counts plays, for tests.
A recipe: `{ wave, freq: [from, to], time, attack, release, volume, steps, filter, layers }`.

**More input** (`@ozsarman/clarityjs/input`): `input.touches` (every finger down), `input.pinch`
(`{ active, scale, rotation, x, y }`), `createTilt(input).enable()` from a tap (tilt joins `input.axis("x")` / `"y"`),
`vibrate(40)`.

**A game from one command**: `npm create clarity@latest my-game -- --game`. Rules in `src/rules.js`
(`createSim`, with `advise` and `done`), the page in `src/Game.clarity`, `npm test`, `npm run balance`.
The page copies `game.report()` into state each frame and turns `game.events` into sounds and bursts.

**Agents from outside the page** (MCP): in `main.js`,
`import { connectAgent } from '@ozsarman/clarityjs/agent'` and `connectAgent({ view: () => describeView(sceneEl) })`.
It does nothing until the page is opened with `?agent`. `npx clarity mcp --open http://localhost:5173` is the MCP
server (stdio): tools `clarity_games`, `clarity_read`, `clarity_act`, `clarity_clock`, `clarity_wait`,
`clarity_view`, `clarity_screenshot`. An agent gets what `ai:readable` and `ai:actionable` allow. An action should
show its effect at once (copy the report into state inside the action), because an agent may be holding the clock.
For working on the project (1.11, `--root <folder>`, the working folder by default): `clarity_check` (what does
not compile, what the linter finds and the types, each with file and line; no page needed), `clarity_routes`
(the pages folder's routes) and `clarity_logs` (the page's console, uncaught errors and the dev server's build
errors it was shown, kept from `connectAgent()` on). The same from a script: `checkProject`, `listRoutes` from
`@ozsarman/clarityjs/dev-tools`.

**WebMCP** (1.11): where the browser has it (`document.modelContext`; Chrome behind a flag or origin trial),
every `ai:actionable` action becomes a tool of the browser's own agent, and `ai:readable` state a read-only
tool: `Cart` + `addItem` → `cart_add_item`, `cart_read`. A comment on the line(s) just above an `action` is its
description. An action that would change an `ai:forbidden` field is refused, forbidden fields are never read,
and every call is in the AI audit log (`type: 'agent_call', via: 'webmcp'`). The Vite plugin adds the one line
that starts it (`clarity({ webmcp: false })` to leave it out; or `<meta name="clarity-webmcp" content="off">`);
elsewhere `import { connectWebMCP } from '@ozsarman/clarityjs/webmcp'`.

**For a whole game**, follow `skills/clarity-game/SKILL.md`: design on one page, rules first, balance by
playing many seeds (`scripts/playtest.mjs`), a replay as a test, then feel, then look.

## 16. New in 0.16

All in `@clarity-js/gl`. WebGL2 stays the default: a scene that asks for none of this is what it was.

**WebGPU, with WebGL2 underneath.** The same scene, the same GLSL shaders:
```clarity
import { Scene, webgpu } from '@clarity-js/gl'
<Scene backend={ webgpu } camera={ … }> … </Scene>
```
`defaultBackend(webgpu)` once does it for every `<Scene>`; `backend={ false }` keeps one on WebGL2.
`scene.backend` is `'webgl2'` or `'webgpu'`. By hand: `const renderer = await createGPURenderer(canvas)` from
`@clarity-js/gl/webgpu` returns what `createRenderer()` returns (plus `renderer.device`); call
`renderer.flush()` after drawing a picture (`<Scene>` does). Do NOT write WGSL: write GLSL ES 3.00 as always,
the package translates it (`translate({ vertex, fragment, defines })` shows the result). Not understood by the
translator: `switch`, uniform blocks, arrays of samplers, integer textures. Do not use `renderer.gl` in code
meant for both (it is null on WebGPU): use `readPixels(renderer)`, `renderer.floatTargets`, `readAttribute(renderer, geometry, name)`.

**Compute.** One GLSL step for every element of a set, kept on the GPU (compute pass on WebGPU, transform
feedback on WebGL2):
```js
const flock = compute(renderer, {
  count: 4000,
  state: { position: { size: 3, data: (i) => [i, 0, 0] }, velocity: { size: 3 } },
  uniforms: { uDt },
  step: `uniform float uDt;
    void main() {                       // position, velocity: this element; index, count; at_position(j): any other
      vec3 d = at_position((index + 1) % count) - position;
      velocity += d * uDt; position += velocity * uDt;
    }`,
})
scene.add(flock.node({ attributes: { corner: { data: quad, size: 2 } }, count: 6 }, material))   // drawn once an element
frame((dt) => { uDt.value = dt; flock.run() })
```
`flock.points(material)`, `await flock.read('position')`, `flock.write('position', data)`, `flock.dispose()`.
In the drawing shader the state arrives as attributes named as in `state` (`in vec3 position;`), or renamed with
a third argument: `flock.node(geometry, material, { position: 'aPos' })`.

**Water (1.12).** `fluid(renderer, { size: 256, extent: [8, 8], speed: 1.4, calm: 0.4, rate: 120, solid })`: a
height field on the GPU moved by the wave equation in fixed steps. `pool.drop(x, z, radius, height)` (a hollow
when height < 0), `pool.wake(...)` every frame for something moving, `pool.step(dt)` (or `pool.steps(n)`),
`pool.uniform` / `pool.box` → a shader's `tFluid` / `uFluidBox` with `${FLUID_GLSL}` for `fluidHeight(xz)`,
`fluidNormal(xz)`, `fluidCaustic(xz, depth)`. `solid: (x, z) => bool` marks walls the waves come back from.
`fluidCPU(sameOptions)` is the same water in JavaScript (`heightAt`, `normalAt`), step for step. Read the
texture in a vertex shader with `textureLod(tFluid, uv, 0.0)`.

**The asset step of the build** (`vite.config.js`: `import assets from '@clarity-js/gl/assets'`, `plugins: [clarity(), assets()]`):
```js
import ship from './ship.glb'              // packed in a build; ship.url, ship.clips.Fly, ship.nodes.Hull (typed: ship.d.glb.ts is written beside it)
import wall from './wall.png?texture'      // packed for the GPU (BC and ETC2); ?texture&linear for normals/roughness
<Model src={ ship } />                     // or loadGLTF(ship)
const map = await loadTexture(wall)        // a Texture: the packed kind this GPU reads, or the PNG
```
tsconfig: `"allowArbitraryExtensions": true`, `"types": ["@clarity-js/gl/assets/client"]`. Without a bundler:
`packModel(bytes)`, `packTexture(pngBytes)`, `modelTypes(info, file)` from `@clarity-js/gl/assets` (Node).

**3D islands.** A picture from the server, the scene when it comes into view:
```clarity
import { Island } from '@clarity-js/gl/island'
<Island still="/stills/reef.webp" width={ 1280 } height={ 720 } label="A reef at night"
        load={ () => import('./Reef.clarity') } away="unmount" />
```
`when`: `visible` (default) | `idle` | `load` | `click` | `never`; `props` go to the component; the element has
`data-island="still | loading | live | failed"`. Import `Island` from `@clarity-js/gl/island`, not from
`@clarity-js/gl`, so the page's own code has no renderer in it. Make the picture with `saveStill(scene)`.

## 17. New in 0.17

All in `@clarity-js/gl`.

**What is not in the picture is not drawn.** Nothing to write: a `<Mesh>` off the screen is left out, in the
shadow pass too. It is tested only where its bounds can be trusted (the package's materials, no bones, no
instancing). For a vertex shader of your own, instanced copies or a skinned mesh, say where it can be:
`geometry.bounds = { center: [0, 2, 0], radius: 40 }` (or `node.bounds`); `node.cull = false` always draws.
`camera.sees(node)` is the test; `renderer.stats.culled` counts.

**Instances are picked one by one.** `raycast()` hits carry `instance`, pointer events `e.instance`. Copies are
found through the geometry's `instanceMatrix` attribute (size 16, instanced), which `standard()` and `basic()`
read; a shader that places copies its own way sets `geometry.placeCopy = (i, m) => { …16 numbers into m… }`.

**Clips mixed by weight, and a state machine.**
```js
anim.mix({ Walk: 1 - pace, Run: pace }, { sync: true })   // call every frame; with { fade: 0.3 } it fades there instead
const gait = createStateMachine(anim, {
  start: 'idle',
  states: { idle: 'Idle', move: { mix: (p) => ({ Walk: 1 - p.speed, Run: p.speed }) }, jump: { clip: 'Jump', loop: false, then: 'move' } },
  moves: [{ from: 'idle', to: 'move', when: (p) => p.speed > 0.05 }, { from: 'move', to: 'idle', when: (p) => p.speed <= 0.05 },
          { from: ['idle', 'move'], to: 'jump', when: (p) => p.jump }],
  params: { speed: 0, jump: false },
})
frame((dt) => { gait.params.speed = pace; gait.update(dt) })   // update() moves the animator: do not call anim.update() too
```
Markup: `<Model src=… animation={ { Walk: 1 - pace, Run: pace } } />`, or
`<Model src=… states={ (animator) => createStateMachine(animator, { … }) } params={ { speed: pace, jump } } />`.

**The sun's shadow near and far.** `<Scene shadows cascades={ cascaded }>` (`import { cascaded } from '@clarity-js/gl'`)
with `<DirectionalLight castShadow cascades={ 3 } shadowDistance={ 150 } />`: 2 to 4 shadow maps that follow the
camera. Both are needed: the module on the scene, the number on the light. Without them the one map covers
`shadowCameraSize` round `target`.
In a shader of your own `sunShadow(P, N)` is called as before; do not read `uSunVP` yourself (it is an array now).

## 18. New in 1.0

**The API is frozen.** From 1.0 the packages follow semantic versioning. Every exported name of
`@ozsarman/clarityjs`, `@clarity-js/gl` and `@clarity-js/audio` is on record in `api/surface.json`;
`node scripts/api-surface.mjs` compares the source with it. Names that begin with `_` are internal: do not
use them. `STABILITY.md` says what is promised. `setAIStrictActions()` is gone (it did nothing since 0.13).

**Why was this frame drawn?** A `<Scene>` draws only when something asks. Its handle (`onCreated`) says who:

```js
api.why                               // ['mesh "ship": position', 'frame() callbacks are running']
api.invalidate('the tide turned')     // ask for a picture and say who asks (the word shows up in api.why)
const stop = api.watch((f) => { f.frame; f.why; f.dt; f.calls; f.triangles; f.culled })   // every picture
```

A scene that never rests has the same asker in every frame: a `frame()` callback left running, a signal
that changes every frame bound to a prop, `frameloop="always"`. The devtools (`initDevtools()` from
`@ozsarman/clarityjs/devtools`) have a **3D** tab that shows this for every scene on the page.

**What does each effect and light add?** The same 3D tab lists what a scene really draws with (bloom, every
pass of its lens, every light, by name: `<AreaLight name="oven">`, `lensPass(src, { name })`), each with a
switch, **Compare** and **Cost**. A switch is the tab's: nothing the page set is written over (a light off in
the tab at 2 that the page turns up to 4 shines with 4 when let go); a pass that is off is stepped over and
none of its work is done (bloom off draws none of its passes; a strength of 0 still draws them). **Hold this
moment** pauses the page's one clock (a game the page had paused stays paused). **Cost** draws the same
pictures with the part and without it (30 to warm up, 180 timed, or a moving sequence stepped once and drawn
both ways) and names its clocks: GPU time (`EXT_disjoint_timer_query_webgl2`, `timestamp-query`; "not
measured here" where the browser has none), CPU time issuing the picture (`performance.now()`), frame
interval. A difference inside the noise is called that. Nothing is loaded before the tab is opened; a build
leaves the tools out unless the page names them. From a script:

```js
import { inspectScene } from '@clarity-js/gl'
const tools = await inspectScene(scene)           // scene: from <Scene onCreated>; also scene.inspect()
tools.parts()                                     // [{ id, group: 'effect' | 'light', kind, label, detail, on, can, why, idle }]
tools.set(id, false); tools.set(id, true); tools.clear()
tools.hold(); tools.release()                     // { ours }: false when the page had the clock paused already
const cost = await tools.measure(id, { warmup: 30, frames: 180, moving: false }).done   // null if cancelled
initDevtools({ inspect: inspectScene })           // a build: hand the tools to the devtools
```

**WebXR.** A scene goes into a headset when it is given the module:

```
import { Scene, Mesh, XRController, immersive } from '@clarity-js/gl'
component Room() {
  let scene = null
  render {
    <div>
      <button on:click={ scene.xr.enter("immersive-vr") }>Enter VR</button>
      <Scene xr={ immersive } onCreated={ (api) => { scene = api } }>
        <Mesh geometry="box" position={ [0, 1.4, -2] } on:click={ open() } />
        <XRController hand="right" ray>
          <Mesh geometry="box" args={ [0.03, 0.03, 0.12] } />
        </XRController>
      </Scene>
    </div>
  }
}
```

- `scene.xr.supported(mode)` → Promise<boolean>; `enter(mode, { features, scale, space })` must be called
  from a click; `exit()`; `presenting` is a signal; `mode` is `'immersive-vr'` or `'immersive-ar'`.
- Units are metres. The player stands under the scene's camera unless you say where:
  `scene.xr.place([x, 0, z], turn)`. `scene.xr.origin` is a `Node` (the floor under the player): move it
  to move the player.
- A controller's trigger is `on:click` on the mesh it points at; pointing is `onPointerOver` /
  `onPointerOut`. The event has `e.controller` (`hand`, `grip`, `ray`, `hit`). No `events={ pointerEvents }`
  is needed in the headset (it is still needed for a mouse on the page).
- `<XRController hand="left|right|none" space="grip|ray" ray>`: its children follow that hand and are not
  drawn outside a headset. `scene.xr.controller('right').source.gamepad` has buttons and sticks.
- `<XRHand hand="left|right" color joint="index-finger-tip" show onPinch onRelease>`: a hand the headset sees
  itself (no controller). Drawn joint by joint; with `joint`, its children ride on that joint. It asks for
  hand tracking itself. `scene.xr.controller('left')` also has `tracked` (signal), `joints` (25 × 16 numbers,
  in `JOINTS`' order), `radii`, `joint(name)` (a Node), `pinch` (0 … 1), `pinching` (signal), `fist` (0 … 1), `squeezing` and `holding` (signals).
- Touching and taking hold with a hand: `<XRTouch hand="right" finger="index-finger-tip" radius={ 0.012 } click />` makes a fingertip a pointer
  (meshes get `onPoke`, `onPokeMove`, `onPokeEnd`, and `onClick` with `click`); `<XRGrab reach={ 0.05 } onGrab onMove onDrop> …meshes… </XRGrab>` is a
  group picked up by a pinch, a fist or a controller's squeeze near it and let go with the speed it had (`onDrop(node, velocity)`).
  By hand: `xrTouch(scene.xr, options)`, `xrGrab(scene.xr, node, options)`, `closest(root, point)` → the nearest point of any mesh.
- `<XRDepth hides show={ 0 } />` (AR, depth sensing): what the headset measures of the room hides what is behind it, pixel by pixel
  (a hand in front of a thing covers it). It asks for depth itself; `xrDepth(scene.xr)` → `{ active, width, height, metres(x, y), stop() }`.
- `<XRRoom hides show="#44ccff" light planes meshes onAdd onChange onRemove />` (AR): the room the headset knows (WebXR plane + mesh detection) as nodes under the
  player's origin; `hides`: real walls/tables hide what is behind them (depth only, drawn first); `light`: scene lights follow the device's light estimate.
  By hand `xrRoom(scene.xr, { hides, material, lights, onAdd, onChange, onRemove, onLight })` → `{ parts, find(label), stop() }`; `planeGeometry(polygon)`;
  `scene.xr.onFrame((frame, space) => …)`. NOT yet tried in a real headset; depth sensing is not read.
- `<XRHitTest from="viewer|left|right|screen" color onFound onLost onSelect>` (AR): its children (or a ring)
  sit on the floor, table or wall found. `onSelect(e)`: `e.position`, `e.quaternion`, `e.matrix`, and
  `e.anchor()` → `{ node, anchored, remove() }`: put what you place under `node`. Without the component:
  `scene.xr.hitTest({ from })` → `{ node, found, anchor(), stop() }`; `scene.xr.onSelect(fn)`; `scene.xr.want(feature)`.
- `effects` (a lens) is used in VR, once for each eye; not in AR. `createLens({ bloom, exposure, vignette,
  grain, samples, tone, passes })` is a ready lens for `<Scene effects>`, in a headset or on a page.
- In the headset `frame()` callbacks run on the headset's beat (`clock.drive`), and the camera is the head.
- AR: the background is not drawn; give the scene nothing that hides the room. A scene with `xr` is drawn
  with WebGL2 (`defaultBackend()` is not followed). `<Scene xr={ immersive } backend={ webgpu }>` is drawn with
  WebGPU, in the headset too, only where the browser has `XRGPUBinding` (experimental in 2026); WebGL2 otherwise.
- Tests: `tests/runtime/xr-fake.js` is a headset that is not there (`installFakeXR(globalThis)`).

**Shadows.** Cascades blend into each other near their edges; nothing to write.

---

## 19. New in 1.1

**The linter reads a file as the compiler does.** The compiler stops at what is not Clarity; it lets
through what is Clarity and almost surely a mistake. `clarity check` and `clarity lint` now find those,
with the line and column where each starts and ends:

```
npx clarity check src/App.clarity     # one file: the compiler and the linter together (do this after every change)
npx clarity lint .                    # every .clarity file of the project (node_modules and dist are left alone)
npx clarity lint . --fix              # also apply the repairs that cannot change the program
npx clarity lint . --format json      # for tools (compact: one line per finding)
npx clarity format .                  # whitespace only; a file that would compile differently is left as it was
```

Errors (the command fails): `syntax`, `compile`, `render-required`, `no-duplicate-declaration`,
`no-assign-computed` (a computed is assigned), `bind-target` (`bind:` given a computed or an action),
`unknown-event-modifier` (`on:click.prevnt`: it would be ignored and the handler would run every time),
`list-requires-items`, `when-requires-test`, `else-outside-when`, `ai-unknown-target` (an `ai:` list names
something the component does not declare), `effect-unknown-dep`.
Warnings: `no-undef` (a name or a component tag that is not declared, imported or a global; it says the
name that was probably meant), `no-unused-state`, `no-unused-computed`, `no-unused-ref`, `no-unused-import`,
`no-unused-prop`, `component-name-pascal`, `no-assign-in-expression` (`onClose={ open = false }` assigns
while the template is drawn: write `onClose={ () => { open = false } }`), `missing-cleanup` (a
`setInterval`, a listener on `window` or an observer that nothing in the component stops),
`duplicate-attribute`, `img-alt`. Off until asked for: `list-key`, `no-unused-action`.

Levels are set in `.clarity-lint.json` at the root of the project: `{ "rules": { "img-alt": "error",
"no-unused-prop": "off" } }` (`"error"`, `"warn"`, `"off"`).

**In the editor.** VS Code: the *Clarity.js* extension (errors and warnings as you type, completion, hover
that says whether an agent may read or call a name, go to definition, outline, formatting, quick fixes).
Other editors: `npm i -g @clarity-js/language-server`, started as `clarity-language-server --stdio`.
ESLint: `eslint-plugin-clarity` (`export default [...clarity.configs.recommended]`) puts the same
findings into ESLint's report. All of them ask the same two modules:

```js
import { lintCode, formatCode, RULES } from '@ozsarman/clarityjs/linter'
import { diagnose, complete, hover, definition, symbols, codeActions } from '@ozsarman/clarityjs/language'

lintCode(source)                              // { issues: [{ severity, rule, message, line, column, endLine, endColumn, fix, suggest }], errorCount, warningCount }
formatCode(source)                            // the tidied text
complete(source, { line: 12, column: 9 })     // what could be written there: [{ label, kind, detail, documentation, snippet }]
hover(source, { line: 12, column: 9 })        // { contents (Markdown), line, column, endColumn } or null
```

Lines and columns count from 1. These functions take the text of a file and answer; they read no files,
and everything but `lintCode` / `diagnose` also works on a file that does not compile yet.

## 20. New in 1.2: webpack and Rollup

A `.clarity` file is compiled by the bundler. Vite is the default (`@ozsarman/clarityjs/vite`).
Since 1.2 webpack 5 and Rollup have plugins that do the whole job, and all three stand on one
core, `@ozsarman/clarityjs/bundler`, so a component compiles to the same module in each.

```js
// rollup.config.js        npm i -D rollup rollup-plugin-clarity
import clarity from 'rollup-plugin-clarity'
export default {
  input: 'src/main.js',
  output: { dir: 'dist', format: 'es' },
  plugins: [clarity({ css: 'inject', scanPages: false })],
}
```

Rollup options: `css` `'inject'` (default: each component adds its own `<style>`), `'extract'`
(one file, `cssFileName`, default `clarity.css`, linked from the page) or `false`; `scanPages`
and `pagesDir` for `virtual:clarity-pages`; `shaders` (`.glsl`, `.vert`, `.frag` import as
strings, default true); `types` (a `.d.ts` per component); `resolve` (find
`@ozsarman/clarityjs/…` without a resolve plugin, default true).

```js
// webpack.config.js       npm i -D webpack webpack-cli webpack-loader-clarity
const ClarityPages = require('webpack-loader-clarity/plugin')
module.exports = {
  output: { publicPath: '/' },
  module: { rules: [
    { test: /\.clarity$/, loader: 'webpack-loader-clarity', options: { css: 'inject' } },
    { test: /\.(glsl|vert|frag)$/, type: 'asset/source' },
  ] },
  plugins: [new ClarityPages({ pagesDir: 'pages' })],   // only if you import 'virtual:clarity-pages'
}
```

webpack options: `css` `'inject'` (default), `'import'` (the component's CSS becomes a module
named `<file>.clarity.css` and goes through the project's own `.css` rules: css-loader,
mini-css-extract-plugin, PostCSS) or `false`; `types`; `sourceMap`. webpack 4 is not supported.
Hot replacement that keeps state is Vite's alone; under webpack's dev server a changed component
reloads the page.

For any other bundler, the core is public and frozen:

```js
import { transformComponent, injectCss, pagesModule, resolveEntry } from '@ozsarman/clarityjs/bundler'
const { code, map, css, styles, dts } = transformComponent(source, '/abs/Button.clarity', { sourceMap: true })
const module = code + injectCss(css, '/abs/Button.clarity')     // or send `css` to the bundler's CSS pipeline
```

`transformComponent` throws what the compiler throws: an Error with `line`, `col` and `frame`.

---

## 21. New in 1.3: rest parameters, `useId()`, and a component library

### A component over an element: `...rest`

A parameter written `...rest`, **last** in the list, takes every attribute the caller wrote that
is not one of the other parameters. `{...rest}` on an element hands them on to it.

```clarity
component Chip(tone, ...rest) {
  render {
    <button type="button" class={ ["chip", "chip-" + (tone ?? "plain")] } {...rest}>
      <slot />
    </button>
  }
}
```

`<Chip tone="warm" class="wide" aria-pressed={ on } on:click={ on = !on } ref={ el }>Follow</Chip>`
now reaches the button whole:

- `class` and `style` from the caller are **added** to the element's own (the scoped class stays).
- A live value (`aria-pressed={ on }`) stays live. `on:` handlers (modifiers included) and `ref`
  reach the element; `value` and `checked` are set as properties.
- **Order decides who wins**, as in JavaScript: an attribute written before `{...rest}` is a
  default the caller may replace (`type="button"` above), one written after it is final.
- `rest.name` reads the value the caller handed over, and follows it:
  `class={ { off: rest.disabled } }`. `rest` is a plain object: `Object.keys(rest)`, `<Inner {...rest} />`.
- Without a rest parameter nothing changes: attributes a component does not declare are dropped,
  as before. Slots are not in the rest (they are `children`).
- Wrong forms are compile errors: a rest that is not last, two of them.

A two-way component needs no special API. Assigning to a parameter writes the parent's state when
the parent used `bind:`, and is a plain local otherwise:

```clarity
import { useId } from '@ozsarman/clarityjs'

component Field(label, value, ...rest) {
  const id = useId()
  action typed(e) { value = e.target.value }
  render {
    <p class="field">
      <label for={ id }>{ label }</label>
      <input id={ id } value={ value } on:input={ typed } {...rest} />
    </p>
  }
}
```

`<Field label="Name" bind:value={ name } placeholder="Ada" />` and `<Field label="Fixed" value="x" />`
both work.

### `useId(name?)`

An id no other element of the page has (`'c-1'`, or `'field-1'` for `useId('field')`): for a
label and its field, a tab and its panel, `aria-describedby`. Call it once, in a `const`. A server
render and the client that hydrates its HTML arrive at the same ids. Several roots rendered on the
server for one page take `renderToString(App, props, { idPrefix: 'a-' })` and
`hydrateRoot(el, App, props, { idPrefix: 'a-' })`.

### What was put between the tags: `children`

Inside a component `children` holds the caller's content by slot name (`children.default`,
`children.footer`). Two uses:

```clarity
<when test={ children?.footer }><footer><slot name="footer" /></footer></when>   // a frame only when its slot was filled

<list items={ tabs } key="value">                                                // one slot per item
  <div role="tabpanel" hidden={ item.value !== current }><slot name={ item.value } /></div>
</list>
```

`<slot name={ expression } />` draws the slot of that name (read once, when it is drawn).
Slot content is created by the caller before the component runs, so a `<Provider>` inside a
component is **not** seen by what is slotted into it: coordinate through data and named slots
(as above), or through the DOM (`e.target.closest(…)`, a `CustomEvent` dispatched from the root).

### `@clarity-js/ui`: the component library

`npm i @clarity-js/ui` (needs `@ozsarman/clarityjs` 1.11 or later), then once
`import '@clarity-js/ui/styles.css'`.

```clarity
import { Button, Input, Textarea, Select, Checkbox, Switch, Dialog, Tabs, Tooltip, Menu, MenuItem, MenuSeparator, Toaster, Table, toast } from '@clarity-js/ui'
```

**One rule:** what you write on a component that is not one of its own props lands on the element
it is made of (`<Button>` → `<button>`, `<Input>` → `<input>`, `<Dialog>` → `<dialog>`): `id`,
`class`, `disabled`, `type`, `name`, `placeholder`, `aria-*`, `on:click`, `ref`.

| Component | Its own props | Notes |
|---|---|---|
| `Button` | `variant` primary\|accent\|outline\|ghost\|danger, `size` sm\|md\|lg, `loading`, `block` | `type="button"` unless told. |
| `Input` | `value`, `label`, `hint`, `error`, `id` | `bind:value`. An `error` string marks it invalid. |
| `Textarea` | the same, `grow` | |
| `Select` | the same, `options`, `placeholder` | `options`: values or `{ value, label, disabled }`. A number stays a number. |
| `Checkbox` | `checked`, `indeterminate` | `bind:checked`. The label is its content. |
| `Switch` | `checked` | `bind:checked`. |
| `Dialog` | `open`, `title`, `description`, `size`, `dismissable`, `closeLabel` | `bind:open`. Content is the body; `<div slot="footer">` holds its buttons. |
| `Tabs` | `value`, `tabs` (`{ value, label, disabled }`), `label` | `bind:value`. Each panel: `<div slot="<tab value>">`. `on:change` → `e.detail`. |
| `Tooltip` | `text`, `side` top\|bottom\|left\|right | Wraps the one thing it describes. |
| `Menu` | `label`, `icon`, `variant`, `size`, `align` start\|end | Content: `<MenuItem on:click={ … }>` (`danger`, `disabled`), `<MenuSeparator />`. |
| `Toaster` | `position`, `label`, `closeLabel` | One per page. `toast("Saved")`, `toast.success/error/warning(text, { title, duration, action: { label, onClick } })`, `dismiss(id?)`. |
| `Table` | `rows`, `columns` (`{ key, label, sortable, align, format, compare }`), `caption`, `empty`, `sort`, `rowKey`, `dense`, `striped` | `on:sort` → `e.detail = { key, dir }`. Cell of your own: `<template slot="cell" let:value let:row let:column>`. |

```clarity
component Invite() {
  state mail = ""
  state asking = false
  action send() { asking = false; toast.success("The invitation is on its way.", { title: "Sent" }) }
  render {
    <main>
      <Button variant="accent" on:click={ asking = true }>Invite someone</Button>
      <Dialog bind:open={ asking } title="Invite a member" description="They get an e-mail with a link.">
        <Input label="E-mail" type="email" bind:value={ mail } placeholder="ada@example.com" required />
        <div slot="footer">
          <Button variant="outline" on:click={ asking = false }>Cancel</Button>
          <Button on:click={ send() }>Send</Button>
        </div>
      </Dialog>
      <Toaster />
    </main>
  }
}
```

Theme: CSS custom properties on `:root` (`--cui-sun` the chosen thing, `--cui-solid` the primary
button, `--cui-radius`, `--cui-font`, …; the list is at the top of `styles.css`);
`data-theme="dark"` on an element turns what is inside it dark. Live examples:
https://clarity-js.com/docs/ui.

### Fixed in 1.3 (server rendering of forms)

A `<textarea>`'s value is written as its text and a `<select>`'s value marks its option in the
server's HTML (they were attributes the browser ignores); a `<select>` gets its options before its
value on the client; and hydration compares what a form control holds, so a field with
`bind:value` no longer reports a difference that is not one.

---

## 22. New in 1.4: TypeScript inside a component

**When it applies.** A component is TypeScript when its project is: there is a `tsconfig.json` in
the file's folder or above it, and the `typescript` package is installed there (`npm create clarity
-- --ts` sets both up). It has to be a TypeScript with its JavaScript API, which is 5 or 6
(`npm i -D typescript@6`); TypeScript 7.0, the native compiler, has none, and beside it the 6.0 API
is installed as its makers say (`npm i -D typescript@npm:@typescript/typescript6`), which Clarity
also finds under the name `@typescript/typescript6`. Then every tool reads the file as TypeScript by itself: Vite, Rollup,
webpack, the CLI, the linter, the editor. In a project without them a type in a component is a
compile error that says so. **Look for a `tsconfig.json` before you write a type.**

**What can carry a type.**

```clarity-ts
import type { Row } from './types'
import { fmt } from './fmt'

interface Filter { text: string; done: boolean | null }
export type Tone = 'warm' | 'cold'

component Rows(title: string, rows: Row[] = [], tone: Tone = 'warm', onPick?: (row: Row) => void, ...rest) {
  state picked: Row | null = null
  state filter: Filter = { text: '', done: null }
  state count = 0                                   // no type needed: it is a number
  computed shown: Row[] = rows.filter((r) => r.name.includes(filter.text))
  ref field: HTMLInputElement
  const limit: number = 10

  action pick(row: Row): void {
    picked = row
    onPick?.(row)
  }
  action async load(url: string): Promise<void> {
    rows = (await (await fetch(url)).json()) as Row[]
  }
  onMount { field?.focus() }

  render {
    <section class={ tone } {...rest}>
      <h2>{ title } { fmt(shown.length) }</h2>
      <input ref={ field } on:input={ (e) => filter.text = e.currentTarget.value } />
      <when test={ picked }>
        <p>{ picked.name }</p>
      </when>
      <list items={ shown } as="row" key={ row.id }>
        <button on:click={ pick(row) } disabled={ count >= limit }>{ row.name }</button>
      </list>
    </section>
  }
}
```

- **Parameters**: `name: Type`, `name?: Type` (may be left out), `name: Type = default`,
  `name = default`. Generic components: `component Table<T extends { id: number }>(rows: T[])`.
- **`state x: T = …`, `computed y: T = …`, `ref el: HTMLInputElement`, `store s: T = …`**. Leave the
  type out where the first value says it (`state count = 0`).
- **Actions**: parameter and return types as on any function. Plain `const`, `let`, `function`,
  `class` in the component body are TypeScript as written.
- **At the top of the file or in a component**: `interface`, `type`, `declare`, `import type`,
  `import { type A, b }`. Write `export interface` / `export type` for what another file imports.
- **In any expression**, the template included: `as`, `satisfies`, `!`, generics, type arguments:
  `{ (item as Row).name }`, `rows={ data! }`.
- **Not allowed** (they make code, they are not just types): `enum`, `namespace`, parameter
  properties, decorators. The compiler says so and what to write (`const Tone = { … } as const`, or a
  `.ts` module).

**Parameter defaults and optional parameters are new for everyone** (JavaScript projects too):
`component Badge(label, tone = 'plain', count?)`. A default is used when the caller hands over
nothing (or `undefined`), and may read an earlier parameter.

**What the types mean.**

- A parameter with a type must be given by the caller unless it has `?` or a default. **A parameter
  with no type may be left out** and is whatever the project's settings make of an untyped thing
  (an error under `strict`, which tells you to write the type).
- A `ref` is `null` until its element is there: `ref field: HTMLInputElement` reads as
  `HTMLInputElement | null`, so `field?.focus()` or a test. Without a type a ref is the element it is
  put on (`<canvas ref={ c }>` makes `c` an `HTMLCanvasElement | null`).
- `<when test={ x }>` narrows `x` inside it, as an `if` does: `picked.name` is fine inside
  `<when test={ picked }>` and an error outside it when `picked` may be null.
- In `<list items={ rows } as="row" index="i">`, `row` is one of `rows` and `i` a number.
- A handler's `e` is the event of that element: on `<input on:input>` `e.currentTarget` is the
  `HTMLInputElement` (and on `input`, `textarea` and `select`, `e.target` too). Elsewhere
  `e.target` is an `EventTarget`, as in the DOM's own types: use `e.currentTarget`, or `as`.
- A component's tag is checked as a call: an attribute of the wrong type, one that must be given
  and is not, and **an attribute the component does not take** are errors (a `...rest` parameter
  takes any attribute). `on:pick={ … }` is the parameter `onPick`; when the handler is written as a
  statement, its `e` is what `onPick` is called with.

**Checking.** `npx clarity check` checks the whole project: what does not compile, what the linter
finds, and the types, of the `.ts` files and the components together (so `main.ts` is checked
against the real props of `App.clarity`, and one component against another). `clarity check
src/Card.clarity` is one file; `--no-types` leaves the types out. The remarks are TypeScript's own,
at the line and column of the `.clarity` file:

```
src/Card.clarity:5:9 - error TS2322: Type 'string' is not assignable to type 'number'.
```

The settings are the project's (`strict` or not): in a loose project an untyped component draws no
remark. The language server and the VS Code extension show the same remarks as you type.

From code: `import { checkTypes, formatTypeProblems } from '@ozsarman/clarityjs/typecheck'`,
`checkTypes({ cwd })` → `{ problems: [{ file, line, col, endLine, endCol, message, code, severity }], … }`.
A bundler plugin takes `typescript: false` to read every component as JavaScript, or a
`typescript` module to read with; left out, the project decides.

**For an LLM.** In a TypeScript project: type every parameter, type state whose first value does
not say enough (`null`, `[]`, a union), use `e.currentTarget`, treat refs as possibly null, and run
`npx clarity check` before you say it is done. In a JavaScript project: none of this, except
defaults and `name?`, which work everywhere.

---

## 23. New in 1.5: a tool that ports React and three.js

`@clarity-js/port` is a package of its own. It reads a React component, a React Three Fiber scene
or a script that builds a three.js scene, and writes the Clarity component that does the same, by
rule. It compiles and lints each file it writes and lists, with the line of the original, what a
rule could not do. It does not change the files it reads, and it does not guess.

```bash
npx @clarity-js/port src/                  # .jsx, .tsx and three.js scene scripts under src/
npx @clarity-js/port src/Cart.jsx          # one file
npx @clarity-js/port src/ --out clarity/   # write into another folder
npx @clarity-js/port src/ --dry            # write nothing: only the report
```

**What it does by rule.**

- A React component: props → parameters (types from the props interface in a `.tsx` file),
  `useState` → `state` (a setter call is an assignment), `useMemo` and a `const` worked out from
  state or props → `computed`, `useCallback` and functions → `action`, `useRef` on an element →
  `ref`, `useEffect(…, [])` → `onMount`, `useEffect(…, [a, b])` → `effect on (a, b)`, `useReducer`
  → a `state` and an `action dispatch`, an early return → `<when>`, `&&` and `?:` → `<when>` /
  `<else>`, `.map` → `<list>`, `value` + `onChange` → `bind:value`, `children` → `<slot />`. What
  stood beside the component (constants, helpers) goes to a module of its own, `Name.shared.js`.
- A React Three Fiber scene → `@clarity-js/gl`: `<Canvas>` → `<Scene>`, a mesh with its geometry
  and material → one `<Mesh>`, lights, `<group>` → `<Group>`, `<OrbitControls>` → `<Orbit>`,
  `useFrame` → `frame()` in `onMount`, colours → `#rrggbb`, `rotation.y` → `rotation[1]`.
- A three.js script (followed at its top level and through its `init()`): what it makes with `new`
  and adds to the scene → markup; `position.set(…)`
  and the like → props; the camera, background, fog and shadows → `<Scene>`; a model loaded with
  `GLTFLoader` → `<Model src>`; the function that ran every frame → `frame()`; the renderer's
  housekeeping is dropped.

**What it leaves, and says.** A `// TODO(port):` remark in the file and a line in the report: a
class component, a hook of the project's own, a render prop, `useImperativeHandle`, JSX kept in a
variable, `flushSync`, a props type that is not in the file (the parameters are left untyped),
`useThree`, drei's helpers, objects made in a loop or by a function of a script, a texture, a
raycaster, a material changed while the scene runs. On a large code base expect a list: it does
the mechanical part.

**Three things it carries over on purpose.** In React a function reads a state as it was at the
last render, so a read after a set gives the old value; where a function does that, the port reads
`<name>Before`, taken at the function's start. A prop that has another name inside the component
(`{ rows: rawRows }`) while the component has its own `rows`: the parameter keeps the prop's name
and the component's own becomes `ownRows`. And an element that holds text is written on one line,
because in Clarity a line break beside text is a space (in JSX it is nothing).

**For an LLM.** When asked to port a React or three.js project: run the tool first
(`npx @clarity-js/port src/`), read its report, then finish each `TODO(port)` remark with the
porting table of the skill (`references/porting.md`). Do not port by hand what a rule already
ports. After that, read each file once: delete a `<name>Before` where the new value was meant,
give an `own…` name a better one, type the parameters the tool left untyped,
give the scene's `<div>` the size it should have, and look at the lights (their strengths are not
on the same scale as three.js's).

From code: `import { portReact, portThree, portFiles, formatReport } from '@clarity-js/port'`;
`portReact(source, { typescript, filename })` → `{ clarity, shared, components, notes }`, with
`notes: [{ line, level: 'done' | 'todo', text }]`.

### Fixed in 1.5

- **A `ref` is not data.** Setting something on a ref's element (`box.scrollTop = 0`,
  `field.value = ''`, `el.style.width = …`) is a change to the element, not to the ref. An effect
  that reads a ref and sets something on its element no longer re-triggers itself.
- **`aria-*` with `true` or `false`.** `aria-pressed={ on }` writes `aria-pressed="true"` or
  `"false"` (it wrote an empty value, or removed the attribute). The same for `draggable`,
  `spellcheck` and `contenteditable`, which the browser also reads as words.
- **The linter and a pattern's reads.** `const { [key]: value = most } = settings` reads `key` and
  `most`; the linter took them for names declared a second time.

## 24. New in 1.6: `clarity gpu-check`, a scene on WebGL2 and on WebGPU

`clarity check` reads components. It does not compile shaders: only a GPU does, and WebGL2 and
WebGPU do it differently (WebGL2 compiles the GLSL; for WebGPU it is translated to WGSL and the
GPU compiles that). `clarity gpu-check` opens the running application twice in a real browser
(Chrome, Chromium or Edge), draws the scene once with each backend at the same moment, and
compares the two pictures.

```bash
npm run dev
npx clarity gpu-check http://localhost:5173/                              # the scene as it starts
npx clarity gpu-check http://localhost:5173/ --frame 120 --out artifacts/scene
npx clarity gpu-check http://localhost:5173/ --replay tests/replays/pour.json --frame 120
npx clarity gpu-check http://localhost:5173/ --scene main --viewport 1440x900 --dpr 1 --threshold 8 --tolerance 0.002 --json
```

- **The same moment in both.** The shared clock is paused before the page's scripts run and
  moves only when the check steps it; `Math.random()` starts from `--seed`; a quality dial does
  not step by itself; no picture is taken before loads have finished and the scene has stopped
  asking for pictures. `--frame n` is the picture after n steps of `--dt` seconds (1/60); with
  `--replay`, after the first n frames of a page tape, or n steps of a simulation tape.
- **The backend is checked, not assumed.** The report has the backend that was asked for and the
  one the scene used. WebGPU asked for and WebGL2 used is `fallback`; no WebGPU in the browser is
  `unavailable`. Neither is a pass. Check the dev server: a build of a page that never asks for
  WebGPU has no WebGPU renderer in it, and the check says `fallback` and why (a page with
  `backend={ webgpu }` or `defaultBackend(webgpu)` can be checked as a build too).
- **A shader the GPU refuses** is reported with its backend, its stage, the material (by the
  names of the meshes it is on) and the compiler's message; with the file and line when the
  application is served by Vite's dev server and the shader is a `.glsl` / `.vert` / `.frag` file
  or a text marked `/* glsl */`. A program that does not link gets no line.
- **Results and exit codes:** 0 `pass` · 1 `different` · 2 `shader-error` · 3 `unavailable` ·
  4 `fallback` · 5 `scene` (none, or several and none named) · 6 `not-ready` · 7 `replay` ·
  8 `error`. `--out` writes `webgl2.png`, `webgpu.png`, `diff.png`, `report.json`; `--json`
  prints the report.
- `threshold` and `tolerance` mean what they mean for golden frames: how far a colour channel
  (0 … 255) may be off, and the share of pixels (0 … 1) that may be different. Pictures of
  different sizes fail.

A scene has a name, for this and for the devtools: `<Scene name="main">`. With several scenes on
a page the command has to be told which (`--scene main`).

A page with more to it tells the check, once, when it starts. `gpuCheckHook` does nothing unless
a check is driving the page:

```js
import { gpuCheckHook } from '@ozsarman/clarityjs/gpu-check-hook'

gpuCheckHook({
  scene: 'main',                                          // which <Scene name="…">
  setup: ({ seed }) => game.reset(seed),                  // where every run starts
  ready: () => assets.loaded,                             // a promise, or a function that gives one or answers true / false
  input,                                                  // from createInput(): a page tape is played into it
  on: { start: () => game.start() },                      // notes put on a page tape with recordPage().note
  sim: { make: createSim, show: (sim) => game.use(sim) }, // a simulation tape: how to build it, and how it reaches the screen
})
```

From a script (Node): `import { gpuCheck, formatGpuCheck } from '@ozsarman/clarityjs/gpu-check'`;
`const report = await gpuCheck({ url, frame: 120, out: 'artifacts/scene' })`, and `report.exit`
is the exit code above.

What it cannot hold still: a loop of the page's own (`requestAnimationFrame`, a timer,
`Date.now()`). Take time from `frame()` and the clock, and chance from a seed.

---

## 25. New in 1.7: the devtools' 3D tab switches effects and lights

`initDevtools()` (from `@ozsarman/clarityjs/devtools`, in development) has a **3D** tab. Since 1.7
it also lists what each scene really draws with, and answers "what does this effect, or this
light, add to the picture, and what does it cost?" without a change to the page's code. Needs
`@clarity-js/gl` 1.2 or later in the page.

- **Listed:** the bloom and every pass of a `createLens()` lens (`refraction()`, `depthOfField()`,
  `ambientOcclusion()`, `transparency()`, `outline()`, `fxaa()`, `taa()`, `grade()`, `reflections()`,
  `motionBlur()`, a `lensPass()` of the page's own), and every light (sun, sky, ambient, point,
  spot, each area light). By its name where it has one (`<AreaLight name="oven">`,
  `<PointLight name="lamp">`, `lensPass(src, { name: 'warm tint' })`), otherwise by what it is,
  numbered where there are several ("area light 2"). A pass made by hand with no `kind`, and a
  lens of the page's own (no `passes`), are listed without a switch, with the reason.
- **A switch is the tool's.** It never writes over what the page set. Off in the tab, a light
  keeps taking the page's intensity and shines with the page's current value when let go. A pass
  that is off is stepped over: none of its work is done (bloom off draws none of its passes; a
  strength of 0 still draws them all). `refraction()` off gives the glass back to the scene, drawn
  as the material it is; on again it takes it over on the next picture.
- **Hold this moment** pauses the page's one clock (every scene and every `frame()` callback; the
  tab says how many scenes). Pictures are still drawn when a switch changes; the game does not
  move. A game the page had paused itself stays paused when the tab lets go.
- **Compare:** the held moment drawn with the part and without it, two pictures side by side.
- **Cost:** the same pictures with the part and without it: 30 to warm up and 180 timed for each,
  at the scene's own size and quality level, with the quality dial held. Median, p95 and count for
  each clock, by name: *GPU time* by the GPU's own clock (`EXT_disjoint_timer_query_webgl2` with
  WebGL2, `timestamp-query` with WebGPU; where the browser has neither the tab says so and shows
  none), *CPU time issuing the picture* (`performance.now()` around the draw; the GPU has not
  drawn it yet), *frame interval* (`requestAnimationFrame`; the whole page, never less than the
  display's beat). Readings taken while the GPU reports its clock disturbed are left out and
  counted. A difference inside the noise is called that; no cost is claimed from it. If the
  picture's size, the quality level or the camera changes meanwhile, nothing is reported. (The
  `dt` of `api.watch()` is the step of the game's clock, not what a picture cost.) *Over a
  moving sequence*: the game is stepped 1/60 s at a time and each step is drawn once with the part
  and once without it; no frame interval is given for it.
- **Let go:** closing the panel, leaving the tab, cancelling, or the scene going puts back every
  switch, the clock, the quality dial and the pointer. Nothing is loaded before the tab is opened,
  no GPU timer runs before a cost is asked for, and a scene at rest stays at rest with the tab open.
- **In a build** the tools are left out (a scene's `inspect()` resolves to `null`, and the tab says
  so). A build that wants them: `initDevtools({ inspect: inspectScene })`.

```js
import { inspectScene } from '@clarity-js/gl'

const tools = await inspectScene(scene)        // scene: what <Scene onCreated> gave you (also: scene.inspect())
tools.parts()                                  // [{ id, group: 'effect' | 'light', kind, label, detail, on, can, why, idle }]
tools.set(id, false)                           // off for now → true if anything changed; set(id, true) lets it go
tools.clear()                                  // let every switch go → how many were off
tools.hold()                                   // { ours }: false when the page had its clock paused already
tools.release()
const run = tools.measure(id, { warmup: 30, frames: 180, moving: false, dt: 1 / 60, onProgress })
const m = await run.done                       // null when cancelled (run.cancel()) or the scene went
m.backend; m.device; m.width; m.height; m.quality
m.clock                                        // { interval: 'requestAnimationFrame' | null, cpu: 'performance.now()', gpu: name | null, why }
m.on.gpu; m.off.gpu                            // { median, p95, p25, p75, n, grain } in ms, or null · also .cpu, .interval, .lost
m.difference.gpu                               // { ms, band, real } · real: the difference is outside the noise
tools.dispose()                                // the scene does this itself when it goes
```

`scripts/check-devtools-3d.mjs` (in the repository) holds the tab to all of this in a real browser,
with WebGL2 and with WebGPU.

## 26. New in 1.8: many lamps

A set of lights has eight lamps (point and spot) that every lit surface adds up. Since 1.8
(`@clarity-js/gl` 1.3) a scene can have any number:

```clarity
import { Scene, PointLight, manyLamps } from '@clarity-js/gl'

<Scene manyLamps={ manyLamps }>
  <list items={ lanterns } key="id">
    <PointLight position={ [item.x, item.y, item.z] } color="#ffb35c" intensity={ 3 } distance={ 5 } />
  </list>
</Scene>
```

- **How:** the picture is cut into cells (16 × 9 across the screen, 24 slices of distance, thinner
  near the eye). Before each picture the lamps are sorted on the CPU into the cells their light
  reaches; a lit surface adds up only the lamps of its own cell. Give each lamp a `distance`: a
  lamp with none is cut where it adds almost nothing, which can be far.
- **Shadows:** the lamps with `castShadow` take the eight, nearest to the eye first, and share the
  tiles of the lamps' shadow map (`<Scene shadows lamps={ lampShadows }>`: eight lamps' worth); every other lamp
  goes into the cells and casts none.
- **Without `manyLamps`** a scene with more than eight lamps draws eight and warns once. Taken away
  while the scene runs, the cells are put out.
- **What they light:** `standard`, `textured` and `physical` surfaces (the base layer; a clear coat
  and cloth's sheen still take the eight). A shader of your own that puts `${LIGHTS}` in and calls
  `shade()`: `manyLamps(lights).include(material)`. Toon, matcap and basic are lit their own way.
- **By hand:** `const many = manyLamps(lights, { most: 256, cells: [16, 9, 24] })`; `many.point(i,
  position, colour, strength, reach, decay)`, `many.spot(i, position, target, colour, strength,
  { angle, penumbra, reach, decay })` (their own numbers, 0 … most − 1), `many.off(i)`,
  `many.clear()`, `many.count` (how many from 0 are looked at), `many.update(camera)` before each
  picture, `many.stats` (`{ lamps, busiest, entries }` after an update).
- **The cells are made for the scene's camera.** A picture drawn from elsewhere (a reflection probe)
  looks at the cells that point would have. Reversed depth for very large scenes is not here yet.

## 27. New in 1.9: physics

Clarity has a physics kit of its own (`@ozsarman/clarityjs/physics`, about 9 KB gzipped): bodies
that fall, roll, slide, bounce and rest on each other, ground made of triangles, a character that
walks among them, and a world that runs the same every time. `<Body of={ body }>` in
`@clarity-js/gl` (1.4) puts a body in the scene:

```clarity
import { Scene, Body, Mesh } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'
import { createPhysics } from '@ozsarman/clarityjs/physics'

component Crates() {
  const world = createPhysics()
  const floor = world.body({ shape: 'plane' })                           // no mass: it never moves
  state crates = [0, 1, 2, 3].map((i) => world.body({ shape: 'box', size: [1, 1, 1], position: [0, 1 + i * 1.1, 0], mass: 1 }))
  const hero = world.character({ position: [3, 0, 0] })
  const stop = frame((dt) => { hero.move([-1, 0], { speed: 2 }); world.step(dt) })

  render {
    <Scene shadows camera={ { position: [6, 5, 8], lookAt: [0, 1, 0] } }>
      <list items={ crates } key="id"><Body of={ item } color="#c9925a" castShadow /></list>
      <Body of={ hero }><Mesh geometry="box" args={ [0.5, 1.7, 0.5] } position={ [0, 0.85, 0] } /></Body>
    </Scene>
  }
}
```

- **The world:** `createPhysics({ gravity, step, iterations, most, sleep })`. `world.step(dt)` takes
  whole steps of `step` seconds (1/60), at most `most` (4) a call, and keeps the rest for the next
  call. `iterations` (20) are the passes of the solver: more for taller stacks. `world.bodies`,
  `world.time`, `world.steps`, `world.report()` (`{ time, steps, bodies, awake, characters }`).
- **Bodies:** `world.body({ shape, …, position, rotation | quaternion, velocity, angularVelocity,
  mass, kinematic, restitution, friction, damping, angularDamping, rolling, group, mask, name,
  data })`. Shapes: `'sphere'` (`radius`), `'box'` (`size: [w, h, d]`), `'capsule'` (`radius`,
  `height` of its middle, along y), `'plane'` (`normal`, `offset`) and `'mesh'` (`positions`,
  `indices`: ground and walls of triangles). No mass (or 0), a plane or a mesh: it never moves;
  `kinematic: true`: it moves only by the speed you give it, and pushes what is in its way.
  `body.position` and `body.quaternion` are where it is now; `body.impulse(j, at)`,
  `body.push(force)`, `body.place(position, quaternion, keep)`; `body.sleeping`.
- **Sleep:** bodies that touch make a group, and a group that has been still for half a second
  sleeps until something moving touches it; a sleeping body costs nothing. A body taken out with
  `world.remove(b)` wakes what rested on it.
- **Groups and masks:** two bodies meet only if each one's `group` is in the other's `mask` (bits;
  1 and all). Change `mask` at any time, for a toy that flies home through the others.
- **A character:** `world.character({ radius, height, position, step, slope, mass, mask })`, a
  capsule that walks: `c.move([x, z], { speed, jump })` each frame. It is stopped by walls, walks up
  steps up to `step` (0.3 m) high, stands on slopes up to `slope` (50°) and slides down steeper
  ones, falls, jumps, and pushes bodies as much as it outweighs them. `c.position` is its feet,
  `c.grounded`, `c.ground`.
- **Rays and touches:** `world.raycast(origin, direction, far, skip)` → `{ body, point, normal,
  distance }` or null (`skip`: a list, or a test). `world.onContact(fn)` calls
  `fn({ a, b, at, normal, speed })` when two bodies start to touch; it returns a function that stops.
- **The same every time:** a step uses only + − × ÷ and square roots, which every JavaScript engine
  rounds alike, so the same bodies and the same steps give the same world to the last bit, in a
  browser, in a Node test and on another machine. `world.snapshot()` is plain data (JSON);
  `world.restore(s)` goes back to that moment, and the same steps then give the same world again.
- **Drawing it:** `<Body of={ body }>` is a group whose position and quaternion are the body's own
  (nothing is copied; each picture shows where the last step left it). Its children move with it;
  with none, it draws a sphere, box or capsule of the body's size with the material props given
  (`color`, `roughness`, `castShadow`, …). A character has no turn of its own: give the `<Body>` a
  `rotation`. Moving the node (a handle, the devtools) places the body.
- **Fast bodies (1.12):** a body that would move further in one step than half its thinnest part is
  swept along its path first and stops where it would first touch something, so a fast ball or brick
  does not pass through a thin board, a wall of triangles or a floor. `continuous: false` on the body
  (or `createPhysics({ continuous: false })`) turns it off.
- **Not in the kit:** a box against a mesh touches by its corners (joints, cars and cloth came in 1.11:
  `@ozsarman/clarityjs/joints`, below; soft bodies after it: `@ozsarman/clarityjs/soft`). A tower of more than ten boxes wants more `iterations`.

## 28. New in 1.10: the interface in the scene

A part of the page's own interface can stand on a surface of the 3D scene: `<Panel>` in
`@clarity-js/gl` (1.5). Its children are ordinary Clarity markup, with state, events, forms, focus
and a screen reader:

```clarity
import { Scene, Mesh, Panel } from '@clarity-js/gl'

component Kiosk() {
  state count = 0
  render {
    <Scene camera={ { position: [0, 1.5, 3], lookAt: [0, 1.2, 0] } }>
      <Mesh geometry="box" args={ [1, 2.4, 0.4] } position={ [0, 1.2, -0.25] } color="#2c5d8a" />
      <Panel width={ 0.8 } height={ 0.5 } pixels={ 400 } position={ [0, 1.5, 0] } class="screen">
        <h2>{ "Pressed " + count }</h2>
        <button on:click={ count = count + 1 }>Press</button>
      </Panel>
    </Scene>
  }
}
```

- **Where the browser has HTML-in-Canvas** (Chrome; `<canvas content="drawable">`), the panel's DOM
  lives inside the scene's canvas, is drawn onto a rectangle of the scene each time it changes
  (hidden by what stands in front of it, fogged as the scene is), and the canvas is told where it was
  drawn, so a click, a hover and the keyboard reach it there. WebGL2 and WebGPU.
- **Elsewhere** the same DOM stands in front of the scene, turned in CSS to where the rectangle is: it
  works the same, but nothing in the scene can hide it. `mode="overlay"` asks for this way, `"canvas"`
  for the other only (nothing where the browser has none); `onMode(mode)` says which it got, and
  `mode` may be state.
- **Props:** `width`, `height` (in the scene), `pixels` (how wide the DOM is laid out, 480; its height
  follows), `resolution` (texture pixels per CSS pixel), `lit` (lit by the scene's lights; default:
  its own colours, as a screen), `transparent`, `opacity`, `class`, `style`, and every node prop
  (`position`, `rotation`, `name` …). Style its contents with the page's CSS. What happens on a panel
  (a drag, a wheel, a key) does not reach the scene's own controls.
- **By hand:** `htmlInCanvas(canvas, renderer)`; `panelTransform(world, camera, size, box, across,
  down)` → `{ matrix, facing, inFront }`, where a box of DOM lands on the canvas.

**Decals.** `<Decal of={ node } at={ [x, y, z] } normal={ [0, 0, 1] } size={ [w, h, depth] } map={ picture } />`
presses a picture onto the surface of a mesh you hold (a `ref`): the triangles inside the decal's box
are cut to it and given the picture, and the decal is a child of the mesh, so it moves with it and
bends round edges and curves. `spin`, `lift`, `color`, `opacity`, `roughness`, `alphaTest`.
`createDecal(lights, node, options)` → `{ nodes, material, set(changes), dispose() }`;
`decalTriangles(geometry, world, options)` for the triangles alone.

**Letters as solids.** `textShape(text, { size, depth, font, weight, align, bevel, bevelSegments })` gives triangles for
`<Mesh geometry>`: the words are drawn in any font the browser has, their outlines traced and extruded
with their holes; `bevel` cuts their edges back (keep it small beside the thinnest stroke), `bevelSegments` rounds them.
`<Text>` stays the way for words that are flat, sharp at any size and cheap.

## 29. New in 1.11: kept screens, view transitions, urgent first, twenty-two components, a phone app

**`<activity>`: made once, kept, hidden.** What is inside is made the first time and kept with its
state. Hidden, it is not shown (`display: none`, `inert`, the focus moved out) and its updates wait;
what changed meanwhile is drawn once, when it is shown again. For tabs, a stack of screens, a panel
opened often.

```clarity
component Shell() {
  state tab = "inbox"
  render {
    <main>
      <activity visible={ tab === "inbox" }><p>Inbox</p></activity>
      <activity mode={ tab === "search" ? "visible" : "hidden" }><p>Search</p></activity>
      <button on:click={ tab = "inbox" }>Inbox</button>
      <button on:click={ tab = "search" }>Search</button>
    </main>
  }
}
```

`onActivity((shown) => …)` (from `@ozsarman/clarityjs`), called in a component under an `<activity>`, is
told at once and on every change; it returns a function that stops it. Assign it
(`const stop = onActivity(...)`): a bare call is not a declaration in a component's body.

**`<fragment ref={ group }>`: one handle to a group.** The children go on the page with no element round them, and
`group` (a `ref`) holds one handle to the elements at the top level: `addEventListener`/`removeEventListener` (on each
of them, and on those that come later), `focus()` / `focusLast()` (the first or last thing inside that takes the
focus), `blur()`, `observeUsing(observer)` / `unobserveUsing` (Intersection-, ResizeObserver), `getClientRects()`,
`children`, `compareDocumentPosition`, `scrollIntoView`. Use it in `onMount` or a handler, not while rendering.

**View transitions.** `viewTransition(update, { types })` from `@ozsarman/clarityjs` runs a change of
state inside `document.startViewTransition`; without it, or with reduced motion, the change just
happens (both return `{ finished, ready, updateCallbackDone }` promises). `<ViewTransition name={ … }
class={ … }>` gives its element a `view-transition-name` (may be state). The router's
`navigate(path, { viewTransition: true })` does it for a page change.

**`hidden="until-found"`.** `hidden={ "until-found" }` is written as that value (on the page and by
the server); `true` is plain `hidden`, `false` none. Such an element is closed, but the browser's
find-in-page (and a link to its text) reaches it and fires `on:beforematch` before showing it.

**`@clarity-js/ui` 1.4: ten more components.** Same rule: what is not a prop lands on the element.

| Component | Its own props | Notes |
|---|---|---|
| `Accordion` | `value`, `items` (`{ value, label, disabled }`), `multiple`, `level` | `bind:value` (an array with `multiple`). Each part: `<div slot="<its value>">`. Closed parts are `hidden="until-found"` and open when find-in-page reaches them. `on:change`. |
| `RadioGroup` | `value`, `options` (`{ value, label, hint, disabled }`), `label`, `name`, `row` | `bind:value`. A fieldset of real radios. `on:change`. |
| `Slider` | `value`, `min`, `max`, `step`, `label`, `format`, `id` | `bind:value`. `format(v)` is shown and read out. |
| `Progress` | `value`, `max`, `label` | No `value`: busy, not how far. |
| `Popover` | `label`, `title`, `open`, `side`, `align`, `variant`, `size` | Its content is the panel. Top layer, flips when there is no room, Escape or a press outside closes it. |
| `Drawer` | `open`, `title`, `side` right\|left\|bottom, `dismissable`, `closeLabel` | `bind:open`. A modal `<dialog>`; `<div slot="footer">` for its buttons. |
| `Pagination` | `page`, `pages`, `siblings`, `label`, `previousLabel`, `nextLabel` | `bind:page`. `on:change`. |
| `Breadcrumbs` | `items` (`{ label, href }`), `label` | The last item is this page. |
| `DatePicker` | `value` ("YYYY-MM-DD"), `label`, `hint`, `min`, `max`, `isDisabled(day)`, `locale`, `weekStart`, `id` | `bind:value`. The field reads the day as the locale writes it in figures, or ISO; the button opens a month (arrows, Home/End, Page Up/Down, Enter, Escape). |
| `CommandPalette` | `open`, `commands` (`{ id, label, group, hint, keys, keywords, run, disabled }`), `placeholder`, `label`, `empty`, `shortcut` ("mod+k"), `limit` | `bind:open`. ⌘K/Ctrl+K anywhere; best match first, letters marked; arrows, Enter runs, Escape. `on:run`. |

```clarity
import { Accordion, Drawer, Button } from '@clarity-js/ui'

component Help() {
  state open = "shipping"
  state cart = false
  render {
    <main>
      <Accordion bind:value={ open } items={ [{ value: "shipping", label: "When does it ship?" }, { value: "returns", label: "Can I send it back?" }] }>
        <p slot="shipping">Within two working days.</p>
        <p slot="returns">Yes, for thirty days.</p>
      </Accordion>
      <Button on:click={ cart = true }>Cart</Button>
      <Drawer bind:open={ cart } title="Your cart" side="bottom"><p>Two items.</p></Drawer>
    </main>
  }
}
```

**An iOS and Android app.** `npm create clarity@latest my-app -- --mobile --router`: section 34 (since 1.23 it
starts on `@clarity-js/mobile`).

**Far away: reversed depth** (`@clarity-js/gl`). `<Scene depth="reversed">`: depth runs 1 near → 0 far in
32-bit floats, so far things stop fighting; `camera={ { far: Infinity } }` is fine. WebGL2 needs
`EXT_clip_control` (`api.reversedDepth` says whether it got it; `renderer.reversedDepth` whether it can). By
hand: `renderer.target(w, h, { depth: 'texture', reversed: true })` (`t.reversed`), drawn with
`camera.reversedProjection`. A pass of your own reads either kind with `LENS_DEPTH` (`viewZ`, `viewAt`,
`skyAt(uv)`; the lens fills `uDepthMap`); `frame.reversed` says which.

**Baked light** (`@clarity-js/gl`): `const baked = await bakeLighting(api.scene, { lights: api.lights, texels: 8,
samples: 64, bounces: 1, mode: 'all' | 'indirect' })`, then `baked.apply()` and `api.invalidate('baked')`. Soft
shadows of the sun and the lamps, sky above and ground below, bounced light; plain JavaScript, the same bytes
every run (runs in Node). `baked.save()` → bytes; `loadBake(bytes, api.scene, api.lights)` puts them back on the
same scene. A mesh that moves: `<Mesh bake={ false }>` (`node.bake = false`). Bakeable: standard, textured,
physical. `lightmapUVs(geometry)` and `lightMapped(material, lights, texture)` by hand.

**Joints, cars and cloth** (`@ozsarman/clarityjs/joints`, plugged into a `createPhysics()` world; deterministic,
kept by `snapshot()`):

```js
import { hinge, ballJoint, fixedJoint, vehicle, cloth } from '@ozsarman/clarityjs/joints'
const swing = hinge(world, door, frame, { at: [0.05, 1, 0], axis: [0, 1, 0], limits: [-90, 90] })   // a's turn against b's
swing.motor = { speed: -0.5, most: 10 }                  // rad/s, N·m
ballJoint(world, link2, link1, { at: [0, 2.6, 0] })       // b null: held in the world
fixedJoint(world, brickA, brickB, { breakAt: 4000 })      // any joint: breakAt (N), .broken, .remove()
const car = vehicle(world, chassis, { engine: 6000, wheels: [{ at: [-0.8, -0.3, -1.3], steer: true, drive: false }, …] })
car.drive(throttle, steer, brake)                         // −1…1, −1…1 (right +), 0…1; car.speed; car.wheels[i].position / quaternion
const flag = cloth(world, { width: 2, height: 1.2, columns: 24, rows: 15, position: [1, 4, 0], pins: 'left', wind: [6, 0, 2] })
```

Draw a car's chassis with `<Body of={ chassis }>` and each wheel with `<Body of={ car.wheels[i] }>` (children: the
wheel's mesh); cloth with `<Cloth of={ flag } color="#c8102e" />` from `@clarity-js/gl` (lit on both sides). Setting
`joint.motor` wakes the bodies it turns. All of them in one place: the showcase's Windmill Lane (/demos/WindmillLane.html).

**Soft bodies** (`@ozsarman/clarityjs/soft`): a jelly, a cushion, a ball that squashes.

```js
import { softBody } from '@ozsarman/clarityjs/soft'
const jelly = softBody(world, { shape: 'box', size: [1, 1, 1], segments: 4, position: [0, 3, 0], mass: 2, stiffness: 0.6, volume: 1, bounce: 0.3 })
const ball = softBody(world, { shape: 'ball', radius: 0.5, pressure: 1.2, pins: [0] })     // pressure over 1 blows it up
jelly.push([0, 4, 0], dt)                                   // a shove; jelly.centre(), jelly.volume against jelly.rest
```

It is points held by links that keep their lengths and by the volume they enclose, stepped with the world and kept out of
its planes, balls, capsules and boxes. Draw it with `<SoftBody of={ jelly } color="#ff7a59" />` from `@clarity-js/gl`.

**Panels in a headset**: in `<Scene xr={ immersive }>` a `<Panel>` is drawn for each eye (into the canvas where the
browser can, otherwise painted from its DOM on every change). A controller pointing at it is a pointer on the page
(pointerover/move/out, pointerdown/up, click, focus); the element under it has `data-hover` / `data-press`:
style them as you would `:hover`.

**Urgent first: `startTransition`, `deferred`, `<list virtual>`** (from `@ozsarman/clarityjs`). A write inside
`startTransition(() => …)` happens now, but what it makes the page draw waits for what is urgent (typing,
clicks, animation) and is drawn a few milliseconds at a time; it resolves when all of it is on the page, and
`transitionPending.get()` is true meanwhile. `deferred name = expr` is a computed that lags: it takes each new
value in a transition (skipping those it was too late for), and `name.pending` says it is behind. A list that
has many rows to make inside a transition makes them off the page and puts them in at once. `<list virtual>`
makes only the rows in view (the nearest scrolling ancestor, else the window) and a few either side
(`overscan={ 6 }`); `rowHeight={ 24 }` when all rows are one height, otherwise rows are measured.

```clarity
component Search(rows) {
  state query = ""
  deferred shown = rows.filter((r) => r.name.includes(query))
  render {
    <main>
      <input bind:value={ query } placeholder="Filter" />
      <p class={ shown.pending ? "dim" : "" }>{ shown.length } rows</p>
      <div style="height:400px;overflow:auto">
        <ul><list items={ shown } as="r" key="id" virtual rowHeight={ 32 }><li>{ r.name }</li></list></ul>
      </div>
    </main>
  }
}
```

The field and anything else urgent are drawn at once; the list follows. Rows outside the window do not exist, so
find-in-page does not reach them and an agent reads the list from state (`ai:readable`), not from the page.

**In Chrome's Performance panel.** `tracePerformance()` (from `@ozsarman/clarityjs`) writes what Clarity does to the
browser's timeline, in tracks under "Clarity": Components (each made, nested), Updates (each round of effects),
Transitions (each slice of low-priority work) and Lists (rows made and gone). The Vite plugin and `clarity dev`
turn it on while developing (`clarity({ trace: false })` to leave it off); `tracePerformance(false)` stops it.

## 30. New in 1.12 to 1.16

**Scene editor (1.12).** https://clarity-js.com/editor puts shapes and lamps in a scene by hand (the `<Handle>`,
W/E/R, undo) and exports it as a component: markup in a `<Scene>` with the camera where it was looking, which
compiles and draws as it was. A person can lay a scene out there and hand you the component, or a
`.scene.json` (plain data: `things` with `kind`, `position`, `rotation` in degrees, `scale`, `color`).

**Charts (1.13).** `import { Chart } from '@clarity-js/charts'` takes Chart.js 4's configuration and API as it is:
`new Chart(el, { type, data: { labels, datasets }, options: { plugins, scales, interaction, animation } })`, then
`chart.update()`, `chart.destroy()`, `Chart.register(plugin)`. In markup: `<Chart type="bar" data={ … } options={ … } />`
follows state (build data with `computed`, not a function call, so it stays reactive); short forms take rows:
`<LineChart data={ rows } x="month" y={ ["sales", "costs"] } />`, `<BarChart>`, `<PieChart label value donut>`,
`<ScatterChart>`, `<Histogram values>`, `<Sparkline values>`. SVG by default (accessible, CSP-safe),
`renderer: 'canvas'` for huge data and `chart.ctx`; `renderToSVG(config, { width, height })` on a server.
Plugins draw through `chart.painter` (path, rect, circle, line, text) on either surface.
Since 1.16 (charts 1.1) the types Highcharts and ApexCharts add are dataset `type`s too: `candlestick`, `hollowcandlestick`,
`heikinashi`, `ohlc`, `hlc` (`{ x, o, h, l, c }`), indicators `sma` `ema` `wma` `bollinger` `macd` `rsi` `momentum`
(`linkedTo: 0, period: 20`), `boxplot` (numbers or `{ min, q1, median, q3, max }`), `violin`, `areaRange` (`[low, high]`),
`errorBar`, `dumbbell`, `lollipop`, `bullet`, `waterfall` (`{ isSum: true }`), `heatmap` (`{ x, y, v }`, `options.colorAxis`),
`treemap`/`sunburst` (rows `{ id, parent, name, value }`), `sankey` (`{ from, to, flow }`), `funnel`, `pyramid`, `timeline`
(`{ x: 'Task', y: [start, end] }`), `gauge`, `solidgauge`, `radialBar`, `wordcloud`, `item`, `streamgraph`. Options:
`stacked: 'percent' | 'stream'`, axes `stack`/`stackWeight`, `plotBands`/`plotLines`, `theme: 'dark' | 'auto'`, gradients
(`{ type: 'linear', angle: 90, stops }`) and patterns as colours, `responsive` rules, `sparkline: true`, `group`,
`drilldown: { series }`; plugins `annotation`, `datalabels`, `zoom`, `measure`, `crosshair`, `navigator`, `rangeSelector`,
`brush`, `toolbar`, `dataGrouping`. API: `chart.zoom(2)`, `pan`, `resetZoom`, `addPoint(d, p, { shift })`, `saveView()`,
`toCSV()`, `download('png')`, `sonify()`. `Highcharts.chart(el, hcOptions)` and `new ApexCharts(el, apexOptions).render()`
read those libraries' configuration as written.
Maps, 3D, graphs and plans (charts 1.1): `import world from '@clarity-js/charts/maps/world'` (or `/maps/turkey`, or
GeoJSON) and `{ type: 'map', data: { datasets: [{ map: world, data: [{ id: 'TR', value: 84 }, ['DE', 41]] }] } }` (ISO-2,
ISO-3, name or plate; `joinBy`, `projection: 'equalEarth' | 'mercator' | 'orthographic'`, `rotate`), `mapbubble`/`mappoint`
(`{ id }` or `{ lon, lat }`); `column3d`, `bar3d`, `pie3d`, `doughnut3d` (`offset`), `scatter3d` (`{ x, y, z }`), `surface`
(a grid) with `options.chart3d: { alpha, beta, depth }` (a drag turns them); `network` (`[from, to]` links, `nodes`),
`organization` and `treegraph` (rows `{ id, parent, name, title }`), `venn` (`{ sets: ['A', 'B'], value }`), `parallel`
(labels are the dimensions, rows are arrays or objects); `gantt` (tasks `{ id, name, start, end, dependency, milestone,
completed }`). `Highcharts.mapChart()`, `Highcharts.ganttChart()`, `chart.options3d` and `chart.parallelCoordinates` are read too.

**Clarity Agent (@clarity-js/agent 0.2).** An open-source agent that builds apps, sites and games with Clarity on the
user's own model: `npx clarity agent "…" --model anthropic:claude-sonnet-5-5` (also openai, gemini, deepseek, kimi, minimax,
qwen, glm, mistral, xai, meta, groq, together, fireworks, cerebras, deepinfra, nvidia, ollama-cloud, cohere, byteplus,
azure, bedrock, vertex, and local ollama, lmstudio, vllm, llamacpp, mlx, jan, or `custom` for any OpenAI-compatible
server). Keys: `clarity keys set <id>` (environment, keychain or a 600 file). It uses
clarity_docs, clarity_validate, clarity_run, clarity_look and the game tools (`@ozsarman/clarityjs/make`), file tools that
never leave the project, run_command (asked unless `--allow`), generate_asset (always asked, with its price), ship
(always asked), add_integration (writes src/services/<id>.js for supabase, firebase, neon, planetscale, turso, stripe,
paddle, lemon-squeezy, resend, clerk, auth0, sentry, posthog, inworld, convai) and the tools of any MCP server listed
under "mcp" in .clarity/agent.json. The same conversation in a window of its own: `npx clarity agent app` (a server on 127.0.0.1 with a token
for that run, its page opened as an app window); and in VS Code, as a view in the side bar of the Clarity.js extension.
Both are `createSession({ root, post })` from `@clarity-js/agent/session` under one panel written in Clarity. Every step
that changes files is a checkpoint with its diff (`/changes`, `/diff n`, `/undo n`; "Undo from here" in the panel). With
nobody there: `npx clarity agent --headless --mode auto --allow "npm test" "…"` (`--json`, `--summary`, exit 0 done / 2
steps ran out / 3 refused with `--strict`); `clarity agent ci github|gitlab --write` writes a pipeline job that opens a
pull request; `clarity agent schedule add "0 7 * * 1-5" "…"` and `schedule run|due` for tasks at set times;
`clarity agent chat` answers people on a list in Slack, Discord, Telegram and Linear.
`--mode ask|edits|auto`. `clarity dream "<idea>"` writes dream.md (app: roles, screens, data, flows, API; site: pages,
SEO; game: loop, controls, levels), style.json (palette, type, promptBase) and assets.yaml. `clarity gen <image|sprite|
texture|vector|video|model3d|voice|sfx|music> "<prompt>" --via comfyui|comfy-cloud|higgsfield|minimax|elevenlabs|cartesia|
tripo|meshy|bfl|recraft|pixellab|retrodiffusion|stability|fal|replicate|openai|gemini|runway|luma|leonardo|runware|
wavespeed|pixverse|atlas|ideogram|krea|firefly|forge|drawthings|vidu|3daistudio|inworld|groq|beatoven|piper|scenario|ludo|
figma` (vector: SVG from recraft, ludo or figma); limits
`clarity keys limits --daily 5 --monthly 50`. `clarity ship netlify|cloudflare|vercel|github-pages|surge|itch|rsync|gitlab-pages|fly|railway|render|digitalocean|
firebase|poki|steam|google-play|app-store|meta-horizon [--dir dist]`
publishes a build with the host's own tool (asked; the key in its environment). In code: `createAgent({ root, model,
mode, ask })` → `agent.run(prompt)`, `agent.dream(idea)`.

**Animation (1.13).** `import { tweened, spring, animate, timeline, flip, draggable, stagger, ease } from '@ozsarman/clarityjs/animate'`:
`const w = tweened(0, { duration: 0.6 }); w.set(80)` and read `w()` in markup; `spring(v, { stiffness, damping })`
keeps its speed; `animate(el, { x: 0, opacity: [0, 1] }, { duration, delay })`; `timeline().add(target, to, { at: '<' }).play()`;
`flip(listEl, () => { items = sorted })`; `draggable(el, { bounds, inertia: true })`. All on the shared clock:
`clock.pause()`/`clock.step()` hold and step them in tests.

**Server components (1.14).** `server component Shelf(kind) { const books = await db.books(kind)  render { … } }`:
runs on the server only (any statement, `await` included), sends HTML and no code; no state/effect/onMount (the
compiler says so). A file with one holds only server components. Imported components used in its render are
islands: drawn on the server, alive in the browser with the children the server drew; their props must be data
(JSON). `serverContext()` (from `@ozsarman/clarityjs/server-components`, before the first `await`) is the request:
cookies, params, query, setHeader, setStatus. Vite compiles the file in full for SSR and as a stub for the browser;
the browser asks `GET /_clarity/server?c=&p=` (answered by `createHandler()`) when it needs one again.
`renderServer(App, props, { ctx })` from `@ozsarman/clarityjs/ssr` renders with them outside `@clarity-js/ssr`.

**Partial prerendering (1.14).** `<defer><p slot="fallback">Loading…</p><Basket /></defer>` (or `fallback={ "…" }`):
the page is a shell made at build with the fallback in the hole; a request gets the shell at once and the hole's
content after it in the same response (`<template data-clarity-fill>`, no inline script). Without that server
mode `<defer>` is its content. `prerender({ ppr: true })` writes shells to `_ppr/`; `createHandler({ ppr: pprShells(dir) })`.

**Deploy (1.14).** `npx clarity build --adapter node | static | vercel | netlify | cloudflare` with `src/server.js`
exporting the handler (`export default createHandler({ routes, document })`), and optionally `routes` (their
static paths are prerendered), `prerender` (paths) and `ppr = true`. Uses the project's Vite; the browser entry
comes from Vite's manifest. Outputs: `node dist/server/index.mjs`; `dist/client`; `.vercel/output`;
`.netlify/v1/functions` (publish `dist/client`); `dist/worker` + `dist/wrangler.json`.

**Content-Security-Policy and Trusted Types (1.15).** The runtime writes no HTML strings and no style attributes:
`style={ … }` and `style="…"` go through the CSSOM, emptying is `replaceChildren()`, component styles are
constructed style sheets (or a `<style>` with the page's nonce: `configureCSP({ nonce })` or
`<meta property="csp-nonce" nonce="…">`, which `@clarity-js/ssr` writes). HTML from the app's own server goes
through the Trusted Types policy `clarity`. A policy it runs under: `default-src 'self'; script-src 'self'
'nonce-…'; style-src 'self' 'nonce-…'; object-src 'none'; base-uri 'self'; require-trusted-types-for 'script';
trusted-types clarity`. `npx clarity check --csp [path]` finds what a project has that such a policy refuses
(innerHTML, eval, inline handlers and scripts, setAttribute('style')), with file and line; `// csp-ok` on a line
says it was looked at. A style attribute in server HTML is refused until hydration: prefer a class.

**Building with an agent (1.15).** `npx clarity mcp --make` adds MCP tools for an agent that writes Clarity:
`clarity_docs` (this reference by topic), `clarity_validate` (compile a text or file: errors with line, column and
what to write; lint; CSP), `clarity_run` (render on the server: HTML, warnings, the contract's state) and
`clarity_look` (a headless browser's picture of a localhost page and its console errors).

**Blender (1.15).** The Clarity add-on (`packages/clarity-blender`, https://clarity-js.com/clarity-blender.zip,
Blender 3.6 to 5.x): File › Export › Clarity scene writes `Name.glb` and `Name.clarity` (Blender's camera and lamps
as tags; Z-up becomes Y-up as `[x, z, -y]`). The component uses `blenderLink({ src, camera })` from
`@clarity-js/gl/blender`: `live.src`, `live.camera`, `live.light(name, start)` (each value a signal),
`<Model onLoad={ live.model }>`, `<Scene onCreated={ live.scene }>`. With Blender's live link on (sidebar ›
Clarity, `http://127.0.0.1:7340`) and `?blender` in the page's address, moves arrive as they happen and the scene
is sent again after other changes.

**A game engine for agents (1.16, `@clarity-js/engine` 1.0).** A game is `game.json` (plain data: `kit`, `look`,
`feel`, `levels`, `checks`) and `rules.js` (`export default { setup(state, ctx, level), step(state, dt, ctx),
actions: { name(state, ctx, ...args) }, won, lost, score }`, seeded `ctx.rng`, no DOM). Kits and their actions:
`puzzle-grid` (goals match, push, lights, slide: `swap(x, y, dir)`, `move(dir)`, `press(x, y)`), `platformer`
(`input(dir, jump)`), `top-down` (`input(dx, dy, attack)`, `attack(dx, dy)`), `shmup` (`input(dx, dy, focus)`; fires
by itself), `racing` (`input(steer, throttle)`), `card-board` (goals shed: `play(i, color)`, `draw()`; line:
`drop(col)`), `explore-3d` (`input(dx, dy, talk)`, `talk()`), `physics-toy` (goals topple: `throw(angle, power)`;
stack: `drop(x)`), `blank`. Looks are recipes: `flat`, `pastel`, `pixel`, `neon-night`, `ink-sketch`,
`toy-plastic`, `paper-marbling`, `low-poly-diorama`, and `look` may change `radius`, `glow`, `gloss`, `outline`,
`pattern`, `shade`, `palette`. `npx clarity game new "<one sentence>" [--dir d]` reads the kit, goal and look from
the sentence, makes levels that can be finished, lets bots (random, greedy, planner) play them, fits what fails and
writes a folder (`npm install && npm run dev`). `clarity game play [dir]` (checks: starts, every level finished by
the planner ≥ `checks.finish`, gets harder, not finished by chance; each failing one with the change that fixes
it), `clarity game validate [dir]` (each mistake with its line and fix), `clarity game kits` (each kit's settings
and ranges); all take `--json`. With `clarity mcp --make`: `game_kits`, `game_new`, `game_validate`, `game_play`.
In code: `newGame({ pitch })`, `loadGame(game, rules)`, `play(loaded)`, `fit(game)` from `@clarity-js/engine`;
`mountGame(el, game, rules)` from `@clarity-js/engine/view` draws it on a canvas (keys, pointer, touch pad,
gamepad) with a contract an agent reads (`state`, `level`, `levels`, `legal`) and plays (the kit's actions,
`restart`, `next`); `mountEditor(el, game, rules, { onChange })` from `@clarity-js/engine/editor` is a level editor
(Easier/Harder by `levelChanges`; requests for the agent in its contract: read `requests`, answer with
`setLevel(index, level, note)`). `"sound": { "music": "calm" | "playful" | "tense" | "none", "sfx": true }`: music
composed from the seed, effects synthesized for the events. `clarity game export [dir] --target html | itch | web |
pwa | desktop | capacitor | quest` (MCP `game_export`) packs one build: one HTML file, an itch.io zip, an
installable page, an Electron or Capacitor shell.
Map rows — platformer: `#` ground, `-` ledge, `@` start, `o` coin, `E` walker, `^` spikes, `D` door, `C`
checkpoint; top-down: `#` wall, `.` floor, `@` start, `X` way out, `E` chaser, `S` sentry, `k` key, `L` locked door,
`h` heart, `o` gem. Never name someone else's game or character in a pitch: make your own.

## 31. New in 1.17: a flat world (sprites, tiles, a 2D camera), maps at a slant, finding a way, more for worlds of blocks, land from a height map, smooth ground, shapes from formulas, more for splats

All in `@clarity-js/gl`, beside the 3D parts and drawn by the same scene: a 2D game is a `<Scene>` with a
`<Camera2D>`. x is across, y is up, z only says what is in front. A page that uses none of it carries none of it.

**A sheet** is one picture cut into frames (numbers, no GPU needed):
```js
import { sheet, loadSheet } from '@clarity-js/gl'
const hero = await loadSheet('/hero.png', { frame: [32, 32], ppu: 16 })     // a grid, numbered across then down from 0
const hero = await loadSheet('/hero.json')                                  // TexturePacker or Aseprite: names, trimmed and turned frames, pivots, tags as clips
const hero = sheet(texture, { frames: { idle: [0, 0, 32, 32], jump: { x: 32, y: 0, w: 32, h: 48, pivot: [0.5, 0] } } })
hero.clip('run', { frames: [4, 5, 6, 7], fps: 12 }).clip('die', { frames: { from: 20, to: 27 }, loop: false })
```
`ppu`: pixels per unit (32 pixels at 16 stand two units high). `pivot`: the point that sits on the sprite's place
(`[0.5, 0]`: its feet). `margin`, `spacing`, `count` for a grid. `clip(name, { frames, fps | durations, loop: true |
false | 'pingpong' })`; frames are numbers, names, `{ from, to }`, or the start of the frames' names (`hero.clip('walk_')`).
`loadSheet` and `loadPicture(url, { filter })` load with `filter: 'nearest'` (pixel art) and no mipmaps; pass
`filter: 'linear'` for painted art. `hero.player({ onEnd, onFrame })` → `play(name)`, `update(dt)`, `.frame` by hand.

**One sprite**: `<Sprite sheet={ hero } frame={ 3 } />` or `<Sprite sheet={ hero } play="run" flipX={ left }
speed={ 1 } paused={ false } onEnd={ (clip) => … } position={ [x, y, 0] } />`. Also `flipY`, `flash={ 0…1 }` (towards
`flashColor`: something was hit), `center` (a pivot of your own), `size` (height in units, overriding ppu),
`color`, `opacity`, `rotation`, `alphaTest`. The scene draws by itself while a clip plays. Colours of a sheet are
shown as they were painted (`tone` sends them through the film curve like lit surfaces). In a 3D world:
`<Sprite sheet={ hero } play="walk" upright alphaTest={ 0.5 } castShadow />` stands on the ground, turns only round
its height, hides by depth, throws a shadow of its painted shape, and is blurred by `depthOfField()` like any mesh
(the HD-2D look).

**Many sprites, one draw call**: `<Sprites sheet={ sheet } items={ list } sort="y" on:click={ pick(e.item) } />`.
The list is yours: plain objects read before every picture (change them inside `frame()`):
`{ x, y, z, frame | play, speed, size, scale, rotation, flipX, flipY, color, opacity, flash, center, visible, onEnd }`.
`sort`: `'y'` (lower on the screen is drawn later: a game seen from above), `'z'`, `'depth'`, or `(a, b) => number`;
with `alphaTest` sprites are solid and need no sorting. `facing`: `'eye'` | `'upright'` | `'flat'` (in the node's
x–y plane). `blend="add"` for glows. Pointer events carry `e.item` and `e.index`. By hand: `createSprites(lights,
options)`, `batch.sync(dt, camera)` before each picture.

**Tiles**:
```clarity
import { Scene, Camera2D, Tilemap, Sprite, createTilemap, loadTiled } from '@clarity-js/gl'

component Level() {
  const map = createTilemap({ sheet: tiles, layers: { ground: { solid: true }, deco: {}, ledges: { platform: true } } })
  const rows = map.rows("ground", ["#....#", "######"], { "#": 1 })
  state hero = { x: 2.5, y: -0.5 }
  render {
    <Scene background="#101820">
      <Camera2D ppu={ 16 } zoom={ 3 } pixelPerfect follow={ hero } bounds={ map } />
      <Tilemap map={ map } />
      <Sprite sheet={ heroSheet } play="idle" position={ [hero.x, hero.y, 0] } />
    </Scene>
  }
}
```
A tile is a sheet's frame number + 1 (0 is empty; a name works where frames have names). Cell (x, y) counts columns
and rows from the top-left corner, which sits at the node's place: a cell is one unit, rows go down (`rows: 'up'`
turns that; `tile: [w, h]` sizes a cell). `map.set(layer, x, y, tile, { flipX, flipY, diagonal })`, `get`, `fill(layer,
from, to, tile)`, `rows(layer, lines, legend)`, `paste(layer, numbers, across)`, `clear`, `look(layer, { opacity,
tint, visible, order, parallax, offset })`, `animate(tile, { frames, fps })` (water, a torch),
`cell(point)` ↔ `point(x, y, anchor)`, `at(x, y)`. Layers draw in their order (a layer with `order: 10` is drawn over
sprites, which are 5). A changed cell re-meshes its own chunk of 32 × 32; chunks off the screen are not drawn.
What blocks: `map.solid(x, y)` (a layer marked `solid`, or a tile number in `map.solids`), `map.ledge(x, y)` (a
`platform` layer or `map.platforms`: holds what comes down on it, lets the rest through).
`map.move([x, y], [halfW, halfH], [dx, dy])` → `{ position, hit: [across, up], grounded }` slides a box through the
map (use it for the hero every frame: gravity in dy); `map.cast(from, to)` → the first solid cell on a line, or null.
`autotile({ first })` or `({ tiles: [16 numbers] })`: `terrain.put(map, layer, x, y, on)` picks the tile for a cell's
four neighbours (north 1 + east 2 + south 4 + west 8) and mends them.
`await loadTiled('/level.tmj')` reads what the Tiled editor saves (`.tmj`, `.json`, `.tmx`; tilesets in their own
`.tsj`/`.tsx`; tiles as CSV or base64 with zlib or gzip (zstd: pass `{ unzstd }`); maps without an edge; turned tiles; tiles that move;
groups; each layer's opacity, tint, offset and parallax). A tile or a layer whose custom property `solid` is true
blocks; `platform` makes a ledge. Things placed in the editor: `map.objects` (`{ name, type, x, y, width, height,
center, rotation, tile, point, ellipse, polygon, polyline, text, properties }`, in the map's units, y up),
`map.object('spawn')`, `map.objectsOf('coin')`; `map.properties`; picture layers in `map.images`. Square, isometric
and staggered maps are read (hexagons are not). `<Tilemap on:click>` says `e.cell`, `e.id`, `e.layer`.

**Maps seen at a slant** (Diablo, Ultima Online): `createTilemap({ sheet, orientation: 'isometric', tile: [1, 0.5],
layers: { ground: {}, walls: { solid: true } } })` lays cells out as diamonds (`'staggered'`: diamonds in rows, every
other one half a cell aside, with `stagger: { axis: 'y' | 'x', index: 'odd' | 'even' }`). A tile taller than a cell (a
wall, a tree) stands up: it is drawn by how far down the picture its foot is, and tiles are then cut out and solid so
depth decides what hides what (a layer's `sorted`: `'tall'` (default at a slant) | `true` | `false`; on squares say
`sorted: 'tall'` for trees a walker can pass behind). Give sprites the same depth and they go behind a wall and come
out in front of it: `<Sprites sheet={ people } items={ walkers } depth={ map } alphaTest={ 0.5 } />` (a single
`<Sprite>`: `position={ map.place(gx, gy) }`). Keep a walker's place in the grid, with fractions: `map.place(gx, gy)`
→ `[x, y, z]` in the picture, `map.grid([x, y])` → `[gx, gy]` back, `map.cell(point)`, `map.point(x, y)`,
`map.depth(y)`. `map.move(position, [halfCells, halfCells], delta)` slides along walls in the grid (`.cell`: where in
the grid it now is), `map.cast(from, to)` is a line of sight, `map.around(x, y)` the four cells sharing an edge.
`<Tilemap map={ map } reveal={ hero } revealRadius={ 1.5 } />` opens what stands in front of the hero (its foot:
`{ x, y }`, `[x, y]`, a Node or a function) in a fine pattern so it stays in sight (`map.reveal(point | null, { radius,
soft, rest, lift })` by hand). A click on a standing tile says that tile's own cell; on the ground, the cell under
the pointer.

**Finding a way** (`@ozsarman/clarityjs/path`, no renderer needed):
```js
import { gridPath, smoothPath, flowField, navMesh, follower } from '@ozsarman/clarityjs/path'
const way = gridPath({ from: [2, 3], to: e.cell, blocked: map.solid, diagonal: true })     // A*: [[x, y], …] or null
const walk = follower(smoothPath(way, { blocked: map.solid }).map(([x, y]) => [x + 0.5, y + 0.5]), { speed: 4 })
frame((dt) => { walk.update(dt); const p = map.place(walk.position[0], walk.position[1]); hero.x = p[0]; hero.y = p[1] })
```
`gridPath({ from, to, blocked, cost, width, height, diagonal: false | true | 'corners', around, near, most })`: four
ways or eight (never squeezing past a corner unless `'corners'`), `cost(x, y)` for ground that is slower (Infinity
closes), `near: true` goes as close as it can to a goal it cannot reach (a click on a wall), `around: map.around` for
a staggered map or any neighbours of your own. `smoothPath(way, { blocked | clear })` drops the corners a straight walk
can skip; `gridSight(blocked)(a, b)` is that line of sight. `flowField({ to: [[x, y]], blocked, width, height | reach })`
is one map for a crowd: `distance(x, y)`, `next(x, y)`, `direction(x, y)`. `navMesh(polygons)` (convex shapes that
share whole edges; `[x, y]` on a flat map, `[x, height, z]` in 3D) or `navMesh({ positions, index }, { slope: 40 })`
from a ground's triangles → `mesh.path(from, to, { radius })` (the string pulled tight; null when the parts do not
touch), `mesh.at(point)`, `mesh.clamp(point)`, `mesh.height(point)`. `follower(points, { speed, loop, onArrive })` →
`update(dt)`, `position`, `heading`, `done`.

**The camera**: `<Camera2D height={ 12 } />` (the picture is 12 units high) or `ppu={ 16 } zoom={ 3 }` (each pixel of
the art is 3 × 3 pixels of the screen). `pixelPerfect`: the zoom is a whole number and the camera stands on whole
pixels, so nothing shimmers as it scrolls. `follow={ hero }` ({ x, y }, [x, y], a Node, or a function), `smooth`
(seconds to catch up), `deadzone={ [w, h] }`, `bounds={ map }` (or `{ min, max }`), `position`. `ref` gets the
controls: `shake(amount, seconds)`, `jump(x, y)`, `moveTo(x, y)`, `toWorld(clientX, clientY)`, `toScreen(x, y)`,
`view()`. For a retro picture drawn small and shown large: `<Scene dpr={ 1 / 3 }>` with `pixelPerfect`.

**Far layers**: `<Parallax map={ sky } factor={ 0 } />` (stays with the camera), `<Parallax map={ hills } factor={
[0.3, 1] } repeat="x" size={ 6 } scroll={ [0.2, 0] } position={ [0, -3, -5] } />` (a picture repeated for ever,
carried 0.3 of the camera's way across), `<Parallax factor={ 0.6 }>…children…</Parallax>` (anything lags behind).
A tile layer has its own `parallax`.

**Game kits with your own art (`@clarity-js/engine`).** `platformer`, `top-down` and `shmup` draw pictures in
place of their shapes when game.json has `"art": { "sheet": "art.png", "frame": [16, 16], "fps": 8, "sprites": {
"hero": { "idle": 0, "run": [1, 2, 3, 4], "jump": 5, "fall": 6, "size": [1, 1.5] }, "coin": [10, 11, 12, 13],
"ground": 16, "grass": 17 } }` (or `"frames": { name: [x, y, w, h] }`; `"smooth": true` for painted art). A part
with no picture keeps its shape, so art can come one piece at a time. Parts — platformer: `hero` (idle, run, jump,
fall), `walker`, `coin`, `ground`, `grass`, `ledge`, `spikes`, `door`, `doorOpen`, `flag`, `flagOn`; top-down: `hero`
(idle, walk, attack, hurt), `chaser`, `sentry`, `wall`, `wallFront`, `floor`, `locked`, `exit`, `exitOpen`, `key`,
`gem`, `heart`, `shot`; shmup: `ship`, `foe` (line, vee, sine, dive, column), `boss`, `shot`, `bullet`, `item`.
`clarity game validate` checks it; `clarity gen sprite` makes sheets.

**More for worlds of blocks** (chapter 15 has `createVoxels` and `<Voxels>`): pictures on blocks, light kept in the
cells, land from a seed, a world with no end.
```clarity
import { Scene, Voxels, HemisphereLight, DirectionalLight, createVoxels, createVoxelLand, createVoxelStream, pointerEvents } from '@clarity-js/gl'

component Wilds(tiles) {
  state at = [8.5, 60, 8.5]
  const land = createVoxelLand({ seed: 7 })
  const world = createVoxels({ sheet: tiles, light: true, blocks: {
    ...land.blocks,
    grass: { texture: { top: "grass", side: "turf", bottom: "dirt" } },
    torch: { color: "#ffd9a0", light: 14 }
  } })
  const stream = createVoxelStream(world, { source: land, radius: 6 })
  render {
    <Scene events={ pointerEvents } camera={ { position: [8, 70, 40], lookAt: [8, 28, 8] } }>
      <HemisphereLight intensity={ 0.8 } />
      <DirectionalLight position={ [-6, 12, 8] } intensity={ 1.4 } />
      <Voxels world={ world } stream={ stream } around={ at } budget={ 6 }
        on:click={ world.set(e.place[0], e.place[1], e.place[2], "torch") } />
    </Scene>
  }
}
```
- Pictures: `createVoxels({ sheet })` (a sheet from `sheet()` / `loadSheet()`); a block's `texture` is a frame (number
  or name) for every face, or `{ top, side, bottom }` / `[top, side, bottom]`; `color` tints it. Upright on sides,
  once on each block of a joined face, drawn pixel for pixel. One sheet a world.
- Light: `light: true` (a block with `light: 1…15` turns it on too). The sky's light is 15 in open air, falls
  straight down undimmed and loses 1 a step sideways; a lamp's loses 1 a step; blocks you cannot see through stop
  both. It dims the scene's own lights where the sky does not reach and adds lamp light: night is the scene's sun
  turned down. `world.lightAt(x, y, z)` → `{ sky, lamp, level }`; `light: { color, strength, dark }` or
  `world.glow({ … })` for its look; `world.batch(() => { … })` for many `set()`s with the light worked out once.
- Land: `createVoxelLand({ seed, sea: 20, base: 24, relief: 18, scale: 96, peaks: 28, caves: true, trees: 0.012,
  names })` → `{ blocks, height(x, z), block(x, y, z) }`. Its blocks: grass, dirt, stone, sand, water, snow, bedrock,
  wood, leaves (`land.blocks`; spread it into `blocks` and add your own). `world.generate(min, max, land)` makes a
  piece once. `createNoise(seed)` → `noise2`, `noise3`, `fbm2`, `fbm3`, `ridged2`, `hash` for land of your own.
- No end: `createVoxelStream(world, { source: land | (x, y, z) => block, radius: 6, bottom: 0, top: 64, perFrame: 2 })`,
  then `<Voxels stream={ stream } around={ [x, y, z] }>` or `stream.update(position)` every frame (`{ all: true }`:
  everything in reach now); `stream.pending`. A chunk changed with `set()` is kept when it is let go and comes back;
  `stream.edits()` / `stream.restore(data)` save and load those. By hand: `world.fillChunk(cx, cy, cz, source)`,
  `world.dropChunk(cx, cy, cz)`.
- Not here: blocks that are not cubes (a lamp is a whole block), water that flows, a colour for each lamp, pictures
  with holes.

**Land from a height map** (open worlds: hills and valleys from a grey picture, a function or a table):
```clarity
import { Scene, Terrain, Mesh, HemisphereLight, DirectionalLight, createTerrain, createNoise, cone, translate, pointerEvents } from '@clarity-js/gl'

component Valley(rock) {
  state hero = [0, 0, 0]
  const noise = createNoise(3)
  const land = createTerrain({
    heights: (x, z) => 40 * noise.fbm2(x / 120, z / 120, { octaves: 5 }),
    size: 512, columns: 257,
    layers: [
      { color: "#5b8c3a" },
      { color: "#8a8378", map: rock, scale: 12, slope: [32, 90] },
      { color: "#e6dcb4", to: -10 },
      { color: "#f4f6f8", from: 14, slope: [0, 40] }
    ]
  })
  const trees = land.scatter({ count: 1500, seed: 5, height: [-8, 12], slope: [0, 25], spacing: 4 })
  const wood = trees.geometry(translate(cone(1.2, 5, 7), 0, 2.5, 0))
  function walk(e) { hero = [e.point[0], e.height + 1, e.point[2]] }
  render {
    <Scene events={ pointerEvents } camera={ { position: [0, 90, 160], lookAt: [0, 0, 0], far: 1200 } }>
      <HemisphereLight intensity={ 0.8 } />
      <DirectionalLight position={ [-6, 12, 8] } intensity={ 1.4 } />
      <Terrain terrain={ land } receiveShadow on:click={ walk(e) } />
      <Mesh name="trees" geometry={ wood } color="#2f6b3a" />
      <Mesh name="hero" geometry="sphere" args={ [1] } position={ hero } color="#e24a4a" />
    </Scene>
  }
}
```
- Heights: `await loadHeights('/valley.png', { smooth: 1 })` with `height: 60` (white is 60 units high; `encoding: 'rg16' |
  'terrarium' | 'terrain-rgb'` for finer pictures and map tiles), or `(x, z) => height` with `columns` / `rows`, or a
  `Float32Array` of rows × columns. The first row is the far side (−z); the land is centred on its origin; `size` is a
  number or `[width, depth]`.
- Standing on it: `land.heightAt(x, z)` (the drawn surface, exactly), `normalAt`, `slopeAt` (degrees),
  `land.raycast(origin, direction)` → `{ point, normal, distance }`. Events on `<Terrain>` carry `e.point`, `e.height`,
  `e.slope`. `land.mesh(level)` → `{ positions, index, indices }` for `navMesh()` and for physics
  (`world.body({ shape: 'mesh', ...land.mesh(1) })`).
- Near and far: chunks of `chunk: 32` cells at `lod: { levels: 4, distance, ratio: 2 }`; nothing to do by hand.
- The ground: up to four `layers` `{ color, map, scale, from, to, slope: [from, to], blend, slopeBlend }`, the first
  under the others; or `splat`, a picture whose red, green, blue, alpha are how much of each. `land.paint(layers, splat)`.
- Brushes: `land.raise(x, z, radius, amount)` (negative digs), `flatten(x, z, radius, to)`, `smooth(x, z, radius)`,
  `set(column, row, height)`; `land.heights` to save.
- Things on it: `land.scatter({ count, seed, height: [lo, hi], slope: [lo, hi], spacing, area, scale, align, where })` →
  `{ count, positions, matrices, geometry(shape) }`; `<Mesh geometry={ placed.geometry(shape) } />` draws them in one call.
  A shape's origin is at the ground: lift it by half its height (`translate(cone(1.2, 5, 7), 0, 2.5, 0)`).
- Not here: caves and overhangs (one height a place: use blocks or smooth ground), land without an edge, more than
  four layers.

**Smooth ground that can be dug** (round holes, caves, overhangs: marching cubes over a field of numbers):
```clarity
import { Scene, SmoothVoxels, HemisphereLight, DirectionalLight, createSmoothVoxels, createNoise, pointerEvents } from '@clarity-js/gl'

component Quarry() {
  const noise = createNoise(9)
  const ground = createSmoothVoxels({ materials: { rock: "#8a8378", soil: "#6b4f33", grass: "#5b8c3a" } })
  const made = ground.generate([-32, -12, -32], [32, 16, 32],
    (x, y, z) => 4 + 6 * noise.fbm2(x / 30, z / 30) - y,
    (x, y, z, depth) => (depth < 1.5 ? "grass" : depth < 4 ? "soil" : "rock"))
  render {
    <Scene events={ pointerEvents } camera={ { position: [0, 30, 44], lookAt: [0, 2, 0] } }>
      <HemisphereLight intensity={ 0.8 } />
      <DirectionalLight position={ [-6, 12, 8] } intensity={ 1.4 } />
      <SmoothVoxels field={ ground } budget={ 6 } on:click={ ground.dig(e.local, 3) } />
    </Scene>
  }
}
```
- `generate(min, max, density, material)`: `density(x, y, z)` above 0 is ground and grows about 1 a cell inwards (hills:
  `height(x, z) - y`); or a shape from `sdf`. `material`: a name, or `(x, y, z, density) => name`.
- `ground.dig(point, radius)`, `ground.add(point, radius, material)`, `ground.paint(point, radius, material)`: points in
  the field's own cells; events on `<SmoothVoxels>` carry `e.local`.
- `ground.raycast(origin, direction)` → `{ point, normal, distance, local }`; `ground.push(position, radius)` →
  `{ position, hit, normal }` keeps a ball out of the ground; `valueAt`, `solid`; `ground.mesh()` for physics and
  `navMesh()`; `save()` / `load()`. `createSmoothVoxels({ map, mapScale })` lays a picture on from three sides.
- `marchCubes(size, (x, y, z) => density)` → `{ position, normal, index }`: the mesher alone.

**Shapes from formulas** (signed distances, drawn by walking rays: shapes that melt into one another):
```clarity
import { Scene, SDF, Mesh, HemisphereLight, DirectionalLight, sdf } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'

component Lamp() {
  state t = 0
  const stop = frame((dt) => { t = t + dt })
  const blob = sdf.union(
    sdf.sphere(0.8).at(() => [0, 1.6 + 0.5 * Math.sin(t * 2), 0]).color("#e24a4a"),
    sdf.box([2.4, 0.4, 2.4]).round(0.1).color("#8a8f98"),
    sdf.torus(1.1, 0.12).at([0, 0.9, 0]).color("#f0c040")
  ).smooth(0.45)
  render {
    <Scene shadows camera={ { position: [0, 4, 8], lookAt: [0, 1, 0] } }>
      <HemisphereLight intensity={ 0.8 } />
      <DirectionalLight position={ [-5, 8, 4] } intensity={ 1.5 } castShadow />
      <SDF shape={ blob } bounds={ [5, 6, 5] } castShadow receiveShadow />
      <Mesh geometry="box" args={ [12, 0.2, 12] } position={ [0, -0.3, 0] } color="#d8d2c4" receiveShadow />
    </Scene>
  }
}
```
- Shapes: `sdf.sphere(r)`, `box([w, h, d])`, `torus(ring, tube)`, `capsule(length, r)`, `cylinder(r, h)`, `cone(r, h)`,
  `ellipsoid([rx, ry, rz])`, `octahedron(r)`, `plane(height)`. Together: `sdf.union(…)`, `sdf.subtract(a, …)`,
  `sdf.intersect(…)`, each with `.smooth(k)`. Changed (each gives a new shape): `.at(p)`, `.turn(r)`, `.scale(s)`,
  `.round(r)`, `.shell(t)`, `.color(c)`, `.repeat([px, py, pz], count)`, `.mirror('x')`, `.twist(k)`.
- A number given as a function (`at(() => [x, y, z])`) moves the shape without making it again; nothing else may change.
- `<SDF shape bounds={ [w, h, d] } color roughness metalness shade steps precision castShadow receiveShadow>`: lit by the
  scene, right in depth among meshes. Keep `bounds` snug: every pixel of it is a walk along a ray.
- In JavaScript: `shape.distance(x, y, z)`, `shape.raycast(origin, direction)`, `shape.mesh({ cell })` (triangles),
  `ground.generate(min, max, shape)` (as smooth ground). Events on `<SDF>` carry `e.point`, `e.normal`, `e.local`.

**More for Gaussian splats** (chapter 15 has `<Splats>`): `loadSplats(url)` also reads a packed `.ply` (PlayCanvas,
SuperSplat) and `.spz` (version 4 with `loadSplats(url, { unzstd })`, `import { unzstd } from '@clarity-js/gl'`). The
colour of a splat changes with the angle it is seen from when the file keeps the terms for it (`{ sh: 0 … 3 }`: how
many degrees to keep; 3 is all, 0 saves memory). `<Splats castShadow>` throws a shadow on meshes (`shadowCut`: how
solid a splat must be), `<Splats receiveShadow shadow={ 0.6 }>` takes the sun's.

**A solid said in a few lines** (a crate, a lamp, a mug, a sign: no modelling program and no service). A `.solid`
file says what the thing is, and `npx clarity model thing.solid --picture thing.png` checks it (closed, one piece,
the holes expected) and writes `thing.glb` only if it is right; what is wrong is said with where it is and how to
mend it. Look at the picture (front, right, top, a corner) before using the model: `<Model src="/thing.glb" />`.
```
// lantern.solid — y is up, a unit is a metre, a shape starts centred on the origin
base  = cylinder 0.6 0.15 | color #3b3f46
post  = box 0.08 1.2 0.08 | at 0.4 0 0.4 | mirror xz | on base top -0.02 | color #3b3f46
glass = sphere 0.38 | on base top 0.1 | color #ffd27a
roof  = cone 0.75 0.5 | on post top -0.02 | color #b3402f
expect pieces 2
base + post + glass + roof
```
- Shapes: `sphere r`, `box w h d`, `cylinder r h`, `cone r h`, `torus ring tube`, `capsule length r`, `prism w h d`
  (a roof), `polygon sides r h`. After a `|` (each change after its own, in the order written): `at x y z`,
  `turn x y z` (degrees), `scale s`, `round r`, `shell t` (hollow, closed until opened), `half
  top|bottom|left|right|front|back [where]`, `mirror xz`, `repeat dx dy dz n`, `ring n [axis]`, `color #rrggbb`,
  `on part side [gap]`, `center part`. Joined: `a + b`, `a - b` (cut), `a & b`, with a space on both sides; a `|`
  changes only the one shape before it (`( a + b ) | color #8b5a2b` for a whole).
- Expected: `expect pieces 2`, `expect holes 4` (tunnels and loops), `expect rooms 1` (closed hollows), `expect
  volume > 2`, `expect clearance a b >= 0.1`. Parts that touch are one piece; parts meant to stay apart need a gap.
- `--section y=0.2` writes a cut through it; `--out thing.glb,thing.stl` names the files (`.stl`, `.3mf` for a
  printer, `.step` for a drawing program). In JavaScript: `buildSolid(text)` → `{ ok, problems, mesh, closed, report }`,
  `sectionSolid(closed, { axis, at })` from `@clarity-js/gl`; `solidGLB`, `solidSTL`, `solid3MF`, `solidSTEP`,
  `solidPNG` from `@clarity-js/gl/assets` (Node).

**One command to Cloudflare.** `npx clarity deploy` builds the app and puts it on Cloudflare Workers under the
account wrangler is signed in to (a page, or with `src/server.js` and `@clarity-js/ssr` a server-rendered app), and
prints the address. `--dry-run` builds and checks without uploading; `--name` names the worker.


## 32. New in 1.18 to 1.22: the event line

Events between a page and its server, defined once for both. **What a page sends is a claim; the server decides.**
Use it when the server must check something a page asks for, or tell pages something on its own. (A form that
calls a function and waits for its answer is still a server action: `@ozsarman/clarityjs/server-actions`.)

**One definition**, in a file both sides import:
```js
// events.js
import { defineEvent, text, int, number } from '@ozsarman/clarityjs/events'
export const addToCart = defineEvent('cart/add', {
  from: 'browser',                                   // 'browser' (default) | 'server' | 'both': who may send it
  data: { productId: text({ max: 40 }), quantity: int({ min: 1, max: 20 }) },
  needs: 'session',                                  // 'anyone' (default) | 'session' | a role | [roles]
})
export const cartChanged = defineEvent('cart/changed', { from: 'server', data: { count: int({ min: 0 }), total: number({ min: 0 }) } })
```
Checkers: `text({ min, max, pattern })`, `int({ min, max })`, `number({ min, max })`, `bool()`, `oneOf('a', 'b')`,
`list(item, { max })`, `optional(checker)`, `shape({ … })` for an object inside. A field that is not named fails the
event. Also `rate: { max: 10, per: '1m' }` (how many one connection may send) and `log: ['productId']` (the fields
whose values the log may keep; none unless said).

**In a component:**
```clarity
import { emit, on } from '@ozsarman/clarityjs/events'
import { addToCart, cartChanged } from './events.js'
component AddButton(productId) {
  state count = 0
  state said = ""
  onMount { return on(cartChanged, (e) => { count = e.count }) }      // on() returns the function that stops hearing
  action add() { emit(addToCart, { productId, quantity: 1 }).then((r) => { said = r.ok ? "added" : r.code }) }
  render { <button on:click={ add() }>Add ({ count }) { said }</button> }
}
```
`emit()` never rejects: it resolves `{ ok: true }` or `{ ok: false, code }`. Do not send a price, a total or who
the user is: the server would not believe it. `connectEvents({ url })` only when the line is not at `/_clarity/events`.

**On the server:**
```js
import { on } from '@ozsarman/clarityjs/events-server'
on(addToCart, async (event, ctx) => {
  const product = await db.products.get(event.data.productId)          // event.data: the definition's fields, checked
  if (!product || product.stock < event.data.quantity) return ctx.reject('out_of_stock')   // a short code: a-z, 0-9, _
  const cart = await db.carts.add(ctx.session.userId, product.id, event.data.quantity)     // ctx.session: yours, never the page's
  ctx.emit(cartChanged, { count: cart.count, total: cart.total })      // to the sender's pages; emit(def, data, 'all' | { user }) from anywhere
})
```
Mount it with `createHandler({ routes, events: { secret: process.env.LINE_SECRET, session: (request) => … } })` of
`@clarity-js/ssr` (`session` returns `{ userId, roles }` or null; without it only events that need `'anyone'` pass).
`createEventLine(options)` makes a line of your own with the same `on`, `emit`, `fetch(request)` and `log`.

**The gate.** Every event is asked five things in order, and the page is told only the code of the first that
fails: `unknown_event` (not defined, or the server's to send), `bad_data` (the envelope or the data is not what
the definition says), `not_allowed` (no session, or not the role), `replayed` (an id used before, or a number not
above the last), `too_fast` (the connection, the address or the event is over its limit). `failed`: a handler
threw (the error goes to `onError`, not to the page). `offline`: the page could not send it. Before the gate a
request must come from the app's own origin with the line's cookie (HttpOnly) and the token the page was given.

**How it travels.** Events go up with POST (those of one turn in one request) and come down with SSE; a stream
that drops is opened again by the browser and sent what it missed (the last 100 events of 30 seconds). The same
event sent twice is handled once. Or both ways on one WebSocket (1.19), when the server offers one: on Node
`attachEventSocket(server, line)` from `@ozsarman/clarityjs/events-socket` (`serve()` of `@clarity-js/ssr` does it
when the handler has `events`); Deno and Cloudflare upgrade in `line.fetch`. The page's client takes the socket
and falls back to POST and SSE; `connectEvents({ transport: 'auto' | 'post+sse' | 'websocket' })` chooses, and
`client.via()` says which is in use. A socket passes the same door (origin, cookie), says the token in its first
message, and its events pass the same gate and log (`transport: 'ws'`). What the line knows of a connection is in
the memory of one process. The gate checks the shape of data, not its meaning: a handler still uses parameters in
its queries.

**Rules, a chained log, one id per request (1.20).** `line.rules.set([...rules], { mode: 'watch' | 'enforce' })`;
a rule is `{ id, when: { event, outcome, code, user, role, ip, transport, field: { name: { over, under, is, in } },
count: { over, per, by: 'user'|'ip'|'connection'|'all' } }, then: 'allow'|'reject'|'slow'|'block'|'flag'|'notify',
for, by, delay, code, mode, note }`. A rule with `outcome` or `code` is asked after the event (block, flag, notify);
without, before the handler (also reject, slow, allow; an `allow` written first is an exception). The whole list is
checked before it replaces the old one. `line.rules.onNotice(fn)`, `lift(who)`, `held()`. Every log line has `prev`
and `hash` (HMAC with `logKey`): `line.log.verify()`, `verifyLog(lines, { key })`, `line.log.head()`. Every line of
one request has the same `trace` (also `ctx.trace` in a handler, `x-clarity-trace` in the answer, a proxy's
`traceparent` kept); `emit(def, data, to, { trace })` carries one.

**Where the log goes (1.21).** `createEventLine({ sinks: [...] })`: `syslogSink({ host, port, protocol: 'udp'|'tcp'|'tls',
facility, app })` (RFC 5424; RFC 6587 octet counting; RFC 5425) and `firewallSink({ url, key })` (a signed notice for
each address a rule blocks or lifts; `send: 'all'` adds the rules' notices) from `@ozsarman/clarityjs/events-sinks`, or
any function given each line. The firewall's side: `firewallReceiver({ key, onBlock, onLift, onNotice })`, a Web
handler that checks the signature (`x-clarity-signature: t=…,v1=HMAC`), the time and replays; `verifyNotice()`.
`devtools: true` (this machine) or `{ allow: (session) => … }` serves the log live at `/_clarity/events/log` for the
Events tab of `initDevtools()`.

**One gate for all (1.22).** `defineServerAction(name, (input, ctx) => …, { input: { …checkers }, needs, rate, log })`;
a router given the line (`createActionRouter(...).fetch({ line })`, or `createHandler({ actions, events })`) passes every
call through the gate: origin and JSON only (a form from another site is refused), the input checked and rebuilt, who may,
`idempotency-key` answered once, the rate, the rules; `ctx.session`, `ctx.trace`, `ctx.reject('code')`. Log lines have
`kind: 'action'`. An agent's tools: `agentTools([{ name, about, input, rate, run }], { line })` → `list()` (MCP
`inputSchema`) and `call(name, input, { agent })` (never throws; `{ ok, value }` or `{ ok: false, code }`), lines with
`kind: 'agent'` and `user: 'agent:<name>'`. Rules match them with `when: { kind }`.

## 33. Content an AI agent fills (`@ozsarman/clarityjs/agent-content`)

A slot is a place on a page whose blocks an agent chooses and the app draws with its own components. The agent
sends data, never markup: a kind of block that is not in the palette, a field that is not declared or a value out
of range refuses the whole fill. Define it once, import it on both sides:

```js
import { defineSlot } from '@ozsarman/clarityjs/agent-content'
import { text, number, optional, oneOf } from '@ozsarman/clarityjs/events'

export const offers = defineSlot('home/offers', {
  about: 'Offers on the home page, chosen for this visitor',
  blocks: {
    headline: { text: text({ max: 80 }) },
    offer: { title: text({ max: 60 }), price: number({ min: 0 }), sku: text({ pattern: /^[A-Z0-9-]{3,20}$/ }), badge: optional(oneOf('new', 'sale')) },
  },
  max: 6,
})
```

In a component, `const shown = useSlot(offers)` gives `shown.blocks()` (each `{ type, …fields }`), `shown.by()`
(which agent filled it: say so on the page) and `shown.version()`; render the blocks with `<list>` and `<when>`
on `item.type`. On the server (`@ozsarman/clarityjs/agent-content-server`): `guardSlot(slot, (blocks, ctx) =>
…ctx.reject('code'))` for the app's own checks, `fillSlot(slot, blocks, { to: 'all' | { user } | { connection }, by })`
checks, keeps and sends a fill down the event line, `slotTools([slots])` gives an agent one tool per slot (name
`fill_home_offers`, `about`, a JSON Schema of the palette; MCP's `inputSchema`) and `runSlotTool(slots, name, input,
{ to, by })` runs its call and answers in words; `slotData([slots], { user })` goes into the page's data as
`__slots` for the server render; `slotHistory()` keeps every fill with who made it.

## 34. New in 1.23: a phone app (`@clarity-js/mobile`, `clarity mobile`)

`npm create clarity@latest my-app -- --mobile --router` makes a single-page app with Capacitor round it. It works
with no network and asks for no permission when it opens. `npm run dev` is the browser; `npx cap add ios` and
`npx cap add android` once; `npm run native` builds and copies into both; `npm run ios` / `npm run android` open them.

**Two builds, one app.** A component imports the device by one name; package.json's `imports` say which file it is:
`"#device": { "mobile": "./src/native.js", "default": "./src/web.js" }`. `npm run build` writes `dist/` with nothing of
Capacitor in it, `npm run build:mobile` writes `mobile-dist/`. **A component never imports a Capacitor plugin or a provider.**

```js
// src/native.js — the one file that knows the platform
import { createMobile } from '@clarity-js/mobile'
import { capacitor } from '@clarity-js/mobile/capacitor'
import { App } from '@capacitor/app'
import { Geolocation } from '@capacitor/geolocation'
import { Share } from '@capacitor/share'

export const mobile = createMobile({
  provider: capacitor({ App, Geolocation, Share }),            // only the plugins the app installed
  links: { hosts: ['example.com'], paths: ['/list'] },         // the links that may open the app
  back: 'minimize',                                            // when nobody took Android's back button
})
```

`browser()` from `@clarity-js/mobile/browser` is the web's provider, `testProvider({ … })` from
`@clarity-js/mobile/test` a test's (`provider.control.emit('resume')`, `.state`, `.calls`).

**Results, not exceptions.** Every call gives `{ ok: true, value }` or `{ ok: false, code }`, `code` one of `unsupported`,
`plugin-missing`, `permission-denied`, `services-disabled`, `timeout`, `cancelled`, `unavailable`, `invalid`, `not-allowed`.
Always show a person what to do instead (a pick by hand); do not ask again in a loop.

- `mobile.location.permission()` looks, `.request()` asks, `.current({ accuracy: 'approximate' | 'precise', timeoutMs,
  maximumAgeMs, signal })` → `{ latitude, longitude, accuracyM, timestamp }`. Ask from a tap, never when the app opens.
- `mobile.share({ title, text, url })`; `mobile.openExternal(httpsUrl)`; `mobile.supports('location')` → `'yes' | 'no' |
  'plugin-missing'`.
- `mobile.notifications.permission()`, `.request()`, `.show({ title, body, once })`: `once` is a key shown one time.
- `mobile.app.onResume(fn)`, `.onPause(fn)`, `.onBack(fn, { order: 'dialog' | 'router' | 'app' })` (return `true`: taken),
  `.onOpenURL(({ path, params, host }) => …)` (return `false`: not for me, keep it for the next handler). Each gives back
  the function that stops it: call it in `onCleanup`.

**The safe area** goes on a head that stays (`position: sticky; padding-top: env(safe-area-inset-top)`), once, with
`viewport-fit=cover`; on `<body>` it scrolls away and a list runs behind the clock. Fields at 16px or more, or iOS zooms in.

**`clarity mobile doctor --platform android|ios`** (what is missing on this machine; changes nothing), **`sync --platform …`**
(the project's own build, copied into the native project), **`build android --format apk|aab --mode debug|release`**,
**`build ios --target simulator|archive`**, **`verify <package>`** (opens the `.apk`, `.aab`, `.ipa`, `.app` and holds it against
what was built). `--json`; exit 0, 1 (a required check failed), 2 (not understood). Nothing is ever uploaded. The project
says the rest in `clarity.mobile.json`: `webDir`, `buildCommand`, `prepare`, `required`, `permissions`. Capacitor 9 wants
Node 24. Not run on a real phone yet. Pages: https://clarity-js.com/docs/mobile.

**`partNames: true`** (the Vite plugin, `transformComponent`): every element carries its place in the markup as `data-part`,
for a tool that carries a page to another engine. Off by default.
