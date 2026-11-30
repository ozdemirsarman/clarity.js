# What each framework ships

The same counter in seven frameworks, and the same lit cube that turns in two renderers.
These are the numbers clarity-js.com quotes; this folder is how to get them yourself.

```sh
cd benchmarks/sizes
npm install
npm run measure
```

Measured on 2026-11-30 (`results.json`):

| A counter: one button, one number | gzip |
|---|---|
| Clarity.js 1.0.0 | 2.0 KB |
| Solid 1.9.20 | 2.7 KB |
| Preact 11.2.0 | 5.4 KB |
| Svelte 5.59.2 | 14.4 KB |
| Alpine 3.17.5 | 19.3 KB |
| Vue 3.5.46 | 21.6 KB |
| React 19.3.1 (with react-dom) | 66.8 KB |

| A lit cube that turns | gzip |
|---|---|
| Clarity.js 1.0.0 with `@clarity-js/gl` | 23.7 KB |
| three.js 0.187.0 | 125.6 KB |

## How

Every app (`apps/`) is built the same way: Vite's production build, minified, one file, then
`gzip -9`. Each framework's own compiler is used where it has one. The versions are pinned in
`package.json`; change them and run it again.

## What these numbers are, and are not

- **They are a floor, not a slope.** A counter shows what a page pays before it does anything.
  A compiled framework (Clarity.js, Solid, Svelte) adds a little code for every component it
  compiles; a runtime framework (React, Vue, Preact, Alpine) has paid most of its cost already.
  On a large app the gap narrows.
- **Size is not speed.** Nothing here says how fast anything updates. Solid is faster than
  Clarity.js at raw updates (`../README.md`).
- **Alpine is counted whole**, because it reads its components from the page's markup: there
  is nothing to compile away.
- **The cube is the smallest fair scene:** one lit mesh, one light, a camera, a frame loop.
  three.js is one module that a bundler can only partly shake; `@clarity-js/gl` is written so
  that a page carries what it uses. A scene that uses everything in `@clarity-js/gl` carries
  156 KB.
- React is measured with `react-dom`, which is how it is used in a browser.
