# Benchmarks — Clarity.js vs Solid vs React

Recorded results from [`benchmarks/`](./benchmarks). **Reproduce them yourself:**
`cd benchmarks && npm install && npm run bench && npm run size`.

> Honest, directional numbers — not a marketing claim. Clarity.js is early and
> experimental. Read the [methodology and caveats](./benchmarks/README.md) first:
> these run in **jsdom** (not a real browser), so they isolate the *relative* cost of
> each framework's update model rather than browser-grade absolute performance.

Environment: Node 22 · jsdom 29.1 · Clarity.js 0.7.0 · solid-js 1.9.13 · React 19.2.7
(latest at time of writing). Times are the **median of 7 runs, in milliseconds, lower is
better**. Your numbers will differ by machine — the *shape* is what matters.

> Note: `solid-js` is the rendering core (the right peer for a render benchmark);
> `@solidjs/start` and `next` are *meta-frameworks* and would be compared at the
> SSR/routing/DX level, not here. Vue is virtual-DOM based, so it lands in React's
> category rather than the fine-grained tier — it can be added on request.

## Bundle size — minimal counter app

esbuild `--bundle --minify` (production); gzip is what actually goes over the wire.

| framework   | minified | gzipped |
|-------------|---------:|--------:|
| **Clarity.js** | **3.7 KB** | **1.6 KB** |
| Solid       | 19.2 KB  | 7.4 KB  |
| React 19 (+ react-dom) | 188.7 KB | 58.9 KB |

Clarity's full runtime (all features, no tree-shaking) is **13.0 KB min / 4.8 KB gzip** —
still well under React's `react-dom` alone. A counter only pulls `signal`/`effect`/`h`/
`mount`, so it tree-shakes down to 3.7 KB. (Solid is measured via `solid-js/h` without its
compiler; idiomatic compiled Solid is usually a little smaller.)

## Performance — render / update workload

### N = 10,000 rows

| framework   | create | updateAll | update10 | clear |
|-------------|-------:|----------:|---------:|------:|
| **Clarity.js** | 73.1 | 13.4 | 1.8 | 24.7 |
| Solid       | 55.2 | 3.6 | 0.3 | 23.0 |
| React 19 (memo) | 135.6 | 90.9 | 25.1 | 43.3 |

### N = 5,000 rows

| framework   | create | updateAll | update10 | clear |
|-------------|-------:|----------:|---------:|------:|
| **Clarity.js** | 32.1 | 6.5 | 0.6 | 11.1 |
| Solid       | 22.8 | 1.5 | 0.2 | 9.7 |
| React 19 (memo) | 68.4 | 42.1 | 11.2 | 21.3 |

### N = 1,000 rows

| framework   | create | updateAll | update10 | clear |
|-------------|-------:|----------:|---------:|------:|
| **Clarity.js** | 10.5 | 0.9 | 0.1 | 2.5 |
| Solid       | 4.8 | 0.4 | 0.03 | 2.1 |
| React 19 (memo) | 11.6 | 6.4 | 2.8 | 4.1 |

## What this shows

- **Fine-grained reactivity wins on updates.** Clarity.js and Solid both update only the
  exact text nodes that changed. React — even with `React.memo` — has to reconcile, so
  `updateAll` and `update10` cost it several times more (e.g. at N=10k, `updateAll`:
  Clarity 13.4 ms / Solid 3.6 ms / React 90.9 ms — React 19 is ~7× Clarity here).
- **Clarity sits in the fine-grained tier with Solid.** Solid is the fastest on raw
  update throughput (its compiler-optimized reactivity is more than the sum of its parts);
  Clarity is in the same order of magnitude and far ahead of a VDOM diff.
- **Clarity ships the least code.** A real counter is 1.6 KB gzipped — Clarity's whole
  runtime (4.8 KB gzip) is smaller than Solid's counter and a fraction of React's.
- **`create` and `clear` are close** across all three — that work is dominated by raw DOM
  node creation/removal, where the framework adds little overhead.

## Honest framing

Solid is a mature, compiler-optimized framework and beats Clarity.js on raw update speed.
Clarity's pitch was never "fastest renderer" — it's an **AI permission-aware** framework
(`ai:readable` / `ai:actionable` / `ai:forbidden`) that *also* happens to land in the
fine-grained-reactivity performance tier with a very small runtime. These benchmarks back
the "small and fast enough to not be a reason against it" claim — not a "#1 in every
column" claim. Re-run them and see for yourself.
