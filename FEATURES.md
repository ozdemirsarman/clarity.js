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
import { aiQuery, aiDiscover } from 'clarity-js/runtime';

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

Import from `clarity-js/router`.

### `<Route path="/about">` directive

Renders children only when the current hash path matches the pattern. Supports named params.

```clarity
import { navigate } from 'clarity-js/router'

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
