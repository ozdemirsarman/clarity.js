# Recipes: the app around the components

Short, working shapes for what an app needs besides components. Every import below is a real
export of `@ozsarman/clarityjs` 1.0 (a test in the repository checks them). The language itself
is in [`language.md`](language.md).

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
and of what it was refused.
