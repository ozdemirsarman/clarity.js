> **0.10.0 (2026-10-04):** all demos rebuilt with `npm run build:demos` and checked in headless
> Chromium. The #4 workaround (a dummy `onMount` on `UserAccount` in AIAgentConsole) was removed:
> components with an AI contract register for `aiDiscover()` without one. The #1 `state tick`
> pattern is simply correct code. The single-component layout from #2 (Ops, Analytics) and the
> class-based send button from #3 (ChatStream) are kept so the pages look and behave the same.
> 0.10 also fixed SVG namespaces: under 0.9.1 the OpsDashboard sparklines and gauges were created
> as HTML elements and did not render.
>
> ✅ **ALL FIXED in clarity-js 0.8.1 (2026-06-09).** #2 prop signal-awareness, #3 boolean
> attributes, #4 aiDiscover registration — fixed at the source (runtime + codegen). #1
> (implicit-global timer) is user code — declare `state tick = 0`; kept as a doc note. Also
> fixed the scorecard parser bugs: reserved words as member names / object keys, and
> object-spread arrow bodies (`e => ({ ...e })`). 286/286 tests green; all 11 showcase
> sources still compile. The workarounds below are no longer required (kept for history).

# Runtime / codegen bugs found while running the demos (for the compiler-fix session)

All demos compiled fine but four issues only showed up at **runtime** (caught by mounting the
compiled output in jsdom). I worked around all four so the demos work today; each is a real
framework bug worth fixing at the source.

### 1. Implicit-global timer assignment crashes onMount
`onMount { tick = setInterval(…) }` (and the `timer = …` form used in the docs/examples) compiles to
an **assignment to an undeclared variable**, which throws `ReferenceError: tick is not defined` in a
strict ES module. The whole onMount aborts.
- **Impact:** every live-updating demo (Ops, Analytics, AI-agent auto-pilot) silently lost its updates.
- **Workaround:** declare it as state — `state tick = 0` then `tick = setInterval(…)` / `clearInterval(tick)`.
- **Fix:** codegen should auto-declare timer/locals assigned in onMount (or the examples should stop
  showing the bare `timer = setInterval` pattern).

### 2. Props are NOT unwrapped inside a child's computed / expressions
Inside a component, **local `state` is unwrapped** in computeds (`cart.reduce(…)` works), but a **prop**
is passed through as the raw signal. So `component Spark(series){ computed pts = series.map(…) }` throws
`series.map is not a function`, and `component Gauge(pct){ computed d = pct*3 }` yields `NaN`.
Only `{ prop }` interpolation and `attr={prop}` unwrap props.
- **Impact:** OpsDashboard (blank page) and Analytics (chart wrappers) — any presentational child that
  computes from an array/number prop.
- **Workaround:** keep the computation in the parent (local state) and pass primitives, or inline the
  child into the parent. The demos now use single components.
- **Fix:** treat props as signals in `_genExprWithSignalAwareness` for computed/effect/onMount bodies,
  the same way local state is treated.

### 3. Boolean attributes use setAttribute → always "on"
`disabled={ !canSend }` compiles to `el.setAttribute('disabled', false)`. In HTML the **presence** of
the attribute disables the element regardless of value, so the button is permanently disabled.
- **Impact:** ChatStream send button and the @clarity/ui form submit never enabled.
- **Workaround:** drive a class (`class={ canSend ? "x" : "x off" }`) + guard inside the handler.
- **Fix:** for boolean attributes (`disabled`, `checked`, `selected`, `readonly`…) set the **property**
  (`el.disabled = !!v`) instead of `setAttribute`.

### 4. AI contract without onMount isn't registered for aiDiscover()
Registration into `_aiRegistry` happens inside the mount-hook walk and is gated on the node having a
`__clarity_mount__` function. A component that declares `ai:readable/actionable/forbidden` but has **no**
`onMount` is never added, so `aiDiscover()` can't find it.
- **Impact:** the AI-agent console found 0 components; the audit log stayed empty.
- **Workaround:** give such components a (trivial) `onMount { … }`.
- **Fix:** register any node with `__clarity_ai__` during mount, independent of whether it has an
  onMount hook.

---

These join the parser/codegen findings already in `clarity-js/AI_NATIVE_SCORECARD.md` (§Addendum) and
`llms.txt` (§9–10). Themes for the fix session: **prop signal-awareness (#2)** and **boolean-attribute
properties (#3)** are the two highest-impact for everyday apps.
