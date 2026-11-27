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

  threeScene: `import { Scene, Mesh, AmbientLight, DirectionalLight } from '@clarity-js/three'
import { frame } from '@ozsarman/clarityjs/game-loop'

component Spinner() {
  state angle = 0
  state hot = false
  onMount { frame((dt) => { angle += dt }) }   // shared frame clock, stops on unmount

  render {
    <Scene camera={ { position: [0, 1.5, 4] } } background="#0b1020" shadows>
      <AmbientLight intensity={ 0.4 } />
      <DirectionalLight position={ [3, 5, 2] } castShadow />
      <Mesh geometry="box" color={ hot ? "tomato" : "#6c63ff" }
            rotation-y={ angle } castShadow on:click={ hot = !hot } />
    </Scene>
  }
}`,

  threeList: `<Scene>
  <list items={ enemies } key="id">          // add/remove → objects enter/leave the scene
    <Mesh name={ "enemy-" + item.id } geometry="octahedron"
          position={ [item.x, 0.5, item.z] } color="#ff4d6d" />
  </list>
  <Model src="/hero.glb" position={ [player.x, 0, player.z] }
         animation={ moving ? "Run" : "Idle" } castShadow />
</Scene>`,

  gameInput: `import { createInput } from '@ozsarman/clarityjs/input'
import { frame, clock } from '@ozsarman/clarityjs/game-loop'

const input = createInput()               // keyboard, gamepad, pointer — as signals
input.joystick(stickElement)              // on-screen stick for touch screens
input.onPress('Space', () => jump())

frame((dt) => {
  player.x += input.axis('x').peek() * speed * dt   // -1…1
})

clock.pause(); clock.step(1 / 60); clock.advance(10)   // deterministic`,

  aiGame: `component OrbRun() {
  state status = "ready"
  state player = { x: 0, z: 0 }
  state orbs = []

  ai:readable   = [status, score, player, orbs, sentinels]
  ai:actionable = [start, steer]          // the only moves an agent has

  action steer(dx, dz) { steerX = dx; steerZ = dz }
  ...
}

// An agent (in the page, a browser agent, a test):
const game = aiDiscover().find(c => c.component === 'OrbRun')
game.act('start')
const p = game.read('player')            // a copy — mutating it changes nothing
game.act('steer', 1, 0)
clock.step(1 / 60)`,

  hydrate: `import { hydrateRoot } from '@ozsarman/clarityjs/hydrate'

const { mismatches } = hydrateRoot(document.getElementById('app'), App, {}, {
  onMismatch: (list) => report(list),   // [{ path, type, server, client }]
})`,

  routerA11y: `createRouter({
  focus: 'auto',      // [data-route-focus] → main h1 → h1 → main;  or a selector / (path) => el / 'none'
  announce: true,     // polite live region: the new h1, else document.title;  or ({ path, title }) => text
})`,
};
