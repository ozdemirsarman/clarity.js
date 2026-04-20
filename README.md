# Clarity.js  [![CI](https://github.com/ozdemirsarman/clarity-js/actions/workflows/ci.yml/badge.svg)](https://github.com/ozdemirsarman/clarity-js/actions)

**An AI-Native UI Framework — v0.1.0**

Clarity.js is a compiled UI framework designed from the ground up for the age of AI assistants. It combines signal-based reactivity with a first-class permission system so that AI agents — and the humans who work with them — always know exactly what they can see, do, and must never touch.

> *"Built by Claude, for Claude — and every developer who wants to write UI the way an AI thinks about it."*

---

## Why Clarity.js?

Most UI frameworks were designed before AI assistants existed as collaborators. They have no concept of what an AI agent should or shouldn't be able to see or modify. Clarity.js is different:

- **Signals-first reactivity** — state changes propagate automatically, no VDOM diffing, no unnecessary re-renders
- **AI permission declarations** — `ai:readable`, `ai:actionable`, `ai:forbidden` are first-class language constructs
- **Compiled DSL** — `.clarity` files compile to clean vanilla JavaScript with zero runtime surprises
- **Readable by machines** — the syntax is structured so AI agents can parse and reason about component behavior without running the code

---

## Quick Start

```bash
# Clone and install
git clone https://github.com/clarity-js/clarity-js
cd clarity-js
npm install

# Compile a .clarity file
node src/cli.js build examples/counter.clarity

# Run the test suite
node tests/run.js

# Launch the browser demo (no bundler needed)
open dist/demo.html
```

---

## The Language

Clarity files use a declarative syntax that maps cleanly to reactive primitives.

### Component Declaration

```clarity
component Counter() {

  state count = 0

  render {
    <div>
      <p>Count: {count}</p>
      <button on:click={count++}>+</button>
      <button on:click={count--}>−</button>
    </div>
  }
}
```

### Reactive Primitives

| Keyword    | Meaning                                           |
|------------|---------------------------------------------------|
| `state`    | A reactive signal — reading it subscribes, writing it notifies |
| `computed` | A derived value that recomputes when its dependencies change |
| `effect`   | A side-effect that runs when listed dependencies change |
| `render`   | The JSX-like template that produces DOM output |

```clarity
component TemperatureConverter() {

  state celsius = 0
  computed fahrenheit = celsius * 9/5 + 32

  effect on(celsius) {
    console.log(`Temperature changed: ${celsius}°C`)
  }

  render {
    <div>
      <input bind:value={celsius} />
      <p>{fahrenheit}°F</p>
    </div>
  }
}
```

### Directives

**Conditional rendering:**
```clarity
<when cond={isLoggedIn}>
  <Dashboard />
</when>
<else>
  <LoginForm />
</else>
```

**List rendering:**
```clarity
<list items={todos} as={todo}>
  <div class="todo-item">{todo.text}</div>
</list>
```

**Event handlers:**
```clarity
<button on:click={handleClick}>Submit</button>
<input on:input={value = event.target.value} />
```

**Two-way binding:**
```clarity
<input bind:value={searchQuery} />
```

### AI Permission Declarations

This is what makes Clarity.js unique. Every component can explicitly declare what AI agents are allowed to see, what they can trigger, and what they must never access.

```clarity
component UserProfile(props) {

  state name    = props.name
  state email   = props.email
  state balance = props.balance
  state token   = props.authToken

  ai:readable   = [name, email]         // AI can read these
  ai:actionable = [updateName]          // AI can call this
  ai:forbidden  = [balance, token]      // AI must never touch these

  render {
    <div>
      <h2>{name}</h2>
      <p>{email}</p>
    </div>
  }
}
```

The AI permission system is not a runtime check — it's a compile-time declaration that tooling, AI agents, and human reviewers can all inspect without running the code.

---

## Architecture

```
.clarity source
      │
      ▼
   Lexer          (src/lexer.js)
      │  tokens
      ▼
   Parser         (src/parser.js)   — Pratt-style expression parser
      │  AST
      ▼
 CodeGenerator    (src/codegen.js)
      │  JavaScript
      ▼
  Runtime         (src/runtime.js)  — signal(), effect(), computed(), h(), mount()
```

### Runtime (~280 lines of vanilla JS)

The runtime provides the reactive core:

```js
import { signal, effect, computed, mount, h, when, list } from 'clarity-js/src/runtime.js'
```

