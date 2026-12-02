// What the playground opens with. Each is one component, as you would write it in a .clarity file.
export const EXAMPLES = [
  { id: 'counter', name: 'Counter', code: `component Counter() {
  state count = 0
  computed doubled = count * 2

  render {
    <div class="box">
      <button on:click={ count++ }>Clicked { count } times</button>
      <p>Twice that is { doubled }.</p>
    </div>
  }

  style {
    .box { display: grid; gap: 8px; justify-items: start }
    button { font-size: 18px }
  }
}` },
  { id: 'todos', name: 'To-do list', code: `component Todos() {
  state todos = [
    { id: 1, text: "Read the docs", done: true },
    { id: 2, text: "Write a component", done: false },
  ]
  state text = ""
  state show = "all"
  computed left = todos.filter(t => !t.done).length
  computed shown = show === "all" ? todos : todos.filter(t => show === "done" ? t.done : !t.done)

  action add(e) {
    e.preventDefault()
    if (!text.trim()) return
    todos.push({ id: Date.now(), text: text.trim(), done: false })
    text = ""
  }

  render {
    <div class="todos">
      <form on:submit={ add(e) }>
        <input bind:value={ text } placeholder="Something to do" />
        <button>Add</button>
      </form>
      <list items={ shown } key="id">
        <label class={ item.done ? "done" : "" }>
          <input type="checkbox" checked={ item.done } on:change={ item.done = !item.done } /> { item.text }
        </label>
      </list>
      <p>{ left } left ·
        <button on:click={ show = "all" }>All</button>
        <button on:click={ show = "open" }>Open</button>
        <button on:click={ show = "done" }>Done</button>
      </p>
    </div>
  }

  style {
    .todos { display: grid; gap: 8px; max-width: 360px }
    form { display: flex; gap: 6px }
    label { display: block }
    .done { color: #8a94a3; text-decoration: line-through }
  }
}` },
  { id: 'temperature', name: 'Two-way fields', code: `component Temperature() {
  state celsius = 20
  computed fahrenheit = Math.round((celsius * 9 / 5 + 32) * 10) / 10
  computed feel = celsius < 5 ? "cold" : celsius < 18 ? "cool" : celsius < 27 ? "warm" : "hot"

  action setF(f) { celsius = Math.round(((Number(f) - 32) * 5 / 9) * 10) / 10 }

  render {
    <div class="row">
      <label>Celsius <input type="number" value={ celsius } on:input={ celsius = Number(e.target.value) } /></label>
      <label>Fahrenheit <input type="number" value={ fahrenheit } on:input={ setF(e.target.value) } /></label>
      <input type="range" min="-20" max="45" value={ celsius } on:input={ celsius = Number(e.target.value) } />
      <p>It feels { feel }.</p>
    </div>
  }

  style {
    .row { display: grid; gap: 10px; max-width: 320px }
    label { display: flex; justify-content: space-between; gap: 10px }
  }
}` },
  { id: 'stopwatch', name: 'Stopwatch', code: `component Stopwatch() {
  state ms = 0
  state running = false
  state laps = []
  let timer = null
  let started = 0

  computed time = (ms / 1000).toFixed(2)

  action toggle() {
    running = !running
    if (running) { started = performance.now() - ms; timer = setInterval(() => { ms = performance.now() - started }, 31) }
    else clearInterval(timer)
  }
  action lap() { laps.unshift({ id: laps.length + 1, at: time }) }
  action reset() { clearInterval(timer); running = false; ms = 0; laps = [] }

  onCleanup { clearInterval(timer) }

  render {
    <div class="watch">
      <h1>{ time } s</h1>
      <div class="keys">
        <button on:click={ toggle() }>{ running ? "Stop" : "Start" }</button>
        <button on:click={ lap() } disabled={ !running }>Lap</button>
        <button on:click={ reset() }>Reset</button>
      </div>
      <list items={ laps } key="id">
        <p>Lap { item.id }: { item.at } s</p>
      </list>
    </div>
  }

  style {
    h1 { font: 600 48px/1 ui-monospace, monospace; margin: 0 0 12px }
    .keys { display: flex; gap: 6px; margin-bottom: 10px }
    p { margin: 2px 0; color: #4b5563 }
  }
}` },
  { id: 'canvas', name: 'Drawing on a canvas', code: `component Sketch() {
  ref canvas
  state colour = "#2f7f93"
  state strokes = 0
  let down = false

  function at(e) { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  function start(e) { down = true; const g = canvas.getContext("2d"); const [x, y] = at(e); g.beginPath(); g.moveTo(x, y); strokes++ }
  function draw(e) {
    if (!down) return
    const g = canvas.getContext("2d"), [x, y] = at(e)
    g.strokeStyle = colour; g.lineWidth = 4; g.lineCap = "round"; g.lineTo(x, y); g.stroke()
  }
  function clear() { canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height); strokes = 0 }

  render {
    <div>
      <canvas ref={ canvas } width="420" height="260" on:pointerdown={ start(e) } on:pointermove={ draw(e) } on:pointerup={ down = false } on:pointerleave={ down = false }></canvas>
      <p>
        <input type="color" bind:value={ colour } />
        <button on:click={ clear() }>Clear</button>
        { strokes } { strokes === 1 ? "stroke" : "strokes" }
      </p>
    </div>
  }

  style {
    canvas { border: 1px solid #c9d1db; border-radius: 8px; touch-action: none; max-width: 100% }
  }
}` },
  { id: 'agent', name: 'For an AI agent', code: `component Cart() {
  state items = [{ id: 1, name: "Tea glass", price: 4 }, { id: 2, name: "Copper pot", price: 31 }]
  state coupon = ""
  computed total = items.reduce((s, i) => s + i.price, 0) * (coupon === "SEA10" ? 0.9 : 1)

  // what an agent may read and what it may do; nothing else is open to it
  ai:readable   = [items, total]
  ai:actionable = [applyCoupon]

  action applyCoupon(code) { coupon = String(code).toUpperCase() }

  render {
    <div>
      <list items={ items } key="id"><p>{ item.name }: { item.price } €</p></list>
      <input bind:value={ coupon } placeholder="Coupon (try SEA10)" />
      <h2>Total { total.toFixed(2) } €</h2>
    </div>
  }
}` },
];
