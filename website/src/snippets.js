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
  const server = createServerClient()               // posts to /_clarity/actions/<name>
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

  testing: `import { test, expect, afterEach } from 'vitest'
import { render, query, click, cleanup } from '@ozsarman/clarityjs/test'
import { Counter } from '../src/Counter.clarity'

afterEach(cleanup)

test('a click counts', () => {
  const { container } = render(Counter)
  click(query(container, 'button'))
  expect(container.textContent).toContain('1')
})`,

  pkgInstall: `npm install @clarity-js/forms @clarity-js/i18n @clarity-js/ssr
npm install -D @clarity-js/testing @clarity-js/secure jsdom
npm install @clarity-js/ai          # where agents work in your pages
npm install @clarity-js/mobile      # what a phone gives an app`,

  pkgForms: `import { createForm, required, email, minLength, asyncRule } from '@clarity-js/forms'

component SignUp() {
  const form = createForm({
    fields: {
      email: { initial: '', rules: [required(), email(), asyncRule(isFree, 'Taken', { debounce: 300 })] },
      password: { initial: '', rules: [required(), minLength(8)] },
    },
    onSubmit: (values) => createAccount(values),   // a server's { errors } land on the fields
  })
  const mail = form.fields.email
  render {
    <form on:submit={ form.submit }>
      <input type="email" bind:value={ mail.value } on:blur={ mail.touch() } aria-invalid={ mail.invalid.get() } />
      <when test={ mail.shownError.get() }><p>{ mail.shownError.get() }</p></when>
      <button disabled={ form.submitting.get() }>Sign up</button>
    </form>
  }
}`,

  pkgI18n: `import { createI18n, t } from '@clarity-js/i18n'

createI18n({
  locale: 'en', fallbackLocale: 'en',
  messages: {
    en: { inbox: '{n, plural, =0 {No mail} one {# message} other {# messages}}' },
    tr: { inbox: '{n, plural, =0 {Posta yok} other {# ileti}}' },
  },
  onMissing: (key, locale) => report(key, locale),
})

t('inbox', { n: 3 })     // '3 messages', and it changes with the locale signal

// in CI: keys the code uses that a locale lacks, unused keys, arguments that differ
// npx clarity-i18n check --src src --locales locales`,

  pkgSsr: `// pages/blog/[slug].js
import { notFound, redirect } from '@clarity-js/ssr'
export { default } from './Post.clarity'
export async function loader(ctx) {
  if (ctx.params.slug === 'old') throw redirect('/blog/new', 301)
  const post = await db.post(ctx.params.slug)
  if (!post) throw notFound()
  return post                           // the page gets it as \`data\`
}

// server.js — the same handler on Node, Bun, Deno, Workers or Hono
import { createHandler } from '@clarity-js/ssr'
import { serve } from '@clarity-js/ssr/node'
import { routes } from 'virtual:clarity-pages'
const handler = createHandler({ routes, document: { title: 'Shop', clientScript: '/assets/app.js' } })
serve(handler, { port: 3000 })          // or: export default { fetch: handler }`,

  pkgTesting: `// node --import @clarity-js/testing/register --test
import test from 'node:test'
import assert from 'node:assert/strict'
import { render, screen, user } from '@clarity-js/testing'
import { SignUp } from './SignUp.clarity'

test('a bad address is shown after leaving the field', async () => {
  render(SignUp)
  await user.type(screen.getByRole('textbox'), 'ada@')
  await user.tab()
  assert.ok(screen.getByText('Enter a valid email address'))
})`,

  pkgAi: `import { ClarityAI, attachSignedAudit } from '@clarity-js/ai'

const audit = attachSignedAudit({ key: sessionKey })   // HMAC-SHA256 chain
const ai = new ClarityAI()
ai.find('Till').act('addItem', 'tea')
audit.verify()                    // { ok: true, brokenAt: -1, length: 2 }

// on the server: import { verifyChain } from '@clarity-js/ai/verify'
// or: AUDIT_KEY=… npx clarity-ai verify audit.json --key-env AUDIT_KEY`,

  pkgSecure: `npx clarity-secure check src
# src/admin/Keys.clarity:14  ✗ Keys: ai:forbidden 'apiKey' is used in render()

npx clarity-secure build src --out dist/secure --mangle short
# ✓ admin/Keys.js  (apiKey redacted)  · integrity.json written

npx clarity-secure verify dist/secure`,

  testingSetup: `// vite.config.js   (npm i -D vitest jsdom, and "test": "vitest run" in package.json)
import { defineConfig } from 'vitest/config'
import clarity from '@ozsarman/clarityjs/vite'

export default defineConfig({
  plugins: [clarity()],
  test: { environment: 'jsdom' },
})`,

  aiNative: `component Checkout() {
  state email = ""
  state total = 120
  state paymentToken = ""

  ai:readable   = [email, total]     // may be read
  ai:actionable = [applyCoupon]      // may be called
  ai:forbidden  = [paymentToken]     // never seen

  action applyCoupon(code) {
    if (code === "SAVE10") total = total * 0.9
  }

  render {
    <form>
      <input bind:value={ email } />
      <p>Total: { total }</p>
    </form>
  }
}`,

  aiBridge: `import { aiDiscover, getAIAuditLog } from '@ozsarman/clarityjs/runtime'

// An agent works through the contract of a component on the page:
const checkout = aiDiscover().find((c) => c.component === 'Checkout')

checkout.snapshot()                     // everything it may read, as a copy
checkout.read('total')                  // 120
checkout.act('applyCoupon', 'SAVE10')   // runs the action; the page updates
checkout.read('paymentToken')           // throws ClarityAIForbiddenError

getAIAuditLog()                         // every read, act and refusal, with its time`,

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

  glSkills: `npx skills add https://github.com/ozdemirsarman/clarity.js`,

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

