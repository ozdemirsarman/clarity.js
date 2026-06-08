# Clarity.js benchmarks

Reproducible micro-benchmarks comparing **Clarity.js** with **Solid** and **React** on
(1) update/render performance and (2) bundle size.

> These are honest, directional numbers — not a marketing claim. Clarity.js is early
> and experimental. Run them yourself and read the caveats.

## Run them

```bash
cd benchmarks
npm install
npm run bench      # performance (default N=5000, RUNS=7)
npm run size       # bundle sizes

# vary the workload
N=10000 RUNS=7 npm run bench
N=1000  RUNS=9 npm run bench
```

## What's measured

### Performance (`bench.mjs`)
A js-framework-benchmark–style workload, run in **jsdom** so all three frameworks
execute in one identical environment:

| phase | meaning |
|-------|---------|
| `create`    | build N rows and mount into an empty container |
| `updateAll` | change the label of every row |
| `update10`  | change the label of every 10th row |
| `clear`     | remove all rows |

Each framework uses its **idiomatic** update path:

- **React** — state array + reconciliation, committed synchronously with `flushSync`.
  Rows are wrapped in `React.memo`, so unchanged rows skip re-render (this is fair to
  React — without it React looks worse).
- **Solid** — `createStore` (fine-grained), per-cell updates inside `batch`.
- **Clarity.js** — one `signal` + `effect` per row (fine-grained), updates inside `batch`.

### Bundle size (`size.mjs`)
A minimal counter app per framework, bundled with esbuild (`--bundle --minify`,
production). Reports minified and gzipped bytes. Also reports Clarity's full runtime
(all features, no tree-shaking) for reference.

## Caveats — read before quoting any number

1. **jsdom is not a real browser.** There is no layout, paint, or V8 JIT warmup the way
   Chrome has. Absolute times are slower and less representative than a browser. What
   this isolates is the **relative cost of each framework's update model** in one
   controlled environment. For browser-grade numbers, the upstream
   [js-framework-benchmark](https://github.com/krausest/js-framework-benchmark) is the
   reference.
2. **Micro-benchmark, not an app.** Real apps have routing, async data, conditionals,
   nested components — none of that is here.
3. **Bundle fairness.** Clarity's counter number benefits from tree-shaking (a counter
   pulls only `signal`/`effect`/`h`/`mount`). Solid is measured via its `solid-js/h`
   runtime without its compiler, so idiomatic compiled Solid is usually a bit smaller.
   React is the standard `react` + `react-dom/client` pair.
4. **Clarity.js is experimental.** Treat results as a snapshot, not a guarantee.

See [`../BENCHMARKS.md`](../BENCHMARKS.md) for the recorded results and interpretation.