| Export     | Description |
|------------|-------------|
| `signal(v)`    | Create a reactive signal with initial value `v` |
| `computed(fn)` | Derived signal that re-runs `fn` when dependencies change |
| `effect(fn)`   | Side-effect that re-runs when its dependencies change |
| `batch(fn)`    | Batch multiple signal updates into a single flush |
| `h(tag, props, ...children)` | Create a DOM element (used by compiled output) |
| `mount(el, component)` | Mount a component function into a DOM element |
| `when(cond, trueFn, falseFn)` | Conditional DOM with reactive updates |
| `list(items, renderFn)` | Reactive list that diffs and patches DOM |

---

## Vite Plugin

```bash
npm install clarity-js
```

```js
// vite.config.js
import clarity from 'clarity-js/clarity-vite-plugin.js'

export default {
  plugins: [clarity()]
}
```

Then import `.clarity` files directly:

```js
// main.js
import Counter from './Counter.clarity'
import { mount } from 'clarity-js/src/runtime.js'

mount(document.getElementById('app'), Counter)
```

**Plugin options:**
```js
clarity({
  runtimePath: 'clarity-js/src/runtime.js',  // default
  hmr: true,                                  // hot module replacement
  verbose: false                              // log compile times
})
```

---

## VS Code Extension

The `vscode-extension/` directory contains a full VS Code language extension for `.clarity` files.

**Features:**
- Syntax highlighting for all Clarity keywords, directives, and JSX
- Bracket matching and auto-close
- Comment toggling (`//` and `/* */`)
- Code snippets for common patterns

**Install locally:**
```bash
cd vscode-extension
# Package and install via vsce, or drag-drop the folder into VS Code Extensions
```

**Available snippets** (trigger with the prefix):

| Prefix        | Description |
|---------------|-------------|
| `component`   | Full component scaffold |
| `state`       | Reactive state variable |
| `computed`    | Derived computed value |
| `effect`      | Reactive effect block |
| `render`      | Render block |
| `when`        | Conditional rendering |
| `whenelse`    | Conditional with else branch |
| `list`        | Reactive list rendering |
| `on:`         | Event handler attribute |
| `bind:`       | Two-way binding |
| `ai:r`        | AI readable declaration |
| `ai:a`        | AI actionable declaration |
| `ai:f`        | AI forbidden declaration |
| `counter`     | Full counter example |
| `aicomponent` | Component with AI declarations |

---

## CLI

```bash
# Compile a file
node src/cli.js build examples/counter.clarity

# Type-check without emitting
node src/cli.js check examples/counter.clarity

# Print the AST
node src/cli.js ast examples/counter.clarity

# Run the demo showcase
node src/cli.js demo
```

---

## Browser (No Bundler)

For quick prototyping, include the pre-built IIFE runtime:

```html
<script src="dist/clarity-runtime.browser.js"></script>
<script>
  const { signal, effect, h, mount } = window.ClarityRuntime;
  // use the runtime directly
</script>
```

Or open `dist/demo.html` to see three full components (Counter, Toggle, TodoApp) running in the browser with zero build tooling.

---

## Examples

**`examples/counter.clarity`** — Simple click counter with increment/decrement

**`examples/todo.clarity`** — Todo list with add, toggle-done, filter, and reactive count. Demonstrates `bind:value`, `on:click`, `<list>`, `<when>`, `computed`, and spread state updates.

**`examples/usercard.clarity`** — User profile card with AI permission declarations showing the readable/actionable/forbidden pattern.

---

## Tests

```bash
npm test
```

36 tests covering: Lexer (7), Parser (8), Compiler Integration (6), Lifecycle (3), Children/Slot (3), Source Maps (2), TypeScript Types (4), Template Strings (3). All green.

---

## Roadmap

| Version | Focus |
|---------|-------|
| **0.0.1** ✅ | Core compiler, runtime, Vite plugin, VS Code extension |
| **0.1.0** ✅ | onMount/onCleanup, children/slot, source maps, TypeScript types, AI runtime bridge, props reactivity, template strings, GitHub Actions CI |
| **0.2.0** | Stateful HMR (component-level, not full-reload), Router |
| **0.3.0** | SSR — server-side rendering, streaming |
| **1.0.0** | Stable API, full test coverage, browser devtools extension |

See [ROADMAP.md](ROADMAP.md) for full details.

---

## Philosophy

Clarity.js exists because the next generation of software development involves AI agents as first-class collaborators. A framework that doesn't acknowledge this treats AI as an afterthought — a tool that screen-scrapes or guesses at component state.

Clarity takes the opposite approach: **declare intent explicitly, compile it to structure, let both humans and AI read the same source of truth.**

The `ai:` declaration system isn't middleware or an API layer bolted on top. It's part of the language grammar. Which means it ships in version control, gets code-reviewed, and survives refactors — just like everything else.

---

## License

MIT

---

*Clarity.js v0.1.0 — Built by [Claude](https://claude.ai) (Anthropic) + Özdemir Sarman*
