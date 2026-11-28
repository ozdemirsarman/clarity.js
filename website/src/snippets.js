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
      <list each={ posts.data() } as="post">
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

component NewTodo() {
  const server = createServerClient({ endpoint: '/_actions' })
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
}

<style scoped>
  .card { padding: 1rem; border-radius: 12px; background: #161a24; }
</style>`,

  testing: `import { render, query, click, cleanup } from '@ozsarman/clarityjs/test'
import { Counter } from './Counter.clarity'

afterEach(cleanup)

test('increments on click', () => {
  const { container } = render(Counter)
  click(query(container, 'button'))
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

  glScene: `import { Scene, Mesh, HemisphereLight, DirectionalLight } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'

component Spinner() {
  state angle = 0
  state hot = false
  onMount { frame((dt) => { angle += dt }) }   // shared frame clock, stops on unmount

  render {
    <div class="stage" on:click={ hot = !hot }>
      <Scene camera={ { position: [0, 1.5, 4], lookAt: [0, 0, 0] } } background="#0b1020" shadows antialias>
        <HemisphereLight color="#9db4ff" groundColor="#1a1420" intensity={ 0.6 } />
        <DirectionalLight position={ [3, 5, 2] } intensity={ 2 } castShadow />
        <Mesh geometry="box" color={ hot ? "#ff6347" : "#6c63ff" } rotation-y={ angle } castShadow />
        <Mesh geometry="ground" args={ [8, 8] } position-y={ -0.5 } color="#20263a" receiveShadow />
      </Scene>
    </div>
  }
}`,

  glList: `<Scene>
  <list items={ enemies } key="id">          // add/remove → nodes enter/leave the scene
    <Mesh name={ "enemy-" + item.id } geometry="octahedron" args={ [0.5] }
          position={ [item.x, 0.5, item.z] } color="#ff4d6d" />
  </list>
  <Group position={ [player.x, 0, player.z] }>
    <Mesh geometry="sphere" args={ [0.5, 4] } color="#bff8ff" emissive="#19c8ff" castShadow />
    <PointLight color="#48d7ff" intensity={ 6 } distance={ 6 } position={ [0, 1, 0] } />
  </Group>
</Scene>`,

  glByHand: `import { Node, Geometry, sphere, normals, createLights, standard } from '@clarity-js/gl'

const lights = createLights()                      // one set of lights, shared with the scene
const tris = sphere(1, 3)                          // shapes are plain triangle lists: bend them, join them
const ball = new Node(
  new Geometry({ attributes: {
    position: { data: new Float32Array(tris) },
    normal: { data: normals(tris, 60) },           // rounded where triangles meet at less than 60°
  } }),
  standard(lights, { color: '#e8c36a', roughness: 0.35 }),
)

// in the component: your tree, your lights, and a lens of your own passes if you want one
<Scene root={ ball } lights={ lights } effects={ makeLens } />`,

  glModel: `import { Scene, Model, Mesh, HemisphereLight, DirectionalLight } from '@clarity-js/gl'

component Fox() {
  state gait = "Walk"

  render {
    <div class="stage" on:click={ gait = gait === "Walk" ? "Run" : "Walk" }>
      <Scene camera={ { position: [0, 1.2, 4], lookAt: [0, 0.6, 0] } } shadows antialias>
        <HemisphereLight intensity={ 0.6 } />
        <DirectionalLight position={ [3, 5, 2] } intensity={ 2 } castShadow />
        <Model src="/models/fox.glb" animation={ gait } scale={ 0.02 } castShadow />
        <Mesh geometry="ground" args={ [8, 8] } color="#20263a" receiveShadow />
      </Scene>
    </div>
  }
}

// or by hand: the same loader, and an animator driven by the frame clock
import { loadGLTF, createAnimator } from '@clarity-js/gl'

const model = await loadGLTF('/models/fox.glb', { lights, castShadow: true })
root.add(model.scene)
const anim = createAnimator(model)
anim.play('Run')                                   // play('Jump', { loop: false, fade: 0.1 })
frame((dt) => anim.update(dt))`,

  glPointer: `import { Scene, Mesh, Group, HemisphereLight, Orbit, pointerEvents } from '@clarity-js/gl'

component Shelf() {
  state picked = "nothing yet"
  state warm = ""

  render {
    <div class="stage">
      <Scene events={ pointerEvents } camera={ { position: [4, 3, 6] } }>
        <HemisphereLight intensity={ 1.2 } />
        <Orbit target={ [0, 1, 0] } minDistance={ 2 } maxDistance={ 20 } />
        <Group on:click={ picked = "the shelf" }>
          <Mesh name="jar" geometry="cylinder" position={ [-1, 1, 0] }
                color={ warm === "jar" ? "#ffb347" : "#b5651d" }
                on:click={ picked = e.object.name, e.stopPropagation() }
                on:pointerover={ warm = e.object.name } on:pointerout={ warm = "" } />
          <Mesh name="plank" geometry="box" args={ [4, 0.2, 1] } color="#6b4f3a" />
        </Group>
      </Scene>
      <p>{ "You picked " + picked }</p>
    </div>
  }
}`,

  glQuality: `import { createQuality, material } from '@clarity-js/gl'

const quality = createQuality()            // 'low' | 'medium' | 'high'; steps down by itself when frames run long

// one signal, and everything that should follow it
const mist = material({ vertex, fragment, uniforms: { uSteps: quality.use('steps'), uHeat: heat } })

// <Scene quality={ quality } shadows effects={ makeLens }>
//   <Mesh material={ mist } uniforms={ { uTint: tint } } />
// </Scene>

quality.set('low')                         // resolution, shadows, the lens and uSteps change together`,

  replay: `import { recordSim, replaySim } from '@ozsarman/clarityjs/replay'
import { createGarden } from './garden.js'

const garden = createGarden({ seed: 7 })
const rec = recordSim(garden)              // the seed, every step and every action from here on
garden.plant(2)
for (let i = 0; i < 600; i++) garden.step(1 / 60)
const tape = rec.stop()                    // plain data: JSON.stringify(tape) and keep it

const again = replaySim(createGarden, tape)   // a new garden, taken through the same run
again.report()                             // what the first one reported, to the last digit`,

  golden: `// in the page (Playwright, or any browser you drive): a fixed moment, then the picture
clock.pause()
for (let i = 0; i < 120; i++) clock.step(1 / 60)
return packFrame(readFrame(scene))         // both from '@clarity-js/gl'

// in the test
import { matchGolden } from '@ozsarman/clarityjs/golden'

const r = await matchGolden('tests/golden/harbour-2s.png', frame, { threshold: 8, tolerance: 0.002 })
if (!r.pass) throw new Error(r.message)    // harbour-2s.actual.png and .diff.png are beside it`,

  glSkills: `npx skills add https://gitlab.com/ozsarman/clarity.js`,

  simKit: `// garden.js — the rules: plain numbers and seeded chance, no DOM
import { createSim } from '@ozsarman/clarityjs/sim'

export const createGarden = ({ seed = 1 } = {}) => createSim({
  seed,
  setup: ({ rng }) => ({ water: 3, plants: [], rain: rng.range(4, 9) }),
  step(s, dt, { rng, emit }) {
    s.rain -= dt
    if (s.rain <= 0) { s.water++; s.rain = rng.range(4, 9); emit({ type: 'rain' }) }
    for (const p of s.plants) p.size = Math.min(1, p.size + dt * 0.05)
  },
  actions: {
    plant(s, ctx, x) { if (s.water > 0) { s.water--; s.plants.push({ x, size: 0 }) } },
  },
  report: (s) => ({ water: s.water, plants: s.plants.length, grown: s.plants.filter((p) => p.size >= 1).length }),
})

// a player, so the game can be played without a page
export const advise = (report) => (report.water > 0 ? { act: 'plant', x: report.plants } : null)`,

  simCli: `$ clarity balance garden.js --seeds 12 --seconds 120 --until "grown >= 5"

  seed  end         time   acts    water   plants    grown
     1  reached    31.7s      7        0        7        5
     2  reached    30.7s      7        0        7        5
     …
✓ 12 of 12 games reached the end — in 29.93 … 33.68 s (median 31.68 s)`,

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
