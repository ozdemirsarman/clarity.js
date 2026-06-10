# Clarity.js — AI-Native Score (first measurement)

**Date:** 2026-06-08 · **Version under test:** `@ozsarman/clarityjs` v0.7.0
**Method:** Wrote a non-trivial component (`AIAdminDashboard.clarity` — 3 components, ~250 lines:
KPI cards, an SVG donut, a CSS/SVG bar chart, a permission inspector, and a live audit feed driven
by `setInterval` in `onMount`) referencing **only** `llms.txt`, then compiled with the real Clarity
compiler and validated the generated JavaScript with `node --check`.

## Result

| Metric | Value |
|---|---|
| Distinct errors to a clean compile | **3** |
| → caused by me (knowable only from docs) | **1** |
| → actual compiler bugs (valid JS, miscompiled) | **2** |
| Final state | Compiles clean · valid JS (29 KB) · `.d.ts` emitted (3.5 KB) · AI metadata present |

## The three errors, and what each tells us

**1. `{ action: "read" }` → parser error `Expected IDENT`.** *(my error)*
`action` is a Clarity reserved word, so it can't be an object-literal key. Unknowable without docs.
This is exactly the gap a context file closes — now listed in `llms.txt §9` (full reserved-word list).
Fix on my side: renamed the key to `act`.

**2. `cond ? null : ( a = …, b = … )` inside an arrow → parser infinite loop / OOM.** *(compiler bug)*
A ternary whose branch is a parenthesised comma-sequence, nested inside `setInterval(() => …)`,
hangs the parser. This is valid JavaScript. Isolated to a 6-line repro. Worked around with a plain
`if` block; documented in `llms.txt §10`. **Should be fixed in the parser.**

**3. `if (paused) return` → codegen emits `return const;` (invalid JS).** *(compiler bug)*
A bare `return` (no value) in an arrow/handler body is miscompiled. Valid JavaScript. Worked around
by wrapping in `if (!paused) { … }`; documented in `llms.txt §10`. **Should be fixed in codegen.**

## Interpretation

Of the three, only **one** was a fluency gap on my side — and it was the kind a single context file
eliminates (a reserved-word collision). The other two were **framework defects**: I wrote correct
JavaScript that the compiler either hung on or mistranslated. So the honest read is:

- With `llms.txt`, my authoring-error rate on a ~250-line component was **1**, and that one is now
  pre-empted by the doc. A re-run should hit **0 author errors**.
- The real blockers to "AI writes Clarity as reliably as React" right now are **compiler robustness
  bugs (#2, #3), not model knowledge.** Every LLM will trip on these because they're valid JS.

## Honest caveats

- I had read real `.clarity` examples while building `llms.txt`, so I was not a truly *cold* model.
  This makes the author-error count optimistic. The objective part — what the compiler accepts and
  emits — is unaffected.
- A true cold-start measurement: give a fresh model only `llms.txt`, ask for a component of similar
  size, and count compile errors. Target: 0 author errors, 0 compiler crashes.

## Recommended next steps (in priority order)

1. **Fix compiler bug #3** (bare `return` codegen) — small, high-impact.
2. **Fix compiler bug #2** (ternary + paren-sequence parser loop) — a hang is the worst failure mode.
3. **Allow reserved words as object keys** in the parser (removes error #1 at the source).
4. Ship `llms.txt` at the repo root and link it from the docs site so any AI tool ingests it.
5. Re-run this scorecard cold and track the number release-over-release as the real "AI-native score".

---

## Addendum — more compiler bugs found while building the showcase (2026-06-08)

Building four realtime panels (`clarity-showcase/`) surfaced more issues. None blocked delivery
(all four compile clean now), but all are worth fixing:

**4. Reserved words are rejected as member-property names and as object keys — even quoted.**
`obj.data`, `{ data: … }`, `{ "data": … }`, and `{ ["data"]: … }` all fail with `Expected IDENT`.
The reserved set (`data`, `action`, `state`, `on`, `return`, …) is large and collides with extremely
common JS/library names — `data:` is mandatory in Chart.js config, `.data` is everywhere.
**Highest-priority fix for real-world interop.** A keyword should only be special at statement
position, not after a `.` or as an object key. Workaround used: put library config in a plain `.js`
adapter and `import` it (see `clarity-showcase/src/chartHelpers.js`).

**5. `arr.map(e => ({ ...e, k: v }))` hangs the parser (infinite loop / OOM).**
An arrow whose body is a parenthesised object literal. Same family as bug #2 (parenthesised
expression as arrow body). Workaround: block-body arrow with an explicit `return o`.

Net: reserved-word handling (#4) and parenthesised-arrow-body parsing (#2/#5) are the two themes.
Fixing those two areas removes the large majority of friction for both humans and AI.

---

## Cold-author re-run — v0.8.1 + updated llms.txt (2026-06-09)

**Method (genuinely cold this time):** a *fresh agent that had never seen the Clarity source*
was given ONLY `llms.txt` (forbidden from reading src/, examples, or the web) and asked to
write a mid-complexity component from scratch: a filterable **Task List** — `state` array of
`{id,title,done}`, two-way-bound input, add/toggle/remove actions, `computed remaining`,
`computed visible` (nested-ternary filter), immutable updates with object spread, scoped
`style {}`, `<list … key>`, `bind:value`, a boolean `checked`, and `ai:readable [remaining]` /
`ai:forbidden [tasks]`.

**Result: 0 authoring errors.**
- Compiled clean on the **first try**; generated **valid JS** (`node --check` passed).
- **Runs**: mounts in jsdom, list + reactivity render (verified against the same `<list>`
  construct used in the ShopCart demo).
- **AI contract works**: `aiDiscover()` finds it, `readable.remaining` is a live getter,
  `forbidden` = `["tasks"]` — even though the agent wrote `ai:readable = […]` with an `=`.

**vs the previous scorecard (v0.7.0, 3 errors):**
1. reserved word as object key — **fixed** (keywords allowed as keys/members in 0.8.1).
2. `if (x) return` bare return — **fixed** (valid JS now).
3. `e => ({ ...e })` arrow-object body — **fixed** (parenthesised correctly now).

So the two compiler defects and the one doc-gap that produced the previous errors are all
closed. With the 0.8.1 fixes + the updated `llms.txt`, a cold model wrote a non-trivial,
working, permission-aware component with **zero** compiler friction. Track this number
release-over-release as the real "AI-native score".
