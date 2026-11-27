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
| **Clarity.js** | **6.0 KB** | **2.3 KB** |
| Solid       | 19.2 KB  | 7.4 KB  |
| React 19 (+ react-dom) | 188.7 KB | 58.9 KB |

Clarity's full runtime (all features, no tree-shaking) is **24.2 KB min / 8.5 KB gzip** as of
0.12.0 (23.8 / 8.4 KB in 0.11.0, 23.4 / 8.2 KB in 0.10.0; it was 13.0 KB / 4.8 KB in 0.9.x, before owner scopes, keyed list reconciliation and
glitch-free updates were added) — still well under React's `react-dom` alone. The hand-written
counter above pulls `signal`/`effect`/`h`/`mount` and tree-shakes to 6.0 KB; the same counter
written as a `.clarity` component and compiled ships **4.6 KB min / 1.8 KB gzip**. (Solid is measured via `solid-js/h` without its
compiler; idiomatic compiled Solid is usually a little smaller.)

## 0.10.0 vs 0.9.1 (same machine, N=5,000, median of 7, jsdom)

| version | create | updateAll | update10 | clear |
|---------|-------:|----------:|---------:|------:|
| 0.9.1   | 115.2 | 14.8 | 2.1 | 33.5 |
| 0.10.0  | 122.9 | 18.0 | 2.0 | 34.9 |

0.10.0 trades a little raw speed (create +7%, updateAll +22%) for correctness: effects inside
`<when>`/`<list>` are now disposed, keyed lists move nodes instead of re-appending, and updates are
glitch-free. The tables below were measured with 0.9.x on a faster machine and are kept for the
framework-to-framework comparison.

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
- **Clarity ships the least code.** A compiled counter is 1.8 KB gzipped — Clarity's whole
  runtime (8.5 KB gzip) is still about the size of Solid's counter and a fraction of React's.
- **`create` and `clear` are close** across all three — that work is dominated by raw DOM
  node creation/removal, where the framework adds little overhead.

## Honest framing

Solid is a mature, compiler-optimized framework and beats Clarity.js on raw update speed.
Clarity's pitch was never "fastest renderer" — it's an **AI permission-aware** framework
(`ai:readable` / `ai:actionable` / `ai:forbidden`) that *also* happens to land in the
fine-grained-reactivity performance tier with a very small runtime. These benchmarks back
the "small and fast enough to not be a reason against it" claim — not a "#1 in every
column" claim. Re-run them and see for yourself.
