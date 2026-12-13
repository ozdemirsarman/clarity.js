# @clarity-js/export

What is made with Clarity.js, carried into game engines. Godot first; Unity and Unreal later, from the same
in-between files.

```
clarity export godot <scene folder> [--out folder] [--no-check] [--compare]
clarity export godot <scene folder> --discover      # only what was found in the scene (no Chrome, no Godot)
```

A scene becomes a Godot project that opens and plays:

- **the picture**: the running scene is written down in Chrome (meshes with every attribute, the materials' two
  programs and their uniforms, the pictures, the tree, the camera) and each material becomes a Godot shader by rule;
- **the page around it**: the words, panels and buttons as the browser laid them out, built as Godot's own interface
  nodes, with the page's other states (paused, another language…) measured as what brings them about;
- **the sound**: the clips the scene's sound code makes from numbers, written out as files;
- **the code**: the scene's own JavaScript (its rules, what moves the picture each frame, the component's loop, the
  page's bindings and events) carried to GDScript by rule (`js2gd`). Nobody writes it by hand.

Then it is held to the JavaScript: the scene's code is run in Node and every value it gives is written down; the same
steps run in Godot, headless, and every value is compared. The report says what was proven and what was not.

What the scene is comes from the scene itself, and the report says where each thing was found:

- **its code**: the page reaches its files by import; js2gd carries the components and the page, and then, file by file,
  what their kept code reaches. A file the kept code never reaches is not carried (Afterglow Skate imports another
  scene's `craftSolid.js` for its meshes, which were carried as data). What to keep of a file is what the function
  another file calls gives back, but not a promise (`ready`: the pictures it waits for were carried as data).
- **its names**: the scene's folder, each file's own name (`rider.js` → `SkateRider`), and the title and colour of
  its `<Scene label background>`.
- **its page**, tried in Node: every click and key it listens for, twice on a fresh page. What changes a class or the
  page's language and puts it back is a state, called by what it flips (`settings.paused` → `paused`); the state that
  changes what the page hands the scene pauses it for the dump. A `<dialog>` a click opens comes now and then, with
  the button that closes it; a `<when>` there only before the page is live is the loading poster.

## Status

Stage 2 of 7. Afterglow Skate exports with nothing about the scene written by hand: the same project as stage 1, the
same six Godot tests passing. Still by hand until stages 3 and 4, in `pilot/skate/clarity.export.json`: the game's own
Godot files (the host, the pad, the tests), the traces' timelines and the app's id. A value of the scene written in
that file would win over the one found, and the report would say so: a thing for the tool to learn. Not published yet.

## Needs

Node 20+, Chrome (the one installed; nothing is downloaded) and Godot 4.6+ (`--godot <path>`, `GODOT`, or on the
`PATH`). Without Godot the project is still written; the report says it was not tested.

## Layout

| Folder | What |
| --- | --- |
| `src/` | the command (`godot.js`, `cli.js`) |
| `src/discover.js` | what the scene is, from its source: its files, names, what to keep, its sound |
| `tools/` | engine-neutral: the scene's own page (`build-page`), the page tried in Node (`discover-page`), the dumps (`dump`, `dump-ui`, `dump-sound`), the code lifted out of components (`component-of`), the traces |
| `godot/tools/` | `js2gd` (JavaScript → GDScript), `translate` (GLSL → Godot shaders), `build` (the project's files) |
| `godot/runtime/` | GDScript copied into the project: JavaScript's habits (`js.gd`), the renderer's stand-ins (`clarity.gd`), audio, the page runner |
| `godot/addon/` | the importer that builds the scene and the page inside Godot |

MIT
