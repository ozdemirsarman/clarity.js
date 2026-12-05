# CLI Reference

The `clarity` CLI compiles and checks `.clarity` files from the command line.

```
clarity <command> [target]
```

---

## Commands

### `clarity dev [directory] [--port N] [--open]`

Starts the Clarity development server with live reload.

```bash
clarity dev                       # serve cwd on port 3000
clarity dev ./my-app              # serve ./my-app
clarity dev ./my-app --port 8080  # custom port
clarity dev --open                # open browser automatically
```

Features:
- Compiles `.clarity` files on-the-fly as JavaScript responses
- Serves `clarity-runtime.js` and `clarity-router.js` automatically
- Watches `.clarity`, `.css`, `.html` for changes → live reload via SSE
- Injects a tiny reconnecting client script into HTML responses
- No bundler required

---

### `clarity build <file | directory>`

Compiles one `.clarity` file or all `.clarity` files in a directory to `.js`.

```bash
clarity build Counter.clarity
# → emits Counter.js

clarity build src/
# → emits src/*.js for every .clarity file in src/
```

Output file is placed next to the source with the same name and `.js` extension.

---

### `clarity deploy [--dry-run] [--name <name>] [--dir <folder>] [--no-build] [--server <file>]`

Builds the app and puts it on Cloudflare Workers.

```bash
clarity deploy                 # build, sign in if nobody is, upload; prints the address
clarity deploy --dry-run       # everything but the upload (nobody needs to be signed in)
clarity deploy --name shop     # https://shop.<your subdomain>.workers.dev
clarity deploy --no-build      # what is already in the build folder
```

- **A page** (the default): `npm run build` (or `npx vite build` when there is no such script), then `dist` is served
  as static assets. An address that is no file gets `index.html`; where the build made a `404.html`, that.
- **An app with a server** (`src/server.js` and `@clarity-js/ssr`): `clarity build --adapter cloudflare`, then the
  worker answers and `dist/client` is served beside it.
- `wrangler.jsonc` is written at the project's root if there is none, and left alone if there is. Commit it:
  Cloudflare's own builds and a "Deploy to Cloudflare" button read the same file.
- The upload is Cloudflare's tool, `wrangler` (run with `npx`), with its own sign-in: a browser the first time, or
  `CLOUDFLARE_API_TOKEN` in the environment. Clarity never sees the key.
- Other hosts (Netlify, Vercel, GitHub Pages, itch.io, your own server …): `clarity ship <target>`.

---

### `clarity model <file.solid> [--out <file.glb>] [--picture <file.png>] [--detail 96] [--json]`

A solid said in a few lines → a checked `.glb`, and a picture of it from four sides. (The project needs
`@clarity-js/gl`.) `-` in place of the file reads the text from stdin.

```
// lantern.solid
base  = cylinder 0.6 0.15 | color #3b3f46
post  = box 0.08 1.2 0.08 | at 0.4 0 0.4 | mirror xz | on base top -0.02 | color #3b3f46
glass = sphere 0.38 | on base top 0.1 | color #ffd27a
roof  = cone 0.75 0.5 | on post top -0.02 | color #b3402f
expect pieces 2
base + post + glass + roof
```

```bash
clarity model lantern.solid --picture lantern.png
```

- **Shapes:** `sphere r` · `box w h d` · `cylinder r h` · `cone r h` · `torus ring tube` · `capsule length r` ·
  `ellipsoid rx ry rz` · `octahedron r` · a part's name · `( … )`
- **After a `|`:** `at x y z` · `turn x y z` (degrees) · `scale s` · `round r` · `shell t` · `mirror xz` ·
  `repeat px py pz count` · `twist degrees` · `color #rrggbb` · `on part top|bottom|left|right|front|back [gap]` ·
  `center part` · `smooth k` (on shapes joined in brackets)
- **Joined:** `a + b` · `a - b` (cut) · `a & b` (what both share), with a space on both sides
- **Expected:** `expect pieces 1` (the default) · `expect holes 4` · `expect volume > 2` · `expect clearance a b >= 0.1`

The solid is checked before anything is written: closed, in as many pieces as expected, with the holes expected.
What is wrong is said with where it is and what would mend it, the exit code is 1, and no `.glb` is written (the
picture is, where one was asked for). `--json` prints `{ ok, problems, report, out, picture }` for a tool.
A corner is as sharp as the grid is fine (`--detail`, 32 to 256 cells along the longest side).

---

### `clarity gpu-check <url>`

Draws the scene of a running application with WebGL2 and with WebGPU at the same moment, in a
real browser, and compares the two pictures. A shader the GPU refuses is reported with its
material, its stage, and the file and line it is written on.

