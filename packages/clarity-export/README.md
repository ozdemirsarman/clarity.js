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
- **the sound**: the clips the scene's sound code makes from numbers while the scene is played, written out as files;
- **the code**: the scene's own JavaScript (its rules, what moves the picture each frame, the component's loop, the
  page's bindings and events) carried to GDScript by rule (`js2gd`). Nobody writes it by hand.

Then it is held to the JavaScript. The scene is played in Node, without a browser, from a seed: its page with the
components in it and every file they reach, as they are, given every click its markup listens for, every key its
handler knows, touches on the scene, its states and dialogs, the window resized and put away, and time. After every
step each binding's value, what the page hands its components, every call on the camera and on the audio and the
numbers the code changes on what it draws are written down (`play-trace.json`). In Godot, headless, the game itself
is given the same steps (`addons/clarity_import/play_test.gd`) and every value is compared. Nothing of this is written
for a scene. The report says what was proven and what was not, and names the carried functions the play never entered.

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

The game's own Godot files are made from templates (`godot/templates/`), none of them by hand:

- **the host** (`<scene>_game.gd`): the page, the components in it and the scene the one with a `<Scene>` holds, tied
  together and started. Its check for a machine nobody sits at, `<game> -- --shot=<png> [--at=5.3] [--run=5]
  [--state=tr,cinema]`, counts the pictures a second if asked, then starts the page again on a clock of its own and
  steps it 1/120 s at a time, so a picture of a moment is the same every time; the states it found can be switched on.
- **the gamepad** (`<scene>_pad.gd`): the page listens for keys and touches, so each button is one of its keys (or a
  click on one of its parts) and the stick and the d-pad hold its arrows. The page's keys suggest it: the arrows,
  Space (or Enter) on A, the key or button that pauses on Start. What the source cannot say is written in the scene's
  `clarity.export.json`, button by button over the suggestion; the report lists the page's keys no button reaches:

  ```json
  { "pad": { "X": "x", "Y": "c", "Select": "click as/foot/console/actions/drive", "stick": ["ArrowLeft", "ArrowRight"] } }
  ```
- **the game** (`game.tscn`): the host, with the scene under it.

## Status

Stage 5 of 7. Three scenes export with no GDScript by hand. Rose Meridian (`boreal`, one of eight scenes that share
one `Viewer`) with nothing said by hand at all: its page only hands on to a component and is read as that component;
896 steps of play (171.5 s), 48,312 values and calls compared in Godot, none differ. Its picture in Godot was looked
at beside the browser's: 0.1% of the scene's pixels are more than 32 of 255 from the browser's (2.0% with its page).

Breakwater Run, a scene written another way, exports with no GDScript by hand: 642 steps
of play (165.0 s: a race to its end, the best time kept, the page made again, the best time read back), 62,305 values
and calls compared in Godot, none differ. What its making functions hold (the sections of the port, the parts of a
car) is taken from the play (`made.json`), because the code that built them is not carried; `pilot/breakwater/` holds
its app id and one pad button. The looks a worked-out class gives a part are carried (the rev gauge's bars lit one
by one). It is drawn through its lens (`clarity_lens.gd`, the scene's `Lens` node): the scene as light, its glow, and
the film curve over the whole picture. The scene's picture has 0.4% of its pixels more than 32 of 255 from the
browser's (2.8% when each shader took the curve of its own pixels). In Godot's editor, where the lens does not run,
the shaders still do that.

Afterglow Skate exports with nothing about the scene written by hand; its host, gamepad and `game.tscn`
are made by the command, and so are the trace that holds its code to the JavaScript and the Godot test that plays it:
826 steps and 10,668 frames of uneven length (167.9 s of the game's own time), 55,674 values and calls compared, none differ. In `pilot/skate/clarity.export.json` are
left the pad's buttons the source cannot say, the app's id, and one test of the scene's own (the clips playing for
real through Godot's players). A value of the scene written in that file would win over the one found, and the report
would say so: a thing for the tool to learn. Not published yet.

`"play": { "seed": 7, "actions": 400 }` in that file plays another walk, or a longer one.

## Needs

Node 20+, Chrome (the one installed; nothing is downloaded) and Godot 4.6+ (`--godot <path>`, `GODOT`, or on the
`PATH`). Without Godot the project is still written; the report says it was not tested.

## Layout

| Folder | What |
| --- | --- |
| `src/` | the command (`godot.js`, `cli.js`) |
| `src/discover.js` | what the scene is, from its source: its files, names, what to keep, its sound |
| `src/host.js` | the game's own Godot files: the host, the gamepad (suggested by the page's keys), `game.tscn` |
| `tools/` | engine-neutral: the scene's own page (`build-page`), the page tried in Node (`discover-page`), the dumps (`dump`, `dump-ui`), the code lifted out of components (`component-of`), the scene played and written down (`trace-play`, with the audio and the frame loop that stand in for it: `play-audio`, `play-loop`) |
| `godot/tools/` | `js2gd` (JavaScript → GDScript), `translate` (GLSL → Godot shaders), `build` (the project's files) |
| `godot/runtime/` | GDScript copied into the project: JavaScript's habits (`js.gd`), the renderer's stand-ins (`clarity.gd`), audio, the page runner |
| `godot/addon/` | the importer that builds the scene and the page inside Godot, and the test that plays the game by the trace (`play_test.gd`) |
| `godot/templates/` | what the game's own files are made from, and the export presets |

MIT
