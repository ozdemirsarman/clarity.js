# Feature Reference

Complete reference for all Clarity.js language features and runtime APIs.

---

## Reactive Primitives

### `state`

Declares a reactive signal. Reading it inside a render block or effect creates a subscription. Writing it notifies all subscribers.

```clarity
state count = 0
state name  = "world"
state items = []
```

Generated output:
```js
const count = signal(0);
const name  = signal("world");
const items = signal([]);
```

### `computed`

A derived value that recomputes lazily when its signal dependencies change. Read-only from the outside.

```clarity
state celsius  = 20
computed fahrenheit = celsius * 9 / 5 + 32
computed displayTemp = `${celsius}°C = ${fahrenheit}°F`
```

### `effect`

A side effect that re-runs whenever its listed dependencies change. Return a cleanup function to dispose resources.

```clarity
effect on(count) {
  document.title = `Count: ${count}`
}
```

Generated output:
```js
_e(effect(() => {
  const _count = count.get(); // tracked
  document.title = `Count: ${count.get()}`;
}));
```

---

## Component Structure

### Declaration

```clarity
component Name(param1: Type, param2: Type) {
  // state, computed, effects, lifecycle, AI declarations, render
}
```

Parameters are always optional (defaulted to `undefined`). The `children` prop is always injected automatically.

### Props reactivity

Parents can pass plain values **or signals**. Children receive them with duck-typing:

```clarity
// Parent
component App() {
  state title = "Hello"
  render {
    <Card title={title} />
  }
}

// Child
component Card(title: String) {
  render {
    <h1>{ title }</h1>   // auto-reactive if title is a signal, static if plain value
  }
}
```

---

## Lifecycle Hooks

### `onMount`

Runs once, after the component's root element is inserted into the DOM.

```clarity
component Timer() {
  state ticks = 0
  onMount {
    const id = setInterval(() => { ticks = ticks + 1 }, 1000)
  }
  render { <span>{ ticks }</span> }
}
```

### `onCleanup`

Runs when the component is unmounted (before DOM removal). Also auto-disposes all effects.

```clarity
onCleanup {
  clearInterval(timerId)
  socket.close()
}
```

---

## Template Strings

Backtick template literals are supported and react to signal changes:

```clarity
state name  = "Ada"
state count = 3
computed label = `Hello ${name}, you have ${count} messages`
```

Signals inside `${}` become `.get()` calls. Props use duck-typing.

---

## JSX Template

### Elements

```clarity
<div class="card">
  <h1>{ title }</h1>
  <p>Static text</p>
</div>
```

### Reactive expressions

Any signal or computed in `{ }` creates a reactive text node:

```clarity
<span>{ count }</span>
<span>{ fullName }</span>
<span>{ count > 0 ? "positive" : "zero" }</span>
```

### Event handlers

```clarity
<button on:click={ count++ }>Click</button>
<button on:click={ count = 0 }>Reset</button>
<input  on:input={ value = e.target.value } />
```

Multiple actions in one handler:
```clarity
<button on:click={ count++, log = log + " click" }>Multi</button>
```

### Two-way binding

```clarity
<input  bind:value={text} />
<input  bind:checked={isChecked} type="checkbox" />
```

### Ref

Store a reference to the DOM element:

```clarity
state inputEl = null

render {
  <input ref={inputEl} />
  <button on:click={ inputEl.get().focus() }>Focus</button>
}
```

Or with a callback:

```clarity
<canvas ref={(el) => { initCanvas(el) }} />
```

### Conditional rendering: `<when>`

```clarity
<when cond={ isLoggedIn }>
  <Dashboard />
  <else />
  <LoginForm />
</when>
```

### List rendering: `<list>`

```clarity
<list items={todos}>
  <li>{ item.text }</li>
</list>
```

### Component composition: `<slot />`

```clarity
component Card(title: String) {
  render {
    <div class="card">
      <h2>{ title }</h2>
      <slot />    // renders whatever the parent puts inside <Card>...</Card>
    </div>
  }
}

// Usage:
<Card title="My Card">
  <p>This goes into the slot.</p>
</Card>
```

---

## AI Declarations

### `ai:readable`

Signals the AI agent may read. Exposed via `contract.readable` and `contract.snapshot()`.

```clarity
ai:readable = [name, email, status]
```

### `ai:actionable`

Functions the AI agent may call. Accessible via `contract.act('name', ...args)`.

```clarity
ai:actionable = [follow, unfollow, sendMessage]
```

### `ai:forbidden`

Names the AI agent must never access. Exposed as a list in `contract.forbidden`.

```clarity
ai:forbidden = [balance, authToken, password]
```

### Runtime API