const input = createInput()               // keyboard, gamepad, pointer: as signals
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

  glWorlds: `import { Scene, Voxels, Volume, Splats, createVoxels, cloudVolume, loadSplats, pointerEvents } from '@clarity-js/gl'

const world = createVoxels({ blocks: { grass: '#5b8c3a', stone: '#8a8a8a' } })
world.fill([-8, 0, -8], [7, 0, 7], 'grass')         // a change re-meshes its own chunk only

// <Scene events={ pointerEvents }>
//   <Voxels world={ world } castShadow on:click={ world.set(e.place[0], e.place[1], e.place[2], "stone") } />
//   <Volume data={ cloudVolume({ seed: 2 }) } scale={ [6, 2, 6] } position={ [0, 6, 0] } wind={ [0.3, 0, 0] } />
//   <Splats data={ garden } />                      // const garden = await loadSplats('/garden.ply')
// </Scene>`,

  flatLevel: `import { Scene, Camera2D, Tilemap, Sprite, Parallax, loadSheet, loadTiled } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'

// const level = await loadTiled('/levels/cave.tmj')              a map from the Tiled editor
// const hero  = await loadSheet('/hero.json')                    a sheet from Aseprite or TexturePacker
component Level(level, hero, sky) {
  state x = 3.5
  state y = -4.5
  state clip = "idle"
  state left = false
  let vy = 0
  const stop = frame((dt) => {
    vy = vy - 30 * dt
    const r = level.move([x, y], [0.3, 0.45], [0, vy * dt])       // gravity, and the floor that stops it
    x = r.position[0]
    y = r.position[1]
    if (r.grounded) vy = 0
  })
  render {
    <Scene background="#101820">
      <Camera2D ppu={ 16 } zoom={ 3 } pixelPerfect follow={ [x, y] } smooth={ 0.12 } bounds={ level } />
      <Parallax map={ sky } factor={ [0.2, 1] } repeat="x" size={ 8 } position={ [0, -8, -5] } />
      <Tilemap map={ level } />
      <Sprite sheet={ hero } play={ clip } flipX={ left } position={ [x, y, 0] } />
    </Scene>
  }
}`,

  flatSprites: `import { sheet, loadSheet } from '@clarity-js/gl'

const hero = await loadSheet('/hero.png', { frame: [32, 32], ppu: 16 })    // a grid; 16 pixels to a unit
hero.clip('run', { frames: [4, 5, 6, 7], fps: 12 })
hero.clip('die', { frames: { from: 20, to: 27 }, loop: false })

// one, playing a clip:
// <Sprite sheet={ hero } play="run" flipX={ left } onEnd={ (clip) => … } />

// a thousand, in one draw call: the list is plain objects, read before every picture
const enemies = [{ x: 3, y: 0, play: 'walk' }, { x: 7, y: -2, frame: 'idle0', flipX: true, color: '#ff8080' }]
// <Sprites sheet={ sheet } items={ enemies } sort="y" on:click={ select(e.item) } />

// in a lit 3D world, behind a lens: it stands up, hides by depth and throws its own shadow
// <Sprite sheet={ hero } play="walk" upright alphaTest={ 0.5 } castShadow />`,

  flatTiles: `import { createTilemap, autotile } from '@clarity-js/gl'

const map = createTilemap({ sheet: tiles, layers: { ground: { solid: true }, ledges: { platform: true }, roof: { order: 10 } } })
map.rows('ground', ['#......#', '########'], { '#': 1 })    // a tile is a frame's number + 1; 0 is empty
map.set('ledges', 3, 0, 9)
map.animate(21, { frames: [21, 22, 23], fps: 6 })           // water: these in turn, wherever tile 21 is

const r = map.move([x, y], [0.3, 0.45], [vx * dt, vy * dt]) // a box slides through it: walls, floors, ledges
const clear = !map.cast([guard.x, guard.y], [x, y])         // a line of sight

const grass = autotile({ first: 33 })                       // 16 tiles: edges that join by themselves
grass.put(map, 'ground', 5, 4)`,

  flatSlant: `import { Scene, Camera2D, Tilemap, Sprites, createTilemap, pointerEvents } from '@clarity-js/gl'
import { gridPath, smoothPath, follower } from '@ozsarman/clarityjs/path'
import { frame } from '@ozsarman/clarityjs/game-loop'

component Town(tiles, people) {
  const map = createTilemap({ sheet: tiles, orientation: "isometric", tile: [1, 0.5], layers: { ground: {}, walls: { solid: true } } })
  const floor = map.fill("ground", [0, 0], [31, 31], 1)
  const house = map.fill("walls", [10, 8], [14, 8], 9)       // taller than a cell: it stands up
  const hero = { x: 0, y: 0, cell: [4.5, 4.5], play: "idle" }
  const walkers = [hero]
  const walk = follower([hero.cell], { speed: 4 })
  function go(e) {
    const way = gridPath({ from: hero.cell, to: e.cell, blocked: map.solid, diagonal: true, near: true })
    if (!way) return
    const points = smoothPath(way, { blocked: map.solid }).map((c) => [c[0] + 0.5, c[1] + 0.5])
    points[0] = [hero.cell[0], hero.cell[1]]
    walk.set(points)
  }
  const stop = frame((dt) => {
    hero.cell = walk.update(dt)
    const at = map.place(hero.cell[0], hero.cell[1])           // the grid, with fractions → the picture
    hero.x = at[0]
    hero.y = at[1]
    hero.play = walk.done ? "idle" : "walk"
  })
  render {
    <Scene events={ pointerEvents } background="#101820">
      <Camera2D ppu={ 32 } zoom={ 2 } pixelPerfect follow={ hero } smooth={ 0.15 } />
      <Tilemap map={ map } reveal={ hero } on:click={ go(e) } />
      <Sprites sheet={ people } items={ walkers } depth={ map } alphaTest={ 0.5 } />
    </Scene>
  }
}`,

  pathWays: `import { gridPath, smoothPath, flowField, navMesh, follower } from '@ozsarman/clarityjs/path'

const way = gridPath({ from: [2, 3], to: [14, 9], blocked: map.solid, diagonal: true })   // A*: [[x, y], …] or null
const short = smoothPath(way, { blocked: map.solid })       // the corners a straight walk can skip, dropped

const field = flowField({ to: [[14, 9]], blocked: map.solid, width: 40, height: 30 })      // one map for a crowd
for (const z of zombies) { const d = field.direction(z.x, z.y); z.x += d[0] * dt; z.y += d[1] * dt }

const mesh = navMesh({ positions, index }, { slope: 40 })   // a ground's triangles; or navMesh(polygons)
const points = mesh.path([1, 0, 2], [30, 0, -8], { radius: 0.4 })   // the string pulled tight
const walk = follower(points, { speed: 3 })                 // walk.update(dt) → position; heading, done`,
  blockWilds: `import { Scene, Voxels, HemisphereLight, DirectionalLight, createVoxels, createVoxelLand, createVoxelStream, pointerEvents } from '@clarity-js/gl'

component Wilds(tiles) {
  state at = [8.5, 60, 8.5]
  const land = createVoxelLand({ seed: 7 })                 // hills, a sea, caves, trees: the same for the same seed
  const world = createVoxels({ sheet: tiles, light: true, blocks: {
    ...land.blocks,
    grass: { texture: { top: "grass", side: "turf", bottom: "dirt" } },
    torch: { color: "#ffd9a0", light: 14 }                 // a block that glows 14 cells far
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
}`,
  landValley: `import { Scene, Terrain, Mesh, HemisphereLight, DirectionalLight, createTerrain, createNoise, cone, translate, pointerEvents } from '@clarity-js/gl'

component Valley(rock) {
  state hero = [0, 0, 0]
  const noise = createNoise(3)
  const land = createTerrain({
    heights: (x, z) => 40 * noise.fbm2(x / 120, z / 120, { octaves: 5 }),   // or: await loadHeights("/valley.png")
    size: 512, columns: 257,
    layers: [
      { color: "#5b8c3a" },                                             // grass,
      { color: "#8a8378", map: rock, scale: 12, slope: [32, 90] },      // rock on what is steep,
      { color: "#e6dcb4", to: -10 },                                    // sand low down,
      { color: "#f4f6f8", from: 14, slope: [0, 40] }                    // snow up high
    ]
  })
  const trees = land.scatter({ count: 1500, seed: 5, height: [-8, 12], slope: [0, 25], spacing: 4 })
  const wood = trees.geometry(translate(cone(1.2, 5, 7), 0, 2.5, 0))    // one mesh for all of them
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
}`,
  sculptQuarry: `import { Scene, SmoothVoxels, HemisphereLight, DirectionalLight, createSmoothVoxels, createNoise, pointerEvents } from '@clarity-js/gl'

component Quarry() {
  const noise = createNoise(9)
  const ground = createSmoothVoxels({ materials: { rock: "#8a8378", soil: "#6b4f33", grass: "#5b8c3a" } })
  const made = ground.generate([-32, -12, -32], [32, 16, 32],
    (x, y, z) => 4 + 6 * noise.fbm2(x / 30, z / 30) - y,                       // above zero: ground
    (x, y, z, depth) => (depth < 1.5 ? "grass" : depth < 4 ? "soil" : "rock"))   // a click digs a round hole
  render {
    <Scene events={ pointerEvents } camera={ { position: [0, 30, 44], lookAt: [0, 2, 0] } }>
      <HemisphereLight intensity={ 0.8 } />
      <DirectionalLight position={ [-6, 12, 8] } intensity={ 1.4 } />
      <SmoothVoxels field={ ground } budget={ 6 } on:click={ ground.dig(e.local, 3) } />
    </Scene>
  }
}`,

  sculptLamp: `import { Scene, SDF, Mesh, HemisphereLight, DirectionalLight, sdf } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'

component Lamp() {
  state t = 0
  const stop = frame((dt) => { t = t + dt })
  const blob = sdf.union(
    sdf.sphere(0.8).at(() => [0, 1.6 + 0.5 * Math.sin(t * 2), 0]).color("#e24a4a"),   // a function: it moves
    sdf.box([2.4, 0.4, 2.4]).round(0.1).color("#8a8f98"),
    sdf.torus(1.1, 0.12).at([0, 0.9, 0]).color("#f0c040")
  ).smooth(0.45)                                                                 // they melt into one another
  render {
    <Scene shadows camera={ { position: [0, 4, 8], lookAt: [0, 1, 0] } }>
      <HemisphereLight intensity={ 0.8 } />
      <DirectionalLight position={ [-5, 8, 4] } intensity={ 1.5 } castShadow />
      <SDF shape={ blob } bounds={ [5, 6, 5] } castShadow receiveShadow />
      <Mesh geometry="box" args={ [12, 0.2, 12] } position={ [0, -0.3, 0] } color="#d8d2c4" receiveShadow />
    </Scene>
  }
}`,

  engineArt: `"art": {
  "sheet": "art/sheet.png",
  "frame": [16, 16],
  "fps": 8,
  "sprites": {
    "hero": { "idle": 0, "run": [1, 2, 3, 4], "jump": 5, "fall": 6, "size": [1, 1.5] },
    "coin": [10, 11, 12, 13],
    "walker": [14, 15],
    "ground": 16, "grass": 17
  }
}`,

  glLight: `import { Scene, Mesh, Environment, upscaler, createQuality } from '@clarity-js/gl'

const quality = createQuality()

// <Scene quality={ quality } upscale={ upscaler() }>     drawn small, shown sharp
//   <Environment sky={ { top: "#3d6fd8", horizon: "#dfeaff", ground: "#3b352c", sun: [4, 6, 3] } } background />
//   <Mesh geometry="sphere" metalness={ 1 } roughness={ 0.15 } />      it mirrors the sky
// </Scene>
//
// <Environment src="/studio.hdr" intensity={ 1.2 } rotation={ turn } />   a panorama from a file`,

  glShapes: `import { Scene, Mesh, Line, Sprite, LOD, capsule, tube, extrude, catmullRom, wires, box } from '@clarity-js/gl'

const route = catmullRom([[0, 0, 0], [4, 1, 2], [8, 0, -1], [12, 2, 0]])    // smooth, through every point
const star  = extrude(starOutline, 0.3)                                     // an outline pushed out

// <Mesh geometry={ capsule(0.4, 1.2) } crease={ 40 } />
// <Mesh geometry={ tube(route, 0.05) } />                       a pipe along the curve
// <Line points={ route } width={ 4 } color="#ffcc00" dash={ 0.3 } />      any width, round corners
// <Line points={ wires(box(1, 1, 1), 1) } width={ 2 } />                   the edges of a shape
// <Sprite map={ leaf } size={ 0.6 } position={ [0, 2, 0] } />              always faces the eye
// <LOD distances={ [12, 40] }> <Mesh … fine /> <Mesh … plain /> <Mesh … rough /> </LOD>
//
// frame((dt) => { u = (u + dt * 3 / route.length) % 1; cart.position = route.along(u) })   an even speed`,

  glLens: `import { signal } from '@ozsarman/clarityjs'
import { Scene, Mesh, createLens, ambientOcclusion, depthOfField, outline, fxaa, grade, loadLUT } from '@clarity-js/gl'

const picked = signal(null)

const lens = createLens({
  bloom: 0.5,
  passes: [
    ambientOcclusion({ radius: 0.5 }),                 // corners and creases a little darker
    depthOfField({ focus: () => distanceToHero() }),   // sharp there, soft nearer and further
    outline({ of: picked, colour: '#ffb020' }),        // a line round what is picked
    fxaa(),
    grade({ saturation: 1.1, lut: loadLUT('/looks/dusk.cube') }),
  ],
})

// <Scene effects={ lens }>
//   <Mesh geometry="box" on:click={ picked.set(e.object) } />
// </Scene>`,

  glParticles: `// <Particles count={ 20000 } rate={ 8000 } lifetime={ [0.6, 1.4] } position={ [0, 1, 0] }
//            velocity={ [0, 4, 0] } velocitySpread={ 1.5 } gravity={ [0, -6, 0] }
//            size={ [0.12, 0] } color={ ["#ffd27a", "#ff3b00"] } />
//
// <Particles rate={ 0 } ref={ (p) => { burst = p } } />        nothing until asked
// burst.node.position = [x, 0.6, z]; burst.emit(40)            …then forty, where it happened
//
// <Text text={ "Level " + level } size={ 0.6 } position={ [0, 2, 0] } billboard />
// <Text size={ 1.2 } font="Georgia, serif" outlineWidth={ 0.06 } outlineColor="#000000">GAME OVER</Text>`,

  audio: `import { audio, sfx, tune } from '@clarity-js/audio'

const coin = audio.sound(sfx.coin())                 // made from numbers: no file to ship
const jump = audio.sound('/sfx/jump.ogg')            // or a file: it loads in the background
const theme = audio.music('/music/theme.ogg')

coin.play({ rate: [0.95, 1.05] })                    // a little different each time
theme.play({ fade: 1 })                              // the piece that was playing fades out
audio.volume = 0.6; audio.bus('music').volume = 0.4; audio.muted = true

audio.listener.follow(camera)                        // a sound with a place:
engine.play({ loop: true, position: [4, 0, -2] })    // louder in the ear it is nearer to`,

  moreInput: `import { createInput, createTilt, vibrate } from '@ozsarman/clarityjs/input'

const input = createInput()
input.touches.get()                       // every finger down: [{ id, x, y, px, py, type }]
input.pinch.get()                         // two fingers: { active, scale, rotation, x, y }

const tilt = createTilt(input)            // steer by tilting the phone
// <button on:click={ tilt.enable() }>Tilt to steer</button>     from a tap: iOS asks first
input.axis('x')                           // …and the tilt has joined the keys, the stick and the gamepad

vibrate(40)                               // the phone, and gamepads that can rumble`,

  glA11y: `import { Scene, Mesh, pointerEvents, accessible, describeView } from '@clarity-js/gl'

// <Scene events={ pointerEvents } a11y={ accessible } label="A room with two doors" announce={ message }>
//   <Mesh geometry="box" label="Red door" on:click={ open("red") } />     a button: Tab, Enter, Space, a screen reader
//   <Mesh geometry="sphere" label="The moon" />                            read out, not stopped at
// </Scene>

describeView(sceneApi).text
// A view 400 × 300 from (3, 0, 8) looking along (-0.35, 0, -0.94). 3 things with a name in it, nearest first:
// - "The moon" (moon): mesh #ffffff, upper right, 8.17 away, 14% of the view high
// - "Green ball" (ball): mesh #00ff00, centre, 8.54 away, 19% of the view high, can be clicked
// - "Red door" (door): mesh #ff0000, left, 9.43 away, 26% of the view high, can be clicked`,

  mcp: `// main.js — let an agent in (it does nothing until the page is opened with ?agent)
import { connectAgent } from '@ozsarman/clarityjs/agent'
import { describeView } from '@clarity-js/gl'

connectAgent({ view: () => describeView(document.querySelector('.clarity-scene')) })

// the agent's side: an MCP server on stdio
//   npx clarity mcp --open http://localhost:5173
//
// its tools:  clarity_games       what can be read and done, component by component
//             clarity_read        clarity_act
//             clarity_clock       hold time, step it frame by frame
//             clarity_wait        clarity_view        clarity_screenshot
// and for working on the project:
//             clarity_check       what does not compile, with file and line
//             clarity_routes      the pages and their addresses
//             clarity_logs        the page's console, its errors, the build errors it was shown`,

  glWebGPU: `import { Scene, Mesh, webgpu } from '@clarity-js/gl'

// the same scene, the same GLSL shaders: WebGPU where the browser has it, WebGL2 where it has not
<Scene backend={ webgpu } camera={ { position: [0, 3, 8] } } onCreated={ (scene) => console.log(scene.backend) }>
  <Mesh geometry="sphere" color="#ff7a1a" />
</Scene>

// or once, for every scene on the page
import { defaultBackend } from '@clarity-js/gl'
defaultBackend(webgpu)`,

  glCompute: `import { compute } from '@clarity-js/gl'

const flock = compute(renderer, {
  count: 4000,
  state: { position: { size: 3, data: (i) => start(i) }, velocity: { size: 3 } },
  uniforms: { uDt },
  step: \`
    uniform float uDt;
    void main() {                                    // run for every element, on the GPU
      vec3 pull = vec3(0.0);
      for (int j = 0; j < count; j++) {              // any other element, by its number
        vec3 d = at_position(j) - position;
        pull += d / (dot(d, d) + 0.05);
      }
      velocity += pull * uDt;
      position += velocity * uDt;                    // what the names hold at the end is the new state
    }\`,
})
scene.add(flock.node(quad, birds))                   // drawn once an element, from the same buffers
frame((dt) => { uDt.value = dt; flock.run() })`,

  glFluid: `import { fluid, FLUID_GLSL } from '@clarity-js/gl'

// a pool 8 m across, 256 cells; waves at 1.4 m/s, a second keeps 40% of them; piles are walls
const pool = fluid(renderer, { size: 256, extent: [8, 8], speed: 1.4, calm: 0.4, solid: (x, z) => isPile(x, z) })

pool.drop(x, z, 0.3, -0.06)          // a stone, a finger, a diver: a hollow that spreads as rings
pool.wake(boat.x, boat.z, 0.25, 0.01) // something moving through it, every frame
frame((dt) => pool.step(dt))          // fixed steps a second, whatever the screen

// in a shader: uniforms { tFluid: pool.uniform, uFluidBox: pool.box }
//   uniform sampler2D tFluid; uniform vec4 uFluidBox; \${FLUID_GLSL}
//   fluidHeight(p.xz)  fluidNormal(p.xz)  fluidCaustic(p.xz, depth)`,
  glAssets: `// vite.config.js
import clarity from '@ozsarman/clarityjs/vite'
import assets from '@clarity-js/gl/assets'
export default { plugins: [clarity(), assets()] }

// in the app
import ship from './ship.glb'                // packed by the build; ship.clips.Fly is a name TypeScript knows
import wall from './wall.png?texture'        // packed the way the GPU keeps pictures

<Model src={ ship } ref={ (m) => createAnimator(m).play(ship.clips.Fly) } />
const map = await loadTexture(wall)          // the kind this GPU reads, or the PNG`,

  glIsland: `import { Island } from '@clarity-js/gl/island'

// the server sends the picture; the scene is fetched when it comes into view
<Island still="/stills/reef.webp" width={ 1280 } height={ 720 } label="A reef at night"
        load={ () => import('./Reef.clarity') } />

// a long page with many scenes: one GPU context at a time
<Island still="/stills/tank.webp" width={ 800 } height={ 600 } load={ () => import('./Tank.clarity') } away="unmount" />`,

  glHandle: `import { Scene, Mesh, Orbit, Handle, Draggable, Grid, Bounds, pointerEvents } from '@clarity-js/gl'

component Editor() {
  state picked = null
  state mode = "move"                 // "move" | "turn" | "scale"
  render {
    <Scene events={ pointerEvents } camera={ { position: [6, 5, 8] } }>
      <Grid size={ 20 } divisions={ 20 } />
      <Mesh geometry="box" position={ [0, 0.5, 0] } onClick={ (e) => { picked = e.object } } />
      <Draggable position={ [3, 0, 0] } snap={ 1 }>
        <Mesh geometry="sphere" args={ [0.5, 3] } position-y={ 0.5 } />
      </Draggable>
      <Handle of={ picked } mode={ mode } snap={ 0.5 } turnSnap={ 15 } />
      <Bounds of={ picked } />
      <Orbit />
    </Scene>
  }
}`,
  glCameras: `import { Scene, Orthographic, Orbit, Walk, MapControls } from '@clarity-js/gl'

// no perspective: an orbit's zoom makes the picture larger and smaller
<Scene camera={ { position: [8, 8, 8] } }>
  <Orthographic />
  <Orbit />
</Scene>

// on foot: W A S D, a drag to look, Shift to run
<Scene camera={ { position: [0, 1.7, 6] } }>
  <Walk eye={ 1.7 } speed={ 4 } ground={ (x, z) => heightAt(x, z) } />
</Scene>

// over a map: the ground goes with the pointer, the wheel comes closer to it
<Scene camera={ { position: [0, 30, 30] } }>
  <MapControls target={ [0, 0, 0] } minDistance={ 5 } maxDistance={ 120 } />
</Scene>`,
  glBounce: `import { Scene, createLens, bounce, lightProbes, ambientOcclusion } from '@clarity-js/gl'

// a grid of points that keep the light arriving at them: 5 × 3 × 5 over the room
const probes = lightProbes({ bounds: { min: [-8, 0, -8], max: [8, 5, 8] }, grid: [5, 3, 5] })

const lens = createLens({
  passes: [
    probes,                 // light from everywhere in the scene, a few points looked at again each frame
    bounce(),               // light from what is in the picture, in the same frame
    ambientOcclusion(),
  ],
})

<Scene effects={ lens }>…</Scene>

probes.refresh()            // a level loaded, the lights switched: look at every point again`,
  glCull: `// nothing to write: a <Mesh> off the screen is not drawn
renderer.stats.culled                                   // how many were left out

// your own vertex shader, or copies: say where it can be, and it is tested too
geometry.bounds = { center: [0, 2, 0], radius: 40 }
node.cull = false                                       // always drawn`,

  glCascades: `import { Scene, DirectionalLight, cascaded } from '@clarity-js/gl'

<Scene shadows cascades={ cascaded }>
  <DirectionalLight position={ [30, 40, 10] } castShadow
                    cascades={ 3 } shadowDistance={ 150 } />
</Scene>`,

  glInstances: `<Scene events={ pointerEvents }>
  <Primitive object={ trees } />          // one geometry, a thousand copies (an instanceMatrix each)
</Scene>

trees.on = {
  click: (e) => { felled = e.instance },  // which copy
  pointerover: (e) => { lit = e.instance },
}`,

  glGait: `import { createStateMachine } from '@clarity-js/gl'

const gait = (animator) => createStateMachine(animator, {
  start: 'idle',
  states: {
    idle: 'Idle',
    move: { mix: (p) => ({ Walk: 1 - p.speed, Run: p.speed }) },   // by weight, kept in step
    jump: { clip: 'Jump', loop: false, then: 'move' },             // once, then on
  },
  moves: [
    { from: 'idle', to: 'move', when: (p) => p.speed > 0.05 },
    { from: 'move', to: 'idle', when: (p) => p.speed <= 0.05 },
    { from: ['idle', 'move'], to: 'jump', when: (p) => p.jump },
  ],
})

<Model src="/models/fox.glb" states={ gait } params={ { speed: pace, jump: jumping } } />`,

  glHeadset: `import { Scene, Mesh, XRController, immersive } from '@clarity-js/gl'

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
}`,

  glWhy: `api.why                              // ['mesh "ship": position', 'frame() callbacks are running']
api.invalidate('the tide turned')    // ask for a picture, and say who asks
const stop = api.watch((f) => {      // every picture: f.frame, f.why, f.calls, f.triangles, f.culled
  if (f.why.length > 4) console.log(f.why)
})`,

  glInspectOpen: `import { initDevtools } from '@ozsarman/clarityjs/devtools'

if (import.meta.env.DEV) initDevtools()       // Ctrl+Shift+D, then the 3D tab

// A build leaves the switches out. A build that wants them hands them over:
import { inspectScene } from '@clarity-js/gl'
initDevtools({ inspect: inspectScene })`,

  glInspectNames: `<AreaLight name="oven" intensity={ heat } … />            // listed as "oven"; without a name: "area light 1"
createLens({ passes: [lensPass(TINT, { name: 'warm tint' }), refraction()] })`,

  glInspect: `import { inspectScene } from '@clarity-js/gl'

const tools = await inspectScene(scene)       // scene: what <Scene onCreated> gave you
tools.parts()                                 // [{ id, group: 'effect', kind: 'bloom', label: 'bloom', on, can, … }, … and every light]
const oven = tools.parts().find((p) => p.label === 'oven')

tools.hold()                                  // this moment, for the whole page
tools.set(oven.id, false)                     // dark for now; what your code sets meanwhile is kept
tools.set(oven.id, true)                      // let go: it shines with what your code has it at now

const { done, cancel } = tools.measure(oven.id)     // 30 pictures to warm up, 180 timed, with it and without it
const cost = await done                       // { backend, device, clock, on, off, difference }, or null if cancelled
tools.release()`,

  // (what the tab showed on a real GPU: tests/gpu-check/samples/cost.json, written out by _formatMeasurement; check-skills holds the two together)
  glInspectCost: `What bloom costs
                               with it                             without it                          with − without
GPU time                       4.24 ms (p95 4.31, 180 pictures)    2.04 ms (p95 2.08, 180 pictures)    +2.20 ms
CPU time, issuing the picture  0.500 ms (p95 0.900, 180 pictures)  0.500 ms (p95 0.800, 180 pictures)  0.000 ms, inside the noise (±0.100 ms)
Frame interval                 16.7 ms (p95 16.7, 179 pictures)    16.7 ms (p95 16.8, 179 pictures)    0.000 ms, inside the noise (±0.100 ms)

bloom costs about 2.20 ms of GPU time a picture here (4.24 ms with it, 2.04 ms without).
WebGL2 on ANGLE (Apple, ANGLE Metal Renderer: Apple M4 Max, Unspecified Version) · 1100×700 · quality high · one held moment, 180 pictures each after 30 to warm up · GPU time: the GPU's own clock (EXT_disjoint_timer_query_webgl2) · CPU time: performance.now() · frame interval: requestAnimationFrame.`,

  newGame: `npm create clarity@latest my-game -- --game
cd my-game && npm install

npm run dev        # play it
npm test           # the rules, played with no browser
npm run balance    # 24 games on 24 seeds: how they went`,

  homeUi: `component Cart() {
  state items = []
  computed total = items.reduce(
    (sum, i) => sum + i.price, 0)

  render {
    <p>{ items.length } items: { total }</p>
  }
}`,

  homeGame: `import { frame } from '@ozsarman/clarityjs/game-loop'

component Ball() {
  state y = 0

  onMount {
    frame((dt) => { y = y + 60 * dt })
  }

  render {
    <i style={ "top:" + y + "px" }></i>
  }
}`,

  home3d: `import { Scene, Mesh, DirectionalLight } from '@clarity-js/gl'

component World() {
  state x = 0

  render {
    <Scene shadows>
      <DirectionalLight castShadow />
      <Mesh position-x={ x } castShadow />
    </Scene>
  }
}`,

  actionServer: `import { defineServerAction, createActionRouter } from '@ozsarman/clarityjs/server-actions'

defineServerAction('todo/create', async (input) => {
  if (!input.title) throw new Error('A todo needs a title')
  return { id: Date.now(), title: input.title }
})

const actions = createActionRouter()
app.post('/_clarity/actions/:name', actions.express())      // Express, Fastify
// export default { fetch: actions.fetch() }                // Bun, Deno, Workers`,

  eventsDefine: `import { defineEvent, text, int, number } from '@ozsarman/clarityjs/events'

// what a page may claim: "one of this, please"
export const addToCart = defineEvent('cart/add', {
  from: 'browser',
  data: { productId: text({ max: 40 }), quantity: int({ min: 1, max: 20 }) },
  needs: 'session',
})

// what the server tells the page
export const cartChanged = defineEvent('cart/changed', {
  from: 'server',
  data: { count: int({ min: 0 }), total: number({ min: 0 }) },
})`,

  eventsPage: `import { emit, on } from '@ozsarman/clarityjs/events'
import { addToCart, cartChanged } from './events.js'

component AddButton(productId) {
  state count = 0
  state said = ""
  onMount { return on(cartChanged, (e) => { count = e.count }) }
  action add() {
    emit(addToCart, { productId, quantity: 1 }).then((r) => { said = r.ok ? "added" : r.code })
  }
  render { <button on:click={ add() }>Add to cart ({ count }) { said }</button> }
}`,

  eventsServer: `import { on } from '@ozsarman/clarityjs/events-server'
import { addToCart, cartChanged } from './events.js'

on(addToCart, async (event, ctx) => {
  // the price and the stock are read here; the page never sent them
  const product = await db.products.get(event.data.productId)
  if (!product || product.stock < event.data.quantity) return ctx.reject('out_of_stock')
  const cart = await db.carts.add(ctx.session.userId, product.id, event.data.quantity)
  ctx.emit(cartChanged, { count: cart.count, total: cart.total })
})`,

  eventsMount: `import { createHandler } from '@clarity-js/ssr'
import { routes } from 'virtual:clarity-pages'
import './cart.js'                               // the handlers above

export default createHandler({
  routes,
  events: {
    secret: process.env.LINE_SECRET,             // signs the line's cookie: the same on every start
    session: async (request) => {                // who is asking: read your own session here
      const user = await userFromCookie(request)
      return user ? { userId: user.id, roles: user.roles } : null
    },
  },
})`,

  agents: `# any assistant: hand it one file
https://clarity-js.com/clarity-skill.txt

# Claude Code, Codex, Cursor: install the skills
npx skills add https://github.com/ozdemirsarman/clarity.js

# a new project: AGENTS.md is written for you
npm create clarity@latest my-app`,

  lintCli: `npx clarity check                      # the project: the compiler, the linter and (TypeScript projects) the types
npx clarity check src/App.clarity     # one file
npx clarity lint src/                  # every .clarity file under src/
npx clarity lint src/ --fix            # also apply the repairs that cannot change the program
npx clarity lint src/ --format json    # for tools (compact: one line per finding)
npx clarity format src/                # tidy whitespace
npx clarity format --check src/        # in CI: fails when a file is not tidy`,

  lintConfig: `{
  "rules": {
    "no-unused-prop": "off",
    "img-alt": "error",
    "list-key": "warn"
  },
  "ignore": ["dist/", "node_modules/"]
}`,

  eslintConfig: `// eslint.config.js   (npm i -D eslint-plugin-clarity)
import clarity from 'eslint-plugin-clarity'

export default [
  ...clarity.configs.recommended,
  // … the rest of your configuration
]`,

  editorNeovim: `-- npm i -g @clarity-js/language-server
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
})`,

  bundlerRollup: `// rollup.config.js      npm i -D rollup rollup-plugin-clarity
import clarity from 'rollup-plugin-clarity'

export default {
  input: 'src/main.js',
  output: { dir: 'dist', format: 'es' },
  plugins: [clarity()],
}`,

  bundlerRollupMore: `plugins: [
  clarity({
    css: 'extract',          // one file, linked from your page ('inject' is the default)
    cssFileName: 'app.css',
    scanPages: true,         // virtual:clarity-pages from the pages folder
    types: true,             // a .d.ts for every component
  }),
]`,

  bundlerWebpack: `// webpack.config.js      npm i -D webpack webpack-cli webpack-loader-clarity
module.exports = {
  module: {
    rules: [{ test: /\\.clarity$/, loader: 'webpack-loader-clarity' }],
  },
}`,

  bundlerWebpackMore: `const MiniCssExtractPlugin = require('mini-css-extract-plugin')
const ClarityPages = require('webpack-loader-clarity/plugin')

module.exports = {
  output: { publicPath: '/' },
  module: {
    rules: [
      // the component's CSS goes through your own .css rules
      { test: /\\.clarity$/, loader: 'webpack-loader-clarity', options: { css: 'import' } },
      { test: /\\.css$/, use: [MiniCssExtractPlugin.loader, 'css-loader'] },
      { test: /\\.(glsl|vert|frag)$/, type: 'asset/source' },
    ],
  },
  plugins: [
    new MiniCssExtractPlugin(),
    new ClarityPages({ pagesDir: 'pages' }),   // virtual:clarity-pages
  ],
}`,

  bundlerOwn: `// a plugin for any other bundler is this, in that bundler's words
import { transformComponent, injectCss } from '@ozsarman/clarityjs/bundler'

function onLoad(source, file) {
  const { code, map, css } = transformComponent(source, file, { sourceMap: true })
  return { code: code + injectCss(css, file), map }
}`,

  uiInstall: `npm install @clarity-js/ui`,

  uiSetup: `import '@clarity-js/ui/styles.css'      // the styles, once`,

  uiFirst: `import { Button, Input, Dialog, Toaster, toast } from '@clarity-js/ui'

component Invite() {
  state mail = ""
  state asking = false

  action send() {
    asking = false
    toast.success("The invitation is on its way.", { title: "Sent" })
  }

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
}`,

  uiRule: `<Button type="submit" class="wide" disabled={ !valid } aria-describedby="terms" on:click={ send() }>
  Send
</Button>

<Input label="Search" type="search" name="q" autocomplete="off" on:keydown.enter={ search() } ref={ box } />`,

  uiButton: `<Button on:click={ save() }>Save changes</Button>
<Button variant="accent">Start free</Button>
<Button variant="outline">Cancel</Button>
<Button variant="ghost">Skip</Button>
<Button variant="danger">Delete</Button>
<Button loading={ saving } on:click={ save() }>Save</Button>

<Button size="sm">Small</Button>   <Button size="lg">Large</Button>   <Button block>Full width</Button>`,

  uiFields: `<Input label="Name" bind:value={ name } placeholder="Ada Lovelace" required />

<Input label="E-mail" type="email" bind:value={ mail }
       hint="We only write when it matters."
       error={ mailError } />

<Textarea label="Note" bind:value={ note } rows="3" />

<Select label="Plan" bind:value={ plan } options={ ["Free", "Team", "Company"] } />

<Select label="Seats" bind:value={ seats } placeholder="Choose one" options={ [
  { value: 1,   label: "Just me" },
  { value: 5,   label: "Up to five" },
  { value: 100, label: "A hundred", disabled: true } ] } />`,

  uiChecks: `<Checkbox bind:checked={ agreed }>I have read the terms</Checkbox>

<Checkbox checked={ all } indeterminate={ some } on:change={ toggleAll() }>Select all</Checkbox>

<Switch bind:checked={ notify }>E-mail me when someone joins</Switch>`,

  uiDialog: `<Button variant="outline" on:click={ asking = true }>Remove a member…</Button>

<Dialog bind:open={ asking } title="Remove Hedy Lamarr?"
        description="She loses access to this workspace at once.">
  <Input label="Why (optional)" placeholder="Left the team" />
  <div slot="footer">
    <Button variant="outline" on:click={ asking = false }>Keep</Button>
    <Button variant="danger" on:click={ remove() }>Remove</Button>
  </div>
</Dialog>`,

  uiTabs: `<Tabs bind:value={ tab } label="Account" tabs={ [
    { value: "profile", label: "Profile" },
    { value: "billing", label: "Billing" },
    { value: "team",    label: "Team" },
    { value: "audit",   label: "Audit log", disabled: true } ] }>
  <div slot="profile">Your name and photo, as others see them.</div>
  <div slot="billing">Invoices and the card on file.</div>
  <div slot="team">Who can come in, and what they may do.</div>
  <div slot="audit">Everything that happened.</div>
</Tabs>`,

  uiTooltip: `<Tooltip text="Copy the invitation link">
  <Button variant="outline" on:click={ copy() }>Copy link</Button>
</Tooltip>

<Tooltip text="Only owners can do this" side="right"> … </Tooltip>`,

  uiMenu: `<Menu label="Options">
  <MenuItem on:click={ rename() }>Rename</MenuItem>
  <MenuItem on:click={ duplicate() }>Duplicate</MenuItem>
  <MenuItem disabled>Move to…</MenuItem>
  <MenuSeparator />
  <MenuItem danger on:click={ remove() }>Delete</MenuItem>
</Menu>

<Menu label="More actions" icon="⋯" variant="ghost" align="end"> … </Menu>`,

  uiToast: `// once, in your layout
<Toaster />

// then, from anywhere
import { toast } from '@clarity-js/ui'

toast("The link is on your clipboard.")
toast.success("Everyone has been invited.", { title: "Sent" })
toast.error("The server did not answer.", {
  title: "Could not save",
  action: { label: "Try again", onClick: save },
})
toast.warning("Your trial ends tomorrow.", { duration: 0 })   // stays until closed`,

  uiTable: `<Table caption="Members" rows={ people } rowKey="id" columns={ [
    { key: "name",   label: "Name",   sortable: true },
    { key: "role",   label: "Role" },
    { key: "joined", label: "Joined", sortable: true,
      format: (v) => new Date(v).toLocaleDateString() },
    { key: "seats",  label: "Seats",  sortable: true, align: "end" } ] }>

  <!-- optional: a cell of your own; it is handed the value, the row and the column -->
  <template slot="cell" let:value let:row let:column>
    <when test={ column.key === "role" }>
      <span class="badge">{ value }</span>
      <else>{ column.format ? column.format(value, row) : value }</else>
    </when>
  </template>
</Table>`,

  uiDate: `import { DatePicker } from '@clarity-js/ui'

component Booking() {
  state arrival = "2026-12-24"
  render {
    <DatePicker label="Arrival" bind:value={ arrival }
      min="2026-12-01" max="2027-06-30"
      isDisabled={ (day) => new Date(day).getUTCDay() === 1 }   // closed on Mondays
      hint="December to June." />
  }
}`,
  uiPalette: `import { CommandPalette } from '@clarity-js/ui'

component App() {
  state palette = false
  const commands = [
    { id: "new", label: "New document", group: "File", keys: "⌘N", run: () => create() },
    { id: "share", label: "Share with the team", group: "File", keywords: ["invite"], run: () => share() },
    { id: "dark", label: "Switch to dark", group: "View", keywords: ["theme"], run: () => toggleTheme() },
  ]
  // ⌘K (Ctrl+K) anywhere opens it
  render { <CommandPalette bind:open={ palette } commands={ commands } /> }
}`,
  deferredSearch: `component Search(rows) {
  state query = ""
  deferred shown = rows.filter((r) => r.name.includes(query))   // lags: after typing

  render {
    <main>
      <input bind:value={ query } placeholder="Filter" />           <!-- drawn at once -->
      <p class={ shown.pending ? "dim" : "" }>{ shown.length } rows</p>
      <div class="rows" style="height:400px;overflow:auto">
        <ul>
          <list items={ shown } as="r" key="id" virtual rowHeight={ 32 }>
            <li>{ r.name }</li>
          </list>
        </ul>
      </div>
    </main>
  }
}`,
  startTransitionEx: `import { startTransition, transitionPending } from '@ozsarman/clarityjs'

// the click is drawn now (the tab is marked at once); the heavy tab follows
function open(name) {
  tab = name
  startTransition(() => { shownTab = name }).then(() => console.log('all drawn'))
}
// transitionPending.get(): true while a transition is still being drawn`,
  fragmentRef: `component Toolbar(tools) {
  ref group

  onMount {
    // one listener for every button, including those added later
    group.addEventListener('keydown', (e) => { if (e.key === 'Escape') group.blur() })
    // seen on the screen: each child goes to the observer
    group.observeUsing(new IntersectionObserver((seen) => console.log(seen.length)))
  }

  render {
    <nav aria-label="Tools">
      <fragment ref={ group }>
        <list items={ tools } as="t"><button>{ t }</button></list>
      </fragment>
      <button on:click={ group.focus() }>Back to the first tool</button>
    </nav>
  }
}`,
  activityTabs: `component Shell() {
  state tab = "inbox"
  render {
    <main>
      <activity visible={ tab === "inbox" }><Inbox /></activity>      <!-- made once, kept -->
      <activity visible={ tab === "search" }><Search /></activity>
      <nav class="tabs">
        <button on:click={ tab = "inbox" }>Inbox</button>
        <button on:click={ tab = "search" }>Search</button>
      </nav>
    </main>
  }
}

// inside a component under <activity>: told when it is hidden and shown again
const stop = onActivity((shown) => { if (shown) scene.play(); else scene.pause() })`,

  viewTransitionEx: `import { viewTransition, ViewTransition } from '@ozsarman/clarityjs'

// any change of state, drawn as one cross-fade by the browser (or at once where it has none)
action open(item) { viewTransition(() => { picked = item }, { types: ["forward"] }) }

// the photo in the list and the photo on the detail page are one element to the browser
<ViewTransition name={ "photo-" + item.id }><img src={ item.src } alt="" /></ViewTransition>

// a page change: the router can do it for every navigation, or for one
navigate("/photos/" + item.id, { viewTransition: true })`,

  mobileCreate: `npm create clarity@latest my-app -- --mobile --router
cd my-app && npm install
npm run dev              # the app in a browser, on the browser's own APIs

npx cap add ios          # once: the Xcode project
npx cap add android      # once: the Android Studio project
npm run native           # build:mobile, then copy mobile-dist/ into both
npm run ios              # open it in Xcode and press Run`,

  mobileDevice: `// package.json: one name for the device, two files behind it
"imports": {
  "#device": { "mobile": "./src/native.js", "default": "./src/web.js" }
}

npm run build            # dist/: the web page; nothing of Capacitor is in it
npm run build:mobile     # mobile-dist/: what goes into the app`,

  mobileNative: `// src/native.js: the one file that knows the platform
import { createMobile } from '@clarity-js/mobile'
import { capacitor } from '@clarity-js/mobile/capacitor'
import { App } from '@capacitor/app'
import { Geolocation } from '@capacitor/geolocation'
import { Share } from '@capacitor/share'

export const mobile = createMobile({
  provider: capacitor({ App, Geolocation, Share }),       // the plugins this app installed
  links: { hosts: ['example.com'], paths: ['/list', '/product'] },
  back: 'minimize',
})`,

  mobileWeb: `// src/web.js: the same app in a browser tab
import { createMobile } from '@clarity-js/mobile'
import { browser } from '@clarity-js/mobile/browser'

export const mobile = createMobile({ provider: browser() })`,

  mobileUse: `import { mobile } from '#device'

component Nearby() {
  state place = null
  state why = ''

  // asked for when a person presses the button, never when the app opens
  action async locate() {
    const r = await mobile.location.current({ accuracy: 'approximate', timeoutMs: 14000 })
    if (r.ok) place = r.value          // { latitude, longitude, accuracyM, timestamp }
    else why = r.code                  // 'permission-denied', 'services-disabled', 'timeout' …
  }

  render {
    <section>
      <button on:click={ locate() }>Shops near me</button>
      <when cond={ why }><p>No position ({ why }). Pick a district instead.</p></when>
    </section>
  }
}`,

  mobileEvents: `// each gives back the function that stops it: call it when the component goes
const stops = [
  mobile.app.onResume(() => refreshPrices()),
  mobile.app.onBack(() => { if (!cart.open) return false; cart.open = false; return true }, { order: 'dialog' }),
  mobile.app.onOpenURL((link) => { navigate(link.path) }),      // only links that passed the rules
]`,

  mobileTest: `import { createMobile } from '@clarity-js/mobile'
import { testProvider } from '@clarity-js/mobile/test'

const provider = testProvider({ location: { permission: 'denied' } })
const mobile = createMobile({ provider })

const r = await mobile.location.current()       // { ok: false, code: 'permission-denied' }
provider.control.emit('resume')                 // and the app came back to the front`,

  mobileCommands: `npx clarity mobile doctor --platform android          # is this machine and project ready? changes nothing
npx clarity mobile sync --platform android            # build the web app, put it into android/
npx clarity mobile build android --format apk --mode debug
npx clarity mobile build ios --target simulator
npx clarity mobile verify android/app/build/outputs/apk/debug/app-debug.apk`,

  mobileFault: `FAIL WEB_FILE_MISSING: ocr/model.bin.gz was built but is not in the package; ocr/model.bin is (unpacked, and its
     .gz ending dropped); ocr/worker.js asks for it by name`,

  mobileAdd: `npm install @clarity-js/mobile
npm i @capacitor/core @capacitor/app @capacitor/ios @capacitor/android
npm i -D @capacitor/cli

# capacitor.config.json
{ "appId": "com.example.myapp", "appName": "My App", "webDir": "dist" }

npx cap add ios && npx cap add android
npm run build && npx cap sync`,

  mobileSafe: `<!-- index.html: let the page run under the status bar and round the notch -->
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">

/* the inset on a head that stays, once: on <body> it would scroll away, and a list would run behind the clock */
.top { position: sticky; top: 0; padding-top: env(safe-area-inset-top); background: #fff }
main { padding: 0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left) }
input, select, textarea { font-size: 16px }   /* iOS zooms the page in at a smaller field */`,

  mobilePause: `import { clock } from '@ozsarman/clarityjs/game-loop'

// the app was put away: hold the clock until it is back
mobile.app.onPause(() => clock.pause())
mobile.app.onResume(() => clock.resume())`,

  mobileLive: `npm run dev -- --host                         # Vite on your network
npx cap run android --url http://YOUR-IP:5173      # your computer's address on the network`,

  physicsJoints: `import { createPhysics } from '@ozsarman/clarityjs/physics'
import { hinge, ballJoint, fixedJoint } from '@ozsarman/clarityjs/joints'

const world = createPhysics()
const frame = world.body({ shape: 'box', size: [0.1, 2, 0.1], position: [0, 1, 0] })
const door = world.body({ shape: 'box', size: [1, 2, 0.05], position: [0.55, 1, 0], mass: 15 })

// turns about the post, a quarter turn either way; a motor that closes it gently
const swing = hinge(world, door, frame, { at: [0.05, 1, 0], axis: [0, 1, 0], limits: [-90, 90] })
swing.motor = { speed: -0.5, most: 10 }

// a rope of ball joints, and two bricks glued until something hits them hard
ballJoint(world, link2, link1, { at: [0, 2.6, 0] })
fixedJoint(world, brickA, brickB, { breakAt: 4000 })`,

  physicsCar: `import { vehicle } from '@ozsarman/clarityjs/joints'

const chassis = world.body({ shape: 'box', size: [1.8, 0.5, 4], position: [0, 1, 0], mass: 1200 })
const car = vehicle(world, chassis, {
  engine: 6000,
  wheels: [
    { at: [-0.8, -0.3, -1.3], steer: true, drive: false },
    { at: [ 0.8, -0.3, -1.3], steer: true, drive: false },
    { at: [-0.8, -0.3,  1.3] }, { at: [0.8, -0.3, 1.3] },
  ],
})

frame((dt) => {
  car.drive(-input.axis('y').get(), input.axis('x').get(), input.key('Space').get() ? 1 : 0)   // throttle, steer, brake
  world.step(dt)
})

<Body of={ chassis } color="#e8c547" />
<list items={ car.wheels }>
  <Body of={ item }><Mesh geometry="cylinder" args={ [0.35, 0.25] } rotation={ [0, 0, Math.PI / 2] } /></Body>
</list>`,

  physicsCloth: `import { cloth } from '@ozsarman/clarityjs/joints'
import { Cloth } from '@clarity-js/gl'

const flag = cloth(world, { width: 2, height: 1.2, columns: 24, rows: 15, position: [1, 4, 0], pins: 'left', wind: [6, 0, 2] })
flag.wind = [9, 0, -1]                         // change it as you like

<Cloth of={ flag } color="#c8102e" roughness={ 0.9 } castShadow />`,

  reversedDepth: `<!-- a far plane ten thousand kilometres away, and nothing fights -->
<Scene depth="reversed" camera={ { fov: 50, near: 0.05, far: Infinity } }>
  …
</Scene>

// by hand: a target whose depth is reversed, drawn with the camera's reversed projection
const rt = renderer.target(w, h, { depth: 'texture', reversed: true })   // rt.reversed: whether it got it`,

  bakeLight: `import { bakeLighting, loadBake } from '@clarity-js/gl'

<Scene onCreated={ async (api) => {
  const baked = await bakeLighting(api.scene, { lights: api.lights, texels: 12, samples: 64, bounces: 2 })
  baked.apply()                                // every lit mesh now draws with its lightmap
  api.invalidate('baked')
  save(baked.save())                           // bytes: keep them with the page…
} }>
  <Mesh geometry="ground" args={ [20, 20] } />
  <Mesh geometry="box" args={ [2, 2, 2] } position={ [0, 1, 0] } />
  <Mesh ref={ ball } geometry="sphere" bake={ false } />   <!-- moves: left out -->
  <DirectionalLight position={ [-4, 10, 3] } intensity={ 2 } />
  <HemisphereLight color="#ffffff" groundColor="#202020" intensity={ 0.6 } />
</Scene>

// …and next time, no baking: the same light from the bytes
loadBake(bytes, api.scene, api.lights)`,

  xrPanel: `<Scene xr={ immersive }>
  <Panel width={ 1.6 } pixels={ 400 } position={ [0, 1.5, -1.5] }>
    <div class="menu">
      <button on:click={ start() }>Start</button>
      <label><input type="checkbox" bind:checked={ music } /> Music</label>
    </div>
  </Panel>
  <XRController hand="right" ray />
</Scene>

/* the element a controller points at, in the headset */
.menu [data-hover] { background: #ffd23f; }
.menu [data-press] { transform: scale(0.98); }`,

  uiAccordion: `<Accordion bind:value={ open } items={ [
  { value: "shipping", label: "When does it ship?" },
  { value: "returns",  label: "Can I send it back?" } ] }>
  <p slot="shipping">Within two working days.</p>
  <p slot="returns">Yes, for thirty days.</p>
</Accordion>

<!-- more than one open at a time: value is an array -->
<Accordion multiple bind:value={ openParts } items={ parts }>…</Accordion>`,

  uiChoices: `<RadioGroup label="Size" bind:value={ size } options={ [
  { value: "s", label: "Small" },
  { value: "m", label: "Medium", hint: "Most teams pick this" },
  { value: "l", label: "Large", disabled: true } ] } />

<Slider label="Volume" bind:value={ volume } min={ 0 } max={ 100 } step={ 5 }
        format={ (v) => v + "%" } />

<Progress label="Uploading the report" value={ done } />
<Progress label="Looking for updates" />   <!-- no value: busy, not how far -->`,

  uiOverlays: `<Popover label="Filters" title="Filter the list">
  <Checkbox bind:checked={ onlyOpen }>Only open issues</Checkbox>
</Popover>

<Button on:click={ cart = true }>Cart</Button>
<Drawer bind:open={ cart } title="Your cart">   <!-- side="left" | "bottom" -->
  <p>Two items, 48.00 in all.</p>
  <div slot="footer">
    <Button variant="outline" on:click={ cart = false }>Keep shopping</Button>
    <Button variant="accent">Check out</Button>
  </div>
</Drawer>`,

  uiNav: `<Breadcrumbs items={ [
  { label: "Home", href: "/" },
  { label: "Settings", href: "/settings" },
  { label: "Plan" } ] } />            <!-- the last one is this page -->

<Pagination bind:page={ page } pages={ 12 } />`,

  uiTheme: `:root {
  --cui-sun: #7c5cff;        /* the chosen thing: a tab, a ticked box, a switch that is on */
  --cui-on-sun: #ffffff;
  --cui-solid: #1d1b3a;      /* the primary button, toasts, tooltips */
  --cui-radius: 8px;
  --cui-font: "Inter", system-ui, sans-serif;
}`,

  uiDark: `<body data-theme="dark"> … </body>        <!-- or on any element, for what is inside it -->`,

  restParams: `// Everything written on <Chip> that is not "tone" lands on the <button>:
// id, disabled, aria-label, on:click, class, ref.
component Chip(tone, ...rest) {
  render {
    <button type="button" class={ ["chip", "chip-" + (tone ?? "plain")] } {...rest}>
      <slot />
    </button>
  }
}

<Chip tone="warm" class="wide" aria-pressed={ on } on:click={ on = !on }>Follow</Chip>`,

  restField: `import { useId } from '@ozsarman/clarityjs'

component Field(label, value, ...rest) {
  const id = useId()                       // the same id on the server and in the browser

  action typed(e) { value = e.target.value }      // writes the parent's state when it used bind:value

  // rest.disabled reads what the parent handed over (and follows it)
  render {
    <p class={ { field: true, off: rest.disabled } }>
      <label for={ id }>{ label }</label>
      <input id={ id } value={ value } on:input={ typed } {...rest} />
    </p>
  }
}

<Field label="Name" bind:value={ name } placeholder="Ada" disabled={ saving } />`,

  slotByName: `component Card(title) {
  render {
    <section class="card">
      <h3>{ title }</h3>
      <slot />
      {/* the frame is drawn only when the slot was filled */}
      <when test={ children?.footer }>
        <footer><slot name="footer" /></footer>
      </when>
    </section>
  }
}

// and a slot whose name is worked out: one panel per tab
<list items={ tabs } key="value">
  <div role="tabpanel" hidden={ item.value !== current }><slot name={ item.value } /></div>
</list>`,

  editorHelix: `# ~/.config/helix/languages.toml
[language-server.clarity]
command = "clarity-language-server"
args = ["--stdio"]

[[language]]
name = "clarity"
scope = "source.clarity"
file-types = ["clarity"]
roots = ["package.json"]
comment-token = "//"
language-servers = ["clarity"]`,

  tsComponent: `import type { Row } from './types'

export type Tone = 'warm' | 'cold'

component Rows(
  title: string,
  rows: Row[] = [],
  tone: Tone = 'warm',
  onPick?: (row: Row) => void
) {
  state picked: Row | null = null
  state query = ''                 // no type needed: it is a string
  computed shown: Row[] = rows.filter((r) => r.name.includes(query))
  ref field: HTMLInputElement

  action pick(row: Row): void {
    picked = row
    onPick?.(row)
  }
  onMount { field?.focus() }

  render {
    <section class={ tone }>
      <h2>{ title }</h2>
      <input ref={ field } on:input={ (e) => query = e.currentTarget.value } />
      <when test={ picked }>
        <p>{ picked.name }</p>
      </when>
      <list items={ shown } as="row" key={ row.id }>
        <button on:click={ pick(row) }>{ row.name }</button>
      </list>
    </section>
  }
}`,

  tsSetup: `npm create clarity@latest my-app -- --ts      # a new project

npm i -D typescript@6                          # or an existing one:
# and a tsconfig.json beside package.json

# beside TypeScript 7 (the native compiler, which has no JavaScript API yet):
npm i -D typescript@npm:@typescript/typescript6 @typescript/native@npm:typescript`,

  tsConfig: `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "types": ["vite/client"],
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src", "pages"]
}`,

  tsCheckCli: `npx clarity check                  # the whole project: compile, lint, types
npx clarity check src/Rows.clarity # one file
npx clarity check --no-types       # leave the types out`,

  tsCheckOutput: `src/Rows.clarity:6:9 - error TS2322: Type 'number' is not assignable to type 'Row | null'.
src/Rows.clarity:21:22 - error TS18047: 'picked' is possibly 'null'.
src/App.clarity:12:15 - error TS2322: Type '"hot"' is not assignable to type 'Tone | undefined'.
src/App.clarity:13:21 - error TS2353: Object literal may only specify known properties,
  and 'colour' does not exist in type 'RowsProps'.
src/main.ts:5:7 - error TS2322: Type 'number' is not assignable to type 'string'.

✗ 5 errors`,

  tsUse: `import type { Row } from './types'
import Rows from './Rows.clarity'

component App() {
  state rows: Row[] = []
  render {
    <main>
      <Rows title="People" rows={ rows } tone="cold" on:pick={ console.log(e.name) } />

      <!-- 'title' is missing -->
      <Rows rows={ rows } />
      <!-- "hot" is not a Tone -->
      <Rows title="x" tone="hot" />
      <!-- Rows takes no 'colour' -->
      <Rows title="x" colour="red" />
    </main>
  }
}`,

  tsGeneric: `interface Column<T> { key: keyof T; label: string }

component Table<T extends { id: number }>(rows: T[], columns: Column<T>[], ...rest) {
  render {
    <table {...rest}>
      <list items={ columns } as="col"><th>{ col.label }</th></list>
      <list items={ rows } as="row" key="id"><tr><slot name="cell" :row={ row } /></tr></list>
    </table>
  }
}`,

  tsDefaults: `// Defaults and optional parameters work in JavaScript projects too.
component Badge(label, tone = 'plain', count?) {
  render { <b class={ tone }>{ label } { count }</b> }
}`,

  tsFromCode: `import { checkTypes, formatTypeProblems } from '@ozsarman/clarityjs/typecheck'

const { problems } = checkTypes({ cwd: process.cwd() })
// [{ file, line, col, endLine, endCol, message, code: 'TS2322', severity: 'error' }, …]
console.log(formatTypeProblems(problems))`,

  // ── /docs/porting: the From samples are real files, and each To is what `@clarity-js/port` writes from it (scripts/check-skills.mjs holds them to that) ──
  agentRun: `npm install -D @clarity-js/agent
npx clarity keys set anthropic          # or deepseek, kimi, minimax, qwen, glm, gemini, openai … or none: --model ollama:qwen3
npx clarity dream "A booking app for hairdressers: clients pick a time, the salon sees its day, a reminder goes out"
npx clarity agent "Build the first version from dream.md"`,
  agentDream: `$ npx clarity dream "A short platformer about a paper boat crossing a rainy city"
· Reading the idea…

Which platform first?
  1. Browser   2. Steam Deck   3. Phone
a number, your own words, or Enter for "you decide": 1

1. Puddle Run — every puddle is a shortcut, every drain a trap
2. Gutter Gale — the wind decides which way you sail
3. Paper Harbour — fold the boat into new shapes to pass
which one (1–3): 1
· The design… · The style guide… · The assets… · Writing the files…

Puddle Run (game) — dream.md, style.json, assets.yaml
14 assets listed. Next: clarity agent "Build the first version from dream.md"`,
  agentGen: `npx clarity gen --list                                           # which connectors have keys
npx clarity gen model3d "a folded paper boat, low poly" --via tripo
npx clarity gen sfx "rain on a tin roof, loopable" --seconds 8
npx clarity gen image "the boat in a gutter at dusk" --aspect 16:9 --via comfyui
npx clarity gen vector "a paper boat app icon, two colours" --via recraft    # an SVG
npx clarity gen sprite "the boat, side view, 4 colours" --via pixellab
npx clarity keys limits --daily 5 --monthly 50                     # spending stops at these`,
  agentShip: `npm run build
npx clarity ship netlify --dry                  # only show the command
npx clarity ship netlify                        # asks first; the key goes into netlify-cli's environment
npx clarity ship cloudflare --project my-site
npx clarity ship itch --game me/puddle-run --channel html5
npx clarity ship rsync --host me@my-server --path /var/www/site   # your own server, over ssh`,
  agentCode: `import { createAgent } from '@clarity-js/agent'

const agent = await createAgent({
  root: '.',
  model: 'deepseek:deepseek-chat',
  mode: 'edits',                                     // edit files without asking; commands and money are asked
  ask: async (q) => q.risk !== 'spend',              // your own rule for what is allowed
})
const r = await agent.run('Add a page that lists the bookings, newest first')
console.log(r.text)`,
  portRun: `npx @clarity-js/port src/                  # .jsx, .tsx and three.js scene scripts under src/
npx @clarity-js/port src/Cart.jsx          # one file
npx @clarity-js/port src/ --out clarity/   # write into another folder
npx @clarity-js/port src/ --dry            # write nothing: only the report
npx @clarity-js/port src/ --verbose        # also say which rules were applied`,

  portReport: `✓ src/Cart.jsx → src/Cart.clarity: compiles, nothing left to do
✓ src/Showcase.jsx → src/Showcase.clarity: compiles, nothing left to do
✓ src/Stepper.jsx → src/Stepper.clarity: compiles, nothing left to do
~ src/field.js → src/Field.clarity: compiles; 5 things left for you
    line 30: \`for (let i = 0; i < 40; i++) {…\`: objects made in a loop: here that is a
             <list> over data (an array of places), with one <Mesh> per row. The
             statement is kept in the component as a comment
    line 44: \`const raycaster = new Raycaster();\`: picking with a Raycaster: here a
             <Mesh> hears \`on:click\` and the pointer events (the <Scene> already has
             \`events={ pointerEvents }\`). The statement is kept in the component as a
             comment
    line 45: \`const pointer = new Vector2();\`: it uses three.js's \`Vector2\`, for which
             there is no rule (the math and the helpers of @clarity-js/gl are in the
             clarity-gl skill). The statement is kept in the component as a comment
    line 46: \`window.addEventListener('pointermove', (e) => {…\`: it uses \`pointer\`,
             which is not in the ported scene (made by a statement that is kept as a
             comment, or not an object a rule could place). The statement is kept in the
             component as a comment
    line 54: \`hub.material.emissiveIntensity = Math.sin(time * 0.002);\`: it uses
             \`hub.material\`: a node here is told its position, rotation, scale and
             whether it is seen. A colour or a material's setting is a prop of the
             <Mesh>, bound to a state. The statement is kept as a comment
    lint src/Field.clarity:43:5 missing-cleanup: A listener on window is started here
                                and nothing in Field stops it (removeEventListener), so
                                it lives on after the component is gone. Stop it in
                                onCleanup { }, or return a function from onMount.
✓ src/spin-top.js → src/SpinTop.clarity: compiles, nothing left to do

5 files: 4 ported, 1 with things left for you.
A port is by rule: read each file once, and use the page.
The lines above say where a rule did not reach.`,

  portReactFrom: `import { useEffect, useMemo, useState } from 'react';

export default function Cart({ items, currency = 'EUR', onCheckout }) {
  const [coupon, setCoupon] = useState('');
  const [open, setOpen] = useState(true);
  const total = useMemo(() => items.reduce((sum, item) => sum + item.price * item.count, 0), [items]);

  useEffect(() => {
    document.title = \`Cart (\${items.length})\`;
  }, [items]);

  if (!items.length) return <p className="empty">Your cart is empty.</p>;

  return (
    <section className="cart">
      <button onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'} items</button>
      {open && (
        <ul>
          {items.map((item) => (
            <li key={item.id}>{item.name} × {item.count}</li>
          ))}
        </ul>
      )}
      <input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Coupon" />
      <button disabled={total === 0} onClick={() => onCheckout({ total, coupon })}>
        Pay {total.toFixed(2)} {currency}
      </button>
    </section>
  );
}`,

  portReactTo: `component Cart(items, currency = 'EUR', onCheckout) {
  state coupon = ''
  state open = true
  computed total = items.reduce((sum, item) => sum + item.price * item.count, 0)
  effect on (items) {
    document.title = \`Cart (\${items.length})\`;
  }

  render {
    <when test={ !items.length }>
      <p class="empty">Your cart is empty.</p>
      <else>
        <section class="cart">
          <button on:click={ open = !open }>{ open ? 'Hide' : 'Show' } items</button>
          <when test={ open }>
            <ul>
              <list items={ items } as="item" key={ item.id }>
                <li>{ item.name } × { item.count }</li>
              </list>
            </ul>
          </when>
          <input bind:value={ coupon } placeholder="Coupon" />
          <button
            disabled={ total === 0 }
            on:click={ onCheckout({ total, coupon }) }
          >Pay { total.toFixed(2) } { currency }</button>
        </section>
      </else>
    </when>
  }
}`,

  portBeforeFrom: `import { useState } from 'react';

export default function Stepper({ onChange }) {
  const [count, setCount] = useState(0);
  function add() {
    setCount(count + 1);
    onChange(count);
  }
  return <button onClick={add}>{count}</button>;
}`,

  portBeforeTo: `component Stepper(onChange) {
  state count = 0
  action add() {
    const countBefore = count
    count = count + 1;
    onChange(countBefore);
  }

  render {
    <button on:click={ add }>{ count }</button>
  }
}`,

  portFiberFrom: `import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

function Gem({ color = 'hotpink' }) {
  const ref = useRef();
  const [big, setBig] = useState(false);
  useFrame((state, delta) => { ref.current.rotation.y += delta; });
  return (
    <mesh ref={ref} scale={big ? 1.4 : 1} onClick={() => setBig(!big)} castShadow>
      <octahedronGeometry args={[1]} />
      <meshStandardMaterial color={color} roughness={0.2} />
    </mesh>
  );
}

export default function Showcase() {
  return (
    <Canvas shadows camera={{ position: [0, 2, 6], fov: 45 }}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 6, 3]} intensity={1.5} castShadow />
      <Gem />
      <OrbitControls />
    </Canvas>
  );
}`,

  portFiberTo: `import { AmbientLight, DirectionalLight, Mesh, Orbit, Scene, pointerEvents } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'

component Gem(color = '#ff69b4') {
  ref ref
  state big = false
  onMount {
    frame((delta) => { ref.rotation[1] += delta; })
  }

  render {
    <Mesh
      geometry="octahedron"
      args={ [1] }
      color={ color }
      roughness={ 0.2 }
      ref={ ref }
      scale={ big ? 1.4 : 1 }
      on:click={ big = !big }
      castShadow
    />
  }
}

component Showcase() {
  render {
    <Scene shadows camera={ { position: [0, 2, 6], fov: 45 } } events={ pointerEvents } antialias>
      <AmbientLight intensity={ 0.5 } />
      <DirectionalLight position={ [4, 6, 3] } intensity={ 1.5 } castShadow />
      <Gem />
      <Orbit />
    </Scene>
  }
}`,

  portThreeFrom: `import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color('#202830');
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 50);
camera.position.set(0, 2, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight('white', 'slategray', 1.5));

const top = new THREE.Mesh(
  new THREE.ConeGeometry(1, 2, 24),
  new THREE.MeshStandardMaterial({ color: 'gold', roughness: 0.3 }),
);
top.rotation.x = Math.PI;
scene.add(top);

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  top.rotation.y += clock.getDelta() * 3;
  renderer.render(scene, camera);
}
animate();`,

  portThreeTo: `import { HemisphereLight, Mesh, Scene, pointerEvents } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'

component SpinTop() {
  ref top
  onMount {
    frame((delta) => {
      top.rotation[1] += delta * 3;
    })
  }

  render {
    <div style={ { height: '100vh' } }>
      <Scene
        camera={ { fov: 60, near: 0.1, far: 50, position: [0, 2, 5] } }
        background="#202830"
        events={ pointerEvents }
        antialias
      >
        <HemisphereLight color="#ffffff" groundColor="#708090" intensity={ 1.5 } />
        <Mesh
          geometry="cone"
          args={ [1, 2, 24] }
          color="#ffd700"
          roughness={ 0.3 }
          ref={ top }
          rotation-x={ Math.PI }
        />
      </Scene>
    </div>
  }
}`,

  portLeft: `component Field() {
  // TODO(port): field.js line 30: objects made in a loop: here that is a <list> over data (an array
  // of places), with one <Mesh> per row.
  //   for (let i = 0; i < 40; i++) {
  //     const box = new Mesh(new BoxGeometry(0.4, 0.4, 0.4), new MeshStandardMaterial({ color: 'gold' }));
  //     box.position.set(MathUtils.randFloatSpread(20), MathUtils.randFloatSpread(6), MathUtils.randFloatSpread(20));
  //     boxes.push(box);
  //     scene.add(box);
  //   }`,

  // ── /docs/gpu-check: the command lines are held to the command's own options, and the terminal samples are real output (scripts/check-skills.mjs) ──
  gpuCheckRun: `npm run dev                                            # your application, as always
npx clarity gpu-check http://localhost:5173/           # the scene as it starts
npx clarity gpu-check http://localhost:5173/ --frame 120 --out artifacts/scene`,

  gpuCheckPass: `clarity gpu-check  http://localhost:5173/
  scene "main" · frame 120 (steps of the clock; 2 s in) · 1280×720 at 1× · seed 1

  WebGL2  drawn with WebGL2, 1280×720   ANGLE (Apple, ANGLE Metal Renderer: Apple M4 Max, Unspecified Version)
  WebGPU  drawn with WebGPU, 1280×720   apple, metal-3

✓ The two pictures match: 0 of 921600 pixels differ by more than 8 (0.00 %, allowed 0.20 %); the largest difference is 1.
  artifacts/scene: report.json, webgl2.png, webgpu.png, diff.png`,

  gpuCheckTape: `import { recordPage } from '@ozsarman/clarityjs/replay'

clock.pause()                                  // from a known start: time has not moved yet
const rec = recordPage({ input, seed: 7 })
clock.resume()
// … play to the moment you want to look at …
const tape = rec.stop()
console.log(JSON.stringify(tape))              // save what it prints as tests/replays/pour.json`,

  gpuCheckReplay: `npx clarity gpu-check http://localhost:5173/ --replay tests/replays/pour.json --frame 120 --out artifacts/pour
npx clarity gpu-check http://localhost:5173/ --replay tests/replays/pour.json      # the whole tape`,

  gpuCheckHook: `import { gpuCheckHook } from '@ozsarman/clarityjs/gpu-check-hook'
import { game, input, assets } from './game.js'
import { createTea } from './rules.js'

gpuCheckHook({
  scene: 'main',                                          // which <Scene name="…">
  setup: ({ seed }) => game.reset(seed),                  // where every run starts
  ready: () => assets.loaded,                             // a promise: the models and textures are in
  input,                                                  // a page tape is played into it
  on: { start: () => game.start() },                      // your own notes on a page tape
  sim: { make: createTea, show: (sim) => game.use(sim) }, // a simulation tape: build it, and put it on the screen
})`,

  gpuCheckScene: `<Scene name="main" camera={ view }> … </Scene>
<Scene name="minimap" camera={ above }> … </Scene>

npx clarity gpu-check http://localhost:5173/ --scene main`,

  gpuCheckBroken: `clarity gpu-check  http://localhost:5173/
  scene "main" · 1280×720 at 1× · seed 1

  WebGL2  1 shader refused   ANGLE (Apple, ANGLE Metal Renderer: Apple M4 Max, Unspecified Version)
  WebGPU  1 shader refused   apple, metal-3

✗ The GPU refused a shader of the page (WebGL2 and WebGPU).

  WebGL2 · the fragment shader · the material of mesh "wall" · scene "main"
  src/wall.frag:10
    'stripe' : undeclared identifier
       8 |   float stripes = step(0.5, fract(vUv.x * 14.0));
       9 |   float rings = step(0.5, fract(length(vUv - 0.5) * 9.0 - uTime * 0.25));
    > 10 |   vec3 paper = mix(vec3(0.82, 0.78, 0.66), uInk, stripe * 0.85);
      11 |   color = vec4(mix(paper, vec3(0.05, 0.07, 0.12), rings * 0.55), 1.0);

  WebGPU · the fragment shader (GLSL → WGSL) · the material of mesh "wall" · scene "main"
  src/wall.frag:10
    'stripe' is not declared
       8 |   float stripes = step(0.5, fract(vUv.x * 14.0));
       9 |   float rings = step(0.5, fract(length(vUv - 0.5) * 9.0 - uTime * 0.25));
    > 10 |   vec3 paper = mix(vec3(0.82, 0.78, 0.66), uInk, stripe * 0.85);
      11 |   color = vec4(mix(paper, vec3(0.05, 0.07, 0.12), rings * 0.55), 1.0);`,

  gpuCheckReport: `{
  "clarity": "1.7.0",
  "url": "http://localhost:5173/",
  "result": "pass",
  "exit": 0,
  "message": "the two pictures match: 0 of 921600 pixels differ by more than 8 (0.00 %, allowed 0.20 %); the largest difference is 1",
  "scene": { "name": "main", "label": "\\"main\\"", "of": 1 },
  "frame": { "index": 120, "source": "steps of the clock", "seconds": 2, "dt": 0.016666666666666666 },
  "viewport": { "width": 1280, "height": 720, "dpr": 1 },
  "seed": 1, "warmup": 3, "threshold": 8, "tolerance": 0.002,
  "backends": [
    { "requested": "webgl2", "actual": "webgl2", "status": "pass", "size": { "width": 1280, "height": 720 }, "picture": "webgl2.png", "diagnostics": [] },
    { "requested": "webgpu", "actual": "webgpu", "status": "pass", "size": { "width": 1280, "height": 720 }, "picture": "webgpu.png", "diagnostics": [] }
  ],
  "compare": { "pass": true, "pixels": 921600, "different": 0, "ratio": 0, "max": 1, "sizes": ["1280×720", "1280×720"] },
  "files": { "dir": "artifacts/scene", "report": "report.json", "webgl2": "webgl2.png", "webgpu": "webgpu.png", "diff": "diff.png" }
}`,

  gpuCheckCi: `# .github/workflows/gpu-check.yml
name: GPU check
on: [push, pull_request]
jobs:
  gpu-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci
      - run: npx playwright install --with-deps chromium   # any Chrome will do; this one draws WebGPU on the CPU
      - run: |
          npm run dev &
          until curl -s http://localhost:5173/ > /dev/null; do sleep 1; done
          npx clarity gpu-check http://localhost:5173/ --software --frame 120 --out artifacts/scene
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: gpu-check, path: artifacts/ }`,

  eventsSocket: `import http from 'node:http'
import { createHandler } from '@clarity-js/ssr'
import { toNodeHandler } from '@clarity-js/ssr/node'
import { attachEventSocket } from '@ozsarman/clarityjs/events-socket'
import { eventLine } from '@ozsarman/clarityjs/events-server'

const server = http.createServer(toNodeHandler(createHandler({ routes, events: true })))
attachEventSocket(server, eventLine())     // pages that can, talk to the line on a WebSocket
server.listen(3000)

// in the page nothing changes; to choose: connectEvents({ transport: 'auto' | 'post+sse' | 'websocket' })`,

  eventsRules: `import { eventLine } from '@ozsarman/clarityjs/events-server'

const line = eventLine()
line.rules.set([
  { id: 'admins-pass', when: { role: 'admin' }, then: 'allow' },                    // first: an exception
  { id: 'many-adds', when: { event: 'cart/add', count: { over: 20, per: '1m', by: 'user' } }, then: 'slow', for: '5m' },
  { id: 'broken-burst', when: { code: 'bad_data', count: { over: 10, per: '1m', by: 'ip' } }, then: 'block', for: '15m' },
  { id: 'big-order', when: { event: 'cart/add', field: { quantity: { over: 10 } } }, then: 'flag' },
  { id: 'wipes', when: { event: 'admin/*' }, then: 'notify', note: 'someone wipes' },
], { mode: 'watch' })                    // a week of watching the log, then: line.rules.setMode('enforce')

line.rules.onNotice((n) => alertTheTeam(n))   // { rule, note, event, code, user, ip, count, trace }
line.log.verify()                             // { ok: true, lines: 1000 } — or where the chain breaks`,

  eventsSinks: `import { createEventLine } from '@ozsarman/clarityjs/events-server'
import { syslogSink, firewallSink, firewallReceiver } from '@ozsarman/clarityjs/events-sinks'

export const line = createEventLine({
  devtools: process.env.NODE_ENV !== 'production',          // the Events tab, on this machine
  sinks: [
    syslogSink({ host: 'logs.internal', port: 6514, protocol: 'tls' }),
    firewallSink({ url: 'https://fw.internal/clarity', key: process.env.FW_KEY }),
  ],
})

// on the firewall's machine: a signed notice per blocked address, checked before you see it
export default firewallReceiver({
  key: process.env.FW_KEY,
  onBlock: ({ ip, until, rule }) => addToBlocklist(ip, until),
  onLift: ({ ip }) => removeFromBlocklist(ip),
})`,

  actionGate: `import { defineServerAction } from '@ozsarman/clarityjs/server-actions'
import { text, int } from '@ozsarman/clarityjs/events'

export const refund = defineServerAction('order/refund', async ({ orderId, cents }, ctx) => {
  const order = await db.orders.get(orderId)
  if (!order) return ctx.reject('no_such_order')
  await payments.refund(order, cents)
  return { refunded: cents }
}, {
  input: { orderId: text({ pattern: /^o_[a-z0-9]{8}$/ }), cents: int({ min: 1, max: 50_000 }) },
  needs: 'support',                  // a role from the line's session
  rate: { max: 10, per: '1h' },
  log: ['orderId'],                  // the one field the log may keep
})`,

  agentTools: `import { agentTools } from '@ozsarman/clarityjs/agent-content-server'
import { text, int } from '@ozsarman/clarityjs/events'
import { line } from './line.js'

export const tools = agentTools([
  { name: 'refund', about: 'Refund an order that arrived broken',
    input: { orderId: text({ pattern: /^o_[a-z0-9]{8}$/ }), cents: int({ min: 1 }) },
    rate: { max: 5, per: '1h' },
    run: async ({ orderId, cents }, ctx) => (await shop.refund(orderId, cents)) ?? ctx.reject('no_such_order') },
], { line })

line.rules.set([{ id: 'big-refunds-to-a-person', when: { kind: 'agent', event: 'refund', field: { cents: { over: 10_000 } } }, then: 'reject', code: 'ask_a_human' }])

tools.list()                                                          // name, description, inputSchema: for MCP or an API
await tools.call('refund', { orderId: 'o_12345678', cents: 900 }, { agent: 'support-agent' })`,

  slotDefine: `import { defineSlot } from '@ozsarman/clarityjs/agent-content'
import { text, number, optional, oneOf } from '@ozsarman/clarityjs/events'

export const offers = defineSlot('home/offers', {
  about: 'Offers on the home page, chosen for this visitor',
  blocks: {
    headline: { text: text({ max: 80 }) },
    offer: { title: text({ max: 60 }), price: number({ min: 0 }), badge: optional(oneOf('new', 'sale')) },
  },
  max: 6,
})`,

  slotPage: `import { useSlot } from '@ozsarman/clarityjs/agent-content'
import { offers } from './slots.js'

component Offers() {
  const shown = useSlot(offers)

  render {
    <section>
      <list items={ shown.blocks() } as="item">
        <article>
          <when cond={ item.type === "headline" }><h2>{ item.text }</h2></when>
          <when cond={ item.type === "offer" }><p>{ item.title }: { item.price }</p></when>
        </article>
      </list>
      <when cond={ shown.by() }><small>Chosen by { shown.by() }</small></when>
    </section>
  }
}`,

  slotServer: `import { fillSlot, slotTools } from '@ozsarman/clarityjs/agent-content-server'
import { offers } from '../slots.js'

export const tools = slotTools([offers])        // one tool for the agent: its name, its about, a JSON Schema

// or fill it from your own code: checked, kept, and sent to every page that shows it
await fillSlot(offers, [{ type: 'headline', text: 'Fresh this morning' }], { to: 'all', by: 'night-shift' })`,

  glTaa: `import { createLens, taa } from '@clarity-js/gl'

const lens = createLens({ passes: [taa()] })      // <Scene effects={ lens }>; first among the passes`,

  gpuCheckScript: `import { gpuCheck, formatGpuCheck } from '@ozsarman/clarityjs/gpu-check'

for (const [name, frame] of [['pour', 120], ['boil', 480]]) {
  const report = await gpuCheck({ url: 'http://localhost:5173/', replay: \`tests/replays/\${name}.json\`, frame, out: \`artifacts/\${name}\` })
  console.log(formatGpuCheck(report))
  if (report.exit) process.exitCode = report.exit        // 0 pass · 1 different · 2 shader-error · …
}`,

  portFromCode: `import ts from 'typescript'
import { portReact, portThree, portFiles, formatReport } from '@clarity-js/port'

// one file's text
const { clarity, shared, components, notes } = portReact(source, { typescript: ts, filename: 'Cart.jsx' })
const scene = portThree(script, { typescript: ts, filename: 'spin-top.js' })
// notes: [{ line, level: 'done' | 'todo', text }]   todo: what is left for a person

// files and folders on disk, compiled and linted as the command does
import { compile } from '@ozsarman/clarityjs'
import { lintCode } from '@ozsarman/clarityjs/linter'
const results = portFiles(['src'], { typescript: ts, compile, lint: lintCode, write: false })
console.log(formatReport(results))`,

  // ── /docs/physics ──
  physicsWorld: `import { createPhysics } from '@ozsarman/clarityjs/physics'

const world = createPhysics()                                    // gravity [0, -9.81, 0], steps of 1/60 s
world.body({ shape: 'plane' })                                   // no mass: it never moves
const crate = world.body({ shape: 'box', size: [1, 1, 1], position: [0, 4, 0], rotation: [0.3, 0.5, 0], mass: 2 })
const ball = world.body({ shape: 'sphere', radius: 0.4, position: [0.2, 7, 0], mass: 1, restitution: 0.6 })

world.step(1 / 60)               // or frame((dt) => world.step(dt)): whole steps; what is left waits for the next call
crate.position                   // [x, y, z], where the last step left it
crate.quaternion                 // [x, y, z, w]
crate.sleeping                   // at rest for half a second, with what it touches: it costs nothing now`,

  physicsPage: `import { Scene, Body, Mesh, DirectionalLight, HemisphereLight } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'
import { createPhysics } from '@ozsarman/clarityjs/physics'

component Crates() {
  const world = createPhysics()
  const floor = world.body({ shape: 'plane' })
  state crates = Array.from({ length: 6 }, (_, i) =>
    world.body({ shape: 'box', size: [1, 1, 1], position: [0, 0.5 + i * 1.02, 0], mass: 1 }))
  state balls = []

  function throwOne() {
    balls = balls.concat([world.body({ shape: 'sphere', radius: 0.3, position: [6, 2, 0], velocity: [-12, 2, 0], mass: 2 })])
  }
  const stop = frame((dt) => world.step(dt))

  render {
    <div>
      <button on:click={ throwOne() }>Throw</button>
      <Scene shadows camera={ { position: [8, 5, 9], lookAt: [0, 2, 0] } }>
        <HemisphereLight intensity={ 0.7 } />
        <DirectionalLight position={ [5, 9, 4] } castShadow />
        <Mesh geometry="ground" args={ [30, 30] } color="#cfc6b8" receiveShadow />
        <list items={ crates } key="id">
          <Body of={ item } color="#c9925a" castShadow />
        </list>
        <list items={ balls } key="id">
          <Body of={ item } color="#3f7cc4" castShadow />
        </list>
      </Scene>
    </div>
  }
}`,

  physicsBody: `world.body({
  shape: 'box', size: [1, 0.5, 2],          // 'sphere' radius · 'box' size · 'capsule' radius, height
                                            // 'plane' normal, offset · 'mesh' positions, indices
  position: [0, 2, 0], rotation: [0, 0.4, 0],   // or quaternion: [x, y, z, w]
  velocity: [0, 0, 0], angularVelocity: [0, 0, 0],
  mass: 1,                  // none or 0: it never moves
  kinematic: false,         // true: moves only by the speed you give it, and pushes what is in its way
  restitution: 0.2,         // how much it bounces, 0 … 1
  friction: 0.5,
  damping: 0.05, angularDamping: 0.15,      // of its speed and its turning, a second
  rolling: 0.02,            // a ball or capsule rolling on something slows by rolling · g
  group: 1, mask: -1,       // it meets another body only when each is in the other's mask
  name: 'crate', data: {},  // yours
})

crate.impulse([0, 4, 0], crate.position)  // a push, now (kg·m/s), at a point of it
crate.push([0, 50, 0])                    // a force through the next step (N)
crate.place([0, 3, 0], [0, 0, 0, 1])      // put it somewhere, and stop it (keep: true to keep its speed)
world.remove(crate)                       // what rested on it wakes and falls`,

  physicsGround: `// ground and walls of triangles: any positions and indices (from a model, a height map …)
const ground = world.body({ shape: 'mesh', positions: terrain.positions, indices: terrain.indices })

// an endless floor, and a wall facing +x at x = -10
world.body({ shape: 'plane' })
world.body({ shape: 'plane', normal: [1, 0, 0], offset: -10 })`,

  physicsCharacter: `const hero = world.character({
  radius: 0.3, height: 1.7,     // a capsule; position is its feet
  position: [0, 0, 5],
  step: 0.3,                    // the tallest step it walks up
  slope: 50,                    // degrees: steeper, it slides down
  mass: 70,                     // what it weighs when it pushes a body
})

const input = createInput()                   // @ozsarman/clarityjs/input
frame((dt) => {
  // a direction on the ground ([x, z], up to length 1) and how
  hero.move([input.axis('x').get(), input.axis('y').get()], { speed: 4, jump: input.key('Space').get() })
  world.step(dt)
})
hero.grounded; hero.ground     // standing, and on what`,

  physicsCharacterMarkup: `<Body of={ hero } rotation={ [0, facing, 0] }>
  <Model src="/models/hero.glb" />
</Body>`,

  physicsRays: `const hit = world.raycast(eye, forward, 50)                  // the first body a ray meets, or null
if (hit) hit.body; hit.point; hit.normal; hit.distance
world.raycast(eye, down, 2, (b) => b.group === 2)                     // skip: a list of bodies, or a test

const stop = world.onContact(({ a, b, at, normal, speed }) => {
  if (speed > 2) knock(Math.min(1, speed / 8))                         // two bodies began to touch, this fast
})`,

  physicsSame: `const saved = world.snapshot()                // plain data: JSON.stringify it, keep it
for (let i = 0; i < 120; i++) world.step(1 / 60)
world.restore(saved)                          // back to that moment
for (let i = 0; i < 120; i++) world.step(1 / 60)    // the same steps: the same world, to the last bit`,

  // ── /docs/graphics: the interface in the scene (1.10) ──
  panelKiosk: `import { Scene, Mesh, Panel } from '@clarity-js/gl'

component Kiosk() {
  state to = 'Harbour'
  state bought = 0
  render {
    <Scene camera={ { position: [0, 1.5, 3], lookAt: [0, 1.2, 0] } }>
      <Mesh geometry="box" args={ [1, 2.4, 0.4] } position={ [0, 1.2, -0.25] } color="#2c5d8a" />
      <Panel width={ 0.8 } height={ 0.5 } pixels={ 400 } position={ [0, 1.5, 0] } class="screen" onMode={ (m) => console.log(m) }>
        <label>To <select on:change={ to = e.target.value }><option>Harbour</option><option>Old Town</option></select></label>
        <button on:click={ bought = bought + 1 }>{ "Buy a ticket to " + to }</button>
        <p>{ bought + " bought" }</p>
      </Panel>
    </Scene>
  }
}`,

  decalPoster: `import { Mesh, Decal, Texture } from '@clarity-js/gl'

const poster = new Texture({ width: 512, height: 768, data: posterCanvas, format: 'srgb8' })
let column = null

<Mesh geometry="cylinder" args={ [0.4, 6] } position={ [-4, 3, -1] } ref={ (n) => column = n } />
<Decal of={ column } at={ [-4, 1.8, -0.6] } normal={ [0, 0, 1] } size={ [0.6, 0.9, 0.5] } map={ poster } />

// by hand, where a ray hit a wall: a mark that bends round what it lands on
const mark = createDecal(lights, wall, { at: hit.point, normal: hit.normal, size: [0.3, 0.3], map: splat, spin: Math.random() * 6 })`,

  textShapeSign: `import { Mesh, textShape } from '@clarity-js/gl'

const sign = textShape('TICKETS', { size: 0.3, depth: 0.07, weight: 800 })     // any font the browser has
<Mesh geometry={ sign } crease={ 30 } color="#f2c14e" metalness={ 0.5 } roughness={ 0.35 } />`,

  routerA11y: `createRouter({
  focus: 'auto',      // [data-route-focus] → main h1 → h1 → main;  or a selector / (path) => el / 'none'
  announce: true,     // polite live region: the new h1, else document.title;  or ({ path, title }) => text
})`,
  chartNew: `import { Chart } from '@clarity-js/charts'

const chart = new Chart(document.getElementById('sales'), {
  type: 'bar',
  data: {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    datasets: [
      { label: 'Visits', data: [12, 19, 3, 5, 9] },
      { label: 'Conversion %', data: [2.1, 2.4, 1.8, 3.0, 2.6], type: 'line', yAxisID: 'y1' },
    ],
  },
  options: {
    plugins: { title: { display: true, text: 'This week' } },
    scales: { y: { beginAtZero: true }, y1: { position: 'right', grid: { drawOnChartArea: false } } },
  },
})

chart.data.datasets[0].data.push(14)
chart.data.labels.push('Sat')
chart.update()                       // the bars move to where they now are`,
  chartMarkup: `import { Chart, LineChart, PieChart } from '@clarity-js/charts'

component Sales() {
  state visits = [12, 19, 3, 5, 9]

  render {
    <Chart type="bar" height={ 280 }
           data={ { labels: days, datasets: [{ label: "Visits", data: visits }] } }
           options={ { plugins: { legend: { display: false } } } } />
    <button on:click={ visits = visits.map(() => Math.round(Math.random() * 20)) }>New week</button>

    <LineChart data={ months } x="month" y={ ["sales", "costs"] } curve="monotone" title="Sales and costs" />
    <PieChart data={ spend } label="what" value="amount" donut={ 0.6 } />
  }
}`,
  chartPlugin: `// a plugin is an object with hooks, as in Chart.js
const target = {
  id: 'target',
  defaults: { value: 10, color: '#c94f7c' },
  afterDatasetsDraw(chart, _args, o) {
    const y = chart.scales.y.getPixelForValue(o.value), a = chart.chartArea
    chart.painter.line(a.left, y, a.right, y, { stroke: o.color, width: 2, dash: [6, 4] })   // SVG or canvas alike
  },
}

new Chart(el, { type: 'line', data, plugins: [target], options: { plugins: { target: { value: 15 } } } })
Chart.register(target)                // or for every chart`,
  chartTypes: `// the types Highcharts and ApexCharts have, by their names — each a dataset \`type\`
new Chart(el, { type: 'candlestick', data: { datasets: [
  { label: 'Price', data: days.map((d) => ({ x: d.date, o: d.open, h: d.high, l: d.low, c: d.close })) },
  { type: 'sma', linkedTo: 0, period: 20 },                       // indicators read the dataset they are linked to
  { type: 'bollinger', linkedTo: 0, period: 20 },
] } })

new Chart(el, { type: 'heatmap', data: { datasets: [{ data: [{ x: 'Mon', y: 'AM', v: 12 }, /* … */] }] },
                options: { colorAxis: { minColor: '#f4f8ff', maxColor: '#1f4e8c' } } })
new Chart(el, { type: 'treemap', data: { datasets: [{ data: [{ id: 'fruit', name: 'Fruit' }, { name: 'Apples', parent: 'fruit', value: 6 }] }] } })
new Chart(el, { type: 'sankey', data: { datasets: [{ data: [{ from: 'Solar', to: 'Grid', flow: 5 }] }] } })
new Chart(el, { type: 'timeline', data: { datasets: [{ data: [{ x: 'Design', y: ['2026-01-05', '2026-01-16'] }] }] } })

import world from '@clarity-js/charts/maps/world'                 // or '/maps/turkey', or GeoJSON of your own
new Chart(el, { type: 'map', data: { datasets: [{ map: world, data: [{ id: 'TR', value: 84 }, ['DE', 41]] }] } })
new Chart(el, { type: 'column3d', data, options: { chart3d: { alpha: 15, beta: 20, depth: 50 } } })
new Chart(el, { type: 'network', data: { datasets: [{ data: [['Ann', 'Ben'], ['Ben', 'Cai']] }] } })
new Chart(el, { type: 'organization', data: { datasets: [{ data: [{ id: 'lead', name: 'Mira' }, { id: 'art', parent: 'lead', name: 'Jonas' }] }] } })
new Chart(el, { type: 'venn', data: { datasets: [{ data: [{ sets: ['A'], value: 8 }, { sets: ['B'], value: 6 }, { sets: ['A', 'B'], value: 2 }] }] } })
new Chart(el, { type: 'gantt', data: { datasets: [{ data: [
  { id: 'build', name: 'Build', start: '2026-02-09', end: '2026-03-13' },
  { id: 'ship', name: 'Ship', start: '2026-03-16', milestone: true, dependency: 'build' },
] }] } })`,
  chartFeatures: `options: {
  theme: 'dark',                                                  // 'light' · 'dark' · 'auto' · a theme you registered
  scales: {
    x: { plotBands: [{ from: 'Sat', to: 'Sun', color: 'rgba(61,125,216,0.08)' }] },
    y: { stacked: 'percent', plotLines: [{ value: 50, color: '#c94f7c', label: { text: 'half' } }] },
  },
  plugins: {
    annotation: { annotations: { goal: { type: 'line', scaleID: 'y', value: 80, label: { display: true, content: 'Goal' } } } },
    datalabels: { display: 'auto', anchor: 'end', align: 'end' },
    zoom: { zoom: { drag: { enabled: true }, wheel: { enabled: true }, mode: 'x' }, pan: { enabled: true, modifierKey: 'shift' } },
    crosshair: { enabled: true },
    navigator: { enabled: true }, rangeSelector: { enabled: true }, toolbar: { display: true },
  },
  drilldown: { series: [{ id: 'fruit', name: 'Fruit', data: [['Apples', 6], ['Pears', 2]] }] },
  responsive: { rules: [{ condition: { maxWidth: 480 }, chartOptions: { plugins: { legend: { display: false } } } }] },
}

chart.addPoint(0, { x: Date.now(), y: 42 }, { maxPoints: 200 })   // streaming: the marks slide along
const token = chart.saveView()                                     // the zoom, hidden series, drilldown — for a URL
chart.sonify()                                                     // the data as rising and falling notes
chart.download('png' | 'svg' | 'csv')`,
  chartCompat: `import { Highcharts, ApexCharts } from '@clarity-js/charts'

// Highcharts's configuration, as you have it
Highcharts.chart('sales', {
  chart: { type: 'column' },
  xAxis: { categories: ['Q1', 'Q2', 'Q3', 'Q4'] },
  plotOptions: { series: { stacking: 'normal' } },
  series: [{ name: 'Online', data: [5, 7, 3, 8] }, { name: 'In store', data: [2, 3, 4, 2] }],
})
Highcharts.mapChart('readers', { chart: { map: world }, series: [{ joinBy: ['iso-a2', 'code'], data: [{ code: 'TR', value: 84 }] }] })
Highcharts.ganttChart('plan', { series: [{ data: [{ id: 'a', name: 'Build', start, end }, { name: 'Ship', start: end, milestone: true, dependency: 'a' }] }] })

// ApexCharts's, as you have it
new ApexCharts(document.querySelector('#visits'), {
  chart: { type: 'area', height: 320 },
  series: [{ name: 'Visits', data: visits }],
  xaxis: { type: 'datetime' },
  stroke: { curve: 'smooth' }, fill: { type: 'gradient' },
}).render()`,
  chartServer: `import { renderToSVG } from '@clarity-js/charts'

// on a server, in a build step, for an e-mail: the same configuration, an SVG string
const svg = renderToSVG({ type: 'line', data, options }, { width: 640, height: 320 })`,
  serverComponent: `import Like from './Like.clarity'            // a component of the browser: an island here
import { db } from './db.js'                 // stays on the server
import { notFound } from '@clarity-js/ssr'

export server component Shelf(kind) {
  const books = await db.books(kind)         // runs on the server, and may wait
  if (!books.length) throw notFound()        // any statement a loader may have

  render {
    <section>
      <h2>{ kind }</h2>
      <list items={ books } key="id">
        <article>
          <h3>{ item.title }</h3>
          <Like count={ item.likes }><small>{ item.author }</small></Like>
        </article>
      </list>
    </section>
  }
}`,
  serverRequest: `import { serverContext } from '@ozsarman/clarityjs/server-components'

export server component Basket() {
  const req = serverContext()                // before the first await
  const user = await sessions.find(req.cookies.session)
  req.setHeader('cache-control', 'private, no-store')
  render { <p>{ user ? user.basket.length : 0 } items</p> }
}`,
  pprDefer: `import { Basket } from './Basket.clarity'
import { Catalog } from './Catalog.clarity'

component Shop() {
  render {
    <main>
      <h1>Tea shop</h1>
      <Catalog />                            <!-- the same for everyone: in the shell, made at build -->
      <defer>
        <p slot="fallback">Finding your basket…</p>
        <Basket />                           <!-- per visitor: rendered for each request -->
      </defer>
    </main>
  }
}`,
  pprServer: `// src/server.js — what clarity build --adapter builds
import { createHandler } from '@clarity-js/ssr'
import Shop from './Shop.clarity'
import About from './About.clarity'

export const routes = [{ pattern: '/', component: Shop }, { pattern: '/about', component: About }]
export const ppr = true                      // pages with <defer> become shells; the rest are prerendered whole
export default createHandler({ routes, document: { title: 'Tea' } })`,
  deployAdapters: `npx clarity build --adapter node         # node dist/server/index.mjs
npx clarity build --adapter static       # dist/client, every page prerendered
npx clarity build --adapter vercel       # .vercel/output → vercel deploy --prebuilt
npx clarity build --adapter netlify      # .netlify/v1/functions → netlify deploy
npx clarity build --adapter cloudflare   # dist/worker + dist/wrangler.json → wrangler deploy -c dist/wrangler.json`,
  deployCloudflare: `npx clarity deploy             # build, sign in if nobody is, upload, and the address
npx clarity deploy --dry-run   # everything but the upload
npx clarity deploy --name shop # https://shop.<your subdomain>.workers.dev`,
  cspPolicy: `Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-{NONCE}';
  style-src 'self' 'nonce-{NONCE}'; img-src 'self' data: blob:; connect-src 'self';
  object-src 'none'; base-uri 'self'; require-trusted-types-for 'script'; trusted-types clarity`,
  blender: `import { Scene, Model, HemisphereLight, Orbit, DirectionalLight } from '@clarity-js/gl'
import { blenderLink } from '@clarity-js/gl/blender'

component TeaHouse() {
  const live = blenderLink({ src: "/TeaHouse.glb", camera: { fov: 22.9, near: 0.1, far: 100, position: [7.36, 4.96, 6.93], lookAt: [0.84, 0.51, 0.78] } })
  const sun = live.light("Sun", { position: [0, 10, 0], target: [0, 0, 0], color: "#fff3e7", intensity: 3 })

  render {
    <div class="stage">
      <Scene camera={ live.camera } background="#27303f" onCreated={ live.scene } shadows antialias>
        <HemisphereLight color="#646973" groundColor="#2b2620" intensity={ 0.6 } />
        <DirectionalLight name="Sun" position={ sun.position } target={ sun.target } color={ sun.color } intensity={ sun.intensity } castShadow />
        <Model src={ live.src } onLoad={ live.model } castShadow receiveShadow />
        <Orbit target={ [0.84, 0.51, 0.78] } />
      </Scene>
    </div>
  }

  style {
    .stage { height: 100vh }
  }
}`,
  engineCli: `npx clarity game new "Switch off every lantern in the night market"   # a folder: game.json, rules.js, a page
npx clarity game play lanterns          # bots play every level: finish rate, moves, deaths; the checks
npx clarity game validate lanterns      # game.json against its schema: line and what to write
npx clarity game kits                   # what each kit makes, its settings, example pitches
cd lanterns && npm install && npm run dev`,
  engineJson: `{
  "engine": 1,
  "title": "Lantern Night Market",
  "pitch": "Switch off every lantern in the night market",
  "kit": "puzzle-grid",
  "look": { "style": "neon-night", "palette": ["#0b0f2b", "#ff2e88", "#29f0ff", "#b8ff3c", "#ffd23f"] },
  "feel": { "pace": "steady", "input": ["tap", "arrows"] },
  "rules": "rules.js",
  "levels": [
    { "id": "l1", "goal": "lights", "size": [4, 4], "presses": 3 },
    { "id": "l2", "goal": "lights", "size": [5, 5], "presses": 5 },
    { "id": "l3", "goal": "lights", "size": [6, 6], "presses": 7 }
  ],
  "checks": { "bots": ["random", "greedy", "planner"], "finish": ">= 0.7" }
}`,
  engineRules: `// rules.js — the kit's hooks, changed where this game differs. Every one is optional.
export default {
  setup(state, ctx, level) { state.hints = 2 },                 // after the kit set the level up
  actions: {
    hint(state, ctx) { if (state.hints-- > 0) ctx.emit({ type: 'hint' }) },
  },
  won: (state) => state.cells.every((v) => !v) && state.used <= 12,   // the kit's goal, with a limit
  score: (state) => 1000 - state.used * 40,
}`,
  engineCode: `import { newGame, loadGame, play, fit } from '@clarity-js/engine'
import { mountGame } from '@clarity-js/engine/view'

const { game, rules } = newGame({ pitch: 'A short platformer across neon rooftops' })
const report = play(loadGame(game))      // { ok, checks: [{ name, pass, why, fix }], levels: [{ id, bots, deaths }] }
const ready = fit(game).game             // play, change what fails, play again

mountGame(document.getElementById('app'), ready)`,
  engineExport: `npx clarity game export --target html        # one file that opens from the disk
npx clarity game export --target itch        # a zip for itch.io
npx clarity game export --target pwa         # installable, offline
npx clarity game export --target desktop     # an Electron shell: npm install && npm start
npx clarity game export --target capacitor   # a phone app: npx cap add android
npx clarity game export --target quest,web   # the Quest's browser; a static folder`,
  engineAgent: `npx clarity mcp --make     # beside clarity_docs, _validate, _run, _look:
#   game_kits       the kits, their settings and goals, example pitches
#   game_new        a sentence → a folder whose levels bots have finished
#   game_validate   game.json: each mistake with its line and what to write
#   game_play       bots play every level; each failing check with the change that fixes it
#   game_export     one HTML file, an itch.io zip, an installable page, a desktop or phone shell`,
  animateValues: `import { tweened, spring, ease } from '@ozsarman/clarityjs/animate'

component Meter() {
  const width = tweened(0, { duration: 0.6, ease: ease.outCubic })
  const place = spring({ x: 0, y: 0 }, { stiffness: 170, damping: 14 })

  render {
    <div class="bar" style={ "width:" + width() + "%" }></div>
    <div class="dot" style={ "transform:translate(" + place().x + "px," + place().y + "px)" }></div>
    <button on:click={ width.set(Math.random() * 100) }>Measure</button>
    <button on:click={ place.set({ x: 120, y: 40 }) }>Throw</button>
  }
}`,
  animateElements: `import { animate, timeline, stagger, flip, draggable } from '@ozsarman/clarityjs/animate'

// an element's look, from where it is (x, y, scale, rotate in transform; any CSS that holds numbers or a colour)
cards.forEach((card, i) => animate(card, { y: [24, 0], opacity: [0, 1] }, { duration: 0.4, delay: stagger(0.06)(i) }))

// steps in order: after, with ('<'), after a gap ('+=0.2')
timeline().add(width, 100, { duration: 0.5 }).add(place, { x: 0, y: 80 }, { at: '<' }).add(glow, 1, { at: '+=0.2' }).play()

// a list that slides into its new order
flip(listEl, () => { items = items.slice().sort(byScore) })

// dragged with the pointer, kept in a box, thrown when let go
draggable(card, { bounds: tableEl, inertia: true, snap: 8, onEnd: ({ x, y }) => save(x, y) })`,
  animateClock: `import { clock } from '@ozsarman/clarityjs/game-loop'

clock.pause()                          // every tween, spring, timeline and chart animation holds
for (let i = 0; i < 30; i++) clock.step(1 / 60)
expect(width()).toBe(50)               // half a second into a one-second linear tween: exactly half`,
};
