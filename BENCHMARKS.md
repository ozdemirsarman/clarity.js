# Benchmarks

What the numbers on clarity-js.com come from, and how to get them yourself. Two folders:

- [`benchmarks/speed`](benchmarks/speed): the same table of rows in six frameworks, timed in a real browser.
- [`benchmarks/sizes`](benchmarks/sizes): what each framework ships for the same counter and the same 3D cube.

## Speed in Chrome

Measured on 2 December 2026: Clarity.js 1.10.0, Solid 1.9.20, Svelte 5.59.2, Vue 3.5.46, Preact 11.2.0,
React 19.3.1. Chrome 158, headless, on an Apple M4 Max (16 cores, 48 GB), macOS. Each app is built by Vite
for production with its framework's own compiler (Clarity's Vite plugin, babel-preset-solid,
svelte/compiler, Vue's SFC compiler), and each is written the way its framework's documentation writes a
keyed list: one array of rows in state, replaced on each change.

Milliseconds, the median of 15 runs, each run in a fresh page after five warm-up rounds. The clock runs
from the click until the framework's work is done and the browser has styled and laid out the result
(paint is the same table in every app and is left out). The short operations are timed with the CPU
slowed four times by Chrome, as js-framework-benchmark does, so they are not lost under the clock's
resolution. After every operation the table is read, so an app that did less than asked, or put work off,
fails instead of looking fast. Lower is better.

| | Clarity.js | Solid | Svelte | Vue | Preact | React |
|---|---:|---:|---:|---:|---:|---:|
| Create 1,000 rows | 13.6 | 13.2 | **13.0** | 13.8 | 17.7 | 15.3 |
| Replace all 1,000 rows | 18.0 | 16.2 | **15.1** | 15.3 | 20.5 | 18.1 |
| Update every 10th row (CPU ÷4) | 9.5 | 15.9 | **8.0** | 9.5 | 9.0 | 9.3 |
| Select a row (CPU ÷4) | 2.3 | **0.7** | 1.9 | 2.7 | 1.6 | 2.3 |
| Swap two rows (CPU ÷4) | 6.5 | **5.9** | 6.5 | 7.6 | 6.1 | 54.1 |
| Remove a row (CPU ÷4) | 6.1 | **5.4** | 6.3 | 7.1 | 5.9 | 7.1 |
| Create 10,000 rows | 176.1 | 163.0 | **144.5** | 158.7 | 200.5 | 292.4 |
| Append 1,000 rows to 1,000 | 17.8 | **14.2** | 14.8 | 16.5 | 21.6 | 18.1 |
| Clear 1,000 rows (CPU ÷4) | 9.1 | **6.6** | 7.5 | 6.7 | 7.4 | 10.4 |
| **Geometric mean of the slowdowns** | 1.33 | **1.10** | 1.17 | 1.30 | 1.33 | 1.86 |

The last row is how js-framework-benchmark sums up: for each operation, each app's time divided by the
fastest app's, then the geometric mean of those ratios (1.00 would be the fastest at everything).

| JS heap after garbage collection | Clarity.js | Solid | Svelte | Vue | Preact | React |
|---|---:|---:|---:|---:|---:|---:|
| Page ready | 1.88 MB | 1.87 MB | 1.98 MB | 2.07 MB | 1.95 MB | 2.30 MB |
| With 1,000 rows | 4.35 MB | 3.10 MB | 3.41 MB | 4.03 MB | 4.35 MB | 4.48 MB |

| The whole table app, gzipped | Clarity.js | Solid | Svelte | Vue | Preact | React |
|---|---:|---:|---:|---:|---:|---:|
| | 4.8 KB | 4.9 KB | 17.3 KB | 22.8 KB | 7.6 KB | 67.7 KB |

All of it, with every run, is in
[`benchmarks/speed/results/2026-12-02-m4max-chrome158.json`](benchmarks/speed/results/2026-12-02-m4max-chrome158.json).

### What it shows

- **Clarity.js is in the pack, not at its head.** Solid and Svelte are faster overall; Clarity.js is level
  with Vue and Preact, and well ahead of React, which loses on swapping rows (its reconciliation moves
  every row in between) and on creating 10,000.
- **Where Clarity.js loses most is selecting a row**: every row's class depends on which row is selected,
  so a selection runs one small update per row, 1,000 of them. Solid has a primitive for exactly this
  (`createSelector`), which wakes only the two rows whose answer changed; Clarity.js has none yet. Creating
  10,000 rows and appending are the next places to look.
- **It ships the least code with Solid**: the whole app is 4.8 KB gzipped.

### What it does not show

- **One machine, one browser.** An M4 Max is far faster than most phones; Safari and Firefox were not run.
  The run is a command (below): run it on yours.
- **A table of rows is one shape of work.** It is the shape of lists, feeds and grids; it says nothing of
  animation, 3D, forms or server rendering.
- **Idiomatic, not tuned.** Each app is written as its documentation would write it; any of them can be
  made faster by hand.

### Run it

```sh
cd benchmarks/speed
npm install
npm run build
CHROME="/path/to/chrome" RUNS=15 node run.mjs      # writes results/latest.json
```

`ONLY=clarity,solid` runs some of them. The browser is driven with Playwright, from the repository's own
dependencies.

## Sizes

[`benchmarks/sizes`](benchmarks/sizes) builds the same counter in seven frameworks and the same lit cube in two
renderers, each with its own compiler, and gzips them: Clarity.js 1.10.0's counter is 2.0 KB, Solid's 3.2 KB,
React's 66.8 KB; a lit cube with `@clarity-js/gl` 1.5.0 is 24.2 KB, with three.js 125.6 KB. The site reads its
numbers from that folder's `results.json`.

## Before

Until 1.10 this file held numbers from a harness that ran Clarity.js 0.9, Solid and React in jsdom, a
document with no layout and no paint. They told the relative cost of each update model at best, and they
are in the repository's history.