```js
import { aiQuery, aiDiscover } from '@ozsarman/clarityjs/runtime';

const contract = aiQuery(document.getElementById('profile'));

// Read state
const snap = contract.snapshot();      // { name: 'Ada', email: 'ada@…' }
const live = contract.readable.name(); // live read

// Call action
contract.act('follow');
contract.act('sendMessage', { text: 'Hello' });

// Check permissions
console.log(contract.forbidden);       // ['balance', 'authToken']

// Discover all components with AI contracts
aiDiscover().forEach(c => {
  console.log(c.component, c.snapshot());
});
```

---

## Runtime API

### `signal(initialValue)`

```js
const count = signal(0);
count.get()        // → 0
count.set(5)       // → notifies subscribers
count.update(n => n + 1)  // → set(get() + 1)
count.peek()       // → read without tracking
```

### `computed(fn)`

```js
const doubled = computed(() => count.get() * 2);
doubled.get()  // → always up to date
doubled.peek() // → last computed value without re-running
```

### `effect(fn)`

```js
const dispose = effect(() => {
  document.title = `Count: ${count.get()}`;
  return () => { /* cleanup on next run or dispose */ };
});

dispose(); // stop the effect
```

### `batch(fn)`

```js
batch(() => {
  firstName.set('Ada');
  lastName.set('Lovelace');
});
// name effect runs once, not twice
```

### `mount(ComponentFn, container, props?)`

```js
const unmount = mount(Counter, document.getElementById('app'), { initialCount: 10 });
unmount(); // removes element, calls cleanup, disposes effects
```

---

---

## Router

Import from `@ozsarman/clarityjs/router`.

### `<Route path="/about">` directive

Renders children only when the current hash path matches the pattern. Supports named params.

```clarity
import { navigate } from '@ozsarman/clarityjs/router'

component App() {
  render {
    <div>
      <nav>
        <Link to="/">Home</Link>
        <Link to="/about">About</Link>
        <Link to="/users/42">User 42</Link>
      </nav>

      <Route path="/"><HomePage /></Route>
      <Route path="/about"><AboutPage /></Route>
      <Route path="/users/:id"><UserPage /></Route>
    </div>
  }
}
```

### `<Link to="/path">` directive

Renders an `<a>` element. Adds `clarity-link-active` class when the current path matches. Calls `navigate()` on click (no full page reload).

### `navigate(path)` — programmatic navigation

```clarity
on:click={ navigate('/dashboard') }
```

### `matchRoute(pattern, path)`

```js
matchRoute('/users/:id', '/users/42')  // → { id: '42' }
matchRoute('/about', '/home')          // → null
```

---

## Error Boundaries

### `<catch>` directive

Wraps children in a `try/catch`. If the child component throws during render, shows the fallback instead. Errors are logged to `console.error`.

```clarity
<catch fallback="Something went wrong!">
  <UserProfile userId={uid} />
</catch>
```

With a JSX fallback:
```clarity
<catch fallback={ <ErrorCard message="Profile unavailable" /> }>
  <UserProfile />
</catch>
```

Without a fallback — shows `[render error: <message>]`:
```clarity
<catch>
  <RiskyComponent />
</catch>
```

---

## Dev Server

```bash
clarity dev                        # serve cwd on port 3000
clarity dev ./my-app --port 8080   # serve ./my-app on port 8080
clarity dev --open                 # also open browser
```

- Compiles `.clarity` files on-the-fly as `.js` responses
- Serves `clarity-runtime.js` and `clarity-router.js` automatically
- Live reload via Server-Sent Events — no WebSocket needed
- Watches `.clarity`, `.css`, and `.html` files for changes
- Injects a tiny dev client script into HTML responses

---

## Import Syntax

```clarity
import { fetchUser, saveUser } from './api.js'
```

Compiled directly to an ES module import.

---

## Global Store

Signal-based cross-component state management. Pinia/Zustand API.

```js
// stores/auth.js
import { createStore } from '@ozsarman/clarityjs/store';

export const useAuthStore = createStore('auth', {
  state: () => ({ user: null, token: null }),

  getters: {
    isLoggedIn: (state) => state.user !== null,
    displayName: (state) => state.user?.name ?? 'Guest',
  },

  actions: {
    async login(credentials) {
      const { user, token } = await api.login(credentials);
      this.user  = user;
      this.token = token;
    },
    logout() {
      this.user  = null;
      this.token = null;
    },
  },
});

// In any component:
const store = useAuthStore();
store.isLoggedIn      // reactive getter
store.login({ ... })  // action
store.$patch({ user: newUser })   // batch update
store.$reset()                    // restore initial state
store.$subscribe(state => ...)    // watch all changes
```

