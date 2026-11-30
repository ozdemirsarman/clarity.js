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
