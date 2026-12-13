# @clarity-js/export

What is made with Clarity.js, carried into game engines. Godot first; Unity and Unreal later, from the same
in-between files.

```
clarity export godot <scene folder> [--out folder] [--no-check] [--compare]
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

## Status

Stage 1 of 7: the pilot's steps (Afterglow Skate) as one command. What the pilot knew about one scene by hand still
comes from a `clarity.export.json` beside it (`pilot/skate/`); stage 2 finds it in the scene itself. Not published yet.

## Needs

Node 20+, Chrome (the one installed; nothing is downloaded) and Godot 4.6+ (`--godot <path>`, `GODOT`, or on the
`PATH`). Without Godot the project is still written; the report says it was not tested.

## Layout

| Folder | What |
| --- | --- |
| `src/` | the command (`godot.js`, `cli.js`) |
| `tools/` | engine-neutral: the dumps (`dump`, `dump-ui`, `dump-sound`), the code lifted out of components (`component-of`, `camera-of`), the traces |
| `godot/tools/` | `js2gd` (JavaScript → GDScript), `translate` (GLSL → Godot shaders), `build` (the project's files) |
| `godot/runtime/` | GDScript copied into the project: JavaScript's habits (`js.gd`), the renderer's stand-ins (`clarity.gd`), audio, the page runner |
| `godot/addon/` | the importer that builds the scene and the page inside Godot |

MIT