---

## Scoped CSS

Isolate component styles using `<style scoped>`. Each component gets a unique `data-c-{hash}` attribute injected automatically.

```clarity
component Card(title: String) {
  render {
    <div class="card">
      <h2>{ title }</h2>
      <slot />
    </div>
  }
}

<style scoped>
.card {
  background: white;
  border-radius: 8px;
  padding: 16px;
}
h2 { color: #1a1a2e; }
</style>
```

Compiled to:
```css
.card[data-c-3f8a1b] { background: white; border-radius: 8px; padding: 16px; }
h2[data-c-3f8a1b]    { color: #1a1a2e; }
```

---

## Portals

Render children outside the component's DOM hierarchy.

```clarity
import { createPortal } from '@ozsarman/clarityjs/runtime'

component Modal(open: Boolean) {
  render {
    <when cond={open}>
      { createPortal(
          <div class="modal-overlay">
            <div class="modal">
              <slot />
            </div>
          </div>,
          document.body
        )
      }
    </when>
  }
}
```

---

## Transitions

Vue 3-compatible enter/leave transitions with CSS classes or JS hooks.

```clarity
import { Transition, injectTransitionStyles } from '@ozsarman/clarityjs/transitions'
injectTransitionStyles(['fade', 'slide-up'])

component ToastList() {
  state show = false

  render {
    <div>
      <button on:click={ show = !show }>Toggle</button>

      { Transition({ name: 'fade', children: () =>
          show.get()
            ? <div class="toast">Hello!</div>
            : null
        })
      }
    </div>
  }
}
```

CSS classes applied automatically:
- Enter: `fade-enter-from` → `fade-enter-active` → `fade-enter-to`
- Leave: `fade-leave-from` → `fade-leave-active` → `fade-leave-to`

---

## i18n

```js
import { createI18n, setGlobalI18n, useI18n } from '@clarity-js/i18n';

const i18n = createI18n({
  locale: 'tr',
  fallbackLocale: 'en',
  messages: {
    en: { greeting: 'Hello, {name}!', items: '{count} item | {count} items' },
    tr: { greeting: 'Merhaba, {name}!', items: '{count} öğe' },
  },
});

setGlobalI18n(i18n);

// In a component:
const { t, locale, setLocale } = useI18n();
t('greeting', { name: 'Özdemir' })  // → 'Merhaba, Özdemir!'
t('items', { count: 5 }, 5)         // → '5 öğe'
setLocale('en')                     // → all t() calls reactively update
```

---

## Testing Utilities

```js
import { render, fireEvent, waitFor, act } from '@clarity-js/testing';
import { Counter } from './Counter.js';

test('increments on click', async () => {
  const { getByText, getByRole } = render(Counter, { initialCount: 0 });

  expect(getByText('Count: 0')).toBeTruthy();

  fireEvent.click(getByRole('button', { name: /increment/i }));
  await act(() => {});

  expect(getByText('Count: 1')).toBeTruthy();
});

test('async data resolves', async () => {
  const { getByText, findByText } = render(UserCard, { userId: '1' });
  expect(getByText('Loading…')).toBeTruthy();
  await findByText('Ada Lovelace', {}, { timeout: 2000 });
});
```

---

## API Routes

Place handlers in `pages/api/` for automatic route registration:

```js
// pages/api/users.js
export async function GET(req, res, params) {
  const users = await db.users.findAll();
  res.json(users);
}

export async function POST(req, res, params) {
  const user = await db.users.create(req.body);
  res.status(201).json(user);
}

export const middleware = [authMiddleware];
```

```js
// pages/api/users/[id].js
export async function GET(req, res, { id }) {
  const user = await db.users.findById(id);
  if (!user) return res.status(404).json({ error: 'Not found' });
  res.json(user);
}

export async function DELETE(req, res, { id }) {
  await db.users.delete(id);
  res.status(204).end();
}
```

Auto-registered via `FileRouter.applyToExpress(app)`.

---

## History API Router

Import from `@ozsarman/clarityjs/router`. Uses `pushState`/`replaceState` for clean URLs — no `#` hash prefix.

```clarity
import { navigate, prefetchRoute } from '@ozsarman/clarityjs/router'

component App() {
  render {
    <div>
      <Link to="/">Home</Link>
      <Link to="/about">About</Link>
      <Link to="/users/42" prefetch={true}>User 42</Link>

      <Route path="/"><HomePage /></Route>
      <Route path="/about"><AboutPage /></Route>
      <Route path="/users/:id"><UserPage /></Route>
    </div>
  }
}
```

### SSR integration

```js
import { createSSRMiddleware } from '@ozsarman/clarityjs/router';
app.use(createSSRMiddleware());  // injects req.path before rendering
```

