# Benchmarks

- [`speed/`](speed): the same keyed table of rows in Clarity.js, Solid, Svelte, Vue, Preact and React, each
  built with its own compiler and timed in a real browser over nine operations (create, replace, update,
  select, swap, remove, create 10,000, append, clear), with memory and the size of each app.
- [`sizes/`](sizes): what each framework ships for the same counter, and two renderers for the same lit cube.

The results, and how they were measured, are in [`../BENCHMARKS.md`](../BENCHMARKS.md). Each folder has its
own `package.json` with the versions pinned; change them and run again.
