# Benchmarks

- [`speed/`](speed): the same keyed table of rows in Clarity.js, Solid, Svelte, Vue, Preact and React, each
  built with its own compiler and timed in a real browser over nine operations (create, replace, update,
  select, swap, remove, create 10,000, append, clear), with memory and the size of each app.
- [`sizes/`](sizes): what each framework ships for the same counter, and two renderers for the same lit cube.
- [`js-framework-benchmark/`](js-framework-benchmark): the entry for krausest/js-framework-benchmark, ready to
  send once the release it names is on npm; the benchmark's own keyed checks are run against it here.

The results, and how they were measured, are in [`../BENCHMARKS.md`](../BENCHMARKS.md). Each folder has its
own `package.json` with the versions pinned; change them and run again.