### Guards

```js
beforeEnter('/admin/*', async ({ path, params }) => {
  if (!auth.isLoggedIn()) return '/login';   // redirect
  return true;                               // allow
});
```

### `back()` / `forward()` — programmatic history navigation

### `currentQuery` — reactive query string params signal

---

## Head / Meta Management

```js
import { createHead, useHead, renderHead } from '@ozsarman/clarityjs/head';

// App entry (once)
const head = createHead({ titleTemplate: '%s | MyApp', defaultTitle: 'MyApp' });

// In any component
useHead({
  title:       () => `Product: ${product.name}`,
  description: () => product.description,
  og: {
    title: () => product.name,
    image: () => product.imageUrl,
    type:  'website',
  },
  link: [
    { rel: 'canonical', href: () => `https://myapp.com/products/${product.slug}` },
  ],
});

// SSR: serialize to HTML strings
const { title, metas, links } = renderHead(head);
// → '<title>Product: Widget | MyApp</title>'
// → '<meta name="description" content="...">'
```

---

## Named Slots

Pass multiple content areas to a component:

```clarity
// Parent
<Card>
  <template slot="header">
    <h1>Title</h1>
    <p class="subtitle">Subtitle</p>
  </template>
  <p>Main content goes here</p>
  <div slot="footer"><button>OK</button></div>
</Card>

// Card component
component Card() {
  render {
    <div class="card">
      <header><slot name="header" /></header>
      <main><slot /></main>
      <footer><slot name="footer" /></footer>
    </div>
  }
}
```

Named slots are fully backward-compatible — components using a plain `<slot />` continue to work unchanged.

---

## Form Management

```js
import { createForm, required, email, minLength } from '@clarity-js/forms';

const form = createForm({
  fields: {
    email:    { initial: '', rules: [required(), email()] },
    password: { initial: '', rules: [required(), minLength(8)] },
  },
  onSubmit: async (values) => {
    await api.login(values);
  },
});

// In render:
<form on:submit={ form.handleSubmit() }>
  <input bind:value={ form.fields.email.value }
         on:blur={ form.fields.email.touch() } />
  <when cond={ form.fields.email.error }>
    <p class="error">{ form.fields.email.error }</p>
  </when>
  <button disabled={ !form.isValid || form.isSubmitting }>Login</button>
</form>
```

### Zod / Yup schema integration

```js
import { z } from 'zod';

const form = createForm({
  schema: z.object({
    email: z.string().email(),
    age:   z.number().min(18),
  }),
  fields: { email: { initial: '' }, age: { initial: 0 } },
  onSubmit: (values) => { ... },
});
```

### `createFormArray` — dynamic repeating rows

```js
const list = createFormArray({ factory: () => createForm({ fields: { name: { initial: '' } } }) });
list.append();      // add row
list.remove(0);     // remove row 0
list.forms.get();   // reactive array of FormControllers
```

---

## Route-Level Code Splitting

Enable in `vite.config.js`:

```js
import clarityPlugin from '@ozsarman/clarityjs/vite';

export default {
  plugins: [clarityPlugin({ codeSplitting: true, pagesDir: 'pages' })],
};
```

Vite automatically splits each file in `pages/` into its own JS chunk named `route-<slug>.js`. A `clarity-route-manifest.json` is emitted with chunk URLs for each route.

### Prefetch on hover

`<Link>` prefetches the target route's chunk on `mouseenter` by default — the chunk is already cached before the user clicks.

```clarity
<Link to="/dashboard" prefetch={true}>Dashboard</Link>
```

### Programmatic prefetch

```js
import { prefetchRoute, registerRouteChunk } from '@ozsarman/clarityjs/router';

// Register custom chunk
registerRouteChunk('/settings', () => import('./pages/settings.js'));

// Prefetch before navigation
await prefetchRoute('/settings');
```

### FileRouter integration

```js
const fileRouter = new FileRouter('./pages');
await fileRouter.scan();

// Register all routes for client-side prefetch
const router = await import('@ozsarman/clarityjs/router');
fileRouter.registerChunks(router);
```

---

## SSR Streaming

```js
import { renderToStream } from '@ozsarman/clarityjs/ssr';

// Node.js / Express — shell flushes immediately
app.get('/', (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Transfer-Encoding', 'chunked');
  renderToStream(App, {
    props:        { user: req.user },
    title:        'My App',
    clientScript: '/dist/app.js',
  }).pipe(res);
});

// Cloudflare Workers / Deno / Bun
export default {
  fetch(request) {
    const stream = renderToStream(App, { webStream: true });
    return new Response(stream, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  },
};
```