```bash
npm run dev
clarity gpu-check http://localhost:5173/
clarity gpu-check http://localhost:5173/ --frame 120 --out artifacts/scene
clarity gpu-check http://localhost:5173/ --replay tests/replays/pour.json --frame 120
clarity gpu-check http://localhost:5173/ --scene main --viewport 1440x900 --dpr 1 --threshold 8 --tolerance 0.002 --json
```

| Option | |
|---|---|
| `--scene <name>` | which scene, when the page has several: `<Scene name="…">`, or a CSS selector |
| `--frame <n>` | the picture after n steps of the clock; with `--replay`, after the first n frames of the tape |
| `--replay <tape.json>` | a recording from `recordPage()` or `recordSim()` to play first |
| `--dt`, `--warmup`, `--seed`, `--quality` | the length of a step, pictures drawn before the first step, the seed, a level for the quality dial |
| `--viewport <WxH>`, `--dpr <n>` | the page's size in CSS pixels, and real pixels for each |
| `--threshold <0-255>`, `--tolerance <0-1>` | how far a colour channel may be off, and the share of pixels that may be different |
| `--backends <list>` | `webgl2,webgpu` (default), or one of them |
| `--out <dir>` | write `webgl2.png`, `webgpu.png`, `diff.png` and `report.json` |
| `--json` | print the report as JSON and nothing else |
| `--timeout`, `--browser`, `--software`, `--headed` | seconds to be ready, the browser to use, draw on the CPU, show the window |

Exit code: 0 pass · 1 different · 2 shader-error · 3 unavailable · 4 fallback · 5 scene ·
6 not-ready · 7 replay · 8 error. Chrome, Chromium or Edge has to be installed; nothing of the
check is in the application's bundle. See the guide: https://clarity-js.com/docs/gpu-check

---

### `clarity check <file>`

Type-checks and lints a `.clarity` file without emitting output.
Reports parse errors, unknown identifiers, and structural issues.

```bash
clarity check src/App.clarity
# → ✓ No errors found
# → ℹ 42 tokens, 3 component(s)
# →   App — 2 state, 1 effects, render: yes
# →   Counter — 1 state, 0 effects, render: yes
```

---

### `clarity types <file>`

Generates a TypeScript `.d.ts` declaration file alongside the source.

```bash
clarity types src/UserCard.clarity
# → emits src/UserCard.d.ts
```

The generated file contains:
- Props interfaces (one per component with typed params)
- `declare function ComponentName(props?: PropsType): HTMLElement`
- Internals interface with `Signal<T>` and `Computed<T>` typed state
- JSDoc comments with `@ai:readable`, `@ai:actionable`, `@ai:forbidden` annotations

---

### `clarity ast <file>`

Prints the parsed AST as JSON. Useful for debugging the compiler.

```bash
clarity ast Counter.clarity
# → { "type": "Program", "components": [...] }
```

---

### `clarity demo`

Compiles a built-in Counter example and prints both source and output. A quick sanity check that the compiler is working.

```bash
clarity demo
```

---

### `clarity help`

Prints usage information.

```bash
clarity help
clarity --help
clarity -h
```

---

## Compiler API (from JavaScript/TypeScript)

You can also call the compiler programmatically:

```js
import { compile, tokenize, parse } from '@ozsarman/clarityjs';

const src = `
component Counter() {
  state count = 0
  render { <div>{ count }</div> }
}`;

// Compile to JavaScript
const { code, map, dts } = compile(src, {
  filename:   'Counter.clarity',   // for source maps and error messages
  runtimePath: './clarity-runtime.js',
  sourceMap:   true,               // emit V3 inline source map
  types:       true,               // emit TypeScript .d.ts string
});

console.log(code);  // generated JS
console.log(dts);   // TypeScript declarations

// Just tokenize
const tokens = tokenize(src);

// Just parse
const ast = parse(tokens, src);
```

### `compile(source, options)` options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `filename` | `string` | `'<anonymous>'` | Used in error messages and source maps |
| `runtimePath` | `string` | `'./clarity-runtime.js'` | Import path emitted in generated JS |
| `sourceMap` | `boolean` | `false` | Embed a V3 source map as a data URL comment |
| `types` | `boolean` | `false` | Generate TypeScript declarations |

### Return value

| Field | Type | Description |
|-------|------|-------------|
| `code` | `string` | Generated JavaScript |
| `map` | `object \| null` | V3 source map object (when `sourceMap: true`) |
| `dts` | `string` | TypeScript declarations (when `types: true`) |
| `ast` | `object` | Full AST (always available, useful for tooling) |
| `tokens` | `array` | Token stream (always available) |
