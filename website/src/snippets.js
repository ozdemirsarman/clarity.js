// Code samples for the docs, kept here as plain strings so the .clarity parser
// never has to parse code-with-angle-brackets. CodeBlock renders them as text.

export const SNIPPETS = {
  install: `npm create clarity@latest my-app
cd my-app
npm install
npm run dev`,

  hello: `component Counter() {
  state count = 0

  render {
    <button on:click={ count++ }>
      Clicked { count } times
    </button>
  }
}`,

  signals: `import { signal, computed, effect } from '@ozsarman/clarityjs'

const count   = signal(0)
const doubled = computed(() => count.get() * 2)

effect(() => {
  console.log('count is', count.get())  // re-runs when count changes
})

count.set(count.get() + 1)              // logs: count is 1`,

  mutation: `component Profile() {
  state user  = { name: "Ada", tags: [] }
  state todos = [{ id: 1, text: "Write", done: false }]
  computed left = todos.filter(t => !t.done).length

  action rename(n)  { user.name = n }          // updates every { user.name }
  action tag(t)     { user.tags.push(t) }      // push / splice / sort / Map#set / Set#add
  action finish(id) {
    const i = todos.findIndex(t => t.id === id)
    todos[i].done = true                         // the row and \`left\` both update
  }

  render {
    <list items={ todos } key="id">
      <label class={ item.done ? "done" : "" }>
        <input type="checkbox" on:change={ item.done = !item.done } />{ item.text }
      </label>
    </list>
  }
}`,

  componentEx: `component Greeting(name) {
  state seen = false

  beforeMount {
    console.log('about to render', name)   // before DOM insertion
  }

  onMount {
    seen = true                            // after DOM insertion
  }

  render {
    <h1>Hello, { name }!</h1>
  }
}`,

  routingTree: `pages/
  index.clarity            ->  /
  about.clarity            ->  /about
  blog/index.clarity       ->  /blog
  blog/[slug].clarity      ->  /blog/:slug
  users/[id]/edit.clarity  ->  /users/:id/edit
  not-found.clarity        ->  404 fallback`,

  routingSetup: `// vite.config.js
import clarity from '@ozsarman/clarityjs/vite'
export default { plugins: [clarity({ scanPages: true })] }

// src/main.js
import { mount } from '@ozsarman/clarityjs'
import { Routes } from 'virtual:clarity-pages'
mount(Routes, document.getElementById('app'))`,

  dynamicRoute: `// pages/blog/[slug].clarity  ->  /blog/:slug
component Post(params) {
  render {
    <article>
      <h1>Post: { params.slug }</h1>
    </article>
  }
}`,

  serverData: `import { useServerData } from '@ozsarman/clarityjs/server-data'

component Posts() {
  const posts = useServerData('posts', () =>
    fetch('/api/posts').then(r => r.json())
  )

  render {
    <ul>
      <list each={ posts.data() } as={ post }>
        <li>{ post.title }</li>
      </list>
    </ul>
  }
}`,

  serverRender: `import { renderToDocumentWithData } from '@ozsarman/clarityjs/server-data'
import { Posts } from './pages/posts.clarity'

app.get('/posts', async (req, res) => {
  const html = await renderToDocumentWithData(Posts, {
    ctx: { db: req.db },
    clientScript: '/assets/main.js',
  })
  res.send(html)   // data is prefetched + embedded; client hydrates, no re-fetch
})`,

  formAction: `import { useServerAction, createServerClient } from '@ozsarman/clarityjs/server-actions'

const server = createServerClient({ endpoint: '/_actions' })

component NewTodo() {
  const add = useServerAction(server, 'todo/create')

  render {
    <form action={ add }>
      <input name="title" required />
      <button type="submit">Add</button>
    </form>
  }
}`,

  scopedCss: `component Card() {
  render {
    <div class="card">A scoped card</div>
  }

  <style scoped>
    .card { padding: 1rem; border-radius: 12px; background: #161a24; }
  </style>
}`,

  testing: `import { render, fireEvent } from '@ozsarman/clarityjs/test'
import { Counter } from './Counter.clarity'

test('increments on click', () => {
  const { container, getByText } = render(Counter)
  fireEvent.click(getByText(/clicked/i))
  expect(container.textContent).toContain('1')
})`,

  aiNative: `component Cart() {
  state items = []
  state total = 0

  // First-class AI directives — declare what an agent may read and do.
  ai:readable    [items, total]
  ai:actionable  [addItem, clearCart]
  ai:forbidden   [paymentToken]

  action addItem(product) { items = [...items, product] }
  action clearCart()      { items = [] }

  render {
    <div>{ items.length } items — { total }</div>
  }
}`,

  aiBridge: `// An AI agent interacts through the audited contract:
const contract = el.__clarity_ai__

contract.snapshot()              // audited read of all readable state
contract.act('addItem', sku)     // guarded, logged action call
contract.forbidden               // ['paymentToken'] — off limits

getAIAuditLog()                  // full timestamped trail of every interaction`,
};
