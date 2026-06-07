# Examples

Practical Clarity.js examples from simple to advanced.

---

## 1. Counter

The hello world of UI frameworks.

```clarity
component Counter() {
  state count = 0

  render {
    <div class="counter">
      <h1>{ count }</h1>
      <button on:click={ count++ }>+</button>
      <button on:click={ count-- }>−</button>
      <button on:click={ count = 0 }>Reset</button>
    </div>
  }
}
```

---

## 2. Temperature Converter

Shows computed values and two-way binding.

```clarity
component TempConverter() {
  state celsius  = 0
  computed fahrenheit = celsius * 9 / 5 + 32

  render {
    <div>
      <label>Celsius:</label>
      <input bind:value={celsius} type="number" />
      <p>{ fahrenheit }°F</p>
    </div>
  }
}
```

---

## 3. Todo List

Demonstrates lists, conditional rendering, computed counts, and state updates.

```clarity
component TodoApp() {
  state todos     = []
  state input     = ""
  computed done   = todos.filter(t => t.done).length
  computed total  = todos.length

  render {
    <div class="todo-app">
      <h1>Todos ({ done } / { total })</h1>

      <div class="add-row">
        <input bind:value={input} placeholder="New task…" />
        <button on:click={
          todos = [...todos, { text: input, done: false }],
          input = ""
        }>Add</button>
      </div>

      <list items={todos}>
        <div class="todo-item">
          <span>{ item.text }</span>
        </div>
      </list>

      <when cond={ total === 0 }>
        <p class="empty">No todos yet — add one above!</p>
      </when>
    </div>
  }
}
```

---

## 4. Fetch on Mount

Shows `onMount` for data fetching and `onCleanup` for cancellation.

```clarity
component UserCard(userId: String) {
  state user    = null
  state loading = true
  state error   = null

  onMount {
    const ctrl = new AbortController()
    fetch(`/api/users/${userId}`, { signal: ctrl.signal })
      .then(r => r.json())
      .then(data => { user = data; loading = false })
      .catch(e => { error = e.message; loading = false })
  }

  onCleanup {
    ctrl.abort()
  }

  render {
    <div class="user-card">
      <when cond={ loading }>
        <p>Loading…</p>
        <else />
        <when cond={ error }>
          <p class="error">{ error }</p>
          <else />
          <h2>{ user.name }</h2>
          <p>{ user.email }</p>
        </when>
      </when>
    </div>
  }
}
```

---

## 5. Component Composition with Slot

Shows how parent components pass children through `<slot />`.

```clarity
component Card(title: String) {
  render {
    <div class="card">
      <header><h2>{ title }</h2></header>
      <main><slot /></main>
    </div>
  }
}

component App() {
  render {
    <Card title="Welcome">
      <p>This content is passed as children.</p>
      <button>Action</button>
    </Card>
  }
}
```

---

## 6. Reactive Props (Signal Passing)

A parent can pass its own signal to a child. The child stays reactive.

```clarity
component Label(text: String) {
  render {
    <span class="label">{ text }</span>
  }
}

component App() {
  state message = "Hello"

  render {
    <div>
      <input bind:value={message} />
      <Label text={message} />
    </div>
  }
}
```

When `message` changes, `Label` re-renders automatically because `text` is the same signal reference.

---

## 7. AI-Enabled Profile

Shows `ai:readable`, `ai:actionable`, `ai:forbidden`.

```clarity
component UserProfile(userId: String) {
  state name     = ""
  state email    = ""
  state balance  = 0
  state apiToken = ""

  ai:readable   = [name, email]
  ai:actionable = [follow, sendMessage]
  ai:forbidden  = [balance, apiToken]

  onMount {
    fetchUser(userId).then(u => {
      name     = u.name
      email    = u.email
      balance  = u.balance
      apiToken = u.token
    })
  }

  render {
    <div class="profile">
      <h2>{ name }</h2>
      <p>{ email }</p>
      <button on:click={ follow(userId) }>Follow</button>
    </div>
  }
}
```

An AI agent can call:
```js
const c = aiQuery(profileElement);
c.snapshot()          // → { name: 'Ada', email: 'ada@…' }
c.act('follow')       // → triggers follow(userId) internally
c.forbidden           // → ['balance', 'apiToken'] — AI knows not to try
```

---

## 8. Template Strings

```clarity
component Greeting(name: String) {
  state time    = "morning"
  computed msg  = `Good ${time}, ${name}!`

  render {
    <div>
      <h1>{ msg }</h1>
      <select bind:value={time}>
        <option value="morning">Morning</option>
        <option value="afternoon">Afternoon</option>
        <option value="evening">Evening</option>
      </select>
    </div>
  }
}
```

---

## 9. Timer with Cleanup

```clarity
component Stopwatch() {
  state ms       = 0
  state running  = false
  computed secs  = (ms / 1000).toFixed(1)

  onMount {
    const id = setInterval(() => {
      if (running) { ms = ms + 100 }
    }, 100)
  }

  onCleanup {
    clearInterval(id)
  }

  render {
    <div class="stopwatch">
      <h1>{ secs }s</h1>
      <button on:click={ running = true }>Start</button>
      <button on:click={ running = false }>Stop</button>
      <button on:click={ ms = 0 }>Reset</button>
    </div>
  }
}
```

---

## 10. Ref — Focus management

```clarity
component SearchBox() {
  state inputRef = null
  state query    = ""

  render {
    <div>
      <input ref={inputRef} bind:value={query} placeholder="Search…" />
      <button on:click={ inputRef.get().focus() }>Focus</button>
    </div>
  }
}
```


---

## 11. Multi-Page App with Router

```clarity
import { navigate } from '@ozsarman/clarityjs/router'

component App() {
  render {
    <div class="app">
      <nav>
        <Link to="/">Home</Link>
        <Link to="/about">About</Link>
        <Link to="/contact">Contact</Link>
      </nav>

      <main>
        <Route path="/"><HomePage /></Route>
        <Route path="/about"><AboutPage /></Route>
        <Route path="/contact"><ContactPage /></Route>
      </main>
    </div>
  }
}

component HomePage() {
  render { <h1>Welcome</h1> }
}

component AboutPage() {
  render {
    <div>
      <h1>About</h1>
      <button on:click={ navigate('/') }>← Back Home</button>
    </div>
  }
}
```

---

## 12. Error Boundary

```clarity
component App() {
  state userId = "42"

  render {
    <div>
      <catch fallback="Profile unavailable — try again later.">
        <UserProfile userId={ userId } />
      </catch>
    </div>
  }
}
```
