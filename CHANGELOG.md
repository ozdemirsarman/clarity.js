# Changelog

All notable changes to Clarity.js are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).
Clarity.js uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### The site and the skill say what 1.19 to 1.23 brought
- **clarity-js.com**: a new guide for iOS and Android apps on `@clarity-js/mobile` and `clarity mobile`; content an agent
  fills (1.19) on the event line's page; the renderer's 1.8 on the graphics page; the new names in the API reference;
  `@clarity-js/mobile` and the rest of the packages on Packages. Compare says what has come up to 1.23 and what is being
  worked on now. The version in the bar, the badge and the footer is read from package.json.
- **`llms.txt` and the skill** have a section for the phone app (34), and `check-skills` holds what they import from
  `@clarity-js/mobile` to what it exports. An installed 1.23.0 carries the skill from before this.
- Fixed on a phone: the showcase's runner no longer makes the page wider than the screen.

### `clarity export godot`: stage 6 begins, every scene counted (`@clarity-js/export`, not published yet)
- **All 38 scenes of the site were tried with `--discover`** (Node only): in five nothing stands in the way (Afterglow
  Skate, Breakwater Run, Rose Meridian, and now known: Sounding Line and Sunspool Relay, not exported yet).
- **The gap the most scenes met first is closed: a component's `action`.** 23 of the 38 have one, in their page or in
  the Studio nine of them share, and the script did not read as JavaScript for it. An `action x(…){…}` is carried as the
  function it is. So is a script beside a `style{}` block (it is left out: the browser measured the page with it), and a
  `computed` written in brackets (`computed picture=({a,b})`) keeps its closing one. The nine workshops' pages are read as
  the Studio they hand on to. None of the 23 exports yet: what stood behind it is said now, file by file.

### `clarity export godot`: the lens (`@clarity-js/export`, not published yet)
- **A scene drawn through a lens is drawn through one in Godot.** `createLens()` adds the scene's light up first,
  lets what is brighter than white glow, and takes the film curve of the sum. Until now each shader took the curve
  of its own pixels and there was no glow: where lights lie over each other they came out wrong. The exporter now
  puts a `Lens` node in the scene (`clarity_lens.gd`), beside its camera: the scene is drawn as light into a viewport
  that holds it (`use_hdr_2d`), the glow goes down its chain of smaller pictures and up again, and one step over the
  whole picture takes exposure, film curve, vignette and grain. Its three shaders (`lens/`) are the steps of
  `packages/clarity-gl/src/fx.js`; a test holds the glow's to that source word for word. Its numbers are the ones found in
  the scene and can be changed on the node, also while it runs. A lens's own `passes` are still not carried (the
  report says so).
- **Measured against the browser's picture** (a Mac, Godot 4.6.3, 1280×800, the scene alone; a pixel counts when it is
  more than 32 of 255 away): Breakwater Run 0.4% (2.8% before). The lamps' halos and the tail lights' red on the wet
  road, both off before, match; what is left is edges and the lettering on the containers. With its page at rest 2.4%
  (4.0% before). All three scenes play as before (0 differ), and Afterglow Skate and Rose Meridian, which have no
  lens, are the same pixel for pixel.
- **In Godot's editor** no lens runs, and the shaders take the curve of their own pixels as before (the same picture
  as before, pixel for pixel). Checked by a script: the glow is of the picture being shown, not of the one before it;
  the pictures follow the window's size; with the node taken away the window draws the scene by itself again. It
  costs: 300 pictures a second against 375 on that Mac with nothing holding it back. Forward+ and Mobile were not tried.

### `clarity export godot`: the picture, looked at (`@clarity-js/export`, not published yet)
- **Rose Meridian's dark sky, found.** Godot's Compatibility renderer takes the colour a shader writes to linear
  light and back by two short formulas (`srgb_to_linear` and `linear_to_srgb` in its
  `drivers/gles3/shaders/tonemap_inc.glsl`), and they do not undo each other: 51 of 255 comes back as 50, 13 as 8,
  and anything under 7 as nothing at all. The aurora's glow is 904 faint splats added over each other; each came
  back as nothing, or as its red alone. Every shader the exporter writes now asks for the colour that comes back
  as the one meant (`clarity_screen_as_meant`: the second formula undone as it stands, the first by three steps of
  Newton). Measured in a scene made for it: sixteen layers of 4/255 added over black showed 0 and now show 64; a
  grey written as 0.2 showed 50 and now shows 51. Godot keeps ten bits a colour there, so a light fainter than one
  step of 255 still adds up.
- **Measured against the browser's picture** (a Mac, Godot 4.6.3, 1280×800; a pixel counts when it is more than
  32 of 255 away). Rose Meridian, the scene alone: 0.1% of its pixels (29.3% before); its upper half averages
  119, 43, 93 (118, 42, 92 in the browser; 82, 25, 64 before). With its page, at 3.5 s: 2.0% (29.9% before).
  Breakwater Run at rest: 3.9% (4.2% before). Afterglow Skate: 600,000 of its 1,024,000 pixels moved, none by more
  than 32 (its dark colours are no longer darker). All three scenes play as before: 0 of the values and calls
  compared differ. The pictures were looked at as well as measured, for the first time.
- **What a class that is worked out makes of a part.** A class the markup works out (`class={…}`) and no state
  of the page explains: the play says which values it took, and `dump-ui` gives the part each in turn, its clock
  held still, and writes down how it looks then (`classes` in `page.json`: its colours, or its picture where it is
  one; pictures that are the same to the byte are kept once). `page_import.gd` lays the pictures beside the part's
  own (`Class_0` …) and the page's runtime puts on the one its binding says, for each row of a list. Breakwater
  Run: the 20 bars of the rev gauge under their six classes (120 pictures taken, 24 kept), the words of the shift
  call (cream, or green for a perfect one), the touch button for shifting in its two colours. In Godot: one bar given each
  of the six shows six different pictures; a class the play never gave leaves it as it was; the whole gauge lit is
  17 pale bars, 2 green, 1 red (read off the picture). A class that brings one of the page's states about is left
  to that state: Afterglow Skate's picture is the same pixel for pixel.
- **Fixed on the way.** `dump-ui` found a part again by a class it gave it; a part whose class the markup works out
  has its classes written anew whenever that changes, and lost it: 18 of the gauge's 20 bars had no picture at
  all. The number is an attribute now.
- **Not there yet:** Rose Meridian's slider is Godot's own, not the page's look of one. Nobody
  has played any of the three with a gamepad.

### `clarity export godot`, stage 5, second half: Rose Meridian (`@clarity-js/export`, not published yet)
- **A third scene, with nothing said by hand at all.** Rose Meridian (the folder `boreal`: an aurora over a lake,
  one of eight scenes of the site that share one `Viewer`) exports with one command and no file of its own. In
  Godot the game was given the play's 896 steps (171.5 s of its own time): 40,276 values of the page, 6,381 calls
  on the camera, 980 on the audio and 675 things the code changes on what is drawn compared, none differ (the
  largest gap 2e-16). Changed by hand in the carried code, each of these made the test fail: how far the view
  turns (0.205 to 0.206), which row of the list a click means, the slider's value, the keys 1 to 3, a notch of the
  wheel, two fingers moved apart.
- **A page that only hands on is read as the component it draws** (`src/wrapper.js`). The scene's page works out a
  few things and draws one component with them (`<Viewer design={design} factory={createStage} poster={poster}/>`);
  the markup, the state, the keys and the component that holds the `<Scene>` are all in that component. Such a
  page is read as the component's script and markup in the page's place, each thing it is handed a name of the
  page's (`const factory=(createStage)`), its imports found from where the page is. Clarity names a component's
  parts from the component's own root, so the parts read this way are the ones the browser stamps. Only a page
  that hands on and nothing else is read through (no state, effect or `onMount` of its own); where it cannot be,
  the report says why. A page with markup of its own around a component with markup is still not carried.
- **More of a page is carried:** a click on a row of a `<list>` (the function is told which row; the play clicks
  every row, and one that is `disabled` only when its own row says so); an `<input type="range">` (the play sets it
  to values between its ends, in its steps; in Godot it is a slider a person moves, and what the page puts in it
  shows); the wheel, and two fingers, on the layer over the scene; that layer asked how large it is (`clientWidth`,
  `getBoundingClientRect()`: the window); a `computed` over several lines; `<Primitive object={stage.root}/>`.
- **Keys a handler only asks about** (`/^[1-3]$/.test(k)`, `k.startsWith('arrow')`, `['a','d'].includes(k)`) are
  found by trying a keyboard's keys on what it asks; they are played, and the gamepad's suggestion has them (the
  fourth arrow). Before, only the keys a handler names were played: the keys 1 to 3 could be carried wrongly and
  the test still pass.
- **The title** of a scene that writes its name nowhere (no heading written out, no `<Scene label>`) is the page's
  `<h1>` as it first shows: "Rose Meridian".
- **js2gd:** a call that hands a function of another of the scene's files what the kept code was itself handed
  (`view(api, …)` inside `update(state, api)`) is kept, and that file carried. Before, such a call was taken for
  part of the making and left behind: the camera stood still, and the play test said so (6,960 calls on the camera
  in the play, none in Godot). `/…/.test(text)` (Godot's RegEx; a regular expression used any other way is
  refused), `startsWith`, `endsWith`, `splice`; a table written out with its names asked by a name that came from
  elsewhere (`recipes[id]`); a thing taken out of a list may lack a field another item has (`design.toggle`).
- **A page made again has a new camera**, in the play and in Godot alike: what the code reads of a camera nothing
  has been asked of yet is the same in both (an angle of 50, a square picture), not what the dump left on Godot's
  node. The page asks it for its own angle again, as it does in a browser.
- **Held to the first half and to stage 4:** Breakwater Run and Afterglow Skate, exported again with the changed
  tools: every file made is byte for byte the one proven before, and in Godot the same counts as before, none
  differ (642 steps: 51,281 values of the page, 4,828 calls on the camera, 708 on the audio, 5,488 things drawn;
  822 steps: 43,514, 8,200, 994 and 3,750).
- **The picture, measured against the browser's:** Rose Meridian's aurora did not show in Godot at all (the upper
  half of the picture averaged 13, 12, 28 of 255; in the browser 118, 42, 92), though every number the code hands
  the shaders was right. Three things, each now carried by rule: light that is added (`blend: 'add'`) is added as
  it is whatever its alpha, as Clarity adds it (Godot adds it times its alpha, and a light is often written with
  alpha 0); orders that do not fit Godot's render priority (a sky at -5000, its glow at -4950, its curtains at
  -4900) keep their order among each other instead of all being cut off at -128 (a sky that writes no depth is
  drawn among the see-through things in Godot, and covered the light added before it); a depth written by hand
  (`w × .99991`: the far plane, a hair nearer, as WebGL counts depth) is said again as Godot counts it. After:
  the upper half averages 82, 25, 64, and 29% of the picture's pixels are more than 32 of 255 from the browser's
  (42% before). Breakwater Run's picture at rest is nearer too: 4.2% (5.2% before); Afterglow Skate's is the same
  pixel for pixel (its orders keep their order, it adds no light).
- **Not there yet** (as it stood; see the section above for the sky and the class): the slider is Godot's own, not
  the page's look of one. A strength `sky.js` falls back on where none is given (0.74) is never used by the play, so
  a change to it is not caught. Of Breakwater Run: the lens's glow.

### `clarity export godot`, stage 5, first half: Breakwater Run (`@clarity-js/export`, not published yet)
- **A second scene, written another way, is carried with no GDScript by hand.** Breakwater Run (a race: its loop in
  the page, a best time kept in `localStorage`, a lens, code from four other scenes' folders) exports with one
  command. In Godot the game was given the play's 642 steps (165.0 s of its own time: a race run to its end, the
  best time kept, the page put away and made again, the best time read back): 51,281 values of the page, 4,828
  calls on the camera, 708 on the audio and 5,488 things the code changes on what is drawn compared, none differ
  (the largest gap 5e-15). With `localStorage` made to forget, the test fails where the page is made again.
- **What a making function holds is taken from the play.** A function that builds part of a scene and hands back
  `{root, update, dispose}` holds on to nodes, lists and numbers its `update()` reads every frame. In Breakwater Run
  their making hangs on what the code that builds the meshes worked out (which section of the port got a lamp, the
  parts of a car another file made), and that code is not carried. So where js2gd cannot carry the making, the
  play writes down what each such function holds as it left it (`made.json`: a drawing object by its place under
  what the component draws, a thing two names hold kept as one thing), the function becomes a class that starts
  with `Clarity.made(…)`, and only its kept code is code. A thing held that another making function made (the car
  inside the vehicles) takes that function's file along. A file js2gd can carry whole is carried as before:
  Afterglow Skate's seven files are byte for byte what they were.
- **More of a page is carried:** `computed x=…` (a function, its uses calls), `effect{…}` (run when the component is
  made and when it is handed its props; one that reads the component's own state is refused), `<list>` (one part
  for all its rows; a binding on it gives a value for each row), a function written in the markup
  (`onGraphics={value=>…}`). A binding on a part that is not there (its `<when>` says no) is not worked out, as
  Clarity does not: it has no value.
- **What a page keeps between visits:** `localStorage` is a file in the game's own `user://` folder. The play of
  every scene now ends with the page put away and made again (`again`), and Godot reads what was kept from its
  file, not from what the run remembers.
- **The page is tried with the scene's own rules**, not with stand-ins for them: a page whose whole state is a run
  of the race is found as it is. A page without a `data-mode` is live when the part that is there only while it
  loads goes; a part that comes with the game and not by itself (the clock of a race, its result) is brought about
  in the browser as the play brought it about, and measured then; a part there is several of is told by its row.
- **js2gd, new rules:** `const {a, b} = x`; `.find()`; `Number.isFinite/isNaN/isInteger`; `Number(x)` of anything;
  `Array.from({length}, f)`, `Array.from(x)`, `Array.isArray`; `a || list[0]` with nothing at 0; `localStorage`;
  `location`, `new URLSearchParams`; `document.activeElement`; `import.meta.env`; a value of another carried file
  (`spacing` of `./race.js`); `x?.f()` after a plain call; a thing another file's function made and only its
  methods are called; a class of the file's own left behind.
- **The scene:** pictures painted in code (`rgba8`: a number plate drawn on a canvas); one mesh drawn with two
  materials; meshes and materials on nodes without a name; a stand-in's turn and size reach its node. A scene drawn
  through a lens (`createLens`) has the lens's exposure and film curve in each of its shaders; **its glow is not
  carried.** The game's title is the page's own `<h1>` where a `<Scene label>` is a sentence.
- **Held to stage 4:** Afterglow Skate with the changed tools: the same seven code files, host, gamepad and
  `game.tscn`, byte for byte; over 822 steps (161.7 s, now with the page made again) 43,514 values of the page,
  8,200 calls on the camera, 994 on the audio and 3,750 things drawn, none differ; the stage 4 project run with
  the new code and runtime draws the 5.3 s picture pixel for pixel as before.
- **Not there yet** (Boreal, the second scene of this stage, came after: above). Of Breakwater Run: the lens's glow; what a class that
  is worked out makes of a part (the rev counter's bars stay as they were measured); the look was not compared
  part by part (`--compare`): the whole 1280×800 picture at rest differs from the browser's in 5.2% of its pixels
  by more than 32 of 255. The trace looks at what is drawn every few steps, so a change of one metre in when a
  section of the port shows was not caught by it (a change in a turn or a place was).

### `clarity export godot`, stage 4: one trace for any scene (`@clarity-js/export`, not published yet)
- **The scene is played, not timed by hand.** `tools/trace-play.mjs` runs the page's script with the components in
  it and every file they reach, as they are (the rules, the per-frame code, the sound code), without a browser, and
  plays it from a seed by what a person can do as the scene itself says it: every click its markup listens for,
  every key its handler compares, touches, drags and swipes on the part that collects them, its states and dialogs,
  the window resized, out of focus and put away, and time; first each once, then a long walk at random, over frames of 1/120 s
  and of other lengths (60, 144, 30 and 90 pictures a second, a slow frame, a stalled one). A part that
  cannot be pressed just then (in a closed dialog, behind an open one, not there, disabled) is left alone. After
  every step it writes down each binding's value, what the page hands its components, the dialogs open, every call
  on the camera and on the audio, the voices playing, and every few steps the numbers the code changes on what it
  draws. It takes the place of Afterglow Skate's four timelines (rules, glue, world, page) and of its sound trace.
- **Godot plays the same steps on the game itself** (`addons/clarity_import/play_test.gd`, the same file for every
  export): `game.tscn` as the command made it, given the steps through the doors a person's input comes in by, on a
  clock of the test's own. No test is written for a scene any more.
- **The sound's clips are the ones the sound code makes while the scene is played**, so a scene needs no file of
  rules with `newRide` and `tickRide` for its sound to be carried.
- **The report names what the trace does not hold**: every carried function the play never entered (V8's own
  count), an event by its part.
- **Held to stage 3:** the same seven code files, byte for byte; the six clips byte for byte. Afterglow Skate over
  826 steps and 10,668 frames (167.9 s of the game's own time): 42,901 values of the page, 8,031 calls on the
  camera, 992 on the audio and 3,750 things on what is drawn compared in Godot, none differ (largest gap 7e-16);
  every part that takes a click was clicked. A number changed by hand in the carried
  sound code, and one in the rider's, each made it fail. The five tests written by hand still passed on the same
  project with their own traces; they, their four timelines, the sound's trace and dump, and the capture that stepped
  the rules by hand are taken out (twelve files). Still by hand for Skate: one test that plays the clips
  for real through Godot's players.

### `clarity export godot`, stage 3: the game's own Godot files, made (`@clarity-js/export`, not published yet)
- **The host, the gamepad and `game.tscn` are made from templates** (`src/host.js`, `godot/templates/`), with what was
  found in the scene: the page's class and files, the components in it and how each is made, the one that holds the
  `<Scene>` (it gives back `created` and `scene`), the sound's folder, the page's states. Afterglow Skate's
  `skate_game.gd`, `skate_pad.gd` and `game.tscn` are no longer written by hand; the hand ones are left unused, and
  the report says so.
- **The host's check is the same for every scene.** `<game> -- --shot=<png> [--at] [--run] [--state=tr,cinema]`: after
  the pictures a second are counted (`--run`), the page starts again on a clock of its own (`JS.manual`) and is
  stepped 1/120 s at a time, its own frame loop and timers included, instead of the ride's rules being stepped by
  hand. Any state the page has can be switched on first; a note says what the page says at that moment.
- **The gamepad is suggested by the page's keys**: the stick and the d-pad hold its arrows, A is Space (or Enter),
  Start is the key or the button that pauses (the page is tried for a second way into each state: P beside the
  pause button). What the source cannot say is written in the scene's `clarity.export.json` as `pad`, button by
  button over the suggestion (`"X": "x"`, `"Select": "click …/drive"`); a key the page does not listen for, or a part
  that takes no click, is said; the report lists the page's keys no button reaches.
- **Held to stage 2:** `game.tscn` is the hand one byte for byte; the gamepad says the same 645 keys and clicks as the
  hand one, in the same order, over 3,122 joypad events (every button, the d-pad overlapping, the sticks around the
  dead zone, a seeded stream). The rest of the project is stage 2's but for Godot's random node ids; the six Godot
  tests pass; the game's picture at 5.3 s is the hand host's to the pixel (its own picture without `--run` was 0.15%
  off that, the new one is not); 103.6–105.3 pictures a second against 103.5–108.5 for the hand host, the two run in
  turn.

### `clarity export godot`, stage 2: what the scene is, found in the scene (`@clarity-js/export`, not published yet)
- **Nothing about Afterglow Skate is written by hand any more.** The files, the names of their classes, what to keep of
  each, the scene's title and colour, its sound, the page's parts and states: all found in the scene itself, and the
  report says where each came from (the source, an experiment, or a file). `pilot/skate/clarity.export.json` keeps
  only what stages 3 and 4 take over: the game's own Godot files, the traces' timelines, the tests and the app's id.
- **The code is carried as far as the kept code reaches.** js2gd carries the components and the page, says which
  functions of the scene's other files the code it kept calls (`--uses`), and asks for a file it was not given
  (`{"$needs": "./sky.js"}`, exit 3); the exporter carries that one next. What to keep of a file is what the called
  function gives back, but not a promise (`ready`: pictures already carried as data). A file imported but never
  reached is not carried: Afterglow Skate's roofs import another scene's `craftSolid.js` for meshes.
- **The page is tried in Node** (`tools/discover-page.mjs`): every click and key it listens for, twice on a fresh page.
  What changes a class or the language and puts it back is a state, named by what it flips (`settings.paused` →
  `paused`; the pilot's "sound" is now `audible`); the state that changes what the page hands the scene pauses it for
  the dump. A `<dialog>` a click opens is found with its closing button; a `<when>` there only before the page is
  live is the loading poster; the part a component sits in and a part that only collects touches are not the
  interface. Parts are named by their part names (`[data-part="…"]`).
- **The scene's own page** (`tools/build-page.mjs`): the page component alone, built with part names in 0.5 s, instead
  of the whole site (22 s). The camera is no longer lifted out on its own: it is World's (`world_auto.gd`), and the
  scene test reads it from World's own `draw()`.
- **`--discover`** says what was found and what cannot be carried yet, without Chrome or Godot. Breakwater Run and
  Vesper Mere, tried this way: both pages use `<list>` (not carried yet); Breakwater's World has `effect{}`; Vesper's
  World a `forEach` with more than the item; Breakwater's `<Scene label>` is a sentence, not a title.
- **Held to stage 1:** the seven code files and the page's table are the same byte for byte, and so are the scene's
  dump and the sounds; the six Godot tests pass (scene test: 520 frames, the camera from World); the page's six
  states photographed again are stage 1's (at most 0.21% of pixels apart; one strip of the Turkish state by more than
  8 of 255, the track's picture now taken in that state). 103.5–106.0 pictures a second, as before.

### `clarity export godot`, stage 1 (`@clarity-js/export`, not published yet)
- **A Clarity scene as a Godot project, by one command.** The Afterglow Skate pilot's tools move into the repository as
  `packages/clarity-export` and `clarity export godot <scene folder>` takes the place of its `run.sh`: the scene dumped
  from Chrome, the page measured, the sound, the scene's code carried by js2gd, the project's files, Godot's import
  and its six tests, with a report of what was proven and what was not (`--compare` photographs the page's states in
  Chrome and in Godot; `--no-check` skips Godot). Chrome and Godot are the ones installed; nothing is downloaded.
  What the pilot knew about the scene by hand still comes from `pilot/skate/clarity.export.json` (stage 2 finds it in
  the scene). The core CLI only opens the door (`clarity export`), the work is the package's.
- **Held to the pilot:** every file the tools write is the same, byte for byte (the scene, the shaders, the page, the
  sound, the eight GDScript files); the six Godot tests pass (45,360 + 34,676 + 4,240 values, none differ); the six
  states of the page photographed again are the pilot's (at most 0.21% of pixels apart, none by more than 8 of 255).
- **The page is worked out as Clarity's signals do it.** `component-of.mjs --page` writes, for every binding, the
  state it reads (through the component's functions it calls); `clarity_page.gd` works a binding out again only when
  one of those changed, not every frame. During a ride 13 of the 50 bindings run. The page test: 80 steps, 0 differ.
  Measured on the M4 Max: 103.9 pictures a second before, 105.9–107.0 after (the same ride, the same picture).
- Tested in Node (`tests/packages/export.test.js`): the code step's files against the ones the pilot proved, and
  the bindings' state table. The steps that need Chrome and Godot run on a machine that has them.

---

## [1.23.0] — 2026-12-24

With it: **create-clarity 1.19.0** (`--mobile` starts an app on the new package) and a new package, **@clarity-js/mobile
0.1.0**. In the framework: the `clarity mobile` command and `partNames` for export builds; an ordinary build does not
change. `clarity export` is in the command's list too; its package, `@clarity-js/export`, is not on npm yet.

### `npm create clarity -- --mobile`: an app that runs, and the first runs on a simulator and an emulator
- **The mobile template is an app now**, on `@clarity-js/mobile`: a market list that works with no network and no
  permission from the first opening, a start picked by hand or asked of the device from its button, sharing,
  notifications asked for from theirs, a dialog the back button closes first, prices looked at again on coming back.
  JavaScript and TypeScript, with the router and without. Its files are the package's own example, held to each other
  by a test (`tests/packages/mobile-template.test.js`), and `market.ts` is `market.js` with types.
- **Two builds, two folders.** The components import `#device`: package.json's `imports` give it `src/web` (the
  browser's APIs), and `src/native` (Capacitor's plugins) only in `npm run build:mobile`, which writes `mobile-dist/`.
  `npm run build` carries nothing of Capacitor; `scaffold:check` looks into both. `npm run native`, `ios` and
  `android` are as before. The old `src/native` with listeners of its own is gone from the template; an app already
  made keeps working (`packages/clarity-mobile/MIGRATING.md` has the way over).
- **The status bar, found in our own template.** On an iPhone 17 Pro Max (iOS 26.5, simulator) a long list ran behind the
  clock: the template put the safe area on `<body>`, where it scrolls away. The inset is on a head that stays (and a
  strip on every other page), once. Looked at open, scrolled, with the keyboard up and gone, turned and turned back,
  light and dark. Also gone: iOS zooming the page in at a small field and leaving it so, and a submit button drawn in
  white on white.
- **Run with the real plugins** (Capacitor 9.2, the simulator above and an Android 16 emulator), which found what stand-ins could not:
  - showing a notification opened Android's "Alarms & reminders" settings and never came back (the plugin asks for an
    exact alarm unless told not to);
  - with location switched off, `location.current()` waited behind a system dialog until its time was out: it says
    `services-disabled` at once;
  - an app started by a link lost it when the screen it was for loaded after the router had been told: a handler that
    returns `false` leaves a link for the next one that comes;
  - `doctor` passed JDK 25 where two of the plugins compile with JDK 21 and no other (`JDK_TOOLCHAIN`);
  - `build` called an unsigned `.aab` signed: a bundle has one name either way, so it is looked into, and `verify`
    fails one with no signature.
- `onBack` handlers are told `{ canGoBack }`; `build` prints what went wrong in the tool's own words; notifications no
  longer start at the same number at every start of the app.
- **Work offline, by a worker** (`packages/clarity-mobile/example/offline/`): a small worker with a WASM and data,
  its start timed and limited apart from its work, each failure with its phase. On the emulator, in airplane mode from
  before the first opening: 5 clean installs of 5 and, on another web view, 2 of 2. The failure once seen in an app (a
  first offline reading of a photo) did not come back, with its own files either (10 clean installs), so its cause is
  not known; what the example changes is that the next one will say where it stopped.
- **Not there yet:** a real phone, a store, an archive signed for devices. The site's page on mobile still describes the
  template before this one.

### `clarity mobile doctor | sync | build | verify` (`@clarity-js/mobile/cli`)
- **Four commands for the way from a web build to a package.** `doctor --platform android|ios` looks at the machine
  and the project and changes nothing: the installed Capacitor packages and the Node they ask for, the config, the
  JDK, the SDK, Gradle's wrapper, Xcode, the app's id, version and build number in the native project against the
  config, permissions and purpose strings against the ones the project expects, signing as far as it can be read
  without reading a key. `sync` runs the project's own build command into the project's own folder (`dist` is not
  assumed), writes down what was built and runs `cap sync`; a native project is never removed or made again, and a
  development server's address does not go into a package for people. `build` runs Gradle's wrapper or `xcodebuild`
  and keeps compiling, archiving and signing apart in what it says; nothing is uploaded from here, ever. `verify`
  opens an `.apk`, `.aab`, `.ipa`, `.app` or `.xcarchive` and holds what is really in it against what was built.
- **One result for all four:** `{ format: "clarity-mobile", version: 1, command, ok, checks }`, each check a code
  that stays, `pass | fail | warn | skipped`, one line of why and what to do. Exit code 0, 1 (a required check
  failed) or 2 (not understood). `--json` writes that object and nothing else; `--strict` counts a required check
  that was skipped, because its tool is not on the machine, as failed.
- **The real packaging fault, as a test.** Android's packager unpacked two `.gz` files of an app and dropped the
  ending; the worker still asked for the old names; the build passed. A small `model.bin.gz` and `worker.js` are
  packaged that way: `verify` fails with the path expected (`ocr/model.bin.gz`), the path found (`ocr/model.bin`,
  "unpacked, and its .gz ending dropped"), who asks for it (`ocr/worker.js`) and what to do; with the path and the
  content right it passes. Nothing is unpacked for a project by itself: `prepare` in `clarity.mobile.json` is the
  project's own step, on the platform's copy of the files, never on the web build.
- **Also caught in tests:** an older copy of a file, a file left out, a script `index.html` names, a file the
  project requires, another app's id, a sensitive permission nobody expected (Android and iOS), a development
  server in the packaged config, an unsigned package. Each test was seen to fail with the rule it tests taken out
  (six rules tried).
- **Not there yet:** the commands were run against small projects and packages made for the test, with stand-ins
  for `java`, `gradlew`, `xcodebuild`, `aapt2`, `apksigner`, `plutil` and `codesign`; on the Mac `verify` also read
  an archive made by the system's `zip`, and `doctor` asked the real Xcode. A real Capacitor app came next (above). An
  `.aab`'s manifest is not read, nor whose its signature is.

### `@clarity-js/mobile` 0.1.0: the device behind one provider
- **A new package.** Where the device is, the share sheet, an https link opened outside the app, a notification the
  device shows, the app coming back to the front, Android's back button and links that open the app, asked of
  `createMobile({ provider })` the same way on every platform. `browser()` answers with the web's own APIs,
  `capacitor({ App, Geolocation, … })` with the plugins the app hands it (it imports none itself, so a web build
  carries no Capacitor code), `testProvider()` with what a test says. A component never imports a provider.
- **Results, not exceptions:** `{ ok: true, value }` or `{ ok: false, code }`, with `unsupported`, `plugin-missing`
  and `permission-denied` told apart, `services-disabled` only where the platform can tell, `timeout`, `cancelled`,
  `unavailable`, `invalid`, `not-allowed`. `supports(feature)` answers before anything is asked.
- **Nothing is asked for by itself.** Looking at a permission and asking for it are two calls; a position is asked
  for once and not kept; an aborted `signal` ends the call `cancelled` and drops what the device says afterwards;
  `notifications.show({ once })` shows one event once.
- **The app's events:** `onResume`, `onPause`, `onBack` (an open dialog first, then the router, then the app) and
  `onOpenURL` (only links that pass the rules: scheme, exact host, path; the link the app was started with first,
  once) each give back the function that stops them, with one listener at the platform for each kind of event.
- **Held by one contract run for each provider** (`tests/packages/mobile.test.js`, 39 tests) over stand-ins for the
  browser's APIs and for Capacitor's plugins as their version 9 definitions and error codes give them; the type
  declarations compile a usage file under `--strict`. Not yet run on a real phone.
- **An example** (`packages/clarity-mobile/example/`): a market list that needs no network and no permission. Its
  rules run under the test provider (`tests/packages/mobile-example.test.js`, 12 tests): the list survives an opening
  with no network, 95 and 145 TL are 240 TL to pay and 60 TL saved of 300, a position that comes late does not
  overwrite a start picked by hand, a refusal leaves the pick by hand working and asks nobody again, coming back
  refreshes once, one fall of a price is one notification, a link opens its screen once.
- `scaffold:check` also holds that a template without `--mobile` builds with nothing of Capacitor in it.

### `npm run scaffold:check`: the mobile templates are tried, and a filter that selects nothing fails
- **A filter that selects no template is a mistake, not a pass.** `npm run scaffold:check -- mobile` used to try
  nothing and report that every template passes: no template's name held "mobile". It now stops with exit code 2 and
  names the templates there are; the last line of a run counts what was selected, tried, passed, failed, skipped and
  left. `--list` says what a filter selects, without the network (held by `tests/packages/scaffold.test.js`).
- **The mobile add-on is in the matrix:** `mobile-js`, `mobile-js-router`, `mobile-ts`, `mobile-ts-router` (a
  single-page app with `--mobile`): Capacitor's config for the built site, the app-only module, the `native`, `ios`
  and `android` scripts and the installed Capacitor packages are looked at, then the template's own lint, type
  check, tests and build run as for the others.
- **Every template is held to this repository's package**, not the one published on npm: a template whose
  `@ozsarman/clarityjs` is not the local one fails.

### Part names for export builds
- **`partNames: true`** (the Vite plugin, `transformComponent`, `compile`): every element of a component carries its
  part name, its place in the markup, as `data-part` (`as/foot/console/actions/drive`): its first class without a
  prefix like `as-`, or its tag; twins beside it counted (`span2`); `<when>`, `<list>` and the like are not elements.
  For tools that carry a page to another engine (the Godot exporter finds the same element in the source, in the
  browser and in the scene it makes). Off by default: an ordinary build does not change by a byte. `src/part-names.js`.
- Tested in Node (jsdom): the names of a component with twins, a `<when>`, a `<list>` and a worked-out class; an
  ordinary build unchanged.

---

## [1.22.1] — 2026-12-12

- The server-side back-end package tried in 1.19.0 is withdrawn: it is no longer in this repository or on npm,
  and its section is gone from `llms.txt` and the skill (`skills/clarity/references/language.md`, `clarity-skill`).
  No change to the framework's code.
- The site's package and docs name only clarity-js.com.

## [1.22.0] — 2026-12-11

With it: **@clarity-js/ssr 1.4.0** (`createHandler({ actions, events })` passes every action through the line's gate).

### The event line, step five: one gate for all (1.22)
- **Server actions pass the line's gate** when the router is given the line (`createActionRouter(...).fetch({ line })`;
  `createHandler({ actions, events })` of `@clarity-js/ssr` does it): the door (the app's origin, JSON only — a form,
  which another site may post without asking, is refused; a block that holds), the input checked against the event
  line's checkers and rebuilt from them, `needs`, the same `idempotency-key` twice answered as the first and not run
  again, `rate`, the rules — then the handler, with `ctx.session`, `ctx.trace` and `ctx.reject('code')`. Every call is a
  line in the same log (`kind: 'action'`), in the same chain, with the same trace (`x-clarity-trace`).
- **`defineServerAction(name, handler, { input, needs, rate, log })`** — the third argument is new. Without a line an
  action that says its input still refuses what does not fit it (400); an action without one is as it was.
- **An agent's calls pass it too**: `agentTools([{ name, about, input, rate, run }], { line })` gives `list()` (MCP
  `inputSchema`, written from the checkers) and `call(name, input, { agent })`, which never throws; a line with
  `kind: 'agent'` and `user: 'agent:<name>'`, a rate per agent. `runSlotTool(..., { line })` likewise.
- **The rules see all three**: `when: { kind: 'event' | 'action' | 'agent' }`; a block of an address made by events
  stops its actions; transport `'tool'` for an agent's calls.
- Tested in Node (five tests: an action through every check, the idempotency key, rules and blocks across kinds, the
  router without a line, an agent's tools and an agent filling a slot) and in `@clarity-js/ssr` (createHandler with
  both, and `serve()` offering sockets). Not in a browser.

---

## [1.21.0] — 2026-12-11

The framework only; the packages are as they were in 1.19.0.

### The event line, step four: where the log goes (1.21)
- **`@ozsarman/clarityjs/events-sinks`**, given to `createEventLine({ sinks })`. A sink gets every line of the log,
  every notice a rule sends and every block or slow-down a rule starts or lifts; it is never waited for.
- **`syslogSink()`**: RFC 5424 messages (priority from facility and severity — an accepted event is info, a refusal a
  warning, what the server sent debug; the line's fields as structured data, escaped; no event data), over UDP
  (RFC 5426), TCP with octet counting (RFC 6587) or TLS (RFC 5425). While the syslog is down lines wait up to a limit;
  the oldest past it are dropped and counted, and the first message when it is back says how many.
- **`firewallSink()`**: a notice signed with HMAC-SHA256 and a time (`x-clarity-signature: t=…,v1=…`) when a rule
  blocks an address and when the block is lifted — once, not on every event that keeps it; retried, never waited for.
  **`firewallReceiver()`** is the firewall's side: a Web handler that refuses a notice not signed with the key, one
  made more than five minutes away and one seen before, then calls `onBlock({ ip, until, rule })` / `onLift`. What to do
  with an address (nftables, a cloud firewall) is yours. `signNotice()` / `verifyNotice()` for other languages' sake.
- **The Events tab** of the developer tools (`initDevtools()`): the log live from the server, newest first and grouped
  by request, with whether the chain holds, the rules and their mode, and who is blocked or slowed now. The line serves
  it at `/_clarity/events/log` only with `devtools: true` (to a page of its own origin on this machine) or
  `devtools: { allow }` (to whom it says); off unless set. The tab opens the feed while it is shown and closes it after.
- Tested in Node: syslog over real UDP and TCP sockets (the drop count after a server came back), the firewall round
  trip from a block rule to `onBlock` and `onLift` with a changed, an old, a replayed and a wrongly keyed notice; the
  feed's door; the tab in jsdom. Not tried against a real syslog daemon or firewall, nor the tab in a real browser.

---

## [1.20.0] — 2026-12-11

The framework only; the packages are as they were in 1.19.0.

### The event line, step three: rules, a chained log, one id per request (1.20)
- **Rules as data** (`line.rules.set(list, { mode })`): each matches what the line already knows — the event (a name or
  `admin/*`), its outcome or code, the user, a role, the address (or its start), the transport, a field the definition
  keeps (`over`, `under`, `is`, `in`), and how many in how long by user, address or connection — and picks one of six
  actions: **allow** (an exception, written first), **reject** (before the handler, with a code of its own), **slow**
  (whoever sent it waits before each event, for a while), **block** (everything from them refused at the door — of a
  request and of a socket — for a while), **flag** (the log line is marked), **notify** (`line.rules.onNotice(fn)`).
  A rule that looks at an outcome or a code is asked after the event; the others before the handler.
- **Changed while the app runs**: the whole list is checked and every problem named before it replaces the old one;
  a list with a problem changes nothing. **`mode: 'watch'`** (for all, or per rule) only writes in the log what each
  rule would have done. `lift(who)` and `held()` for blocks and slow-downs by hand. `compileRules()` checks a list
  anywhere (a test, CI).
- **A chained log**: every line names the digest of the one before (`prev`, `hash`); a line changed, taken out or put
  in breaks the chain there. `line.log.verify()`, `verifyLog(lines, { key })`, `line.log.head()`. With `logKey` the
  digests are HMACs. SHA-256 is computed in place (the core's own, synchronous), so a line is chained as it is written.
- **One id per request** (`trace`): every line a request leaves — its events, what their handlers sent, a refusal at
  the door — has the same id; a socket message has its own. The answer carries it (`x-clarity-trace`), a handler has it
  (`ctx.trace`, `event.trace`), a proxy's W3C `traceparent` is kept when it is well formed. `emit(def, data, to,
  { trace })` from your own server code.
- Tested in Node against the line itself (eight tests: the checks of a list, each action, watch and enforce, the
  chain broken three ways and forged without the key, the ids of one request). Not yet in a browser: nothing changed
  there.

---

## [1.19.0] — 2026-12-11

With it: **@clarity-js/ssr 1.3.0** (`serve()` takes the line's WebSocket upgrades).

### The event line, step two: WebSocket (1.19)
- **A third way to travel, under the same gate.** A page talks to the line on one WebSocket when the server offers one,
  and goes back to POST and SSE when it cannot be had (`/hello` says whether the line takes sockets). The page's client:
  `transport: 'auto'` (default) | `'post+sse'` | `'websocket'`, and `client.via()` says which is in use.
- **The same door.** A socket is let in only with the app's own origin (a page of another site opening a socket to the
  line, with the visitor's cookie, is refused — the hijack sockets are known for) and the line's signed cookie; its first
  message must say the token the page was given. Every event on it passes the five checks and leaves the same line in
  the log, with `transport: 'ws'`. Its answers come back on it; the server's events come down it; a socket that drops
  opens again with the last number it heard and is sent what it missed. What was sent and not answered before it
  dropped is sent again — the ids keep it from being handled twice.
- **`@ozsarman/clarityjs/events-socket`**: `attachEventSocket(server, line)` for Node — the WebSocket protocol written
  here (no package): the handshake, masked frames only, no extension so the reserved bits must be zero, control frames
  short and whole, text in valid UTF-8, a message no larger than the line allows; each broken rule closes with its own
  code. `serve()` of `@clarity-js/ssr` attaches it by itself when the handler has `events` (the handler now carries its
  line as `handler.events`). On Deno and Cloudflare the line upgrades in its own `fetch()`.
- Tried: in Chromium on Linux and in Google Chrome on the Mac, the Corner Stall end-to-end test runs twice, by POST and SSE and on sockets — the clicks
  went up the socket, the refusals were the same, a socket from another site's page was not let in, and sockets cut by
  the server opened again and were sent what they missed. Node's own WebSocket client against the line: the door, the
  gate's codes, garbage and frames that break the protocol. Cloudflare's `WebSocketPair` with a stand-in pair; not on
  Cloudflare or Deno themselves.
- A unit test of `useFetch` could leave its stub of `fetch` behind (two async tests started together and the second put
  the first one's stub back); both now put back the real one.

### Back ends — withdrawn
- A server-side back-end package was tried in 1.19.0 and has been withdrawn (2026-12-12): it is no longer in this
  repository and no longer on npm.

### Content an AI agent fills — `@ozsarman/clarityjs/agent-content`
- **`defineSlot(name, { blocks, about, max })`**: a place on a page, the kinds of block an agent may put there and
  what each holds, checked with the event line's own checkers. The agent sends data; the app's components draw it. A
  kind that is not in the palette, a field that is not declared (`html`, `style`, `src` …) or a value out of range
  refuses the whole fill.
- **`useSlot(slot)`** in a component: what the server rendered (`__slots` in the page's data), then each newer fill
  the event line brings, checked again before it is shown; `by()` says which agent filled it, so a page can say so.
- **`@ozsarman/clarityjs/agent-content-server`**: `fillSlot(slot, blocks, { to, by })` checks, runs the app's
  `guardSlot()` checks (does this sku exist?), keeps the fill and sends it to all, one user or one connection;
  `slotTools(slots)` gives an agent one tool per slot (name, `about`, a JSON Schema with one branch per kind of block)
  and `runSlotTool()` runs its call and answers in words; `slotData()` for the server render; `slotHistory()` keeps
  every fill, taken or refused, with who made it.
- The event line's checkers now carry what they were made with (`spec`: min, max, pattern, values, item), which is
  what the JSON Schema is written from; `optional()` keeps a shape's fields.

### CI moves to GitHub Actions
- **`.github/workflows/ci.yml`** runs on every push to `master` and every pull request: the tests on Node 20, 22 and 24,
  the packages' tests, the size budget, `check-skills`, the API surface, the scenes' rules, the `npm create clarity`
  templates, the real-browser suite and the site build. The old file there (branches `main`/`develop`, an npm token)
  had not run for months.
- **`.github/workflows/release.yml`** publishes to npm with Trusted Publishing when a `v*` tag is pushed: it tests, then
  **`scripts/publish-missing.mjs`** publishes each package whose version is not on npm yet, one by one, the core first;
  an older version goes under `previous` so `latest` never moves back. `--list` says what is missing from any machine.
- **`.gitlab-ci.yml` is removed.** Since 4 December every GitLab job ended in `ci_quota_exceeded`. GitLab stays the main
  repository; it just runs nothing.

---

## [1.18.1] — 2026-12-07

With it: **@clarity-js/gl 1.8.0**. The framework itself is as it was in 1.18.0; this release carries the renderer's
four new things, the fix below, and the showcase pages the site has had since 6 December.

Tried before it went out: Linux (unit 907) and a Mac with Chrome 158 (unit 907; on its own GPU, WebGL2 and WebGPU,
the four browser tests these changes touch: film and brushing, mirrors and probes, the lens passes, upscaling).
Not tried: the whole browser suite and Windows with these changes.

### Added

- **@clarity-js/gl 1.8.0**, four of the roadmap's open boxes:
  - *An OBJ's lines and curves.* `parseOBJ()` reads `l` and the free curves (`cstype bezier`, `bspline`,
    `cardinal`, with `rat` for weighted corners) and gives them as `lines` (a stretch's two ends, one after the
    other; a curve's span cut into `curveSteps` stretches, 16). `loadOBJ()` puts them in the scene as thin
    lines in their material's colour: `model.lines`. A weighted Bézier is a true arc; a curve that cannot be
    drawn is named with its line. Points and free surfaces are still not read.
  - *A brushing whose direction comes from a picture*: `physical({ anisotropyMap })`. Red and green are the
    direction along the picture's u and v (0.5 is none), turned by `anisotropyRotation`; blue is how much. A
    model's `anisotropyTexture` (KHR_materials_anisotropy) is read into it.
  - *Several reflection probes, each for the things near it.* Probes on the same lights find each other:
    every mesh mirrors the one nearest to the middle of its shape, chosen as it is drawn (the surroundings'
    three boxes answer for each mesh in turn). Nothing to set up; one probe alone is as before.
  - *Edges smoothed over several frames with a lens*: `taa({ frames })`, a pass for `createLens()`. Each
    picture is drawn a fraction of a pixel aside and they are averaged, following the camera through the depth
    that was drawn. On a box turned a little, drawn with one sample a pixel, eight pictures bring the edge
    pixels from 0.23 off the truth to 0.06.
- **Thirteen pages in the showcase**, made by Codex in the workshop project and brought into the site: fifty-three
  worlds now.
  - *Twelve scenes with a page of their own* (`website/demos-src/scenes/solo.html`, `src/solo.js`: no shell and no
    shared styles; built by `npm run build:scenes` with the rest). Four are small games or instruments: **Vesper
    Mere** (ring three chimes on an underground lake and a luminous ray comes up), **Afterglow Skate** (a
    skateboard line over rooftops: ollie, kickflip, grind), **Cloudwake Sushi** (serve three travellers from a
    moving belt at an airship terminal) and **Sunspool Relay** (a fennec courier, three timed leaps, a beam across
    a valley). Eight are studies on one viewer (`src/exhibit/`: three choices, a slider, one button, notes):
    **Soft Taxonomy**, **Rose Meridian**, **Ember Window**, **Bellwater Dispatch**, **Sounding Line**, **Kite
    Orchard**, **Tidal Orrery** and **Mothlight Press**. Their pictures are files beside the scripts, not inlined
    into them; each has an agent contract (`ai:readable`, `ai:actionable`) with the controls a person has, and
    `?gpu` draws it with WebGPU. English first, with the Turkish they were written with behind the TR button.
  - ***Yelkovan***, a vertical flight game in six sectors over the Storm Islands, painted on a 2D canvas on the
    runtime, the game loop and the input (`website/demos-src/yelkovan/`). Its words are in English now. It does
    not use the renderer, so the WebGPU check leaves it out, as it does Morning Catch.
  - Tests in the browser: every one of the twelve opens live, draws, asks nothing of another site and answers an
    agent (on a software GPU only the lightest is opened); the game's own pilot flies all six sectors and wins.

### Fixed

- **The temporal upscaler with an orthographic camera.** A picture is drawn a fraction of a pixel aside by moving
  the projection; for a lens that does not narrow with distance that moved things by how far away they were,
  not by a fraction of a pixel. It is moved through the right column now (`moveAside()`, which `taa()` uses too).

### Changed

- **The site's bar** names GitHub and then GitLab, side by side, and fits one line from 861 px up.
- **The compare page** says what has come since 1.0 (1.6 to 1.18, newest first) apart from what comes next (the
  four steps of the event line still to come).
- The showcase, the home page and the AI page count fifty-three worlds, fifty-one of them played by an agent; the
  sizes are as the build measures them.

---

## [1.18.0] — 2026-12-06

The event line: events between a page and its server, defined once for both. This is the first of five steps
(the others: WebSocket; rules and a chained log; syslog, a notice to a firewall and a tab in the developer tools;
server actions and agents through the same gate). On npm with it: `@clarity-js/ssr` 1.2.0 and `create-clarity` 1.18.0.

### Tried

Linux (Node 22, Chromium on a software renderer) and a Mac (Apple M4 Max, Node 26, Chrome 158): the unit tests,
the tests of `@clarity-js/ssr` (a real server on a socket), and the stall in the browser: clicks, two pages of one
visitor, forged events sent from inside the page, another site on the same computer and under another name,
streams cut and opened again. On the Mac the stall ran ten times in a row after the fix below (before it, six
runs in eight failed), and so did everything else: all the packages' tests and the 165 tests in the browser.
After the release the same commit was run on Windows 11 (GeForce GTX 1070, Chrome, WebGL2 and WebGPU): the unit
tests, the packages' tests and the 165 tests in the browser, all passed.
Not tried for this release: Safari and Firefox, a phone, a server behind a proxy,
a host that runs several processes (what the line knows of a connection is in one process's memory), and a load test.

### Added

- **The event line** (`@ozsarman/clarityjs/events`, `@ozsarman/clarityjs/events-server`; `events` of
  `createHandler()` in `@clarity-js/ssr`). What a page sends is a claim; the server decides whether it is true.
  - *One definition.* `defineEvent('cart/add', { from, data, needs })` in a file both sides import: the name, which
    way it goes, its fields (`text`, `int`, `number`, `bool`, `oneOf`, `list`, `optional`, `shape`) and who may
    send it. An event that is not defined is never handled; a field that is not named fails the event.
  - *In the page.* `emit(event, data)` tells what the server said (`{ ok }`, or a short code) and never rejects;
    `on(event, fn)` hears what the server sends. Events of one turn travel in one request.
  - *On the server.* `on(event, handler)` runs only for events that passed the gate. `event.data` is rebuilt field
    by field from the definition, `ctx.session` comes from the app's own session and never from the event,
    `ctx.reject('out_of_stock')` refuses with a code of the app's own, `ctx.emit()` answers the sender's pages and
    `emit(event, data, 'all' | { user })` tells others.
  - *The gate.* Five checks in order, each with its code: `unknown_event`, `bad_data`, `not_allowed`, `replayed`,
    `too_fast`. Nothing in an event is run, used as a path or trusted to say who sent it. A handler that throws is
    reported to the app and the page hears only `failed`.
  - *The door.* A request must come from the app's own origin, with the line's cookie (signed, `HttpOnly`,
    `SameSite=Lax`) and the token the page was given. Another site can neither send for a visitor nor read the token.
  - *How it travels.* POST up, SSE down. A stream that drops is opened again by the browser and sent what it
    missed (the last 100 events of 30 seconds); the same event sent twice is handled once and answered the same.
  - *The log.* Every event leaves a line (when, which, accepted or refused and where, who, from what address, how
    long). The data is not written unless the definition names the fields the log may keep.
  - *What it is not.* The gate checks the shape of data, not its meaning. Rules that change while the app runs,
    WebSocket, syslog and the notice to a firewall are the next steps and are not in this release.

### Fixed

- **`@clarity-js/ssr`: a body still being sent to a client that left was not told.** `sendResponse()` (under
  `toNodeHandler`, Express and Fastify) now cancels the body when the response closes before its body is done, and
  a wait for a slow client ends when the client leaves. Before, only `request.signal` said so, and only while
  something still held the Request: a stream that never ends could stay open for nobody. Found by the event
  line's own test on the Mac.

---

## [1.17.0] — 2026-12-05

Six releases went out on this day, 1.12 to 1.17, one for each step of the roadmap; this is the last, and it is
`master` as it stands: Clarity Agent, more of the charts, the other ways a game is made (a flat world, maps at a
slant, worlds of blocks, land, smooth ground, shapes from formulas, splats), what was still open in 3D, the first
run on Windows, `clarity deploy`, and a solid said in a few lines.

On npm with it: `@clarity-js/gl` 1.7.0, `create-clarity` 1.17.0, `@clarity-js/ssr` 1.1.0, and three packages for
the first time: `@clarity-js/charts` 1.1.0, `@clarity-js/engine` 1.0.0 and `@clarity-js/agent` 0.2.0. Fixes for
Windows are in `@clarity-js/port` 1.5.1, `rollup-plugin-clarity` and `webpack-loader-clarity` 1.4.1 (styles of two
components with one file name no longer share a key). The other packages change only where their source is said to
be (GitHub): `@clarity-js/ui` 1.4.1, `@clarity-js/language-server` and `eslint-plugin-clarity` 1.4.1, and `forms`,
`i18n`, `testing`, `ai`, `secure` and `audio` 1.0.1. Those packages are published once, as they are today: the
five releases below are of the core alone.

### Tried

The tests ran on three machines: Linux (a software renderer), a Mac (Apple M4 Max, Chrome 158, WebGL2 and WebGPU)
and, for the first time, Windows 11 (GeForce GTX 1070, Chrome 158, WebGL2 and WebGPU). Not tried for this
release: a phone (Safari on an iPhone, Chrome on Android) and a headset; `clarity deploy` against a real
Cloudflare account (it was run as far as wrangler's own dry run); a `.step` file in a drawing program.

### Added

- **A solid said in a few lines, checked before it is kept** (`@clarity-js/gl`: `readSolid`, `buildSolid`,
  `checkSolid`, `sectionSolid`, `clearance`; `clarity model`). For a person in a hurry and for an agent: a thing is described by what
  it is (`plate = box 4 0.4 2 | round 0.05`, `knob = sphere 0.3 | on plate top`, `plate - holes + knob`), not by
  corners and their numbers. Every line is a shape from a formula, so the same text is drawn by `<SDF>` as it is and
  becomes triangles for a file.
  - *The check.* A solid is looked at before anything is written: is it there, is it closed, is it one piece, has it
    the holes and the volume that were expected (`expect holes 4`), do two parts keep their distance. What is wrong
    is said with where it is and what would mend it, and no model is written.
  - *The files.* `clarity model lantern.solid --picture lantern.png` writes a `.glb` (corners, normals, colours) and a
    picture from the front, the right, the top and a corner, to look at before the model is used. The triangles a
    flat or gently curved part does not need are taken out (a mug: 95,000 → 4,000, with the same hole and volume),
    and a sharp edge is drawn sharp.
  - *Beside it.* A shape has `extent()`, a box worked out from the formula itself; a cut has `keep()`, so that a hole
    drilled in a grey plate is grey inside; and `thin()` takes triangles out of any mesh to within a distance.
  - Clarity Agent is told of it: a crate, a lamp or a sign needs no paid service.
  - In a browser the written `.glb` (through `<Model>`) and the text itself (through `<SDF>`) are drawn side by side
    in the same colours.
  - *Edges as sharp as the formula has them.* A grid cuts every edge off, a cell wide. Each corner of the mesh is
    now put on the surface the formula has, and those beside an edge or a corner of the solid onto it: a box is
    twelve triangles and exactly its volume at any detail, turned or not; a plate with four holes is within 0.04% of
    its volume (0.4% before); a rim lies on its circle; an edge that was rounded stays round. Each triangle is one
    colour, the one the formula has there, so a colour ends at an edge and is not run along a long triangle.
  - *A cut through it.* `clarity model … --section y=0.2` (`sectionSolid`, `sectionPNG`, `sectionSVG`): the solid cut
    flat, in the colours its parts have inside, with its outlines, what is cut out of them, its size and its area.
  - *Files for a printer and a drawing program.* `--out thing.stl`, `.3mf` (with colours) and `.step` (`solidSTL`,
    `solid3MF`, `solidSTEP`): standing on z, in millimetres by `--scale`. In a `.step` what is flat is one face with
    its outline and its openings (a box: six faces, twelve edges, eight corners), each piece a solid of its own; a
    curved part is narrow flat faces, not a cylinder. Checked here by reading the files back (every edge gone
    along once each way, every outline closed, Euler's count that of a solid with those holes); not yet opened in
    a drawing program.
  - *More of the language.* `prism w h d` (a roof), `polygon sides r h`, `half top|bottom|… [where]`, `ring n
    [axis]`, `expect rooms 1`; `repeat` lays its copies round the shape where it is (a shape that had been moved
    vanished) and joins them one by one where they overlap; `shell t` keeps the shape its size, with the wall inside;
    a closed room is no longer counted as a piece; the picture names its four views, darkens what is further off
    and draws the edge of an opening.
  - *Written by an agent.* Two rounds in which an agent was given only the paragraph Clarity Agent is told and made
    thirteen things (a crate, a street lamp, a mug, a table with a bowl, a wheel, a signpost; a birdhouse, a gear,
    a bookshelf, a tea set, a stool, a bolt, a money box): all were accepted within five runs and looked like what
    was asked. What it tripped over is what the lines above mend, and one fault it found mattered: on a flat side
    with a bay in it, triangles were laid over one another (the volume was right, so the check passed); a triangle
    with next to no height may now only be given height if it then faces as the formula's surface does, and thinning
    that makes the surface larger is not kept.
  - **Not there:** a corner is as sharp as the grid (edges are a little soft at the default detail), and there are
    no files for CAD or print (STEP, 3MF).
- **`clarity deploy`: an app on Cloudflare Workers with one command.** It builds, signs in with Cloudflare's own
  tool if nobody is signed in, uploads, and prints the address. A page with no server is served as static files,
  and an address that is no file gets `index.html`; a project with `src/server.js` is built with the Cloudflare
  adapter and its worker answers beside its files. A `wrangler.jsonc` is written at the root once and is the
  project's after that. `npm create clarity` writes it and a `deploy` script for a new project, with the lines for a
  "Deploy to Cloudflare" button in its README. Tried with wrangler 4.171: as a dry run, and in Cloudflare's local
  runtime (workerd), where the page, a typed route, the server's shell with its hole filled per request, a server
  component fetched by the browser and the cached assets all answered. **Not yet uploaded to a Cloudflare account.**
  - The Cloudflare adapter now serves a prerendered `/about` as it is, with no redirect to `/about/`.
- **Smooth ground that can be dug** (`@clarity-js/gl`): `createSmoothVoxels()` and `<SmoothVoxels>`. A field of
  numbers in chunks, drawn where it crosses zero by marching cubes (`marchCubes()`; its table of 256 cases is worked
  out, and every case is tested to close). `dig`, `add`, `paint`; materials whose colours run into one another; a
  picture laid on from three sides; `raycast`, `push` (a ball kept out of the ground), `mesh()` for physics.
- **Shapes from formulas** (`@clarity-js/gl`): `sdf.*` and `<SDF>`. Nine shapes, joined, cut and crossed with sharp or
  soft seams, moved, turned, rounded, hollowed, repeated, mirrored, twisted. Drawn by walking rays in the fragment
  shader, lit by the scene's lights, right in depth among meshes, throwing and taking shadows; numbers that are
  functions move a shape without making it again. The same formula in JavaScript (`distance`, `raycast`), as
  triangles (`mesh()`), and as the ground of a smooth field.
- **More for Gaussian splats.** The change of a splat's colour with the angle it is seen from (spherical harmonics up
  to the third degree, from `.ply`, packed `.ply` and `.spz`; `{ sh }` says how much to keep). Two packed kinds of
  file are read: the packed `.ply` of PlayCanvas and SuperSplat, and Niantic's `.spz` (versions 2 and 3; version 4
  with `{ unzstd }`). `<Splats castShadow>` throws a shadow on meshes and `<Splats receiveShadow>` takes the sun's.
- **Land from a height map** (`@clarity-js/gl`): `createTerrain()` and `<Terrain>`. Heights from a picture
  (`loadHeights()`, `heightsFromPixels()`: grey, sixteen bits in two channels, the two encodings of map tiles), a
  function or a table. Chunks drawn at four levels by distance, with skirts so that no gap shows between levels.
  The ground in up to four layers by height and steepness, or painted from a picture. `heightAt()` (the drawn
  surface, to the triangle), `normalAt()`, `slopeAt()`, `raycast()`; brushes (`raise`, `flatten`, `smooth`) that
  make only the chunks under them again; `scatter()` for trees and stones as one mesh; `mesh()` for the physics
  kit and for `navMesh()`.
- **More for worlds of blocks** (`@clarity-js/gl`). Pictures on blocks: `createVoxels({ sheet })` and a block's
  `texture` (one frame, or `{ top, side, bottom }`), upright on every side and repeated on joined faces. Light kept in
  the cells: `light: true`, the sky's falling straight down and creeping sideways, lamps' from blocks with
  `light: 1…15`; caves are dark, a torch lights one; a change relights only what it reached (`world.lightAt()`,
  `world.glow()`, `world.batch()`). Land from a seed: `createVoxelLand()` (hills, a sea, beaches, peaks, caves,
  trees) and `createNoise()`. A world with no end: `createVoxelStream()` and `<Voxels stream around>`, nearest
  chunks first, far ones let go, chunks changed by hand kept (`stream.edits()` / `restore()`); `world.fillChunk()`,
  `dropChunk()`. The mesher allocates less (in Node, a chunk's mesh takes about two thirds of the time it did).
- **A flat world: sheets, sprites, tiles and a 2D camera (`@clarity-js/gl`).** A 2D game is a `<Scene>` with a
  `<Camera2D>`, drawn by the same renderer as everything else; a page that uses none of it carries none of it.
  - *Sheets and clips.* `sheet(picture, { frame | frames, ppu, pivot })` cuts a picture into frames (a grid with
    margin and spacing, or rectangles by name); `loadSheet()` and `parseSheet()` read TexturePacker's JSON (trimmed
    and turned frames, pivots) and Aseprite's (each frame's time; tags as clips). `sheet.clip(name, { frames, fps |
    durations, loop: true | false | 'pingpong' })`; `sheet.player()` plays by hand. `loadPicture()` loads for pixel
    art: nearest, no smaller copies.
  - *Sprites.* `<Sprite>` takes `sheet` and `frame`, or `play` (a clip on the scene's clock, with `speed`, `paused`,
    `onEnd`), `flipX`, `flipY`, `flash`, `upright`, `castShadow`, `tone`. `<Sprites sheet items>` draws a list of
    plain objects in one draw call (each with its own place, frame or clip, size, turn, mirror, colour and flash),
    sorted by y, z, depth or a function, facing the eye, upright or flat; pointer events say which item. A sheet's
    colours are shown as painted (no film curve), and a frame is never read outside its own pixels.
  - *Tiles.* `createTilemap({ sheet, layers })`: `set`, `fill`, `rows`, `paste`, layers with their own order,
    opacity, tint, offset and parallax, tiles that move (`animate`), several sheets, tiles mirrored and turned. Drawn
    as chunks of 32 × 32 that re-mesh by themselves and are left out when off the screen. `map.solid()`,
    `map.ledge()`, `map.move(position, half, delta)` (a box sliding through: walls, floors, ledges from above only)
    and `map.cast(from, to)`. `autotile()` for edges that join by themselves. `loadTiled()` / `parseTiled()` read the
    Tiled editor's `.tmj`, `.json` and `.tmx` (tilesets in their own files; CSV and base64 with zlib or gzip, zstd with `{ unzstd }`;
    maps without an edge; groups; objects, properties, picture layers). Square maps only so far.
  - *The camera and far layers.* `<Camera2D height | ppu zoom pixelPerfect follow smooth deadzone bounds>` with
    `shake()`, `toWorld()`, `toScreen()`; `<Parallax>` as a picture repeated for ever or as a group that lags.
  - *In 3D (HD-2D).* A sprite with `upright`, `alphaTest` and `castShadow` stands in a lit scene behind a lens and
    throws the shadow of what is painted. For that, a pass that writes depth alone (`depthMaterial()` says
    `depthOnly`) draws a mesh with its material's own `cast` material where it has one (WebGL2 and WebGPU).
  - Proven on a real GPU (WebGL2, Chrome): every painted colour read back exactly, stripes one pixel wide two
    pixels wide at any camera place, clips, clicks on a sprite and on a cell, a backdrop's lag, a quarter-size
    picture with hard pixels, focus and shadows in the 3D scene.
- **Maps seen at a slant (`@clarity-js/gl`).** `createTilemap({ orientation: 'isometric' | 'staggered' })`: cells as
  diamonds, or as diamonds in rows with every other one set aside (`stagger`). A tile taller than its cell stands up
  and is drawn by how far down the picture its foot is (a layer's `sorted`: 'tall', true or false; on squares too, for
  trees to pass behind); tiles are then cut out and solid, so depth decides. `<Sprites depth={ map }>` puts sprites
  between them. `map.place(gx, gy)`, `map.grid(point)`, `map.depth(y)`, `map.around(x, y)`; `map.move()` and
  `map.cast()` in the grid of a map of diamonds. `<Tilemap reveal={ hero }>` / `map.reveal()` opens what stands in
  front of a place in a fine pattern. A click on a standing tile says its own cell. `loadTiled()` reads isometric and
  staggered maps, with things placed on them told in cells. Proven on WebGL2 in Chrome: who is behind a pillar and who
  is in front, the opening, clicks, staggered rows.
- **Finding a way (`@ozsarman/clarityjs/path`, a new entry of the core).** `gridPath()` (A*: four ways or eight,
  never squeezing past a corner unless told, `cost`, no edge needed, `near`, neighbours of your own),
  `gridSight()`, `smoothPath()`, `flowField()` (one map of ways for a crowd), `navMesh()` (convex shapes or a
  ground's triangles with a slope limit; `path(from, to, { radius })` pulls the string tight) and `follower()`.
- **A game's own art in the kits (`@clarity-js/engine`).** game.json's `art` ({ sheet, frame | frames, fps,
  sprites }) makes `platformer`, `top-down` and `shmup` draw pictures in place of their shapes: a frame, frames in
  turn, or a list for each thing a part does (a hero's idle, run, jump, fall). A part with no picture keeps its
  shape. `clarity game validate` and the schema check it; `createArt()`, `checkArt()`, `ART_ROLES` in code.
- **3D: what the roadmap still had open against a headset, the light, physics and the file formats
  (`@clarity-js/gl`).**
  - *In a headset.* `<XRDepth hides>` (AR depth sensing): what the headset measures of the room is written into the
    depth buffer before the scene, so a hand or a chair in front of a thing covers it; read whichever way the headset
    gives it (numbers or a texture, 16-bit or float, a depth buffer of its own). `<XRTouch>`: a fingertip is a pointer
    that presses meshes (`onPoke`, `onPokeMove`, `onPokeEnd`, and `onClick` if asked). `<XRGrab>`: a group picked up by
    a pinch, a fist or a controller's squeeze and let go with the speed it had. `closest(root, point)`: the nearest
    point of any mesh. A hand also has `fist`, `squeezing` and `holding`. All of it held to a made-up headset, like
    the rest of WebXR here.
  - *Light.* Every lamp can throw a shadow, the ones that shine all round too: the lamps' shadow map lays out as
    many tiles as they need (48 for eight lamps all round) and shrinks them to stay within 4096 texels a side; a lamp
    all round finds its six looks in the shader from its own place. `<AreaLight shape="disc" | "tube">`. Glass is seen
    through glass (`refraction({ layers })`) and parts colours at an edge (`glass(material, { dispersion })`).
    `<ReflectionProbe live>` looks again as the scene runs, worked out on the GPU. `motionBlur({ objects: true })`
    smears each thing by its own movement.
  - *Shapes and helpers.* `extrude()` and `textShape()` take `bevel` and `bevelSegments`. `<Bones of={ model }>` draws
    a skeleton, `<Lamps>` every lamp where it is. `<Handle of={ [a, b, c] }>` is one handle on several things, at their
    middle (`pivot="each"`: each where it stands); its callbacks are told the first and, second, all.
  - *Files.* KTX2: BC4, BC5, BC6H and ASTC in every block size kept packed (BC4 and BC5 opened where the GPU does not
    read them), R11G11B10 and RGB9E5 opened to 16-bit floats. Draco point clouds packed as a k-d tree. glTF:
    `KHR_materials_specular`, `ior` on what is not glass, the pictures of clearcoat and iridescence,
    `KHR_materials_dispersion`, and `KHR_materials_variants` (`model.variants`, `model.variant(name)`).
  - Proven on a real WebGL2 context here (software): depth sensing its four ways, seven and twelve shadow tiles, disc,
    ellipse and tube lights against arithmetic, glass through glass and the edges of its colours, the live probe
    against the one made on the page, things smeared by their motion, BC4 and BC5, the film's and coat's pictures,
    bevels and a solid letter, the handle on several things under a real mouse, bones and lamps. Not yet tried: BC6H
    and the ASTC blocks other than 4 × 4 on a GPU that reads them.
- **Clarity Agent 0.2: what a step changed and the way back, runs with nobody there, a team's chat, more editors, an
  app.**
  - *Checkpoints, diffs, undo.* A write is asked with its diff; a step lists the files it changed, each with its
    diff; **Undo from here** puts them back as before that step (later steps too) and tells the agent; a file you
    changed since is not overwritten unless you say so. In the terminal `/changes`, `/diff`, `/undo`; in VS Code a
    change opens in the editor's own diff view. What a command changes is listed, not kept. (`createCheckpoints`,
    `lineDiff`: the diffs are valid patches, checked with `patch(1)` on 300 random edits.)
  - *Headless.* `clarity agent --headless` runs one task with nothing asked (`--json`, `--summary`, `--task-file`,
    `--max-steps`, `--strict`, `--yes`), ending with a code a pipeline reads. `clarity agent ci github | gitlab` writes
    a job that runs it and opens a pull request; not yet run on either service.
  - *Schedules.* `clarity agent schedule add "<cron>" "<task>"`, `list`, `remove`, `run`, `due`: cron's five fields,
    in the computer's time, each run headless.
  - *Chat.* `clarity agent chat`: tasks from Slack, Discord, Telegram and Linear, by people on a list
    (`clarity agent chat allow <service> <user>`), with questions as buttons; every request checked against the
    service's signature. Tested against stand-ins of the four services; none connected for real yet.
  - *Editors.* The VS Code extension (1.4.3, packed: `clarity-vscode.vsix`) installs in Cursor, Windsurf and VSCodium
    from the file; it is not on Open VSX yet. A plugin for JetBrains IDEs (`packages/jetbrains-clarity`): the grammar
    and the agent in a tool window.
  - *An app.* `packages/clarity-agent-desktop`: Electron with the agent inside it, for macOS, Windows and Linux; a
    window per project that can show nothing but the agent's page. Run as the packed app on Linux and, signed ad hoc,
    on a Mac (Apple Silicon); the Windows app is packed on Windows 11 and started there, its panel shown; none is
    signed for handing out.
- **Clarity Agent in a window and in VS Code.** `clarity agent app` shows the conversation in a window of its own: a
  server on `127.0.0.1` with a token for that run, its page opened without the browser's bars where Chrome, Edge,
  Chromium or Brave is found, and installable from there. The Clarity.js extension for VS Code has the same panel as a
  view in the side bar (the model from a quick pick, a key typed into the editor's password box, only in a trusted
  folder; `clarity.agent.model`, `clarity.agent.mode`). Both are one component written in Clarity
  (`packages/clarity-agent/ui/Panel.clarity`) over `createSession()` (`@clarity-js/agent/session`): the task typed, the
  steps as they happen, a question as a card with Allow and Don't allow, Stop, New. Tried in a real browser against
  the window's own server, and as the packed extension against a stand-in for the editor; not yet in VS Code itself,
  and not with a real model's key. It is not a signed, packaged desktop app.
- **Soft bodies: `@ozsarman/clarityjs/soft`.** `softBody(world, { shape: 'box' | 'ball', … })`: points held by links
  and by the room they enclose, stepped with the world and kept out of its planes, balls, capsules and boxes;
  `stiffness`, `volume`, `pressure`, `bounce`, `pins`. Drawn with `<SoftBody of>` from `@clarity-js/gl`.
- **The entry for js-framework-benchmark** (`benchmarks/js-framework-benchmark/keyed/clarity`): one component with a
  keyed `<list>`, and an e2e test that runs the benchmark's own checks against it (the row's markup; keyed on swap,
  replace and remove). Not sent: it names the release that has the keyed fix, which is not on npm yet.
- **Charts: what Highcharts and ApexCharts have beyond Chart.js (`@clarity-js/charts` 1.1).** Thirty more types, each a
  dataset `type` under the names those libraries give it: `candlestick`, `hollowcandlestick`, `heikinashi`, `ohlc` and
  `hlc` on a time series that leaves out the days with no trading, with the indicators `sma`, `ema`, `wma`,
  `bollinger`, `macd`, `rsi` and `momentum` worked out from the dataset they are linked to; `boxplot` (from the numbers
  or a summary), `violin`, `areaRange`, `errorBar`, `dumbbell`, `lollipop`, `bullet`; `treemap` and `sunburst` from rows
  with parents, `sankey`, `funnel`, `pyramid`, `waterfall` with its sums, `heatmap` on a colour axis (stops, min and max
  colours, classes, with its legend), `timeline` (`xrange`, `rangeBar`); `gauge`, `solidgauge`, `radialBar`,
  `wordcloud`, `item` (a parliament) and `streamgraph`. Percent, expand and stream stacking; axes in a stack (`stack`,
  `stackWeight`). Around a chart: annotations (lines, boxes, ellipses, points, labels, polygons) and an axis's plot
  bands and lines; data labels (anchor, align, contrast colour, overlaps left out); zoom and pan by drag, wheel and
  pinch with limits (`chart.zoom()`, `pan()`, `resetZoom()`), a measuring ruler, a crosshair, charts in a `group` that
  hover and zoom together; a navigator and a range selector, a brush that sets another chart's range, a toolbar that
  downloads PNG, SVG or CSV; drilldown; data grouping. Themes (light, dark, auto, `Chart.registerTheme()`), palettes,
  gradients and patterns wherever a colour goes, responsive rules in either library's form, a sparkline mode.
  `addPoint()` and `appendData()` (the marks slide along), `saveView()` and `restoreView()`, `toCSV()`, `toSVG()`,
  `download()`, and `sonify()`, which plays the data as notes and shows each point as it sounds. `Highcharts.chart()`,
  `Highcharts.stockChart()` and `new ApexCharts(el, options).render()` read those libraries' common options as written
  and return handles with their usual methods (`series[0].addPoint`, `xAxis[0].setExtremes`, `updateSeries`,
  `toggleSeries`, `ApexCharts.exec`); `fromHighcharts()` and `fromApex()` give the configuration. The docs page draws
  fifteen of the types and a stock chart, tried in Chrome (drag to zoom, the navigator, a range button, the toolbar,
  the ruler, drilldown, the tooltips).
- **Clarity Agent: `@clarity-js/agent` 0.1, `clarity agent`, `clarity dream`, `clarity gen`, `clarity keys`, `clarity ship`.** An
  open-source (MIT) agent that builds websites, web apps, dashboards and games with Clarity, on the user's own model:
  Anthropic, OpenAI and Gemini, the OpenAI-compatible APIs of DeepSeek, Kimi, MiniMax, Qwen, GLM, Mistral, xAI, Meta's
  Model API, Groq, Together, Fireworks, Cerebras, DeepInfra, NVIDIA and Ollama Cloud, servers on the same computer
  (Ollama, LM Studio, vLLM, llama.cpp, MLX, Jan), or any OpenAI-compatible server; a model with no tool calling gets its
  tools in words, and a reasoning model's thinking goes back with its tool calls. It uses Clarity's own tools
  (the reference, the compiler, a server render, a look at a page, the game engine; the same as `clarity mcp --make`,
  now also `@ozsarman/clarityjs/make`), file tools that never leave the project, commands asked unless allowed, and
  asset generation asked with its price. Keys stay on the computer (the environment, the macOS keychain or Linux
  secret-tool, or a file only its owner can read); spending has daily, monthly and per-service limits and a ledger.
  **Dream Engine** (`clarity dream`) turns a sentence into a design for an app, a site or a game: at most three
  questions, three original concepts, then dream.md, style.json and assets.yaml. **Connectors** (`clarity gen`):
  ComfyUI on the same computer and Comfy Cloud, Higgsfield, MiniMax (images, Hailuo video, voice), ElevenLabs (voice,
  sound effects, music), Cartesia (voice), Tripo and Meshy (3D models), Black Forest Labs (FLUX.2), Recraft (SVG icons
  and logos: the new `vector` kind), PixelLab and Retro Diffusion (pixel art), Stability (Stable Image), fal and
  Replicate (hundreds of models by id), OpenAI images and Gemini (images, Omni video, speech); files are saved into the
  project and a request is not paid twice. **Ship** (`clarity ship`, and the agent's `ship`, always asked): Netlify,
  Cloudflare Pages, Vercel, GitHub Pages, Surge and itch.io, each with its own command-line tool and the key in its
  environment. A docs page at /docs/agent.
- **Clarity Agent, the wave from the provider research.** Models: Cohere, BytePlus ModelArk, Azure OpenAI, Amazon
  Bedrock and Vertex AI (an address filled from your account, Vertex's token from gcloud). Asset connectors: Runway,
  Luma, PixVerse, Vidu, Leonardo, Ideogram, Krea, Adobe Firefly, Scenario, Ludo.ai, Runware, WaveSpeedAI, Atlas Cloud,
  3D AI Studio, Stable Fast 3D, Inworld TTS, Groq Orpheus, Beatoven, Gemini Lyria, Figma exports, and Forge/A1111,
  Draw Things and Piper on the same computer (38 in all). Ship: your own server over SSH (also Hostinger), GitLab
  Pages, Fly.io, Railway, Render, DigitalOcean, Firebase Hosting, Poki, Steam, Google Play, App Store Connect and the
  Meta Horizon Store (18). `add_integration` writes a service's client into the app (15: databases, payments, email,
  sign-in, errors, analytics, talking characters). Any MCP server becomes tools.
- **Charts: maps, 3D, networks, organization charts, Venn diagrams, parallel coordinates and Gantt charts (also in
  `@clarity-js/charts` 1.1).** `map` (`choropleth`) of `@clarity-js/charts/maps/world` (countries by ISO code, ISO-3
  code or name), `@clarity-js/charts/maps/turkey` (81 provinces by code, plate or name), both made from Natural Earth
  (public domain) by `scripts/build-chart-maps.mjs`, or GeoJSON of one's own joined by any of its properties; on the
  colour axis, with labels; projections `equalEarth`, `naturalEarth`, `mercator`, `equirectangular` and `orthographic`
  (a globe that a drag turns); `mapbubble` and `mappoint` by country or by longitude and latitude; zoom and pan.
  `column3d` and `bar3d` (side by side, or one row behind another), `pie3d` and `doughnut3d` (a slice pulled out),
  `scatter3d` and `surface` in a cube, set by `options.chart3d` and turned by a drag. `network` laid out by forces, the
  same each time, with nodes that can be dragged; `organization` (boxes, top down or across) and `treegraph` from rows
  with parents or `[from, to]` links; `venn` (exact for two sets, close for more, each region found under the pointer);
  `parallel` coordinates (an axis per label, numbers or words). Gantt: a timeline's tasks take an `id`, a `dependency`
  (drawn as an arrow) and `milestone: true` (a diamond); the type `gantt`. `Highcharts.mapChart()` and
  `Highcharts.ganttChart()`, and `options3d`, `parallelCoordinates`, `networkgraph`, `organization`, `treegraph`, `venn` and
  a map's `joinBy` in `Highcharts.chart()`. The docs page has a second gallery of twelve of them, tried in Chrome (a
  country's tooltip, the wheel on the map, dragging the globe, the 3D columns and a node, the Venn and Gantt tooltips).
  The full package is about 102 kB gzipped; the maps load on their own (31 and 19 kB).

### Changed

- `size-budget.json` carries a `why` beside each limit raised by hand; `size:check -- --exact` prints bytes and
  `--write` keeps the reasons. Soft bodies have a line of their own.
- Charts: a category axis that stands up (a horizontal bar chart) lists its labels from the top down, as Chart.js
  does; a slice or ring that is a whole circle is drawn (one arc back to its own start drew nothing); on a server,
  text is measured letter by letter, so axis labels are not cut. Several charts drawn as strings into one page no
  longer share the ids of their clip paths (each was cut by the first one's).

### Fixed

- **Windows.** Everything was run on Windows 11 for the first time (Node 26, a checkout with Git's own settings):
  the three test suites, the command line from npm, the VS Code extension and the desktop app. What that found:
  - *Types in a `.clarity` file.* `clarity check`, the language server and the VS Code extension read the text on
    disk and not the text in the editor, or said nothing at all: TypeScript writes a file's name with `/` and the
    editor may write the drive's letter small, so the same file was looked up under two names. A file has one name now.
    The VS Code extension is 1.4.3 with this.
  - *The agent's commands.* `run_command` handed its line to `cmd` with Node's quoting, and a command with `"` in
    it did not run. The line is given as written; a command that is stopped takes what it started with it; the
    tool says which shell it is; `\r\n` in the output is `\n`. Paths told to the model and written into code
    (`assets/image/a.png`, `src/App.clarity`) have `/`.
  - *Reports.* `clarity lint`, `clarity check`, `clarity format` and `clarity-port` print `src/App.clarity` on every
    system.
  - *Building.* The desktop app's `build.mjs` and the built-in dev server named their own files in a way Windows
    does not open, and a `runtimePath` handed to `compile()` as `C:\…` was written into the module with its `\`
    read as escapes.
  - *The repository.* `.gitattributes` keeps `\n` in every checkout (the formatter writes `\n`, and the files made
    from others are compared byte for byte), and the tests no longer need `sh`, `python3`, a path that starts
    with `/` or the right to make a symbolic link. The browser tests ran on Windows too, on WebGL2 and WebGPU (a GTX
    1070, Chrome).
- **A splat that lies exactly along the screen's axes is drawn.** A long splat seen square on, wider than it is
  tall, has no slant on the screen, and the direction of its long side was worked out from the slant: the answer
  was not a number and the splat was not drawn at all (seen on an M4 Max with WebGL2 and with WebGPU, and for
  long splats on a software renderer too). The direction is now written the way that always has a length.
  Captured scenes hardly ever hold such a splat; ones made with `makeSplats()` do.
- **Water on the GPU keeps its waves' height.** `fluid()` keeps heights and speeds as half floats, and a GPU rounds
  what it writes to them in its own way. Where that is towards zero, every step took a little off every wave: after
  a second and a half the water stood a fifteenth of a wave's height from where `fluidCPU()` put it (seen on a
  software renderer and on an M4 Max, with WebGL2 and with WebGPU). The step now rounds to the nearest half float
  itself, on the GPU and in JavaScript alike, and the two are within a third of a percent of each other on both.
- **GLSL that chooses one of two matrices builds on WebGPU.** `k > 0.5 ? mat3(…) : mat3(…)` became a `select()`
  in WGSL, which takes numbers and vectors only, and the shader was refused. The translator now writes an `if`.
- **Borrowed Light: the band between a butterfly's wings stays still.** The hindwing beat a little after the
  forewing everywhere, so where the two overlap one passed through the other twice a beat and the dark band
  between them jumped. The forewing now carries the hindwing where it lies over it, and the hindwing's own,
  later beat takes over only towards its trailing edge.

### Showcase

- **Coral Passage**, a tenth study: a coral reef a few metres under the surface. Two blue tangs lead the way
  through five parts of it, and twenty-three kinds of fish live along the way: tap one, or choose it in the
  field guide, and the view goes to swim beside it. The fish are the Fish Kit of
  [Nachat's Aquarium](https://cda-social.github.io/aquarium/models-gallery.html#reef) (なちゃっと水族館),
  which gives its models to the public domain (CC0 1.0) and asks for no credit; it is credited in the field
  guide, in the study's notes and in `passage/credits.json`. How the fish swim is a shader of the scene, not
  the kit's code for three.js. An agent follows a fish through the contract, and the rules have a test. Forty
  worlds.
- **Breakwater Run**, an eighth study: a one-kilometre night sprint through a working port, on a quay
  road wet with rain. The throttle is automatic; change up in the green band, sit in the rival's
  slipstream, pull out to pass and keep clear of the service wagons. The cars are the coupe of our own
  from Midnight Replay. An agent drives it through its contract, and its rules have a test.
- **Borrowed Light**, a ninth study: a shaft of light through a forest canopy at first light, in the blue
  hour or at moonrise. Tap to move the light, and call a monarch, a blue morpho or a luna moth into it;
  the wings are our own paintings and geometry, and light passes through them. The canopy is a
  photograph (Mossy Forest by Greg Zaal, Poly Haven, CC0), credited in the study's notes. Thirty-nine
  worlds.

---

## [1.16.0] — 2026-12-05

A game engine for AI agents. The core as it stood on 3 December, when this step was finished (the unit tests
were run on that code again before it went out); `@clarity-js/engine` itself is on npm as 1.0.0, in its state
of today.

### Added

- **A game engine for AI agents: `@clarity-js/engine` 1.0 and `clarity game`.** One sentence becomes a game that
  bots have played before it is handed over. A game is `game.json` (plain data, checked against its schema with
  the line and the fix for each mistake) and `rules.js` (the kit's hooks). Kits: `puzzle-grid` (match, push,
  lights, slide), `platformer` (coyote time, a jump buffer, walkers, spikes, coins, checkpoints) and `blank`. The
  kit, goal and look (seven styles) are read from the sentence; levels are made so they can be finished (push
  levels pulled back from their solution and kept only when the way is long enough, lights by presses, slides by
  shuffles, platformer gaps kept jumpable); a match target is set by playing. Three bots (random, greedy,
  planner) play every level; `play()` reports finish rates, moves or time and deaths, and the checks with the
  smallest change that makes a failing one pass; `fit()` applies them. `clarity game new | play | validate |
  kits` (with `--json`), and in `clarity mcp --make` the tools `game_kits`, `game_new`, `game_validate`,
  `game_play`. `@clarity-js/engine/view` draws a game on a canvas in its look, played with keys, a touch pad, a
  gamepad, or an agent through its contract. The gate of its design: twenty one-sentence pitches, nobody touching
  them, at least sixteen ready — twenty were. A page at /docs/engine makes a game from a sentence in the browser.
- **The engine's six more kits, a level editor and looks as recipes (E2).** `top-down` (rooms, chasers and
  sentries, a key and its door, gems), `shmup` (waves, aimed shots, power-ups, a boss), `racing` (a track from
  control points, a car that runs wide, laps, rivals tuned by playing), `card-board` (shed a hand, or tokens in a
  row, against a rival that thinks), `explore-3d` (an island drawn as a diorama: find, ask, bring home) and
  `physics-toy` (topple or stack on Clarity's physics). Each has its level maker, its own three bots and the
  changes that make a failing level pass. `@clarity-js/engine/editor` paints maps cell by cell, shows other levels
  as forms, plays a level in place and asks the bots; clarity-js.com/make is that editor with a game maker. Looks
  are recipes (corners, glow, gloss, outline, pattern, shade) that game.json can change. The gate: every kit's
  example pitches made into games the bots finish — 25 of 25.
- **Export, sound, and the editor with an agent (E3).** `clarity game export --target html | itch | web | pwa |
  desktop | capacitor | quest` (and MCP `game_export`) packs one build of the game: one HTML file with everything
  inside, a zip for itch.io, an installable page with icons drawn from the palette and a service worker, an
  Electron shell, a Capacitor app's www/, a full-screen page for the Quest's browser. Music is composed from the
  game's seed in a mood and effects are synthesized for its events (`"sound"` in game.json; M mutes). The editor's
  Easier and Harder take each kit's smallest change; a request written for the agent waits in the editor's
  contract and is answered with `setLevel`, a step Undo takes back. The gate: the one file opened from the disk
  and the itch.io zip unpacked and served both play to the end in Chrome. Electron, Capacitor and the Quest were
  not run here: their folders are written and checked, installing them is the next step.

---

## [1.15.0] — 2026-12-05

A strict Content-Security-Policy and Trusted Types, an MCP server that makes, an add-on for Blender. The core as
it stood on 3 December, when this step was finished.

### Added

- **A strict Content-Security-Policy and Trusted Types.** The runtime writes no HTML strings and no style
  attributes: `style={ … }` and `style="…"` go through the CSSOM, emptying an element is `replaceChildren()`,
  component styles are constructed style sheets (a `<style>` with the page's nonce where a browser has none:
  `configureCSP({ nonce })`, or the `<meta property="csp-nonce">` that `@clarity-js/ssr` writes), and the HTML
  of a server component goes in through the Trusted Types policy `clarity`. Transitions, fonts, the default
  not-found and loading pages, the CSS the non-Vite bundlers inject, and `@clarity-js/gl`'s island, panel and
  focus ring follow the same rules. Proven in Chrome under `script-src 'self'; style-src 'self';
  require-trusted-types-for 'script'; trusted-types clarity` with nothing refused.
- **`clarity check --csp [path]`**: what in a project such a policy refuses — an HTML string given to
  `innerHTML`, `eval` and `new Function`, inline handlers and scripts, `setAttribute('style')`, `javascript:` —
  with file, line and what to write instead, and a policy the app can be served with. `// csp-ok` marks a line
  that was looked at.
- **The Clarity add-on for Blender** (`packages/clarity-blender`, Blender 3.6 to 5.x; installs from
  `clarity-blender.zip` as an extension or a legacy add-on): File › Export › Clarity scene writes the scene as a
  `.glb` and a `.clarity` component (Blender's camera framed as its render frames it, its lamps as tags, the
  world's colour), and a live link (`http://127.0.0.1:7340`, pages of this machine only) sends moves of objects,
  the camera and the lamps as they happen and the scene again after other changes. `@clarity-js/gl/blender`:
  `blenderLink()`, the browser's end, connected only when the page's address has `?blender`. Run in Blender 5.1.1
  (headless) and against the add-on's own server in Chrome.
- **`clarity mcp --make`**: tools for an agent that builds with Clarity. `clarity_docs` (the language reference
  by topic), `clarity_validate` (compile a text or a file: errors with line, column and what to write; the
  linter; the CSP check), `clarity_run` (render a file with its imports on the server, server components
  waited for, each run seeing the files as they are now) and `clarity_look` (a headless browser's picture of a
  page of this machine, what is on it in words, and its console errors).

### Changed

- The hydration check compares style attributes by their declarations (the CSSOM writes `margin:0` as
  `margin: 0px;`).

---

## [1.14.0] — 2026-12-05

Server components, partial prerendering, deploy adapters. The core as it stood on 3 December, when this step was
finished; `@clarity-js/ssr` 1.1.0 is on npm in its state of today.

### Added

- **`server component`**: a component that runs only on the server, may wait for its data and sends the
  browser HTML and no code. Its body is any code (`const posts = await db.posts(tag)`, `if (!post) throw
  notFound()`) and a render drawn from it; `state`, `effect`, `onMount` and the like are refused where they are
  written. The components it imports come alive in the browser as islands, with the children the server drew
  for them; their props cross as data, and a function handed to one is refused by name. On the server the page
  is rendered in passes until no loader is left waiting (loaders met together run together); in the browser the
  file is a stub that takes the HTML the server drew and asks `/_clarity/server` when it needs a server
  component again or its props change. Markers are comments, so neither needs a wrapper element.
  `serverContext()` is the request; `renderServer()` in `@ozsarman/clarityjs/ssr`; `hydrateIslands()` for a page
  with no client render of its own. The Vite plugin compiles the file in full for SSR and as the stub for the
  browser; nothing the server component imports reaches the browser's bundle.
- **Partial prerendering**: `<defer>` with a `fallback` slot (or attribute) marks what depends on the request.
  `prerender({ ppr: true })` makes each page with holes a shell; `createHandler({ ppr })` answers with the shell
  at once and sends the holes' contents after it in the same response, as templates a small script
  (`/_clarity/fill.js`) and `hydrateRoot()` put in place. No inline script: the page's data is JSON
  (`dataScript: 'json'`), and the shell's nonce is replaced by the request's own. Without that server mode
  `<defer>` is its content.
- **`clarity build --adapter node | static | vercel | netlify | cloudflare`** (`@clarity-js/ssr/build`, with the
  project's own Vite): the browser's files, the pages and shells the server entry names, and what the platform
  runs — a Node server that serves the files first (`withStatic()`), a static site, Vercel's Build Output API, a
  Netlify function (Frameworks API), a Cloudflare worker with its static assets. The Vercel, Netlify and
  Cloudflare servers are one file each with nothing to install; the worker has nothing of Node in it; the
  shells are in the bundle. The browser entry is read from Vite's manifest (`setClientAssets()`).
- `@clarity-js/ssr` 1.1.0: `streamPPR`, `shellHoles`, `setShells`, `setClientAssets`, `pprShells`, `withStatic`,
  `/_clarity/server` and `/_clarity/fill.js`.

---

## [1.13.0] — 2026-12-05

Charts and animation. The core as it stood on 3 December, when this step was finished; `@clarity-js/charts` is on
npm as 1.1.0, in its state of today.

### Added

- **`@clarity-js/charts`**, a new package: Chart.js's configuration and API, drawn by Clarity. Every type
  (line, bar, radar, pie, doughnut, polarArea, bubble, scatter, mixed), every axis type (category, linear,
  logarithmic, time, timeseries, radialLinear, several by id), the plugins (title, subtitle, legend,
  tooltip, filler, decimation with LTTB and min-max, colors) and plugins of your own with every hook, the
  interaction modes, scriptable and indexable options, animations, and the instance API (`update`,
  `destroy`, `resize`, `hide`/`show`, `toggleDataVisibility`, `setActiveElements`,
  `getElementsAtEventForMode`, `toBase64Image`, `Chart.register`, `Chart.getChart` …). Drawn as SVG by
  default (a screen reader is told what the chart shows and finds a table of its numbers; the keyboard moves
  along the points; styles go through the CSSOM, so a strict CSP lets it through), on a canvas when asked,
  and as a string on a server with `renderToSVG`. In markup, `<Chart type data options />` follows its state;
  `<LineChart>`, `<BarChart>`, `<PieChart>`, `<ScatterChart>`, `<Histogram>`, `<Sparkline>` take rows.
- **`@ozsarman/clarityjs/animate`**: `tweened` and `spring` values, `animate()` for an element's transform
  and CSS, `timeline()`, `flip()` for a list that slides into its new order, `draggable()` with inertia,
  bounds and snapping, `stagger`, `scrollProgress` and the eases. It all runs on the shared frame clock, so
  `clock.pause()` and `clock.step()` hold and step every animation; when the reader asks for less motion,
  values go where they are sent at once. `frame(fn, { own: false })` is a callback the caller stops.

---

## [1.12.0] — 2026-12-05

Water that moves, fast bodies, a playground and a scene editor. The core as it stood on 3 December, when this
step was finished; the water itself is in `@clarity-js/gl` 1.7.0.

### Added

- **`fluid()` in `@clarity-js/gl`**: a body of water on the GPU that moves when it is touched. A height
  field moved by the wave equation in fixed steps a second (so waves cross the pool at the same speed on
  every screen); `drop()` and `wake()` push it, `solid` marks walls the waves come back from, and
  `FLUID_GLSL` reads it in a shader (height, normal, and the light the waves gather on the bottom).
  `fluidCPU()` is the same water in JavaScript, step for step; on WebGL2 and on WebGPU the GPU stays
  within half a percent of it.
- **Fast bodies do not pass through thin ones** in the physics kit. A body that would move further in one
  step than half its thinnest part is swept along its path and stops where it would first touch
  something: a ball at 150 m/s stops at a board two centimetres thick, a wall of two triangles and a floor.
  Slower bodies are not swept, so a world steps exactly as before (the cross-machine fingerprint is
  unchanged). `continuous: false` turns it off.
- **The playground** on the site (`/playground`): write a component and see it run, with the real
  compiler in the page. It runs in a sandboxed frame with no origin of its own (it cannot reach the
  site), shows the compiler's message with its line, what the component logs, the JavaScript it became,
  and a link that carries the code.
- **The scene editor** on the site (`/editor`), written in Clarity: put shapes and lamps in a scene, pick
  them where they are, move, turn and scale them with the handle (W, E, R, with snapping), set their
  colour and surface, light the scene with the sky and a sun, undo and redo. The scene is kept in the
  browser and saved to a file; **Export code** writes it as a component — markup inside a `<Scene>`, with
  the camera where you are looking — that compiles and draws the same things in the same places.

### Fixed

- **A keyed list swapped in place keeps its rows.** `rows[1] = rows[998]; rows[998] = a` passes through a
  moment with two rows of one key; the row taken off the page then was disposed and made again a moment
  later. Rows taken off by a change in place now wait off the page until the task ends, and a key that
  comes back gets its own row, element and all (found with js-framework-benchmark's keyed check).

### Showcase

- **The Sea Bath**, a seventh study: a wooden bathing house on piles round a square of sea, after the
  old sea baths of Moda, in a block cut from the sea so the sides show the sea grass, urchins and fish
  under the deck. The water is `fluid()`: tap it, or send the diver off the board (a swallow, a pike or
  a bomb), and the rings run out, come back from the piles and the edges, rock the rowboat and throw
  moving light on the sand. Morning, noon, sunset or night with the lanterns lit, still or with a breeze.
  Thirty-seven worlds.
- **Midnight Replay**, a sixth study: a coupe waits outside a neon arcade at two in the morning. Rain,
  a thunderstorm, sleet or snow: puddles break the neon into pieces, lightning comes before its thunder,
  and snow settles on the car and the pavement. Insert a coin and steer through eight gates on the
  racing cabinet in the window; the best run stays in this browser. An agent plays it through its
  contract. Thirty-six worlds.
- **Little Lantern Harbour**, a fifth study: pilot a small tug round a lighthouse island and tow a mail
  float, a loose skiff and a lost net home, by day, at golden hour, in a squall or on night watch, with a
  camera under the water on the reef. An agent pilots it through its contract. Thirty-five worlds. A tow
  never sails into the tug's hull: the two are kept apart as the shapes they are, and a tow pinned against
  the shore stops the tug instead.
- **Afterglow**: the cat walks its path as one smooth line. It turned in jerks at every point of its path
  (up to 2.7 rad/s, three times a second while roaming) and its planted paws slid with each jerk; now its
  turning eases in and out, it slows only where a bend needs it, and a paw on the ground stays where it
  came down.

## [1.11.0] — 2026-12-02

### Added — six packages, 1.0.0 (they need `@ozsarman/clarityjs` 1.10 or later)

- **`@clarity-js/forms`**: fields as signals with their error, touched, dirty and pending state; errors
  shown once a field was touched or the form submitted; rules, async rules that are debounced and
  never answered out of order, Standard Schema (Zod, Valibot, ArkType) and Yup, a server's `{ errors }`
  on the fields, lists of forms.
- **`@clarity-js/i18n`**: the core's i18n with ICU messages (plural with `=0`, `#` and offset, select,
  selectordinal, number with skeletons, date, time), `onMissing`, and `clarity-i18n check`.
- **`@clarity-js/ssr`**: one Web-standard handler (`Request` → `Response`) that renders pages with their
  loaders, `useServerData`, `useHead` and the router's path, answers API routes and server actions,
  redirects and 404s, streams; on Node, Express and Fastify through adapters; `prerender` and
  `scanRoutes`. Replaces the 0.2 middleware, which was never published.
- **`@clarity-js/testing`**: Testing-Library queries (role and name, label, text…), `user` events that act
  as a person does, and a Node loader for `.clarity` files with a document, on the core's test kit.
- **`@clarity-js/ai`** (was `clarity-ai`, never published): the audit chain is now SHA-256, or
  HMAC-SHA256 with a key, over every field of an entry (it was a 32-bit FNV hash of five fields), with
  `export()`, a server-side `verifyChain` that needs no page runtime, and `clarity-ai verify`.
- **`@clarity-js/secure`** (was a private proof of concept): `clarity-secure check | build | verify`
  over the compiler's security rules, the redaction report, the mangler with its own acorn/astring,
  and SHA-256 Subresource Integrity manifests.
- **Docs**: a Packages page; the `clarity` skill's recipes cover forms, translations, a whole server,
  tests by role, the signed audit and the security pass.

### Added — screens that are kept, view transitions

- **`<activity visible={ … }>`** (or `mode="visible" | "hidden"`): what is inside is made once and kept with
  its state; hidden, it is not shown, is `inert`, and its updates wait until it is shown again, when what
  changed is drawn once. `onActivity(fn)` tells a component under it when it is hidden and shown.
- **`viewTransition(update, { types })`** runs any change of state as the browser's view transition, and
  just runs it where there is none or the reader asked for reduced motion. **`<ViewTransition name>`** names
  its element for one.
- **`hidden={ "until-found" }`** is written as that value, on the page and by the server (it was turned into a
  plain `hidden`), so find-in-page can reach a closed part and `on:beforematch` hears it.

### Added — urgent first: transitions, deferred values, virtual lists, the Performance panel

- **`startTransition(fn)`**: the writes happen now; what they make the page draw waits for what is urgent
  (typing, clicks, animation) and is drawn a few milliseconds at a time (`transitionSlice.ms`, 5), with
  the browser let in between. An urgent write takes a waiting effect at once. Resolves when all of it is
  on the page; `transitionPending` says whether something is still being drawn.
- **`deferred x = …`** in a component (and `deferred(() => …)` from JavaScript): a computed that lags. It
  takes each new value in a transition, skipping those it was too late for; `x.pending` says it is behind.
  On the server it is its value at once.
- **A list changed inside a transition** that has rows to make makes them off the page, a slice at a time,
  and puts them in at once: never half a list. Changed again meanwhile, it starts over with the rows
  already made; an urgent change wins at once. (A list no longer looks a created row up in an array per
  row: putting thousands back was quadratic.)
- **`<list virtual>`**: only the rows in view and a few either side (`overscan`, 6) are made; a spacer
  above and below stand for the rest, so the scroll bar is the whole list's. `rowHeight={ 24 }` when rows
  are one height, otherwise each drawn row is measured and the rest guessed at the average. The view is the
  nearest scrolling ancestor, else the window; a focused row stays while it is near; each row's element is
  told `aria-setsize` and `aria-posinset`. On the server, the first window.
- **`tracePerformance()`**: what Clarity does goes to the browser's timeline (`console.timeStamp`), and
  Chrome's Performance panel shows it in tracks under "Clarity": Components, Updates, Transitions, Lists.
  On while developing (the Vite plugin, `clarity dev`; `clarity({ trace: false })`), off in a build.
- Measured in Chrome 158 on an M4 Max (4000 rows, each 0.06 ms to make, the field cleared back to all of
  them): the slowest frame after a key was 266 ms with a plain computed, 1 ms deferred, 6 ms deferred and
  virtual (e2e "Priority"; with software GL in a container, 311, 10 and 13 ms).

### Added — fragment refs

- **`<fragment ref={ group }>`**: its children with no element round them, and in `group` one handle to the
  elements at its top level (as React's fragment refs): listeners on each of them and on those that come later,
  `focus()` / `focusLast()` / `blur()`, `observeUsing` / `unobserveUsing`, `getClientRects()`, `children`,
  `compareDocumentPosition`, `scrollIntoView`. Let go, with its listeners and observers, when it is unmounted.

### Added — `@clarity-js/ui` 1.4.0

- **Ten components**: Accordion (closed parts are `hidden="until-found"`: find-in-page reaches them and
  they open), RadioGroup, Slider, Progress, Popover (top layer, flips when there is no room), Drawer (right,
  left or bottom), Pagination, Breadcrumbs, and the two below. Tried in a real browser by `scripts/check-ui.mjs`, with the
  pointer and with the keyboard alone, and the accordion with a link to a closed part's text.
- **DatePicker**: a field that reads the day as the locale writes it in figures (or ISO) and says how to
  write it when it cannot, and a button that opens a month in the top layer: a grid the arrows, Home/End and
  Page Up/Down move through, days read out in full, today marked, `min`, `max` and `isDisabled(day)`;
  month and weekday names and the week's first day from the locale.
- **CommandPalette**: ⌘K (Ctrl+K) anywhere, or `bind:open`. A modal combobox over a listbox grouped by
  `group`; the best match first (the start of the name, a word, anywhere, the letters in order, keywords),
  the matched letters marked; arrows, Page Up/Down, Enter runs, Escape closes and gives the focus back.
  Its list is a `deferred` value. It needs the core 1.11, and so does the package now.
- A disabled checkbox, switch or radio now dims its label too.
- **Fixed**: Dialog and Drawer reopened at once after Escape or a close no longer shut again when the
  browser's late `close` event arrives (Escape now closes them at once, too).

### Added — an iOS and Android app

- **`npm create clarity -- --mobile`** adds Capacitor to a single-page app: its config, Android's back
  button and links that open the app wired to the router, `viewport-fit=cover` and the safe areas, and
  `npm run native` / `ios` / `android`. The recipe is a new docs page, *iOS & Android apps*.

### Added — 3D: far away, baked light, joints, cars, cloth, panels in a headset

- **Reversed depth** (`@clarity-js/gl`): `<Scene depth="reversed">` and `renderer.target(…, { reversed: true })`:
  near 1, far 0, in 32-bit floats (WebGL2 with `EXT_clip_control`; WebGPU), drawn with
  `camera.reversedProjection`; a far plane at `Infinity`. Every pass that reads depth reads either kind
  (`LENS_DEPTH` gains `skyAt` and `uDepthMap`); `frame.reversed`. Tried on a real GPU: two walls half a metre
  apart 4 km away fight with ordinary depth and not with reversed.
- **Baked light**: `bakeLighting(root, { lights, … })`, `apply()`, `save()`, `loadBake()`, `lightmapUVs`,
  `lightMapped`, `bakeable`, `<Mesh bake={ false }>`: lightmaps with soft shadows, sky and bounced light,
  worked out in plain JavaScript, the same bytes every run.
- **`@ozsarman/clarityjs/joints`**: `hinge` (limits, motor), `ballJoint`, `fixedJoint` (breakable), `vehicle`
  (ray wheels, springs, tyres, engine, brakes, steering) and `cloth` (pins, collisions, wind), deterministic
  and kept by snapshots; `<Cloth of={ sheet }>` and `clothGeometry` in `@clarity-js/gl`. `physics` itself
  stays 9.3 KB. The wheels on the ground stop a car sliding together, each its share, so a light car runs
  flat at speed instead of hopping and rolling over; a motor told to turn wakes the bodies it turns; a
  sheet's normals point the way its triangles face, so cloth is lit on both sides.
- **Windmill Lane**, a world of the showcase built on them: drive a cart through a farm gate that swings
  back shut, past a swing on a chain, and turn up the wind for the windmill, the washing and the flag. An
  agent drives it through its contract, and an e2e test drives it through the gate.
- **Panels in a headset**: a `<Panel>` in an immersive session is drawn for each eye (painted from its DOM where
  the browser cannot draw HTML into the canvas); a controller is a pointer on it, with `data-hover` and
  `data-press` for CSS.

### Added — for agents that work on a project

- **`clarity mcp` has three tools for development**: `clarity_check` (compile and lint the components, and
  check their types where the project is TypeScript: every error and warning with file, line, column and
  rule; no page needed), `clarity_routes` (the pages folder's routes, the most specific first, with the
  loading, error and not-found files) and `clarity_logs` (what the connected page wrote to its console, its
  uncaught errors and rejected promises, and the build errors the dev server's overlay showed it, by
  level and from a sequence number on). `--root` names the project's folder.
- **`@ozsarman/clarityjs/dev-tools`**: `checkProject()` and `listRoutes()`, the same from a script.
- **`keepLogs()`** in `@ozsarman/clarityjs/agent`: the page's log; `connectAgent()` keeps one.
- **WebMCP**: where the browser has it (`document.modelContext`, or `navigator.modelContext` of the earlier
  drafts), each `ai:actionable` action is registered as a tool of the browser's agent and `ai:readable` state as
  a read-only one, and they follow the components on and off the page. What the standard leaves to each page
  comes from the contract: an action that would change an `ai:forbidden` field is refused (the tool says so),
  forbidden fields are never read, each description names what it may not change, and every call is in the AI
  audit log before it runs (`agent_call`, via `webmcp`) — so `@clarity-js/ai`'s signed chain covers it. A
  comment just above an `action` is its description (contracts now carry `docs`). The Vite plugin puts one line
  in index.html that loads the bridge only in such a browser (`webmcp: false` leaves it out); otherwise
  `connectWebMCP()` from `@ozsarman/clarityjs/webmcp`. Tried in Chrome 158 with `--enable-features=WebMCP`.
- **The WebGPU check page** opens every 3D world of the showcase (thirty-four), read from the showcase's own
  list, instead of eight.

### Changed — TypeScript in the repository

- `typescript` 6 is a devDependency (6 has the compiler's JavaScript API; 7.0 has none yet). The ten
  TypeScript samples of the site are compiled by `check-skills`, the declarations of `@clarity-js/gl` by
  API4, and `gen-types` and `check-port` use it, with no `CLARITY_TSC` (which still picks another).
  `gen-types` keeps TypeScript 5's defaults (`--strict false`), so the declarations read as before.

### Changed — the benchmarks

- **Speed is measured in a real browser**: `benchmarks/speed` builds the same keyed table in Clarity.js 1.10.0,
  Solid, Svelte, Vue, Preact and React 19, each with its own compiler, and times nine operations in Chrome
  (click to work done and laid out; the short ones with the CPU slowed four times), checking the table after
  each. On an M4 Max in Chrome 158 the geometric mean of slowdowns is Solid 1.10, Svelte 1.17, Vue 1.30,
  Clarity.js 1.33, Preact 1.33, React 1.86; selecting a row is where Clarity.js loses most (BENCHMARKS.md).
  The jsdom harness of 0.7–0.10 is gone.
- **`benchmarks/sizes`**: Solid's counter had been compiled by Vite's JSX step for React before
  babel-preset-solid saw it, and measured at 2.7 KB as a bundle that would not run. It is 3.2 KB; the
  measurement now refuses that case. Re-measured with Clarity.js 1.10.0 (counter 2.0 KB) and
  `@clarity-js/gl` 1.5.0 (cube 24.2 KB).

### Fixed

- **The same project builds the same files on any machine.** Scoped class names (`_c-Card-…`,
  `data-c-…`) and the key of an injected style tag were made from the file's absolute path, so a project
  built in another folder or on another computer gave other names, other hashes and other file names.
  They are now made from the path from the project's root (Vite's root, or the nearest folder with a
  package.json): `projectPath()` in `@ozsarman/clarityjs/bundler`, used by the Vite, Rollup and webpack
  plugins and by `clarity build` and `clarity dev`. Every class name changes once, with this release.
- `renderToStream()` without `webStream` threw `Readable is not a constructor` on Node: it destructured
  a promise. It now gives a Node `Readable` (or, on a Node without `process.getBuiltinModule`, an object
  with `pipe` and async iteration).
- `createISRMiddleware()` rendered a page that was not on disk yet through a file in the repository that
  is not in the npm package, so it always fell through to `next(err)` when installed. It now finds the
  page with the core's own pages router.

---

## [1.10.0] — 2026-12-01

**The interface in the scene.** `<Panel>` draws a part of the page's own interface onto a surface of
the 3D scene and keeps it a page: state, events, forms, focus, a screen reader. Decals and solid
letters come with it. `@clarity-js/gl` 1.5.0, create-clarity 1.10.0.

### What was wrong before

A scene and an interface lived side by side: buttons over a canvas, or words drawn as pictures that
nobody could click, select, type into or read aloud. three.js r184 added `HTMLTexture` on the same
browser feature; a framework that holds both the interface and the scene should do it with its own
components.

### Added

- **`<Panel width height pixels>`**: its children are Clarity markup. Where the browser has
  HTML-in-Canvas (`<canvas content="drawable">`; Chrome 158 has it), the panel's DOM lives inside the
  scene's canvas, is drawn onto a rectangle of the scene each time the browser paints it anew
  (`texElementSubImage2D` on WebGL2, `drawElementImageToTexture` on WebGPU), and the canvas is told
  where it was drawn (`updateElementGeometry`), so the pointer and the keyboard reach it there. Hidden
  by what stands in front of it and fogged as the scene is; its own colours, or `lit`.
- **The same DOM in front, elsewhere**: a browser without HTML-in-Canvas gets the panel standing in
  front of the scene, turned in CSS (`matrix3d`) to where the rectangle is, and hidden when it is
  behind the eye or turned away. `mode` ('auto', 'canvas', 'overlay') may be state; `onMode` says
  which way it is drawn. What happens on a panel does not reach the scene's own controls.
- **`htmlInCanvas(canvas, renderer)`** and **`panelTransform(...)`** for a loop of your own.
- **Decals**: `<Decal of={ node } at normal size map>`, `createDecal()` and `decalTriangles()`. The
  triangles of a mesh inside the decal's box are cut to it, given the picture's coordinates and
  lifted off the surface; the decal is a child of the mesh, so it moves with it and bends round edges
  and curves. Faces that turn away from it get none.
- **Solid letters**: `textShape(text, { size, depth, font, weight, align })` traces the outlines of
  words drawn in any font the browser has (marching squares at the half-way grey, thinned), finds
  the holes by what lies inside what, and extrudes each letter: triangles for `<Mesh geometry>`.
- **Ticket Hall** on the showcase: a railway ticket hall at night whose departures board and ticket
  machine screen are panels; buy a ticket and it comes out of the slot with a panel of its own.
  Posters are decals round the columns, the sign is `textShape`.

### Tried

On a real GPU (Chrome 158 on an Apple M4 Max, WebGL2 and WebGPU): the panels are drawn into the
canvas, the pointer finds the machine's pay button where it is drawn, a destination is chosen with
the select, a ticket is bought and printed; switched to DOM in front, the same components keep their
state. Measured there: the canvas's geometry is in CSS pixels. Unit tests PN1–PN4, DC1–DC2 and TS1.

### Not in this release

- HTML-in-Canvas is Chrome's for now; other browsers get the panel in front of the scene. A panel
  in a headset (WebXR) is not drawn yet.

## [1.9.0] — 2026-12-01

**Physics.** Clarity has a physics kit of its own: bodies that fall, roll, slide, bounce and rest
on each other, ground made of triangles, a character that walks among them, and a world that runs
the same every time. `@ozsarman/clarityjs/physics` (about 9 KB gzipped), and `<Body>` in
`@clarity-js/gl` 1.4.0 to draw a body. create-clarity 1.9.0.

### What was wrong before

There was none. A game wrote its own: Orb Run and Dustup move with a few lines each, and nothing in
the framework could stack a crate on a crate, roll a ball down a slope or walk a character up a
step. three.js has none of its own either and points to Rapier, Ammo or cannon-es; React Three
Fiber wraps Rapier.

### Added

- **`createPhysics({ gravity, step, iterations, most, sleep })`**: a world that takes fixed steps
  (1/60 s), at most four a call, and keeps the rest for the next. Spheres, boxes, capsules, endless
  planes and meshes of triangles (on a grid, so a large ground stays cheap). Mass, kinematic bodies,
  restitution, friction, damping, rolling resistance; `impulse()`, `push()`, `place()`.
- **A solver for things that rest on each other**: impulses at every contact, started from the
  ones the same contact took a step before; contacts found a little before they touch, so a fast
  body is stopped at the surface; what is still inside something is moved out by its place and
  turn alone, so nothing jumps. Box against box finds the face that presses and keeps four points
  spread over it. A tower of eight boxes stands and sleeps; a heap of two hundred falls into a pen
  and comes to rest.
- **Sleep in groups**: bodies that touch make a group, and a group that has been still half a
  second sleeps until something that moves touches it. `world.remove()` wakes what rested on the
  body taken out.
- **A character**: `world.character({ radius, height, step, slope, mass, mask })` and
  `move([x, z], { speed, jump })`. Stopped by walls, up steps no higher than `step`, standing on
  slopes up to `slope` and sliding down steeper ones, down small steps without leaving the ground,
  jumping, and pushing bodies as much as it outweighs them.
- **Rays** (`raycast`, every shape), **contact events** (`onContact`, with the speed they met at),
  **groups and masks** (a body meets another only when each is in the other's mask).
- **The same world on every machine.** A step uses only + − × ÷ and square roots, which every
  JavaScript engine rounds alike. `snapshot()` is plain data and `restore()` goes back to it; the
  same steps then give the same world, to the last bit.
- **`<Body of={ body }>`** (`@clarity-js/gl` 1.4.0): the node's position and quaternion are the
  body's own, so nothing is copied and every picture shows where the last step left it. With no
  children it draws the body's own shape with the material props given; moving the node places
  the body. `bodyShape(shape)` gives the triangles.
- **Toy Chest** on the showcase: tip the toys out of the chest, build a tower and throw a ball at
  it, flick a toy, send the wind-up robot, and tidy up: every toy flies home in an arc.
- **[Physics](https://clarity-js.com/docs/physics)**, a page of the docs; §27 of `llms.txt` and the
  skill pack.

### Not in this release

- Joints, vehicles, cloth and soft bodies; continuous collision for very fast small bodies (step
  more often); a box against a mesh of triangles touches by its corners. A tower of more than ten
  boxes needs more `iterations` than the twenty it has.

### Tried

Unit tests PH1–PH14 hold every behaviour above to numbers: a fall to ½ g t², a bounce to the height
restitution gives, towers and a pyramid that stand and sleep, friction on a slope, rolling to a
stop at v² / 2 · rolling · g, a character on steps, walls and slopes, rays on every shape, and a
fingerprint of a heap after five seconds that is the same on Linux (x64) and on macOS (Apple M4).
On an Apple M4 Max a step of two hundred bodies falling into a pen takes 1.8 ms; Toy Chest runs at
60 frames a second on WebGL2 and WebGPU with a hundred toys in flight.

## [1.8.0] — 2026-12-01

**Many lamps.** A scene can have any number of point and spot lights: the picture is cut into
cells, the lamps are sorted into the cells their light reaches, and a lit surface adds up only the
lamps of its own cell. `@clarity-js/gl` 1.3.0, create-clarity 1.8.0.

### What was wrong before

A set of lights had eight lamps, and a scene with more drew the first eight it met and said
nothing: a harbour with twelve lamps on its quay, or a stage with sixteen fixtures, lit eight of
them and left the rest as glowing shapes that lit nothing. three.js has clustered lighting (r185,
spot lights and a WebGL2 fallback in r187).

### Added

- **`<Scene manyLamps={ manyLamps }>`.** Every `<PointLight>` and `<SpotLight>` of the scene is
  drawn. The picture is cut into cells, 16 × 9 across the screen and 24 slices of distance,
  thinner near the eye; before each picture the lamps are sorted on the CPU into the cells their
  light reaches (a box round its reach, projected), and a lit surface adds up only the lamps of
  its own cell. The same GLSL is translated for WebGPU. 256 lamps on a grid are sorted in about a
  millisecond on an Apple M4 Max; the busiest cell held twelve.
- **Shadows stay with the eight.** The lamps with `castShadow` take the eight, nearest to the eye
  first, and share the six tiles of the lamps' shadow map; every other lamp goes into the cells.
- **`manyLamps(lights, { most, cells })`** for a loop of your own: `point()`, `spot()`, `off()`,
  `clear()`, `count`, `update(camera)` and `stats`, and `include(material)` for a shader of your
  own that puts `LIGHTS` in and calls `shade()`.
- **Lantern Night** on the showcase: two hundred paper lanterns afloat on a lake, each a real
  light, and a switch that draws the same scene with eight lamps.

### Changed

- A scene with more than eight lamps and no `manyLamps` warns once (`over 8 lamps: use
  manyLamps`). It still draws eight, as before.

### Not in this release

- Reversed depth for very large scenes. The depth buffer of a WebGL2 canvas is 24-bit and fixed
  point, so reversing it pays only with a float depth target, and every pass that reads depth would
  have to learn a second convention: a release of its own.
- The lamps of the cells do not reach a clear coat or cloth's sheen (they take the eight), and a
  picture drawn from somewhere other than the scene's camera (a reflection probe) looks at the
  cells that point would have.

### Tried

On a real GPU (Chrome on an Apple M4 Max, WebGL2 through ANGLE on Metal, and WebGPU on Metal) and
on the CPU: the same eight lamps drawn as the eight and drawn from the cells give the same picture
to the last bit, matte and shiny, in `standard`, `textured` and `physical`; 256 lamps on a grid each
light the floor under them and leave the floor between them dark. Unit tests ML1–ML4 hold the
cells to the shader's own lookup.

## [1.7.0] — 2026-12-01

**The 3D tab of the devtools switches effects and lights.** It lists what a scene really draws
with, switches any of it off for a while without touching the page's own values, holds a moment
still to show it with a part and without it, and times what a part costs, with every clock by its
name.

### What was wrong before

To see what refraction, one area light or the bloom added to a picture, the scene's code had to
be changed and changed back. To see what one of them cost, there was a frame counter: the
interval between the browser's frames, which is the whole page and never less than the display's
beat, and says nothing about one effect.

### Added

- **Effects and lights, listed, in DevTools → 3D.** The bloom and every pass of a `createLens()`
  lens (`refraction()`, `depthOfField()`, `ambientOcclusion()`, `transparency()`, `outline()`,
  `fxaa()`, `grade()`, `reflections()`, `motionBlur()`, a `lensPass()` of the page's own) and
  every light (sun, sky, ambient, each lamp, each area light). By name where there is one, by
  what it is otherwise, numbered where there are several ("area light 2"); the label and the id
  stay the same while the scene lives. A pass made by hand that does not say what it is, and a
  lens of the page's own, are listed without a switch, with the reason.
- **A switch that is the tool's.** Nothing the page set is written over. A light that is off in
  the tab keeps taking the intensity the page gives it: off at 2, turned up to 4 by the page
  meanwhile, it shines with 4 when it is let go. A pass that is off is stepped over and none of
  its work is done.
- **Hold this moment.** The page's clock is paused: the game, its animation and its GPU particles
  stand still, and a pass that remembers the last picture keeps what it remembers. A picture is
  still drawn when a switch changes. The clock is one for the whole page, and the tab says how
  many scenes share it. A game the page had paused itself stays paused when the tab lets go.
- **Compare.** The held moment drawn with a part and without it: two pictures side by side, and
  how much of the picture changes.
- **Cost.** The same pictures with the part and without it, 30 to warm up and 180 timed for each,
  at the scene's own size, with the quality dial held and the pointer kept off the camera. For
  each clock the median, the 95th percentile and the count, and the difference between the two:
  *GPU time* by the GPU's own clock (`EXT_disjoint_timer_query_webgl2` with WebGL2,
  `timestamp-query` with WebGPU); *CPU time issuing the picture* (`performance.now()` around the
  draw: the GPU has not drawn it yet); *frame interval* (`requestAnimationFrame`). Where the
  browser gives no GPU clock, the tab says so and shows no GPU time. A reading taken while the
  GPU reports its clock disturbed is left out and counted. A difference inside the noise (three
  standard errors of the difference of the medians, and never less than one step of the clock)
  is called that, and no cost is claimed from it. Reading pixels back is no part of any sample.
  If the picture's size, the quality level or, for a held moment, the camera changes while it
  runs, nothing is reported.
- **Cost over a moving sequence.** The game is stepped a sixtieth of a second at a time, and each
  step is drawn once with the part and once without it, in alternating order: both are timed
  over the very same moments. No frame interval is given for it.
- **Everything is let go** when the panel closes, the tab is left, a measurement is cancelled or
  the scene goes: switches, the clock, the dial, the pointer. Two measurements never run at once
  on a page, since scenes share the clock.
- **`inspectScene(scene)`** from `@clarity-js/gl`, and `scene.inspect()` on what `onCreated`
  hands over: the same tools for a test or a script (`parts()`, `set()`, `clear()`, `hold()`,
  `release()`, `measure()`). `initDevtools({ inspect: inspectScene })` for a page that is a build.
- **Names for tools:** `<AreaLight name="…">`, `lensPass(src, { name })`.
- A section of the graphics page,
  [What does each effect and light add?](https://clarity-js.com/docs/graphics#effects-and-lights).
  Its cost table is what the tab shows for a measurement kept from a real GPU: a check holds the
  page to it. `llms.txt` §25; the `clarity-gl` skill.

### Changed

- **`@clarity-js/gl` 1.2.0.** A lens says what it is made of (`passes`, each with its `kind` and
  `name`; `glow`; `held`) and steps over what a tool has switched off: with the glow off its
  passes are not drawn and the film curve is one that reads no glow, where a strength of 0 still
  drew every one of them. `refraction()` and `transparency()` give the meshes they took over
  back to the scene (`rest()`), and take them over again on the next picture. Lights and area
  lights carry a tool's `off` mark, which the renderer reads beside the page's own values.
  `motionBlur()` keeps its history while a moment is held. An older renderer in the page is
  listed without switches, and the tab says so.
- **Nothing of it where it is not asked for.** The tools are a file of their own that imports
  nothing of the package. A scene reaches them by asking its own module, as it reaches the WebGPU
  backend for `clarity gpu-check`: on a dev server they are there, and a build has them only when
  the page names `inspectScene` (a build of the game template is still one script). They are not
  fetched before the 3D tab is opened; no GPU timer runs before a cost is asked for; a scene at
  rest stays at rest with the tab open. The WebGPU renderer keeps two small hooks for the timer,
  and the timing itself is with the tools.
- **The devtools panel is 420 pixels wide** (it was 360) and its tabs wrap. Five tabs did not fit
  beside the title before: the last one and the close button were cut off.
- The size budget of the smallest 3D page went from 24 300 to 24 450 bytes (gzip), and that of
  the whole renderer from 160 000 to 160 500. A page with a scene carries 127 bytes more (the
  door to the tools, and a light's mark); the renderer as a whole 444 bytes more (what a lens
  says of itself, passes that give meshes back); the WebGPU renderer 50 bytes more.

### How it was tried

- `node scripts/check-devtools-3d.mjs` serves the small scene of `clarity gpu-check` (a glass ball
  in front of a patterned wall, two area lights, a lamp, sparks, a lens with glow, refraction,
  ambient occlusion and depth of field) with the devtools open on their 3D tab, in a real
  browser, nineteen checks, the renderer's part of them with WebGL2 and with WebGPU:
  what is listed and what it is called; one held moment with refraction and without it differs
  only where the glass is, and the game and the sparks do not move; bloom off is 17 draw calls a
  picture where bloom on, and bloom at strength 0, are 26; refraction off leaves the glass on the
  scene's own layer and in sight, and after six rounds every mesh is on the layer it was; one
  area light off is the picture of that light giving no light and nothing else changed, and it
  comes back with the page's 4, not its earlier 2; a cost has as many timed pictures with the
  part as without it and names its backend, device and clocks; a measurement cancelled, the panel
  closed in the middle of one, another scene measured meanwhile, the tab left, and the scene
  taken away each leave the clock, the dial and the switches the page's; a scene at rest draws
  nothing with the tab open; the scene built with `vite build` is one script with none of it.
- On a real GPU (Chrome 158, Apple M4 Max): all nineteen pass. Bloom on that scene at 1100×700,
  180 pictures each: with WebGL2 (ANGLE on Metal, `EXT_disjoint_timer_query_webgl2`) 4.24 ms of
  GPU time a picture with it and 2.04 ms without; with WebGPU (Metal, `timestamp-query`) 2.22 ms
  and 1.93 ms. The frame interval was 16.7 ms either way, which is why it cannot answer the
  question.
- On the CPU (software drawing, Chromium 159): all nineteen pass, with 12 pictures timed.
- Seven unit tests (`SW1` to `SW7`) for what needs no GPU: what a lens draws with its glow and
  its passes off, the glass pass's way back, the numbers, the switches against a mounted scene,
  a measurement from beginning to end with the tab's own 30 + 180, a GPU clock that reports
  itself disturbed, and what a person is told.

### What it does not do

- A lens of the page's own, and a pass made by hand with no `kind`, have no switch.
- It does not hold what does not take its time from the shared clock (a loop of the page's own,
  a timer, `Date.now()`).
- GPU time is the GPU's clock as the browser hands it out. A browser may round it (Chrome rounds
  WebGPU's to a tenth of a millisecond unless its "WebGPU Developer Features" flag is on), and
  not every browser hands one out: the tab then says so and shows the page's own time. It was
  tried in Chrome; Safari and Firefox were not driven.
- With WebGPU a picture's GPU time is from the beginning of its first pass to the end of its
  last; with WebGL2 it is the time the GPU's query counts between the picture's first command
  and its last. The two are not the same measure, and a number from one backend is not to be set
  beside a number from the other.

---

## [1.6.0] — 2026-12-01

**`clarity gpu-check`: your own scene on WebGL2 and on WebGPU, at the same moment.** The command
opens a running application twice in a real browser, draws its scene once with each backend,
compares the two pictures, and names a shader the GPU refuses with its material, its stage, its
file and its line.

### What was wrong before

`clarity check` reads components. It does not compile shaders: only a GPU does, and the two
backends do it with two compilers. A shader could pass every check there was and leave the scene
undrawn on a real GPU, on one backend or on both. The check page of the site tries the showcase's
own shaders; to try an application's scene, with its own shaders, at a moment of its own game,
meant writing browser code for that one project.

### Added

- **`clarity gpu-check <url>`** (`--scene`, `--frame`, `--replay`, `--dt`, `--warmup`, `--seed`,
  `--quality`, `--viewport`, `--dpr`, `--threshold`, `--tolerance`, `--backends`, `--out`,
  `--json`, `--timeout`, `--browser`, `--software`, `--headed`). It drives Chrome, Chromium or
  Edge over the browser's own protocol: nothing is installed for it, and nothing of it is in an
  application's bundle. From a script: `gpuCheck(options)` and `formatGpuCheck(report)` from
  `@ozsarman/clarityjs/gpu-check`.
- **Two clean browser contexts, and the backend checked.** The scene is told which backend to
  draw with and the report holds the one it used. WebGPU asked for and WebGL2 used is `fallback`
  (exit 4); a browser with no WebGPU is `unavailable` (exit 3). Neither is a pass, and neither
  is confused with a shader of the page that is wrong (`shader-error`, exit 2).
- **Nothing of it in a build.** A page that never asks for WebGPU still has no WebGPU renderer in
  its build: on a dev server, where the package is there whole, the scene finds the backend by
  asking its own module; in a build it finds none, and the check says `fallback` with the reason
  (check the dev server, or give the scene `backend={ webgpu }`). A build of the game template
  is still one script. A page that loads itself again under the check (a dev server does, the
  first time it meets a dependency) is checked again from its new beginning, and the report
  notes it.
- **The same moment in both.** Under a check the shared clock is paused before the page's scripts
  run and moves only when the check steps it; `Math.random()` starts from `--seed`; a quality dial
  does not step by itself; viewport and pixel ratio are set; warm-up pictures are drawn with time
  standing still. No picture is taken before requests, bodies and pictures being decoded have
  landed, fonts are in, and the scene has stopped asking for pictures. A page with several scenes
  is never answered for by its first one: `--scene`, or exit 5 with the scenes listed.
- **`--frame` and `--replay`.** `--frame n` is the picture after n steps of the clock. A page tape
  is played by `replayPage()` into the application's own input, with its own note handlers, on
  the shared clock; a simulation tape is rebuilt by `replaySim()` and handed to the page's
  `show(sim)`. When the page has not given what a tape needs, the command says what is missing
  (exit 7). The picture is read in the turn the last step was drawn in: time does not move for
  the reading.
- **`gpuCheckHook()`**, from `@ozsarman/clarityjs/gpu-check-hook`: what a page may tell the check
  (`scene`, `setup`, `ready`, `input`, `on`, `sim`). It does nothing unless a check is driving
  the page.
- **What the GPU refused, and where.** WebGL2: a vertex or fragment shader that does not compile,
  a program that does not link. WebGPU: GLSL that cannot be translated, WGSL the GPU's compiler
  refuses (`getCompilationInfo()`), a pipeline it will not make. The command waits for what
  arrives late before it answers. Each is reported with the backend, the scene, the material (by
  the meshes it is on), the stage, the compiler's message and a few lines of the code. The file
  and line are given when they are sure: the application is served by Vite's dev server, and the
  shader is a `.glsl`, `.vert` or `.frag` file or a text marked `/* glsl */`. A mistake only the
  WGSL compiler sees is traced to the statement of the GLSL it was made from. Otherwise the line
  is one of the text the GPU was given, and the report says so. A link error gets no line.
- **The pictures and the report.** `threshold` and `tolerance` mean what they mean for golden
  frames. Pictures of different sizes fail and are never scaled. One line is the verdict;
  `--out` writes `webgl2.png`, `webgpu.png`, `diff.png` and `report.json`; `--json` prints the
  report.
- **`<Scene name="…">`**: a name for a scene, for this command and for tools. `api.name` and
  `api.quality` on what `onCreated` hands over.
- A page, [Your scene on WebGL2 and on WebGPU](https://clarity-js.com/docs/gpu-check). Its command
  lines are read by the command's own reader of options, and its two terminal samples are what
  the command prints for reports kept from a run on a real GPU: a check holds the page to both.
  `llms.txt` §24; the `clarity-gl` skill.

### Changed

- **`@clarity-js/gl` 1.1.0.** The renderer says what did not compile in a form a tool can read
  (`error.shader`: backend, stage, the compiler's log, the material). The translator's errors
  carry the stage and the line, and `translate({ lines: true })` marks each statement of the WGSL
  with the line of the GLSL it was written on. `clarity gpu-check` needs this version in the
  page: with an older one it says so.
- **The Vite plugin** keeps, in dev, where each shader is written (a file, or a marked text and
  its line). A build carries none of it, and a project without `@clarity-js/gl` is left alone as
  before.
- The size budget of the smallest 3D page went from 24 166 to 24 300 bytes (gzip). What a page
  with a scene carries grew by 215 bytes: the scene's name, the dial, the check's door, and errors
  a tool can read. The WebGPU renderer, fetched only where it is used, grew by 499 bytes; the
  shared clock by 15.

### How it was tried

- `node scripts/check-gpu-check.mjs` serves a small scene (a glass ball in front of a patterned
  wall, two area lights, a lamp, motes that move with the clock, a lens with glow, refraction,
  ambient occlusion and depth of field) with Vite's dev server and runs the command against it in
  a real browser, eighteen checks: a scene that is right passes and draws the same picture a second
  time, pixel for pixel; a fragment shader wrong on purpose is named with its scene, material,
  stage, file and line on both backends, in a file and in a marked text; two shaders that do not
  fit get no line; a colour changed on one backend fails and `diff.png` marks the place; no
  WebGPU, a scene kept on WebGL2, several scenes with none named, and a page that never gets
  ready are four results with four exit codes; two moments of a page tape and of a simulation
  tape are different pictures, the same on both backends; frame 40 and frame 41 differ; the scene
  built with `vite build` is one script with no WebGPU renderer in it, and the check says
  `fallback` with the reason; a page that loads itself again once passes, with the note.
- On a real GPU (Chrome 158, Apple M4 Max: WebGL2 through ANGLE on Metal, WebGPU on Metal): all
  eighteen pass. The scene at 1280×720, frame 120: 0 of 921 600 pixels differ by more than 8, the
  largest difference in any channel is 1, in 1.9 s for both backends.
- On the CPU (`--software`, Chromium 159): all eighteen pass.
- In a project made by `create-clarity --game`, served by its own `npm run dev`:
  `npx clarity gpu-check http://localhost:5173/` passes as it is, with nothing added to the
  project.

### What it does not do

- It drives Chrome, Chromium and Edge. Safari and Firefox are tried by opening the site's check
  page in them.
- Time that does not come from the shared clock (a loop of the page's own, a timer, `Date.now()`)
  is not held. A scene that such a thing keeps moving is reported as not ready, with who kept
  asking for pictures.
- GPU particles differ a little from GPU to GPU and are not made alike.
- One picture a run.

---

## [1.5.0] — 2026-12-01

**A tool that ports React and three.js.** `@clarity-js/port` reads a React component, a React
Three Fiber scene or a script that builds a three.js scene, and writes the Clarity component that
does the same, by rule. It compiles and lints what it writes, and lists what a rule could not do,
with the line of the original. This closes the fifth and last of the gaps named in the comparison.

### What was wrong before

Coming from React or three.js meant reading a porting table and writing every file again by hand,
or asking an assistant to. Nothing did the mechanical part, and nothing said which part was not
mechanical.

### Added

- **`@clarity-js/port`**, a package of its own with a command: `npx @clarity-js/port src/`
  (`--out <folder>`, `--dry`, `--verbose`, `--json`). It takes every `.jsx` and `.tsx` file under
  a folder (tests and stories are left out) and every `.js`, `.mjs` and `.ts` file there that
  imports `three` and makes a `Scene`; a file named on its own is always tried. Each `.clarity`
  file is written beside its source; the files it reads are not changed. From code:
  `portReact`, `portThree`, `portFiles`, `formatReport`. It reads the files with TypeScript's
  JavaScript API (5 or 6; in a project on TypeScript 7 it uses the one it came with).
- **A React component, by rule.** Props (taken apart in the parameter list, at the top of the
  body, or read from `props`) are the parameters, with their defaults and `...rest`; in a `.tsx`
  file the props interface becomes their types and a generic component keeps its type parameters.
  `useState` is `state` (a setter call is an assignment, a setter handed on is a function that
  sets), `useMemo` and a `const` worked out from state or props are `computed`, `useCallback`,
  `useEffectEvent` and functions are actions, `useRef` on an element is `ref`, `useEffect` is
  `onMount`, `effect on (…)` or `effect`, `useReducer` is a state and an action, an early return
  is `<when>`, `&&` and `?:` are `<when>` and `<else>`, `.map` is `<list>`, `value` with
  `onChange` is `bind:value`, `children` is `<slot />`, a prop that takes markup is a named slot.
  What stood beside the component goes to a module of its own; an import the port no longer uses
  is left out.
- **A React Three Fiber scene** becomes `@clarity-js/gl` markup: `<Canvas>` is `<Scene>`, a mesh
  with its geometry and material is one `<Mesh>` (arguments reordered where the two differ),
  colours are `#rrggbb`, lights, groups and the orbit control have their tags, `useFrame` is
  `frame()`, pointer events on a mesh keep working.
- **A three.js script** is followed at its top level and through the function that builds its
  scene: what it makes with `new` and adds becomes markup, places come from `position.set(…)` and
  the like, the camera, background, fog and shadows go to `<Scene>`, `OrbitControls` is
  `<Orbit>`, a model loaded with `GLTFLoader` is `<Model src>`, the function that ran every frame
  is `frame()` with the same statements, and the renderer's housekeeping is dropped and counted.
- **What has no rule is said, and not guessed at**: a `// TODO(port):` remark in the file and a
  line in the report. A file where the linter finds a name that is not there is never called done.
- The report, at 88 columns, with what is left per file; the code it writes keeps to 100 columns
  (a long tag has one attribute to a line).
- A page, [Porting from React and three.js](https://clarity-js.com/docs/porting), whose samples
  are what the tool writes (a check holds the page to that); `llms.txt` §23; the `clarity` and
  `clarity-gl` skills say to run the tool first.

### What it keeps on purpose

- **A read after a set.** In React a function sees the state of the render it was made in. Where
  a function reads a state after setting it, the port reads `<name>Before`, taken when the
  function starts, and says so.
- **A prop with another name inside** (`{ rows: rawRows }`) in a component that has its own
  `rows`: the parameter keeps the prop's name, the component's own becomes `ownRows`.
- **Text.** An element that holds text is written on one line: in Clarity, as in HTML, a line
  break beside text is a space.

### How it was tried

- By using what it writes: the tests port a fixture, compile it, mount it and click and type in
  it (PT1 to PT9), and `scripts/check-port.mjs` does the same in a browser, where a ported React
  Three Fiber scene and a ported three.js script have to draw, move, and answer a click.
- On published code. 60 files of react-hot-toast 2.6.1, leva 0.10.1 and react-data-grid
  7.0.0-beta.64: nothing stopped it, every file it wrote compiles, 3 needed nothing more, 46 came
  out with a list (178 things, most of them the libraries' own hooks, and props types that live
  in another file), 11 held no function component. The module scripts of 15 of three.js's own
  examples: nothing stopped it, all compile, every one came out with a list of 3 to 37 things
  (textures, helpers, instancing, a GUI). In no file did it write a name that is not there
  without saying so. The first run was not like that: it is where twenty of the rules above came
  from.

### Fixed (the core)

- **A `ref` is not data.** Setting something on a ref's element (`box.scrollTop = 0`,
  `el.style.width = …`, `field.value = ''`) was taken for a change to the ref, so an effect that
  read a ref and set something on its element ran again and again ("an effect keeps re-triggering
  itself"). It is a change to the element only.
- **`aria-*` given `true` or `false`.** `aria-pressed={ on }` wrote an empty value for `true` and
  removed the attribute for `false`; it writes `"true"` and `"false"`. The same for `draggable`,
  `spellcheck` and `contenteditable`.
- **The linter and what a pattern reads.** `const { [key]: value = most } = settings` reads `key`
  and `most`; they were taken for names declared a second time. The VS Code extension carries the
  fix as 1.4.1.

### Not tried

- A whole application ported and run. The tool was run over libraries, and what it wrote there
  was compiled and linted, not used: only the fixtures and the samples of the page were used.
- React class components, Redux and other stores, React Router, Next.js: there is no rule for
  them (a class is said; the others are imports that stay).
- Textures, instanced meshes, your own shaders, post-processing, skinned animation in a three.js
  script: said, not ported.
- Whether a ported scene looks the same. Light strengths are not on the same scale in the two
  renderers, and no picture was compared with three.js's.

## [1.4.0] — 2026-12-01

**TypeScript inside a component.** A component's parameters, state, computed values, refs and
actions may carry types, a file may declare interfaces, and `clarity check` checks the types of
the whole project: inside each component, between one component and another, and between a
component and the `.ts` files that use it. This closes the fourth of the gaps named in the
comparison. A project that is JavaScript changes in nothing.

### What was wrong before

A component's body was JavaScript: `state rows: Row[] = []` was a parse error, and so was `as`,
an interface, or a typed action. Types lived only at the edge, in a generated `.d.ts`, where a
parameter was the one thing that could name its type, a parameter with a default could not be
written at all, and `Array<{ id: number }>` came out as `[]<{ id: number }>`. Nothing checked a
template: `{ row.nmae }` or a prop of the wrong type was found in the browser.

### Added (the language)

- **Types** on parameters (`title: string`, `tone?: Tone`, `rows: Row[] = []`), on `state`,
  `computed`, `ref`, `store` and `async state` (`state picked: Row | null = null`), on actions
  (parameters and return type), and in any expression, the template included: `as`, `satisfies`,
  `!`, generics. `interface`, `type`, `declare` and `import type` at the top of a file or in a
  component. Generic components: `component Table<T extends { id: number }>(rows: T[])`.
- **Parameter defaults and optional parameters**, for JavaScript projects too:
  `component Badge(label, tone = 'plain', count?)`. A default is made when the caller hands over
  nothing, and may read an earlier parameter.
- What also makes code at run time (`enum`, `namespace`, parameter properties, decorators) is
  refused with its place and with what to write instead.

### How it works

- **The compiler does not learn TypeScript's grammar.** The types are blanked in place: every
  character of a type becomes a space, line breaks stay. What is left is JavaScript of exactly the
  same length, read as before, so a line, a column, a source map and an error message are where
  they were. Reading TypeScript is TypeScript's own business: the project's `typescript` package
  does it. Clarity.js does not depend on it.
- **A component is TypeScript when its project is**: a `tsconfig.json` at or above the file, and
  `typescript` installed there (5 or 6: what is used is its JavaScript API; see "TypeScript 7"
  below). Vite, Rollup, webpack, the CLI, the dev server, the linter, the
  language server, the VS Code extension and the ESLint plugin all go by that. (Not "try
  JavaScript first": `signal<number>(0)` is valid JavaScript that means something else.) A plugin
  takes `typescript: false`, or a module to read with.

### Added (the type check)

- **`clarity check`** checks a project (`clarity check`), a folder or one file: what does not
  compile, what the linter finds, and, where the project is TypeScript, its types (`--no-types`
  leaves them out). TypeScript is given a stand-in for each component: state is a `let`, a computed
  a `const`, an action a function, the template the statements that read what it reads. `<when>` is
  an `if`, so a test narrows what is inside it; a list's row is one of its items; a handler's `e`
  is the event of that element (`e.currentTarget` is the `HTMLInputElement` on an `<input>`); a ref
  is its element or null. A component's tag is a call: an attribute of the wrong type, one that must
  be given, and one the component does not take are told, across `.clarity` files, from `.ts`
  files, and against a library's declarations (`@clarity-js/ui` says `variant="accnt"` should be
  `"accent"`). Every remark is TypeScript's own, at the line and column of the `.clarity` file.
- **The project's own settings decide how strict it is.** A parameter with no type may be left out
  by a caller and is what TypeScript makes of an untyped thing: an error under `strict`, nothing in
  a loose project. Over the 120 JavaScript components of this repository, read loosely, the check
  makes 15 remarks, each of them TypeScript being TypeScript (`querySelector` gives an `Element`).
- **`@ozsarman/clarityjs/typecheck`**: `checkTypes()`, `createTypeCheck()` (asked again, it costs
  what changed: tens of milliseconds for one file), `startTypeCheck()` (the same in a thread, for
  an editor), `formatTypeProblems()`, `shadowOf()`.
- **In the editor.** The language server and the VS Code extension read a component by its project
  and show what TypeScript says a moment after the typing stops, with the open files as they are
  on screen, from a thread of their own. In a folder that is not trusted the extension uses the
  TypeScript VS Code ships, so nothing of the folder's is run. Setting: `clarity.typeCheck.enabled`.
- **`npm create clarity -- --ts`**: `npm run typecheck` is `clarity check`, and the pages name the
  types of what the router hands them.

### Changed

- **Declarations (`clarity types`, `types: true`)** are real TypeScript now: optional props
  (`label?: string`), the types as written, the file's interfaces and type imports, one default
  export, and `Array<…>` as written. A parameter with no type is optional there too.
- `clarity check` takes a folder or nothing (the project); it used to take one file only.
- The docs: a new page, [TypeScript](https://clarity-js.com/docs/typescript); `llms.txt` §22 and
  the `clarity` skill say when types apply and how to check them.

### Fixed

- A parameter written `name: Type = default` put the default into the type.

### TypeScript 7

TypeScript 7.0, the native compiler, is what `npm i -D typescript` installs today, and its
package has a version and no JavaScript API (its makers expect a new one in 7.1). Clarity reads
and checks types through that API, so:

- With `typescript` 5 or 6 in the project, everything above holds (tried with 5.9 and 6.0).
- With TypeScript 7 as `typescript` and the 6.0 API beside it the way TypeScript's makers
  recommend (`npm i -D typescript@npm:@typescript/typescript6 @typescript/native@npm:typescript`),
  everything above holds too: where `typescript` has no API, `@typescript/typescript6` is looked
  for under its own name.
- With only TypeScript 7, a component is read as JavaScript, a type in it is an error that says
  what to install, and `clarity check` says why the types were not checked.
- `npm create clarity -- --ts` asks for TypeScript 5.

Not done: reading types through TypeScript 7's own `typescript/unstable` entry points.

### Not tried

- Type-aware completion and hover (the editor completes from the component's own names, as
  before; it does not ask TypeScript). The types a scoped slot hands to `let:` names (they are
  `any`). Attribute values of plain elements against the DOM's types (`disabled={ "yes" }` is not
  told). `tsc` itself still needs the `*.clarity` module declaration the scaffold writes: it is
  `clarity check` that reads the components.

## [1.3.0] — 2026-11-30

**A component library.** `@clarity-js/ui`: the twelve pieces nearly every app needs, written in
Clarity on the browser's own elements, usable with a keyboard and a screen reader, themed with
CSS custom properties. Building it showed what the language lacked to make such a library
possible at all, so 1.3 adds that too: a **rest parameter**. This closes the third of the gaps
named in the comparison.

### What was wrong before

A component could not be a thin layer over an element. `<Button id="save" disabled aria-label="…"
on:click={ … } class="wide">` reached the component as props it had not declared, and those were
dropped: nothing arrived on the `<button>`. Every wrapper had to declare and forward each
attribute by hand, so none did. (`packages/clarity-ui` was in the repository since 0.8 as a
"starter": three components with their data written into them, and a copy of an old runtime.
It was never published; it is gone.)

### Added (the language)

- **Rest parameters**: `component Button(variant, ...rest)` takes every attribute that is not one
  of the other parameters, and `<button {...rest}>` hands them on. `class` and `style` join the
  element's own (the scoped class stays); a live value stays live; `on:` handlers (modifiers
  included) and `ref` reach the element. Order decides who wins, as in JavaScript: an attribute
  written before the spread is a default the caller may replace, one written after it is final.
  `rest.name` reads the value handed over and follows it. A rest that is not last, or two of them,
  is a compile error with its place. A component without a rest parameter behaves as before.
- **`useId(name?)`**: an id no other element of the page has, for a label and its field, a tab and
  its panel. A server render and the client that hydrates it arrive at the same ids;
  `renderToString(C, props, { idPrefix })` and `hydrateRoot(el, C, props, { idPrefix })` keep
  several roots of one page apart.
- **`<slot name={ expression } />`** draws the slot of that name. It used to fall back to the
  default slot without a word. With `children?.name` (which a component could always read, and
  which is now documented) this is how a component draws one slot per item, or a frame only when
  its slot was filled.
- The tools know the rest parameter: the generated props type takes any other attribute, the
  linter says how to use one that is never spread, the editor explains it on hover, shows
  `(variant, ...rest)` in the outline and does not offer it as an attribute.

### Added (`@clarity-js/ui` 1.3.0, new on npm)

- **Button, Input, Textarea, Select, Checkbox, Switch, Dialog, Tabs, Tooltip, Menu** (with
  MenuItem and MenuSeparator), **Toast** (`<Toaster />` and `toast()`), **Table**. One rule for
  all of them: what you write on a component that is not one of its own props lands on the element
  it is made of.
- Built on what the browser already does well: Dialog is the modal `<dialog>` (focus kept inside,
  Escape, focus returned), Select is `<select>`, Checkbox and Switch are `<input type="checkbox">`,
  Menu and Tooltip use the top layer (the Popover API) where there is one.
- Keyboard and screen readers after the WAI-ARIA Authoring Practices: tabs and menus move with the
  arrows, Home and End, a menu jumps by letter, a field names its hint and error, a sorted column
  says which way, an error toast interrupts and the others wait.
- A theme in about thirty CSS custom properties, light and dark (`data-theme="dark"` on any
  element); reduced motion and forced colours respected; words and the edges of controls meet
  WCAG AA in both themes.
- Plain ES modules that import `@ozsarman/clarityjs/runtime`: any bundler, or none. The `.clarity`
  sources ship beside them. Typed (`index.d.ts`). No dependencies. All twelve are 10 KB of
  JavaScript minified and compressed (a page that uses only Button takes under 1 KB of it), and
  the stylesheet is 4 KB.
- **Docs**: [Component library](https://clarity-js.com/docs/ui), where every component is live,
  and a passage on rest parameters in [Components](https://clarity-js.com/docs/components).

### Fixed (found by server-rendering the library)

- **A `<textarea>`'s value was an attribute in the server's HTML**, which a browser ignores: the
  field was empty until the page hydrated. It is written as the textarea's text.
- **A `<select>` with `bind:value` had nothing chosen in the server's HTML** (its value was an
  attribute too): the first option showed until hydration. The chosen option is marked, and an
  option chosen with `selected={ … }` is marked as well.
- **On the client a `<select>`'s value was set a moment after it was drawn** (its options were
  added after its value). It gets its options first.
- **Hydration reported differences that were not there** for every field that held a value: the
  server writes `value="…"`, `checked`, `selected`, and the client sets properties. It compares
  what a control holds; a real difference is still found.

### Changed

- The VS Code extension, `@clarity-js/language-server` and `eslint-plugin-clarity` are 1.3.0:
  they read the rest parameter. (An older one calls `...rest` a syntax error.)

### Tried, and not tried

`node scripts/check-ui.mjs` serves a page with every component, built as the package is published,
and uses each one in a real browser with the pointer and then with the keyboard alone: what is
shown, where the focus goes, what a screen reader is told, a phone's width, the dark theme
(16 checks; among them that a menu and a tooltip go to the other side when there is no room).
With axe-core beside it (not part of the repository): no violation of WCAG 2.2 A or AA on the
page, with toasts and a menu open, or with the dialog open, in either theme.
`node scripts/check-ui.mjs --installed` packs the core and the library as npm will, installs the
two tarballs with Vite in a new project, builds it and uses the result: the app and the library
share one runtime.
Tried: Chromium 159 here, and Chrome on a Mac. Not tried: a screen reader itself (VoiceOver,
NVDA; the roles and names are checked, the speech is not), Safari and Firefox (the Popover API
and `<dialog>` are in both since 2024; where there is no Popover API the list falls back to
`position: fixed`), a touch screen, right-to-left text.

A known limit: a toast shown while a dialog is open is drawn behind the dialog's veil until the
dialog closes (a modal dialog puts everything outside itself out of reach).

`@ozsarman/clarityjs` and `create-clarity` are 1.3.0, and so are `@clarity-js/language-server`,
`eslint-plugin-clarity` and the VS Code extension. `rollup-plugin-clarity` and
`webpack-loader-clarity` stay 1.2.0 (nothing in them changed; they work with 1.3).
A new project's `AGENTS.md` names the component library.

---

## [1.2.0] — 2026-11-30

**Any bundler.** Vite was the only way to build a Clarity app. webpack 5 and Rollup now have
plugins that do the whole job, and the three stand on one shared core, so a component compiles
to the same module whichever you use. This closes the second of the gaps named in the
comparison: one closes with each release.

### What was wrong before

`rollup-plugin-clarity` and `webpack-loader-clarity` have been in this repository since 0.8,
at version 0.1.0, and were never published. Each imported the compiler by a path inside this
repository (`../../src/index.js`), so neither could have worked from `node_modules`; the tests
only called them from inside the repository, which is why nothing failed. They had no
`<style module>`, no pages, no way to send CSS anywhere but a script tag.

### Added

- **`@ozsarman/clarityjs/bundler`** — what any bundler plugin needs: `transformComponent`
  (a `.clarity` file → a module, its CSS, the class map of `<style module>`, a source map, a
  `.d.ts`), `injectCss` (script that adds one `<style>` per file and rewrites it when the module
  runs again), `pagesModule` (a pages folder as a table of routes), `pageFiles`,
  `isSpecialPageFile`, `shaderModule`, `resolveEntry` (the framework's own files on disk, the
  browser's entry first), `VIRTUAL_PAGES_ID`, `SHADER_FILE`. Part of the frozen surface.
- **`rollup-plugin-clarity` 1.2.0** (new on npm) — `css: 'inject' | 'extract' | false`, one CSS
  file in the bundle's order, `scanPages` for `virtual:clarity-pages`, shader files as strings,
  `types`, and it finds `@ozsarman/clarityjs/…` without a resolve plugin.
- **`webpack-loader-clarity` 1.2.0** (new on npm) — a CommonJS loader, as webpack loads loaders;
  `css: 'inject' | 'import' | false`, where `'import'` hands a component's CSS to the project's
  own `.css` rules (css-loader, mini-css-extract-plugin, PostCSS); `types`; a mistake in a
  component is an error of that module with its line. `webpack-loader-clarity/plugin` gives
  `virtual:clarity-pages`.
- **Docs**: [Vite, webpack, Rollup](https://clarity-js.com/docs/bundlers).
- **Site**: [Morning Catch](https://clarity-js.com/demos/MorningCatch.html), a ninth world: a Hong Kong fish market
  in pixel art, drawn live. Plain JavaScript on the renderer; `build-demos.mjs` builds such a page too.

### Changed

- The Vite plugin is built on the same core. What it produces is unchanged.

### Fixed (the VS Code extension, 1.1.1)

- **The extension did nothing in Restricted Mode.** VS Code opens every folder you have not
  trusted in Restricted Mode, and there it switches off any extension that does not say it is
  safe: a `.clarity` file was plain text, with no colours and no findings. Found by opening the
  1.1.0 extension in a real VS Code window, which the 1.1 release had not done. The extension now
  declares itself usable there (`untrustedWorkspaces: limited`): it works with the language
  service packed inside it and does not load the copy in the folder's `node_modules` until the
  folder is trusted, so no code from an untrusted folder runs.

### Tried, and not tried

`scripts/check-bundlers.mjs` packs the three packages as they are published, installs them
beside the real bundlers in a new project, builds one app four ways and uses each build in a
browser (text, a click, scoped / module / global CSS, a second page loaded on visit, a shader
file). Tried: Rollup 4.69.1, webpack 5.113.0, css-loader 7, mini-css-extract-plugin 2.
Not tried: Rollup 3 (allowed by the peer range), webpack's dev server with hot replacement
(a changed component reloads the page; state-keeping replacement is Vite's alone), Rspack,
esbuild and Parcel (no plugin; the core is there to write one).

---

## [1.1.0] — 2026-11-30

Editor support: a linter that reads a file as the compiler does, a language service, a language
server, a VS Code extension and an ESLint plugin. It is the first of the five things the 1.0
notes said were not here yet; each of the others closes with a release of its own.
`@ozsarman/clarityjs` and `create-clarity` are 1.1.0; `@clarity-js/language-server`,
`eslint-plugin-clarity` and the VS Code extension are new on npm and start at 1.1.0;
`@clarity-js/gl` and `@clarity-js/audio` did not change and stay at 1.0.0.

### Two commands of 1.0 that did harm or nothing

- **`clarity format` broke files.** It rewrote quotes and commas with regular expressions: of the
  47 components of this repository it was tried on, 45 no longer compiled afterwards. It now
  touches whitespace only (line endings, spaces at the end of a line, runs of empty lines, the
  kind of indentation, the last newline) and checks its own work: it compiles the file before
  and after, and a file that would compile differently is left as it was.
- **`clarity lint` did not know the language.** It matched lines against `signal()` and `.value`,
  which is not how a component is written, and its messages were Turkish. It is rewritten (below).

If you ran `clarity format` from 1.0.0 or 1.0.1 on a project, look at the diff before you keep it.

### Tried by hand, and not

- **Tried.** The unit tests (637, 11 of them new) and the whole browser suite on a real GPU (an
  Apple M4 Max in Chrome, WebGL2 and WebGPU); the linter on all 105 components of this
  repository (17 findings, each looked at: all true; two old examples did not compile at all);
  the language server started as an editor starts it, from an install laid out as npm lays it
  out; the VS Code extension packed as it is published and loaded against a stand-in for the
  `vscode` module; its grammar with VS Code's own tokenizer and VS Code's own JavaScript and CSS
  grammars on every component of the repository (no scope runs away); the ESLint plugin under
  ESLint 10.16; every `npm create clarity` template.
- **Not tried.** The extension inside a real VS Code window. The language server in Neovim and
  in Helix (the settings in its README are the standard ones for those editors and were not
  run). The ESLint plugin under ESLint 9. What 1.0.0 lists as not tried is not tried here either.

### Added

- **A linter on the compiler's own tree** (`clarity lint`, `@ozsarman/clarityjs/linter`). The
  compiler stops at what is not Clarity; it lets through what is, and is almost surely a
  mistake. 25 rules, each finding with the line and column where it starts and ends:
  an assignment to a `computed`, a name declared twice, `bind:` given a computed, an event
  modifier that does not exist (it was silently ignored, and the handler ran for every event),
  `<list>` without `items`, `<when>` without `test`, `<else>` outside a `<when>`, an `ai:` list
  or an `effect on (…)` that names something undeclared (errors); a name or a component tag
  nobody declared, with the name that was probably meant; a state, computed, ref, import or
  parameter nobody uses; an assignment that runs while the template is drawn
  (`onClose={ open = false }`); a timer, a listener on the window or an observer nothing stops;
  the same attribute twice; `<img>` without `alt` (warnings). Levels are set in
  `.clarity-lint.json`. `--fix` does only what cannot change the program: an unused name leaves
  an import, the import itself (and whatever it does when loaded) stays. `--format json` and
  `compact` for tools; no colour when the output is not a terminal or `NO_COLOR` is set.
- **`clarity check` runs the linter too.** One command after every change: what does not
  compile, and what compiles and is wrong. Warnings are shown; only an error fails it.
- **`@ozsarman/clarityjs/language`**: what an editor asks about a file, answered from its text:
  `diagnose`, `complete` (by where the caret is: declarations, names in scope, tags, attributes,
  events and their modifiers), `hover` (what a name is, and whether an agent may read or call
  it), `definition`, `symbols`, `codeActions`, `format`, `outline`. All but `diagnose` work on a
  file that does not compile: while somebody is typing, it rarely does.
- **`@clarity-js/language-server`** (new package): `.clarity` files in any editor that speaks the
  Language Server Protocol. The JSON-RPC framing is written out in it, so it depends on nothing
  but Clarity.js, and it asks the open project's own copy of the language when it has one.
- **The VS Code extension** (`packages/vscode-clarity`, served as `clarity-js.com/clarity-vscode.vsix`):
  highlighting (the declarations and the template are Clarity's grammar; the JavaScript and CSS
  inside them are VS Code's own), diagnostics as you type, completion, hover, go to definition,
  outline, Format Document, quick fixes, "Show Compiled JavaScript". It asks the language
  module in its own process: no server, no `vscode-languageclient`.
- **`eslint-plugin-clarity`** (new package): `export default [...clarity.configs.recommended]`
  and `.clarity` files are in ESLint's report. Its processor hands each file to Clarity's own
  linter, so the editor, the command line and ESLint always agree.
- **`npm create clarity`**: every new project has `npm run lint`, and its `AGENTS.md` tells an
  assistant to run `clarity check` (now the compiler and the linter) before it says it is done.
- The docs page [Editor & lint](https://clarity-js.com/docs/editor), with every rule.
- Exported names: `RULES` in `/linter`; the ten of `/language` (799 names on record).

### Changed

- A finding of the linter carries `endLine`, `endColumn`, `fix` (a range and its text) and
  `suggest` (the name that was probably meant: offered by an editor, never applied by `--fix`).
  `DEFAULT_FORMAT_OPTIONS` is now `{ indent, useTabs, endOfLine, maxEmptyLines }`: the options
  the old formatter took for quotes, commas and line width did what broke files and are gone.
- The parser records where a component ends (`endLoc`).
- `eslint-plugin-clarity` no longer has its nine rules for the JavaScript an older compiler
  emitted; the plugin was never published, and the linter covers what they looked for.

### Fixed

- `examples/demo/AIDemo.clarity` and `AIAdminDashboard.clarity` did not compile since 0.13 (their
  `ai:actionable` listed actions that were never declared); `LayoutDemo.clarity` closed its modal
  while drawing it. Found by the linter; so were a dead state and two unused names in the demos.

---

## [1.0.1] — 2026-11-30

A skill for the whole framework, so that an AI can build with Clarity.js for someone who has
not learnt it; the bugs that turned up when everything the documents say was run; and a new
site. No exported name is added, changed or removed. `@ozsarman/clarityjs` and `create-clarity`
are 1.0.1; `@clarity-js/gl` and `@clarity-js/audio` did not change and stay at 1.0.0.

### Tried by hand, and not

- **Tried.** The unit tests and the whole browser suite on a real GPU (an Apple M4 Max in Chrome,
  WebGL2 and WebGPU); every `npm create clarity` template installed, type-checked, tested and
  built; the new site in Chrome at a desktop's and a phone's size.
- **Not tried.** The site on a real phone, in Safari and in Firefox. What 1.0.0 lists as not
  tried (a headset, Android, GPUs that are not Apple's) is not tried by this release either.
- **Not done: a cold run of the skill.** No assistant that had never seen Clarity.js was handed
  the skill and timed. The examples in it are compiled and run; that an AI builds a whole app
  from it at the first attempt is not measured yet.

### Added

- **The `clarity` skill** (`skills/clarity/`): the language, the `ai:` contract, the order to work
  in, and three references: the whole language (`llms.txt`), recipes for the app around the
  components (routes, data, a store, server rendering, forms, tests) and a porting table from
  React, Vue and Svelte. It ships in the npm package (`node_modules/@ozsarman/clarityjs/skills/clarity/`),
  so an agent reads the instructions of the version that is installed. As one file for an
  assistant with no skills folder: `clarity-js.com/clarity-skill.txt`; the language alone:
  `clarity-js.com/llms.txt`. (The one file is markdown under a `.txt` name on purpose: a server
  that does not know `.md` sends it as binary data, and an assistant that fetches it reads
  nothing. The site was caught doing exactly that before this release went out.)
- **`npm create clarity` writes `AGENTS.md` and `CLAUDE.md`** in every template: this project is
  written in a language you were not trained on, read the skill first, compile before you say
  it is done.
- **`scripts/check-skills.mjs`**: every component in the skill pack and in `llms.txt` is compiled,
  every imported name is looked up in the package it is imported from, every link is followed.
  The examples of the `clarity` skill are also taken out of the documents and used in the unit
  tests (`tests/runtime/authoring.js`): a document that teaches something false fails the build.
- **`scripts/check-scaffold.mjs`**: every `npm create clarity` template is scaffolded, installed,
  and its own scripts are run (type check, tests, build, `clarity check`). Before a release.

- **The site, redrawn.** clarity-js.com is white, and says what the framework is at 1.0:
  interfaces, games and 3D worlds in one language, the agent contract, the skill to hand to an
  AI, and a comparison with React, Vue, Next.js, Alpine, three.js, Svelte and Solid that says
  when to stay where you are. New pages: `/compare`, and `/ai` rewritten. A menu on phones.
- **`benchmarks/sizes`**: the same counter in seven frameworks and the same lit cube in two
  renderers, built the same way from the published packages (`npm run measure`). The site reads
  its numbers from the file this writes.
- **`scripts/check-links.mjs`**: every link of the site leads to a page, a file or an anchor
  that is there (and, with `--external`, every outside address answers). The site's code samples
  are compiled and their imports looked up with the skills'.

### Fixed

- **Server actions on Bun, Deno and Workers.** `createActionRouter().fetch()` did not find an
  action whose name has a slash (`todo/create`, the naming the documents use): the name arrives
  percent-encoded and was not decoded. A name that is not valid encoding is now a 400.
- **i18n.** The methods of an i18n instance lost their instance when taken off it
  (`export const t = i18n.t`, `const { t } = useI18n()`) and threw at the first use. The
  `--i18n` template does exactly this, so a new project with it did not render.
- **The test kit on Node 21 and later.** `setupDOM()` threw (`navigator` is a getter there), and
  `click()`, `fireEvent()` and `keyEvent()` made their event in the wrong window when the page's
  window was not the global one.
- **`npm create clarity -- --testing`** wrote a test that could not run: Node's test runner
  cannot import a `.clarity` file, and the test used names the kit does not have. It now sets
  up Vitest with jsdom through the project's own Vite config, and the test passes.
- **`npm create clarity -- --ts`** failed its own `npm run typecheck` (components typed as `Node`,
  a container that may be `null`, `Routes.preload` unknown).
- **`llms.txt`.** Its two main examples did not compile (they offered agents actions that were
  not declared). It said arrays and objects in `state` must be replaced; since 0.11 changing
  them in place updates the view.
- **Documents.** `createStore` is imported from `@ozsarman/clarityjs` (a `/store` path was
  documented and does not exist); `createServerClient` has no `endpoint` option (it is `prefix`);
  the site named an ESLint plugin that is not published yet; the README still called 1.0
  experimental and counted 529 tests.

---

## [1.0.0] — 2026-11-30

The API is frozen. The public surface is on record and held to it, every exported name has a
type, a scene says why it draws, there is a way into a headset, and what earlier releases left
open is closed. From here the packages follow semantic versioning ([STABILITY.md](STABILITY.md)).

By weight, most of what is new is breadth: what three.js has and `@clarity-js/gl` had not,
written while 1.0 waited and ticked off in [ROADMAP.md](ROADMAP.md). Glass, mirrors, a light
with an area and its shadows, pictures and models in their packed forms read by decoders of the
package's own, reflections, the blur of a moving camera, the room a headset knows, virtual
geometry fetched piece by piece, and light that goes on bouncing.

### Tried by hand, and not

- **Tried.** The whole suite on a real GPU as well as on the software one: an Apple M4 Max in
  Chrome, with WebGL2 and with WebGPU.
- **Not tried: a headset.** No real headset has run the WebXR code, `<XRRoom>` and the hands
  included. It is tested against a headset made up for the tests, and this release went out
  without the third step of [PUBLISHING.md](PUBLISHING.md).
- **Not tried: phones, for this release.** The last report from a phone is 0.17's (an iPhone 17
  Pro in WebKit). No Android phone has run it.
- **Not tried: Firefox, and GPUs that are not Apple's.** WebGPU has run in Chrome on Apple's
  chips and in WebKit on an iPhone. The packed pictures that desktop cards read (BC1, BC3, BC7)
  were drawn on the M4 Max, which reads them too; which of them a loader picks on a Windows or
  Linux card is tested with renderers made up for the tests.
- **Not compared.** The Basis decoders (ETC1S, UASTC) and the Draco decoder are written from the
  specifications. What they give was not compared byte for byte with the official decoders', and
  a Draco point cloud was read only as far as it looks right: there was no source to hold it to.

### Packaging

- The four packages are 1.0.0 together: `@ozsarman/clarityjs`, `@clarity-js/gl`,
  `@clarity-js/audio` and `create-clarity`, which writes `^1.0.0` for all three into a new project.
- `@clarity-js/gl` 1.0.0 asks for `@ozsarman/clarityjs` 1.0 or later (a headset drives the page's
  clock, and that is new in the core).

### Added

- **The public surface is on record.** `api/surface.json` lists every name each entry of
  `@ozsarman/clarityjs`, `@clarity-js/gl` and `@clarity-js/audio` exports, with its kind: 788
  names in 47 entries. `node scripts/api-surface.mjs` reads them from the source and says what
  differs; a unit test does so on every push. [STABILITY.md](STABILITY.md) says what semantic
  versioning covers from 1.0, what it does not, and what has not been tried on real devices.
- **Every exported name of the core has a type.** `types/index.d.ts` named a tenth of what
  `@ozsarman/clarityjs` exports, and the other entries (`/router`, `/game-loop`, `/ssr` …) had no
  declarations at all. Now each entry points at its own (`types/gen/`, read by TypeScript from
  the source and its JSDoc with `node scripts/gen-types.mjs`), and the main entry adds them
  behind what is written by hand. A project that imports all 526 recorded names from all 40
  entries compiles, with `skipLibCheck` or without it. They are as exact as the JSDoc they come
  from: seventeen types the comments named and never defined are defined now.
- **Why was this frame drawn?** A `<Scene>` keeps who asked for each picture. `api.why` says it
  in words for the picture drawn last: `mesh "ship": position`, `frame() callbacks are running`,
  `particles are alive`, `resize`. `api.invalidate('the tide turned')` takes a word of your own,
  and `api.watch(fn)` hands every picture to a tool with its reasons, its draw calls, its
  triangles and what was left out as off the screen.
- **A 3D tab in the devtools**, in the panel on the page (`initDevtools()`) and in the browser
  extension. For every scene: how it is drawn, whether it is at rest and for how long, why its
  last picture was drawn, and who asked for pictures in the last second. It reads on a timer of
  its own, so looking at a scene asks for no picture.
- **WebXR: a scene in a headset.** `<Scene xr={ immersive }>` gives the scene's handle `xr`:
  `supported(mode)`, `enter('immersive-vr' | 'immersive-ar')`, `exit()`, `presenting` (a signal),
  `origin` (a node: the floor under the player; move it and the player moves) and
  `controller(hand)`. The scene is drawn once for each eye into the headset's own picture; in AR
  the rest is left clear. A controller's ray reaches the handlers a mouse reaches: pointing is
  `pointerover`, the trigger is `click`. `<XRController hand="right" ray>` holds what you put in
  it in that hand and draws a line to what it points at. A scene with `xr` is drawn with WebGL2.
- `clock.drive(source)` in `@ozsarman/clarityjs/game-loop`: the page's frames come from another
  source (a headset's own beat) until `clock.drive(null)`. `frame()` callbacks, pause and
  `timeScale` go on as they were. `clock.driven` says whether it is so.
- **Hands, surfaces and a lens in the headset.** `<XRHand>` is a hand the headset sees itself,
  with no controller in it: drawn joint by joint, with a node on any of its 25 joints (`JOINTS`)
  for what it carries, and `onPinch` / `onRelease`. `<XRHitTest>` finds the floor, a table or a
  wall in AR, where the viewer looks, a hand points or a finger touches a phone's screen, and puts
  a mark there; a press gives the place, and `anchor()` holds it as the headset learns the room.
  Both ask the headset for what they need by themselves. Without the components:
  `xr.controller(hand)` has `tracked`, `joints`, `radii`, `joint(name)`, `pinch` and `pinching`;
  `xr.hitTest()`, `xr.onSelect()` and `xr.want()`. A scene's lens (`effects`) is used in VR: it
  is told the size of an eye and draws each eye into its half (`renderer.screen()` says where
  "the screen" is). In AR the scene is drawn plain, because the room is behind the picture.
- **Models: other shapes, and the cameras and lights in the file.** Morph targets are read:
  `model.morphs` names a face's expressions, `model.morph('smile', 0.8)` sets one on every mesh
  that has it, and clips of weights play and mix like the others. Two nodes can wear one mesh at
  different weights. The corners are moved on the CPU and sent again, so shadows, clicks and
  bounds follow on both backends; `blendShapes(geometry, weights)` does it for a geometry of
  your own. `model.cameras` and `model.lights` (`KHR_lights_punctual`) give what the file
  keeps, with their nodes.
- **More surfaces.** `physical()` is `textured()` with a clear coat over it (`clearcoat`,
  `clearcoatRoughness`: car paint, varnish, a wet stone) and the sheen of cloth (`sheen`,
  `sheenRoughness`); `loadGLTF()` uses it for materials with `KHR_materials_clearcoat` or
  `KHR_materials_sheen`. `toon()` lights a surface in flat bands, with a rim if asked.
  `matcap()` lights it by a picture of a ball. `normalMaterial()` shows which way it faces.
  `wires(shape, angle)` gives a shape's edges as lines: a wireframe, or with an angle its
  outline. A `<Mesh>` takes a maker of materials and its `params`: `material={ toon }`. A page
  that uses none of these carries none of them. In a shader of your own, `lampLight(i, P, N)`
  is what a lamp sends to a point.
- **An occlusion map, and sharper pictures on a slope.** `textured()` takes `occlusionMap` (how
  open each point is to the light from all round, in the picture's red, as glTF packs it) and
  `occlusionStrength`: creases stay dark under the sky and the surroundings, and the sun and the
  lamps are left alone. `loadGLTF()` reads a model's occlusion picture. `shade()` in your own
  shader takes it as one more number. A `Texture` takes `anisotropy` (1 … 16): more looks along
  a slope, so a road or a floor seen at a low angle stays sharp; `loadTexture()` and
  `loadGLTF()` pass it on. On WebGL2 it is the usual extension, on WebGPU the sampler's own.
- **Spot lights, and shadows from lamps.** `<SpotLight>` is a cone of light: `target`, `angle`
  (degrees from its middle to its edge) and `penumbra` (how much of that is a soft edge);
  `lights.spot()` without components. A scene has eight lamps now, point and spot together
  (`POINT_LIGHTS`; it had four). A lamp with `castShadow` throws shadows in
  `<Scene shadows lamps={ lampShadows }>`: the lamps share one map of six tiles (`LAMP_TILES`),
  a cone takes one and a point light, which looks six ways, takes six. So: up to six cones, or
  one point light. Drawn and read back on WebGL2 and WebGPU: the cone and its edge, a shadow
  under a block, and a point light's shadows on the floor below it and on a wall beside it.
- **Models packed by meshoptimizer are read.** A `.glb` from gltfpack or glTF-Transform
  (`EXT_meshopt_compression`, `KHR_meshopt_compression`) opens like any other. The decoder is
  the package's own, written from the Khronos specification: attributes in both versions of the
  stream with every mode, triangles, indices, and the octahedral, quaternion, exponential and
  colour filters; a stream that is broken is refused. It comes as its own piece of code, only to
  a page that loads such a model, and a buffer that only stands in for the packed views is not
  fetched. `KHR_texture_transform` is read as well: a material that moves, turns or scales its
  pictures has that put into the coordinates of the meshes that wear it (one transform for a
  material). Checked against meshoptimizer's own decoder on 1,866 buffers, and on models packed
  by the real gltfpack. Still not read: Draco meshes and KTX2 / Basis pictures.
- **WebGPU in the headset, where a browser has the door.** `<Scene xr={ immersive } backend={ webgpu }>`
  is drawn with WebGPU in the headset when the browser has the WebXR/WebGPU binding
  (`XRGPUBinding`: an unstable draft in 2026, behind flags in the Quest browser), and with WebGL2
  everywhere else. The session is asked for with the `webgpu` feature, the headset hands a
  texture or a layer of one for each eye, and the scene or its lens is drawn into it with the
  renderer's own depth and smoothed edges. Tested against a binding that is not there, on real
  WebGPU textures, an eye to a layer and an eye to half a texture; not yet in a headset.
  [`/demos/XrCheck.html?webgpu`](https://clarity-js.com/demos/XrCheck.html?webgpu) asks for it.
- **A ready lens.** `createLens({ bloom: 0.6 })` for `<Scene effects>`: the scene in linear light,
  glow, exposure, the film curve the materials use themselves, vignette and grain.
- **Light that goes on bouncing.** `lightProbes({ further: 0.5 })` lets the probes see each
  other's light. As it was, a probe saw the scene lit by its lamps alone: one bounce. With
  `further`, each of a probe's six pictures is first lit by the probes as they were before
  it was looked at again, a share of their light (`further`: what a surface is taken to
  send on of what arrives, since what it is made of is not known), and then taken: light
  is carried on from surface to surface and settles over the looks that follow. In a
  closed room of one brightness it settles where the sum says, 1 / (1 − further) times the
  first bounce: on a GPU 0.271 for 0.267 with a quarter sent on, 0.409 for 0.400 with
  half, and it neither grows nor flickers once there; with nothing round to send light
  back, nothing is added. A fresh start looks at every probe three times. Left out, the
  probes are as they were.
- **Virtual geometry fetched piece by piece.** `packClusters(buildClusters(mesh))` lays a
  mesh out in one file, the coarsest clusters first, then level by level the finer ones in
  pages of a few neighbouring groups, each page with the corners that first appear in it.
  `await loadClusters('/rock.clusters')` fetches the head and the first page (two small
  requests) and gives data `<VirtualMesh>` draws at once, coarsely; from then on the mesh
  asks for the pages the eye needs, by byte range, a few at a time, and finer clusters take
  the place of coarse ones as they come. The surface is whole at every moment: a coarse
  cluster stands in until every finer one that replaces it, together with its neighbours
  made coarser in the same step, is there (held for any order the pages come in, and for
  any eye, by counting the edges two triangles share). The compute pass on WebGPU and the
  page's own asking on WebGL2 both know what is here. In the test bench the ball of
  204,020 triangles is a file of 8.2 MB in 334 pages: from far away 316 KB of it is
  enough (164 triangles), filling a tenth of the picture 769 KB (9,006), filling all of it
  2.8 MB (16,826), and each time the picture is the one the mesh in memory gives, triangle
  for triangle. A server that knows no byte ranges is taken at its word (the whole file
  comes at once); a page that fails is asked for again. What it is not: the GPU's list of
  corners is as large as the whole mesh from the start, and what has come is kept when the
  eye moves away.
- **The room a headset knows.** `<XRRoom hides />` inside a `<Scene xr={ immersive }>` (by
  hand: `xrRoom(api.xr, { hides: true })`) reads the room as the headset tells of it in
  AR: its planes (a floor, walls, a table top: an outline each, and often a name) and its
  meshes (the shape of the room and of what stands in it). Each becomes a node under the
  player's origin that stays where the real thing is, with a geometry of its shape
  (`planeGeometry()` cuts an outline into triangles, also one that does not bulge
  everywhere). With `hides` each is drawn as depth alone, before everything else: a ball
  that rolls behind the real sofa is not seen through it, and the picture stays clear
  there, so the sofa itself shows. `show="#44ccff"` draws them instead, to see what the
  headset knows; `onAdd`, `onChange` and `onRemove` tell of each part with its name
  (`'floor'`, `'wall'`, `'table'` …). `light` gives the scene's lights the light the
  device estimates in the room: a sun from where the brightest light comes, a sky and a
  ground from the light all round. `xr.onFrame(fn)` hears every frame of the headset.
  **Not yet in a real headset.** It is written from the WebXR modules for plane detection,
  mesh detection and lighting estimation and tried against a headset made up for the
  tests; on a GPU a wall and a table told of that way hide the balls behind them and leave
  the picture clear, on WebGL2 and WebGPU. How the estimated light should be scaled is a
  guess until a device has shown it. The headset's picture of how far each pixel is
  (depth sensing) is not read: what hides is what the headset has been shown of the room,
  not what walks into it.
- **Reflections in the picture, and the blur of a moving camera.** Two more passes for
  `createLens({ passes })`. `reflections({ of: floor })` lets a floor, a wet street or still
  water show what stands on it: from each point of a surface you name (or of every surface,
  when none is named) a ray leaves as a mirror would send the eye's own and is followed
  through the picture's depth until it goes behind something; what the picture has there is
  added, as much as `strength` and the slant say (`fresnel`: 0.04 as water mirrors, 1 a
  mirror), blurred by `roughness`. On a GPU a post, red below and green above, is shown on
  a black floor standing on its head, each part where a mirror would show it, and nothing
  where the ray meets nothing. It mirrors only what the picture holds: nothing behind the
  eye, off the picture's edge or hidden behind another thing. `motionBlur()` smears the
  picture along the way each point has come since the picture before, when the camera
  turns or travels, as a shutter would: a bar that moves ten pixels between two pictures
  is smeared five in from each edge; half as far at `strength: 0.5`; never further than
  `most`. Only the camera's movement is known to it: a thing that moves by itself stays
  sharp. Both read the depth of the picture, work with any material, and run the same on
  WebGL2 and WebGPU.
- **Shadows from a light with an area.** `<AreaLight shadows={ areaShadows }>` (by hand:
  `areaShadows(lights, renderer, root, { which: [panel] })` before the scene is drawn) lets
  a glowing rectangle throw shadows, and they are soft as such a light's are: sharp where a
  thing touches what it shades, wider the further the thing stands from it and the larger
  the light. Each light that casts looks at the scene from its middle and keeps how far the
  nearest thing is; a surface then asks how far from the light the things in its way are,
  on average, takes from that and the light's size how wide the soft edge is there, and
  looks round by that width for how much of the light is left. It looks round along its
  own plane, so it never takes itself for what stands in the way. On a GPU, under a plate
  whose edge lies below the middle of a panel one wide and three up: with the plate half
  way up the edge is 0.7 wide between a tenth and nine tenths of the light (0.8 by the
  geometry), with the plate just over the floor 0.05 (0.06), with a panel 2.4 wide 1.6
  (1.9); half the light is left exactly under the plate's edge each time; the same on
  WebGL2 and WebGPU. It is an estimate, the one games use: the light sees the scene from
  its middle only, so a thing much smaller than the light throws a shadow somewhat too
  dark, and what stands beside or behind the light, outside the 150° its map sees, is not
  shaded by it. A page that does not ask for it does not carry it.
- **A Draco file on its own, and Draco point clouds.** `loadDRC(url, { lights })` reads a
  `.drc` file and gives what `loadGLTF()` gives, of one mesh: its points' colours kept, its
  normals rounded over the mesh where the file has none, its uv turned to run down. The
  decoder is the one glTF's packed meshes are opened with, fetched when `loadDRC()` is
  first called. A file with no triangles is a cloud of points (`pointSize`, as
  `loadPLY()`): `decodeDraco()` now reads a point cloud told in order, of version 2.2 or
  2.3, as a mesh told in order without its triangles. A cloud packed as a k-d tree, the
  way Draco's own tools pack clouds by default, is refused by name: the format's
  specification describes only meshes, and the decoder is written from the specification.
  Tried on the two clouds told in order among Draco's own sample files (7,733 points with
  colours; 21 points kept as plain floats): they come out as a thin patch of a surface
  with colours that go together, as a scan would; there is no source file beside them to
  hold them to, point for point, as there is for the meshes.
- **ETC1S pictures with alpha stay packed.** An ETC1S picture with alpha that has its
  levels in the file is no longer opened to pixels either: where the renderer's GPU reads
  ETC2 it is given ETC2's blocks of sixteen bytes (`packETC1S(books, colour, width,
  height, alpha)`), at a quarter of the memory, its colours exactly the opened picture's
  and its alpha the nearest ETC2 can say (a base and one of eight steps times a number:
  within 5 of 255 on a real picture of 1024 × 1024, 56.6 dB); where it reads BC and not
  ETC2, BC3's blocks (`bcETC1S(…, alpha)`), near in both (that picture's alpha within 13,
  48.5 dB). Alpha of one shade, and alpha that is nothing or all, come out exactly either
  way. A picture of two numbers is opened still. The whole of `@clarity-js/gl` is 146.8 KB
  with this, and its budget was raised again, to 156.3 KB, for what is still to come
  before 1.0.
- **ETC1S pictures as BC1 on desktops.** Where the renderer's GPU reads BC and not ETC2
  (desktop cards on Windows and Linux), an ETC1S picture of colours alone that has its
  levels in the file is given to the GPU as BC1 blocks, every level, at an eighth of the
  memory, instead of being opened to pixels. Unlike the ETC1 path this one is near, not
  exact: an ETC1S block is four shades of one colour, a BC1 block two colours of five, six
  and five bits and the two thirds between them, so `bcETC1S()` gives each block the two
  ends that leave the shades it uses nearest, trying every way of laying the shades on
  BC1's four colours that keeps their order (worked out once for each colour of the file's
  book and each set of shades). Measured against the opened pixels by BC1's own layout, on
  files real encoders made: a photograph at 47.5 dB, five other pictures at 41.6 to 58 dB,
  a picture of flat colours exactly. Blocks with a pixel more than 8 of 255 off are fewer
  than one in a hundred of the photograph and one in twenty of a map with black outlines,
  the worst pixel 22 to 30 off: there a strong contrast is cut off at black or white in
  one channel and not in another, such shades lie on no straight line, and a straight
  line is all BC1 keeps. No block is
  ever written for BC1's three-colour rule, whose fourth colour is see-through black. A
  GPU that reads ETC2 is still given the exact ETC1 blocks; `{ pixels: true }` opens the
  picture exactly. The first level of a picture with thousands of colours in its book
  takes 50 to 100 ms; the levels after it a few.
- **KTX2 files of BC7 and of ASTC blocks.** A `.ktx2` that holds BC7 blocks, or ASTC blocks
  of four by four pixels, is no longer refused: like BC1, BC3 and ETC2, its levels are
  given to the GPU as they are where the GPU reads the kind (BC7 on desktops, ASTC on
  phones, headsets and Apple's chips), and where it does not the loader says so by name. A
  level that does not hold exactly its blocks is refused before the GPU is given it, for
  every packed kind. ASTC in blocks of another size is refused with its size (`an ASTC
  6 × 6 picture`). Two files Khronos's `ktx` tool made (a BC7 and an ASTC picture of
  40 × 40, six levels each) are read with their levels the sizes a GPU expects; on a GPU,
  files the tests make are drawn as the same picture given by hand. Still not read, and
  refused by name: BC4, BC5, floats packed three to a word, ASTC with a wide range of
  light.
- **UASTC pictures as BC7 on desktops.** Where the renderer's GPU reads BC7 and not ASTC
  (desktop cards on Windows and Linux), a UASTC picture that has its levels in the file is
  given to the GPU as BC7 blocks of four by four pixels, every level, at a quarter of the
  memory, instead of being opened to pixels. Unlike the ASTC path below, this one is near,
  not exact: BC7 keeps the ends of a colour line in fewer bits than UASTC does, and in some
  of its modes the weights too, so `bc7UASTC()` gives each block the BC7 mode that holds
  the same lines and rounds what does not fit. How far that is from the opened pixels was
  measured with a BC7 reader written from the Khronos specification for the tests: the
  UASTC specification's sixty-four example blocks are within 4 of 255 in any channel; a
  picture of every kind of block is at 46.6 dB (4 at worst); a photograph of 24,576 blocks
  at 52.2 dB (6 at worst); three maps of normals and materials real encoders made at 52.5
  to 100 dB. Drawn on a GPU that reads BC7, the picture of every kind of block stays within
  7 of 255 of the opened one. A GPU that reads ASTC is still given the exact ASTC blocks,
  and `{ pixels: true }` opens the picture exactly, as before. `textureSupport()` says
  `bc7` as well, and the renderers take `'bc7'` (`EXT_texture_compression_bptc` on WebGL2,
  `texture-compression-bc` on WebGPU). With this the whole of `@clarity-js/gl` is 144.3 KB and its budget was
  raised from 142.6 to 146.5 KB; the smallest 3D page is 23.5 KB as before, and only a page
  that imports `loadKTX2` or `useKTX2` carries the readers.
- **UASTC pictures stay packed on the GPU.** Where the renderer's GPU reads ASTC (phones,
  headsets, Apple's chips), a UASTC picture that has its levels in the file is no longer
  opened to pixels: `loadKTX2(url, { renderer })`, and a model drawn by `<Model>`, give the
  GPU its blocks as ASTC blocks of four by four pixels, every level, at a quarter of the
  memory (a 1024 × 1024 normal map with its smaller copies: 1.4 MB where the opened one
  takes 5.6). Nothing is lost or guessed: UASTC is a part of ASTC written another way, and
  `packUASTC()` puts each field where ASTC keeps it (a colour line whose first end is the
  lighter is written the other way round, with its weights turned over, since ASTC reads
  such a line by another rule). An ASTC reader written from the standard for the tests,
  which knows nothing of UASTC, reads the packed blocks back as the opened pixels exactly:
  the specification's sixty-four example blocks, every one of the format's sixty patterns
  of colour lines (the seed ASTC is given makes, by the standard's own function, the
  pattern UASTC keeps in a table), and four files real encoders made, a photograph of
  24,576 blocks among them. Drawn on a GPU, a picture of every kind of block is the same
  packed as opened, texel for texel. `textureSupport()` says `astc` as well, and the
  renderers take `'astc4'`. Opened to pixels as before: a picture that keeps a second number
  in alpha, one stored bottom row first, one that asks for its smaller copies to be made, a
  GPU that does not read ASTC, a call that names no renderer, and `{ pixels: true }`.
- **ETC1S pictures stay packed on the GPU.** Where the renderer's GPU reads ETC2 (phones,
  headsets, Apple's chips), an ETC1S picture of colours alone that has its levels in the
  file is no longer opened to pixels: `loadKTX2(url, { renderer })`, and a model drawn by
  `<Model>`, give the GPU its blocks as ETC1 blocks, every level, at an eighth of the
  memory (a 512 × 256 picture with its smaller copies: 87,400 bytes where the opened one
  takes 699,051). Nothing is lost or guessed in the turning: an ETC1S block is an ETC1
  block said in fewer bits, and `packETC1S()` only writes it out in full. The blocks, read
  by the ETC1 standard's own account of a block, are the opened pixels exactly, in the
  tests and on five files real encoders made. Opened to pixels as before: a picture with
  alpha or of two numbers, one stored bottom row first, one that asks for its smaller
  copies to be made, a GPU that does not read ETC2, a call that names no renderer, and
  `{ pixels: true }`. A Basis picture of a kind newer than these two
  is now refused by that name.
- **Draco meshes.** A model whose meshes are packed by Draco (`KHR_draco_mesh_compression`) is
  read by `loadGLTF()` and `<Model>`, with nothing to set up. The decoder is the package's
  own, written from the Draco bitstream specification, and is fetched only by a model that
  needs it (8.2 KB gzipped). Read: meshes of triangles, told in order or as a walk over the
  surface (Edgebreaker, its letters one after another or kept by valence), with every way of
  guessing the format has (across an edge, across several with creases, texture coordinates
  from the shape of a triangle, normals from the faces round a point), attributes cut along
  seams, quantised floats, normals on the octahedron, whole numbers and plain ones. It was
  held to files Draco's own encoder made. Its sample meshes came back as the OBJ files they
  were made from; thirteen of Khronos's sample models (77 meshes, 112,516 triangles) came
  back with every point within a quantisation step of the same model unpacked, and every
  triangle but one matched to a triangle of it. A mesh of 69,451 triangles opens in about
  150 ms (Node). One thing the specification does not say and the files showed: texture
  coordinates are guessed in sums of sixty-four bits that wrap round where they overflow,
  and a decoder has to wrap the same way. The tests write their own files, with an encoder
  of their own that works forwards over a mesh where the decoder works backwards over a
  file. Not read: point clouds, files older than Draco 2.2 (glTF asks for 2.2), a `.drc`
  file on its own. Not checked: that points come out in the very order the reference
  decoder gives them, which matters only to a file that keeps other numbers, by that order,
  beside a mesh packed as a walk.
- **ETC1S pictures.** The small kind of Basis Universal picture (BasisLZ), which most `.ktx2`
  files made for the web hold, is read: `loadKTX2()`, `openKTX2()` and, after `useKTX2()`,
  the pictures of a model. `decodeETC1S(books, colour, second, width, height)` is a decoder
  of the package's own, written from the format's specification: the file's two books (of
  colours and of patterns) and its tables are opened, then each slice. A second slice is
  the picture's alpha, or, in a picture that keeps two numbers as normals do, the second of
  them (red and green). Files real encoders made came back as the pictures they were made
  from: a photograph at 35.3 dB (768 × 512 in about 30 ms, in Node), a model's colours at
  39.4 dB, a picture of flat colours exactly, one with alpha at 45.9 dB for its colours and
  35.1 dB for its alpha: the loss is the format's. It has not been held, byte for byte,
  against the reference transcoder. Texture video
  (frames that refer to the frame before) is refused by name.
- **KTX2 pictures, Zstandard, and UASTC.** `loadKTX2(url, { renderer })` gives a `Texture`
  from a KTX 2.0 file: the whole container is read (header, levels, the data format
  descriptor, the keys), with levels stored plain or squeezed with Zstandard or zlib. Plain
  pictures (R8, RG8, RGB8, RGBA8, blue-first, colours or numbers, and floats of 16 and 32
  bits) are read on every GPU, and one stored bottom row first is turned the right way up;
  BC1, BC3 and ETC2 are given to the GPU as they are, smaller copies and all, where it reads
  that kind. **UASTC**, the high-quality kind of Basis Universal picture, is opened to plain
  pixels by `decodeUASTC()`, a decoder of the package's own written from the format's
  specification: it gives, for the specification's sixty-four example blocks, exactly the
  pixels the specification gives, and a photograph a real encoder had packed came back at
  46.9 dB (768 × 512 in 52 ms, in Node). It is opened, not kept packed: such a picture takes
  the memory a plain one does. `useKTX2()`, called once, lets `loadGLTF()` and `<Model>`
  read the pictures a model keeps in KTX2 files (`KHR_texture_basisu`). `unzstd()` is the
  package's own Zstandard decoder, written from RFC 8878: it opens what Node's own Zstandard
  squeezes, at every strength, to the same bytes (49 streams, 8.8 MB, in the unit tests), at
  about 60 MB a second. `parseKTX2()` reads a header alone, `readKTX2()` opens the levels,
  `openKTX2()` gives what a Texture is made of. Not read: BC7, ASTC, cube maps and arrays.
  Each is refused by its name.
- **OBJ, STL and PLY.** `loadOBJ()`, `loadSTL()` and `loadPLY()` read the older, plainer
  formats and give what `loadGLTF()` gives, so `<Model src={ model } />`, bounds and
  `dispose()` are the same for every kind of file. An OBJ's `.mtl` and pictures are fetched
  from beside it (colour, roughness from `Pr` or from the shininess, metalness, emissive,
  opacity, `map_Kd`, `map_Ke`, `norm`), faces of any number of corners are cut as fans,
  smoothing groups round the corners a file gives no normals for, and corners' colours are
  kept. An STL of either kind gets its normals from its corners, and keeps the colours
  Materialise Magics writes. A PLY, written out or binary of either byte order, keeps its
  corners' colours and uv, has its strips cut into triangles, and with no faces is drawn as
  a cloud of points (`pointsMaterial()`). `parseOBJ`, `parseMTL`, `parseSTL` and `parsePLY`
  are the readers alone: text or bytes in, plain numbers out, no GPU and no page. `up: 'z'`
  stands up a file whose z is up. Read on a GPU from files made in the test: a picture comes
  out the right way up on an OBJ's square, grey corners written 0.5 are drawn as light 0.214,
  and a point six pixels wide covers 36 pixels. Not read: an OBJ's lines, points and curves,
  the `-o` and `-s` of a picture in an `.mtl`, and `map_Bump` unless you say it holds normals.
- **More of glTF.** A material that lets light through (`KHR_materials_transmission`, with
  `KHR_materials_ior` and `KHR_materials_volume`) is made glass as `glass()` makes one: the
  `refraction()` pass shows what is behind it, bent by its ior over its thickness, in its
  colour and blurred by its roughness, and without the pass it is see-through. A mesh the
  file draws many times (`EXT_mesh_gpu_instancing`) is drawn in one call, each copy where the
  file puts it, with bounds that hold them all.
- **A light with an area.** `<AreaLight position target width height color intensity />`
  (`areaLight(lights, options)` by hand) is a glowing rectangle: a window, a screen, a light
  box over a table. It lights what `standard()`, `textured()` and `physical()` make, up to
  four at once. `intensity` is the light its face shows: a white matte floor under a panel
  that fills its sky reads 0.706 for a face of 0.7. The matte part is exact: Lambert's sum
  round the rectangle's edges, cut where the rectangle goes below the surface's horizon, so
  a panel that stands a third below the floor lights the floor with the rest (0.180 read,
  0.180 worked out). The shiny part stands the rectangle on the point nearest the mirror's
  ray and makes the glint as wide as the surface's blur and the light's size together: a
  steel mirror shows a 2 by 1 panel as a picture of 52 by 20 pixels where the geometry says
  51.4 by 19.3, as bright as the panel less what steel keeps (0.502 read, 0.508 worked out)
  and dark beside it; small and far it is a lamp of its size; in between it is an estimate.
  It glows to its front only and casts no shadows; `toon()` is not lit by it.
- **A film of colours, and glints drawn out.** `physical()` takes `iridescence` (with
  `iridescenceIOR` and `iridescenceThickness`, in nanometres): a film on the surface so thin
  that the light its top mirrors meets the light mirrored where it ends, in step for some
  colours and out of step for others (oil on water, a soap bubble, a beetle's back). The
  colours go round as the film grows and as it is seen more aslant. And `anisotropy` (with
  `anisotropyRotation`): a surface rougher one way than the other, whose glints are drawn out
  along the picture's u (brushed metal, hair, a record). Both replace what the bare surface
  throws back, under the sun, the lamps, the sky and the surroundings, and a surface with
  neither does not carry their lines. Read back from a GPU, a steel sheet under even
  surroundings of 0.8 reads 0.400, 0.408, 0.416 bare and 0.294, 0.404, 0.333 with a film of
  400 nm (worked out: 0.293, 0.404, 0.335); the glint of a lamp on a sheet brushed by 0.5 is
  242 pixels by 64 where the round one is 64 by 64, and 0.285 as bright in its middle
  (worked out: 0.283). `loadGLTF()` reads `KHR_materials_iridescence` and
  `KHR_materials_anisotropy` (their numbers; a film is as thick everywhere as the file says
  it is at its thickest).
- **Light through glass.** `glass(material, { ior, thickness, tint, frost })` makes a material
  glass, and the `refraction()` pass in the lens draws what is behind such a mesh through it,
  bent: each pixel takes the picture from where a ray, bent once on its way into the glass and
  gone its thickness on, would come out. On a real GPU the edge of a wall seen through a pane
  turned 34° is 14 pixels from where it is seen beside the pane, where the arithmetic says 14;
  25 through glass twice as thick, 24 through diamond, none square on or with `ior: 1`. A tint
  colours what is seen through, frost blurs it, a solid thing in front hides the glass, and the
  glass's own surface shows more where it is seen at a slant. It is one bend through glass as
  thick as you say, not a ray followed through the thing: glass behind glass is not seen.
- **A scene that mirrors itself.** `<ReflectionProbe position />` (`reflectionProbe()` by hand)
  looks at the scene all round from one point, six small pictures, and makes what it sees the
  surroundings of the lit materials: a mirror on smooth metal, a blurred one on rough metal,
  light from each side on matte surfaces. Light brighter than a byte holds is kept (a ceiling
  of brightness 3 reads back as 2.996). It looks before the first picture and when `refresh`
  changes: for when a scene is built or has changed, not for every frame.
- **A video as a texture.** `videoTexture(video)` takes the video's size once the video knows
  it and is sent to the GPU again for every frame the video shows, and only then.
- **See-through things drawn right whatever order they come in.** `transparency()` is a pass
  for `createLens({ passes })`. Glass in front of glass is drawn by laying one over the other,
  the further first, and there is not always an order: panes that cross, shards that change
  places every frame. With the pass every see-through surface adds its colour (counted by how
  much it covers and how near it is) and how much it lets through into two sums, and sums come
  out the same in any order. On a real GPU two overlapping panes give the same picture to the
  last bit whichever is drawn first (plain blending gives two different ones), one pane alone
  is exactly what it was, two crossing panes are each the nearer on their own side, and a solid
  box hides the pane behind it. Nothing in the scene changes: the pass takes over the meshes
  whose material blends and draws them with shaders made round their own. Where several
  surfaces overlap their colours are mixed by nearness, not laid one over the other; light
  that is added (`blend: 'add'`) is left as it was.
- **A handle on things, and things to drag.** `<Handle of={ picked } mode="move" />` draws three
  arrows on a node, over everything and at one size on the screen: a drag along an arrow moves
  the node by what the pointer covers along it. `mode="turn"` gives three rings (the node turns
  by the angle the pointer goes round; a ring seen edge on is taken along its length instead),
  `mode="scale"` three sticks and a block in the middle. In the world's directions or the
  thing's own (`space`), in steps (`snap`, `turnSnap`), under a parent that is itself moved and
  turned. While a part is held nothing else hears the pointer, so an `<Orbit>` beside it stays
  still. `<Draggable>` is a group that goes with the pointer across the ground (or a plane
  facing the camera) by any of its meshes, the point taken hold of staying under the pointer.
  By hand: `createHandle()`, `drag()`.
- **Things drawn to see what is there.** `<Axes>`, `<Grid>`, `<Bounds of={ picked } />` (a box
  round a node and all under it, measured again for every picture) and `<Frustum camera>` (what
  another camera sees); `boundsOf(node)` gives the box itself.
- **More ways to hold the camera.** `<Orthographic />` in a scene gives its camera no
  perspective: things keep their size however far away, the scene's change of size keeps it
  so, and with an `<Orbit>` or a map control beside it their zoom makes the picture larger and
  smaller (`height` fixes the size instead). `<Walk>` is a camera on foot: W A S D or the
  arrows, a drag to look (or the mouse itself with `lock`), Shift to run, a `ground(x, z)` to
  stand on; on a touch screen the left half of the picture is a stick. `<Fly>` is the same off
  the ground. `<MapControls>` slides the ground with the pointer (the point taken hold of
  stays under it), comes closer to where the pointer is, and turns with a right-drag or two
  fingers. By hand: `orthographic()`, `createWalk()`, `createFly()`, `createMap()`. Tested with
  a real mouse and keyboard on both renderers.
- **Light that bounces.** Two passes for `createLens({ passes })`, nothing baked, both
  following what moves. `bounce()` reads the picture itself: every pixel looks at the lit
  surfaces round it and takes what each sheds on it, by how they face each other, how large
  the piece is and how far. On a real GPU the floor at the foot of a wall of brightness 1 gets
  0.196 of red where the same sum worked out piece by piece says 0.220, in the same frame the
  wall changes colour, and nothing from a sheet that faces away. `lightProbes({ bounds, grid })`
  keeps the light arriving at a grid of points: a few are looked at again every frame (six
  small pictures of the scene each), and every surface takes the light of the eight round it,
  also from what is behind the camera or hidden. A probe on the other side of a wall counts for
  nothing: in the bench a dark wall between holds back all of a green light that reaches the
  floor without it. A room of brightness 0.5 reads as 0.5 on every side of a box in it. Both
  are one bounce, and neither knows what a surface is made of: the light takes the hue of what
  it lands on, not its darkness.
- **Fixed: `ambientOcclusion({ scale: 0.5 })` drew fine dashes on flat surfaces at some picture
  sizes.** Worked out at half the size, each look falls exactly on the corner between four
  pixels of the depth picture, and rounding could take a point and its neighbour to the same
  pixel: a surface with no facing. A hundredth of a pixel now keeps every look on one side.
  (`bounce()` is worked out at half the size too and is built the same way.)
- **Virtual geometry.** `buildClusters(mesh)` cuts a mesh of any size into clusters of up to 128
  triangles and makes coarser clusters over them, level by level, down to one; `<VirtualMesh>`
  (or `createVirtual()`) draws, for every picture, the clusters whose error would not show:
  fine where the eye is, coarse where it is not, with no holes, and nothing outside the picture.
  With WebGPU a compute pass chooses: each cluster to be drawn copies its triangles into a list
  on the GPU at a place taken from a shared count, and the draw reads the count there. With
  WebGL2 the page chooses the same clusters. On a real GPU a ball of 204,020 triangles is cut up
  in a second and a half and drawn with 25,336 when it fills the picture, 164 from far away,
  the same on both renderers; its outline is the whole mesh's to a pixel. It welds corners (no
  hard edges, no pictures laid on it yet), keeps the whole mesh in memory, and draws with the
  GPU's own rasteriser.
- **Copies that cannot be seen are not drawn, decided on the GPU.** `<Culling />` in a scene (or
  `cullCopies()` and `occluders()` by hand) looks at every copy of a mesh drawn by instancing.
  With WebGPU a compute pass tests each against the six sides of the view and against a small
  picture of depth of the scene's solid meshes, drawn from the same eye and kept as a pyramid of
  furthest depths; the copies that pass are written side by side, counted on the GPU, and drawn
  with an indirect draw that reads the count there. Nothing comes back to the page and nothing
  is a frame late. With WebGL2 the page leaves out the copies outside the view. On a real GPU,
  of 4096 boxes round an eye 1176 are in the view and 659 are drawn when a wall hides half of
  them; the picture is the same to the pixel.
- **More shapes, curves, lines with a width, sprites, levels of detail, and cuts.** Shapes:
  `capsule`, `ring`, `disc`, `tube` (along points or a curve, tapering if asked, carried without
  twisting), `torusKnot`, `tetrahedron`, `icosahedron`, `dodecahedron`, `polygon` and `extrude`
  (an outline of your own, either way round, with holes). Curves: `catmullRom` (centripetal),
  `bezier`, `polyline` and `path`, each with `at`, `along` (an even speed), `tangent`, `length`
  and `points`. `<Line>` / `createLine()` draw a line of any width, in pixels or in the scene's
  units, with round ends and corners and dashes, from points, a curve or the `wires()` of a
  shape. `<Sprite>` / `createSprite()` is a picture or a patch of colour that faces the eye, at a
  size in the scene or a fixed part of the picture. `<LOD>` draws one child by distance and does
  not flicker at a boundary. `clip(material, planes)` cuts a surface open. Each is in a module of
  its own; the smallest 3D page did not grow.
- **Passes for the lens.** `createLens({ passes: [...] })` runs more over the picture, in the
  order given, and a page carries only the ones it names: `ambientOcclusion()` (corners, creases
  and the ground under things darker, read from the picture's depth; at half size if asked),
  `depthOfField()` (one distance sharp, the rest soft, bright points spread into discs; what is
  in focus keeps its edges to the pixel), `outline()` (a line round the meshes you name, with
  another colour or none where they are behind something), `fxaa()` (stair-steps smoothed on the
  finished picture) and `grade()` (brightness, contrast, saturation, a tint, and a colour table
  from a `.cube` file or a strip picture: `cubeLUT()`, `loadLUT()`). A number or a colour may be
  a signal or a function. `lensPass(fragment)` makes a pass of your own, on light or on the
  finished colours, and `LENS_DEPTH` gives its shader the depth of the scene (`viewZ`, `viewAt`),
  for a perspective and an orthographic camera. Read back from a real GPU on both renderers.
- A page to try a headset with: [`/demos/XrCheck.html`](https://clarity-js.com/demos/XrCheck.html).
  A ring of lanterns to point at and light, and a report to copy: pictures a second, their size,
  the hands that were seen (and whether by their joints), the presses and pinches that were
  heard, the surface found in AR and the lanterns planted on it, and whether the lens was on.

- **The asset step reads more.** `import ship from './ship.gltf'`: a `.gltf` that keeps its
  numbers and its pictures in files beside it is gathered into one (`gatherGLTF()`) and packed as
  a `.glb` is. `import wall from './wall.jpg?texture'`: JPEGs are packed for the GPU like PNGs.
  The reader is the package's own (`decodeJPEG()`, `jpegSize()`): baseline and progressive, colour
  kept whole or halved, grey, restart markers, and the picture turned the way its camera says.
  **The pictures inside a model are packed for the GPU too**: the build takes each out of the
  file, packs it as colours or as numbers by how the materials read it, and the model's module
  says where the kinds are (`ship.pictures`) and brings what opens them (`openPicture`), so only
  a page with such a model carries that code; `<Model>` and `loadGLTF()` fetch the kind the GPU
  reads. A model drawn with its picture packed is within 54 dB of the plain file.

### Changed

- The sun's shadow with cascades: in the last tenth before a cascade's edge it hands over to the
  next one, so sharp no longer turns soft along a line on the ground.
- A 3D page carries about 1.9 KB more (gzipped) than it did, 23.4 KB at the least: who asked for
  each picture, the door a headset comes in by, and, in every lit surface's shader, eight lamps
  that can be cones and can throw shadows (1 KB of it). All of `@clarity-js/gl` together is 84.9 KB.

### Fixed

- **The declarations of `@clarity-js/gl` did not compile when checked as a library.** One type
  still used a name that had become a component (`XRHand`), which only `skipLibCheck: false`
  showed. Fixed, and compiled now by a test of its own where a TypeScript compiler is at hand.
- **A geometry made from plain lists of numbers was not drawn.** `new Geometry({ attributes: {
  position: { data: box(1, 1, 1) } } })` took the list (the types said it would) and drew
  nothing, with no error: only typed arrays reached the GPU. A plain list is now taken as floats.
- **WebGPU: letting a texture or a target go in the middle of a frame.** Commands not yet sent
  could still draw with it, and the browser then dropped the whole frame. What has been drawn is
  now sent first. (A lens resized twice between two pictures showed it.)
- **A held clock and live particles.** While the clock was paused (a pause menu, an agent
  holding it), particles that were alive kept asking for pictures, sixty a second, each the same
  as the last. They now wait, and get their picture when the clock runs again or is stepped by
  hand. (On a slow machine this could keep a page too busy to answer an agent in time.)
- **Picking.** A ray that ran exactly along the edge two triangles share could pass between
  them: a click in the very middle of a centred ball or box, from straight ahead, was lost. Each
  triangle now takes a ten-millionth more than its own, and a closed shape has no cracks.

### Removed

- `setAIStrictActions()`, which has done nothing since 0.13: `ai:actionable` is the whole list
  of what an agent may call.

### Tests and tools

- A headset that is not there (`tests/runtime/xr-fake.js`) stands in for WebXR. Unit tests ask
  what the browser is asked, where each eye is drawn and from where, and what a hand points at
  and presses. In a browser the two eyes' pictures are read back from a real framebuffer: the
  same box seen from two places, the head moving, the controller's line, a click, and AR's clear
  picture; the check page is walked through a visit.
- Sixteen JPEGs of every kind are read and compared with what libjpeg makes of them, within
  four parts in 255; a `.gltf` in three files packs to the model its `.glb` packs to.
- A unit test finds any name of the core that has no type.
- Unit tests for the reasons a scene gives, for the devtools' 3D tab, for the clock driven by
  another source, for 1203 rays along a shape's own edges, and for the record of the surface and
  its reader.
- What a release is tried on by hand, on a phone and in a headset, is written down in
  [PUBLISHING.md](PUBLISHING.md).

---

## [0.17.0] — 2026-11-29

What every scene needs before the API is frozen: what is off the screen is not drawn, copies are
clicked one by one, clips are mixed under a small state machine, and the sun's shadow reaches
far. All of it is in `@clarity-js/gl` 0.4.0, which goes to npm with this release, and
`create-clarity` 0.5.0 scaffolds against it. 1.0 follows this release.

### Packaging

- `@ozsarman/clarityjs` 0.17.0 is 0.16.0 with its number changed: nothing in the core package
  moved in this release.
- `@clarity-js/gl` 0.4.0 asks for `@ozsarman/clarityjs` 0.14 or later, as 0.3.0 did.
- `create-clarity` 0.5.0 writes `^0.17.0` for the core, `^0.4.0` for the renderer and `^0.1.0`
  for the audio package into a new project.

### Added — `@clarity-js/gl`

- **What is not in the picture is not drawn.** Before every draw the renderer asks whether any of
  the mesh can be in the picture: the ball round its corners against the six sides of the view
  (`camera.sees(node)`). It asks in every pass, so the sun's shadow map leaves out what it does not
  hold. `geometry.bounds` is worked out from the corners and kept (`{ min, max, center, radius }`),
  or set by hand; `node.cull = false` always draws, `node.cull = true` always tests;
  `renderer.stats.culled` counts what was left out. A mesh is tested only where its bounds can be
  trusted: drawn by one of the package's materials, with no bones and no copies. A vertex shader
  of your own, copies and bones are tested once you say where the mesh can be.
- **Copies drawn by instancing are picked one by one.** `raycast()` says which copy
  (`hit.instance`), and pointer events carry it (`e.instance`); going from one copy to the next is
  a `pointerout` and a `pointerover`. Copies are found where the geometry's `instanceMatrix`
  attribute puts them, or where `geometry.placeCopy(i, m)` says, for a shader that places them
  its own way.
- **Any number of clips, mixed by weight.** `animator.mix({ Walk: 0.3, Run: 0.7 }, { sync, fade })`;
  what the weights leave of 1 is the model standing still. `sync` keeps the clips in step: each
  runs at the speed that makes them come round together. Without `fade`, the weights go on from
  where they are, so a mix can follow a speed frame by frame. `animator.weights` says what is in
  the pose. `<Model animation={ { Walk: 1 - pace, Run: pace } } />` does it in markup.
- **A state machine over the clips**: `createStateMachine(animator, { start, states, moves, params })`.
  A state is a clip or a mix whose weights follow the params; a move is a condition on them; a
  clip that plays once goes on to the state it names. `<Model states={ … } params={ … } />`.
- **The sun's shadow near and far**: `<Scene shadows cascades={ cascaded }>` with
  `<DirectionalLight castShadow cascades={ 3 } shadowDistance={ 150 } />`. What the eye sees is cut
  into 2 to 4 slices, nearer ones thinner, each with a shadow map of its own in one shared
  texture; the maps follow the camera and move by whole texels. By hand:
  `cascaded(lights, renderer, root, { cascades, camera, distance })`. A page that does not ask
  for cascades does not carry them.
- `renderer.viewport(x, y, width, height)`: draw into one part of a target, on both renderers.

### Changed — `@clarity-js/gl`

- A fade between clips that is interrupted by another no longer jumps: every clip goes on from
  the weight it has. `animator.play()` answers `true` or `false`, as it always did; its type said
  otherwise.
- `loadGLTF()` takes a mesh's bounds from its corners instead of from what the file says they are.
- The sun's shadow uniforms are arrays now (`uSunVP[4]`, `uSunTile[4]`), and `uSunShadow.x` is
  the number of cascades. `sunShadow(P, N)` is called as before.
- A 3D page carries about 1.4 KB more (gzipped) than it did: the test of what is in the picture,
  and a shadow that can be read from up to four maps. The worlds of the showcase are 31 to 59 KB.

### Fixed — `@clarity-js/gl`

- Particles could be left hanging in the picture when their emitter stopped: the count of the
  time left began a frame early, so the work on the GPU could end while the last ones born had a
  frame of life to go, and they stayed where they were, drawn. A burst could hang whole, though
  rarely: at a screen's steady beat the lives ran out at the very moment the count did, and the
  GPU, which adds ages up in 32 bits, could find them a hair short. The count now starts when the
  youngest is born and runs a thousandth longer. Lives made shorter while older particles are
  about no longer cut the older ones off either.

### Tests and tools

- A page that says what a browser makes of the renderer's WebGPU side:
  [`/demos/GpuCheck.html`](https://clarity-js.com/demos/GpuCheck.html). It opens the eight worlds
  with `?gpu`, one after another, hands every shader program the tests know to the browser's own
  WGSL compiler, and writes a report to copy. It is for phones, Safari and Firefox, which the
  tests do not have. `CLARITY_E2E_SHADERS=file.json` writes the list of programs during a test run.
  A browser gives a page no frames while it is behind another app or tab, so a world that ran
  then is run again, and a page that was never in front says that instead of saying all is well;
  the world being drawn stays in a corner of the screen wherever the page is scrolled to.
- Tried on a phone, with that page: an iPhone 17 Pro (iOS 27.2, Chrome for iOS, which is WebKit,
  the engine Safari has). The eight worlds are drawn with WebGPU, each about 247 pictures in 4.5
  seconds with no complaint from the device, and WebKit's WGSL compiler takes all 128 programs.
  Nothing had to be put right in the translator. Not tried: Firefox, Android, GPUs of other makers.
- Browser tests, on both renderers: a field of 2500 boxes of which the eye sees a few (606 draw
  calls where there were 5002, and the picture the same, pixel for pixel); copies clicked by a real
  mouse; blocks near and far under one shadow map, one stretched map, and cascades; weights and a
  state machine through `<Model>`; the check page itself.
- Unit tests for the bounds and the six sides of a view, for picking copies, and for mixing and
  the state machine, where a character stands, walks, runs, jumps and lands.
- A unit test that ages particles as the GPU does, in 32 bits, at the beat of 30, 60 and 120
  pictures a second and an uneven one, and finds none alive when the work stops; the browser test
  looks at the place where a stopped stream's last particles die.

---

## [0.16.0] — 2026-11-29

A second way to the GPU, one shader source for both, compute, an asset step for the build, and
3D islands. All of it is in `@clarity-js/gl` 0.3.0, which goes to npm with this release, and
`create-clarity` 0.4.0 scaffolds against it.

### Packaging

- `@ozsarman/clarityjs` 0.16.0 is 0.15.0 with its number changed: nothing in the core package
  moved in this release.
- `@clarity-js/gl` 0.3.0 asks for `@ozsarman/clarityjs` 0.14 or later, as 0.2.0 did. It has
  three new entries: `@clarity-js/gl/webgpu`, `@clarity-js/gl/island` and, for the build,
  `@clarity-js/gl/assets`.
- `create-clarity` 0.4.0 writes `^0.16.0` for the core, `^0.3.0` for the renderer and `^0.1.0`
  for the audio package into a new project.
- `@clarity-js/gl` and `@clarity-js/audio` are on npm for the first time with this release.
  `@clarity-js/three` and `@clarity-js/fx`, which wrapped three.js, are deprecated there.

### Added

- **WebGPU.** `<Scene backend={ webgpu }>` draws a scene with WebGPU where the browser has it and
  with WebGL2 where it has not; `defaultBackend(webgpu)` does it for every scene on a page.
  `createGPURenderer(canvas)` (`@clarity-js/gl/webgpu`) is the renderer by hand: it returns what
  `createRenderer()` returns, so everything in the package draws through either: components,
  materials, lights and shadows, a lens, models with bones, voxels, volumes, splats, the
  surroundings, particles, text, the upscaler. WebGL2 stays the default; a scene that does not
  ask is what it was. The WebGPU renderer is a file of its own (58 KB, 22.5 KB gzipped), fetched
  only in a browser that has WebGPU. A lost device is recovered as a lost WebGL context is.
- **One shader source.** Shaders stay GLSL ES 3.00. On WebGPU each is translated to WGSL the
  first time it is used, by a translator in the package (`translate()`): the preprocessor,
  structs, arrays, overloaded functions, `out` parameters, swizzles on either side of an
  assignment, the built-in functions; and what a shader takes for granted in WebGL is kept:
  clip space, which way is up in a picture drawn into a texture, `gl_FragCoord`, `dFdy`,
  `gl_FrontFacing`, `gl_PointSize`. All 122 shader programs in the repository (the eight worlds,
  the skill pack, the package) are accepted by Chromium's WGSL compiler as translated. Not
  understood: `switch`, uniform blocks, arrays of samplers, integer textures; a shader that
  uses one says so by name and line.
- **Compute.** `compute(renderer, { count, state, step })`: one GLSL step run for every element
  of a set, the result kept on the GPU. An element reads its own values as variables and any
  other by number (`at_position(j)`). A compute pass on WebGPU; on WebGL2 a vertex shader whose
  outputs are kept, with lookups read from a texture the buffer is copied into on the GPU.
  `node()` and `points()` draw from the same buffers, `read()` brings numbers back.
  `feedback()`, which particles use, runs as a compute pass on WebGPU too.
- **The asset step of the build**, `@clarity-js/gl/assets` (a Vite and Rollup plugin, and the
  functions under it):
  - `import ship from './ship.glb'` packs the model: positions and texture coordinates on a
    grid, normals in two bytes, indices as short codes, the lot deflated. 134 KB becomes 20 KB
    in the test, where gzip alone leaves 88 KB. `loadGLTF()` and `<Model>` open it by themselves.
  - Beside the model it writes `ship.d.glb.ts`: nodes, meshes, materials and clips by name, so
    `ship.clips.Fly` completes in the editor and a clip that is not there does not compile.
  - `import wall from './wall.png?texture'` packs the picture the way GPUs keep pictures (BC for
    desktops, ETC2 for phones; a quarter to an eighth of the memory, smaller copies included).
    `loadTexture()` fetches the kind the GPU reads, or the PNG. The PNG reader and the BC1, BC3,
    ETC2 and EAC encoders are in the package: nothing to install.
- **3D islands.** `<Island still="…" load={ () => import('./Reef.clarity') } />`
  (`@clarity-js/gl/island`): the server sends a picture in a box of the scene's shape; the scene
  is fetched when the island comes into view and the picture goes when it has drawn.
  `away="unmount"` takes it down again off the screen. `saveStill(scene)` makes the picture.
- For code that draws with either renderer: `renderer.backend`, `renderer.flush()`,
  `renderer.floatTargets`, `readPixels(renderer)` (the picture as bytes),
  `readAttribute(renderer, geometry, name)` (what an attribute holds on the GPU) and
  `textureSupport(renderer)`. Textures take the packed formats `bc1`, `bc3`, `etc2` and `etc2a`.

### Changed

- `readFrame()` reads through `readPixels()`, so golden frames work on either renderer.
- The ripples recipe of the skill pack asks `renderer.floatTargets` instead of the WebGL context.
- A 3D page that asks for none of the above carries 0.4 KB more (gzipped) than it did: the
  switch between renderers. The size check now measures what a page fetches up front, and lists
  the pieces fetched on demand on their own (`@clarity-js/gl/webgpu`: 22.5 KB gzipped).
- Every world of the showcase takes `?gpu` in its address: it is then drawn with WebGPU.

### Tests

- Every 3D browser test runs a second time on WebGPU ("… [WebGPU]"), in a second browser started
  with what a WebGPU canvas needs on a machine with no GPU: the eight worlds, the skill pack and
  its template game, models with bones and a lost device, clicks and the orbit control, replay
  and its golden frame, voxels, volumes, splats, the surroundings, particles, text, accessible
  3D, the upscaler. The page must really have drawn with WebGPU.
- New browser tests, on both renderers: compute against the same arithmetic in JavaScript
  (springs, heat round a ring, bodies that all pull on each other); a real Vite build with the
  asset step, whose packed model draws what the plain file draws and whose packed pictures are
  read by the GPU within a few levels of grey of the PNG; islands with real scrolling.
- Unit tests for the translator, the packers (models, PNG, both picture formats decoded again)
  and islands on the server and in the page.
- `CLARITY_E2E_GPU=1` runs the browser tests on the machine's own GPU instead of the software
  one, and every run now says what drew it. On an Apple M4 Max (Chrome 158, Metal) every 3D
  test passes on both renderers, the golden frame and the lost device among them.
- Not done: GPUs of other makers, phones, and browsers that are not Chromium. Safari and Firefox
  compile WGSL with compilers of their own, and the translator has not met them.

### Showcase

- **Zoa Garden**, an eighth 3D page: a small reef tank in a dark room, with eight mats of
  zoanthids. Food makes the mats bud at their edges, a touched polyp shuts and its colony follows,
  and under actinic blue the pigments glow. Every polyp is one draw call; the light in the water
  is a closed-form sum along each line of sight. 47 KB of JavaScript, gzipped. Its rules are
  played to the end in Node and in the page by the browser tests.

---

## [0.15.0] — 2026-11-29

Worlds of blocks, cloud and splats; light, particles, words and sound; a game an agent can
play. `@clarity-js/gl` 0.2.0 and `@clarity-js/audio` 0.1.0 go to npm with it, and
`create-clarity` 0.3.0, which has `--game`, scaffolds against this release.

### Packaging

- `@clarity-js/gl` 0.2.0 asks for `@ozsarman/clarityjs` 0.14 or later, as 0.1.0 did.
- `create-clarity` 0.3.0 writes `^0.15.0` for the core, `^0.2.0` for the renderer and `^0.1.0`
  for the audio package into a new project.

### Fixed

- **An app built from the template was far larger than it should be.** `package.json` did not
  say `"sideEffects": false`, so a bundler could not drop what an app does not use from the
  main entry. The basic template (`npm create clarity`), a counter, built to 127 KB of script
  (39.6 KB gzipped); it builds to 6.9 KB (2.6 KB gzipped). On 0.14, importing
  `mount` from `@ozsarman/clarityjs/runtime` in `src/main.js` gives the same result.
- The test script the templates write is `node --test`. The old `node --test test/` does not run
  on Node 22.

### Voxels, volumes and OpenVDB — `@clarity-js/gl`

- `createVoxels({ blocks })` and `<Voxels world>`: a world of blocks kept in chunks. Only the
  faces that can be seen are drawn, flat runs are joined into large rectangles, and corners are
  darkened where blocks meet. Changing a block makes its own chunk again (and a neighbour whose
  edge it touches), a few chunks a frame. `pick()` finds the block under a ray and the place to
  put the next one; `move()` slides a box through the world; `save()` and `load()`; `on:click`
  with `e.block`, `e.face`, `e.place`. `loadVox()` reads MagicaVoxel files.
- `<Volume data>` draws cloud, smoke and fire by walking a ray through a 3D texture, with the
  volume's own shadow towards the sun, a glow where it is hot, detail from noise and a wind.
  `makeVolume()` and `cloudVolume()` make one from a function.
- `loadVDB()` and `parseVDB()` read OpenVDB files with no dependency: float and double grids,
  half floats, zlib and Blosc (LZ4, zlib) compression, fog volumes and level sets. Checked
  against three of the format's own sample files, whose voxel counts come out as the files say.

### Gaussian splats — `@clarity-js/gl`

- `<Splats data>` draws a captured scene beside ordinary meshes: hidden by what is in front of
  it, covering what is behind. `loadSplats()` reads 3DGS `.ply` and `.splat` files. Splats are
  ordered far to near whenever the view turns, in a worker above 20 000. Base colour only.

### Upscaling — `@clarity-js/gl`

- `<Scene upscale={ upscaler() }>`: the scene is drawn small and shown large and sharp. The
  spatial mode enlarges one frame along its edges and sharpens it; the temporal mode draws each
  frame a fraction of a pixel aside and adds the frames up in a full-size picture that follows
  the camera. It is a row on the quality dial (`upscale: 'spatial' | 'temporal' | 'off'`). On
  the test scene drawn at half size, the mean error against the full picture was 8.9 stretched,
  7.9 spatial and 4.7 temporal. This is the job DLSS does in native engines; DLSS itself does
  not reach the browser.

### Light from the surroundings — `@clarity-js/gl`

- `<Environment sky | src | map>`: every lit material is lit by an environment and mirrors it,
  sharp on a smooth metal, blurred on a rough one. A sky made in code with no file, a Radiance
  `.hdr` panorama, or a picture. `intensity`, `rotation`, `background`, `blur`. A scene with no
  `<Environment>` carries none of the shader code.

### Particles on the GPU and words in the scene — `@clarity-js/gl`

- `<Particles>` and `createParticles()`: where each particle is and how fast it moves is kept
  on the GPU and worked out there (transform feedback). Births by rate and by burst, gravity,
  drag, turbulence, a floor to bounce on, a force of your own in a line of GLSL, size, colour
  and opacity over a life. A hundred thousand are one call to work out and one to draw.
  Underneath: `material({ feedback })`, `feedback(renderer, from, to, material)`, and an
  attribute that reads another geometry's buffer.
- `<Text>` and `createText()`: any font the page has, with no font file to ship. Each letter is
  drawn once by the browser and kept as a distance field, so text is sharp at any size and
  takes an outline. Lines, wrapping, alignment, kerning, billboards, pointer events.

### `@clarity-js/audio` — a new package

- Sound for games with no dependencies: effects made from numbers (`renderSound(recipe)`, nine
  ready-made ones in `sfx`, `tune()` from notes) or loaded from files, music that fades from
  one piece to the next, sounds with a place and ears that follow a camera, buses and one
  volume for all, pause and resume. Sound waits for the first touch of the page, as browsers
  require: an effect asked for long before it is let go unheard, the one asked for in the click
  itself is heard. `audio.heard('coin')` lets a test say that a sound was played.

### More input — `@ozsarman/clarityjs/input`

- `input.touches`: every finger down, each under its own id. `input.pinch`: two fingers as a
  scale, a rotation and a middle. Both are recorded and replayed with the rest.
- `createTilt(input)`: steer by tilting the device. It joins the x and y axes; iOS is asked for
  leave; a turned screen swaps the axes.
- `vibrate(pattern, { strength })`: the phone, and gamepads that can rumble.

### A game from one command — `create-clarity`

- `npm create clarity -- --game`: a small 3D game that is whole. Rules apart from the page, a
  scene, keys, gamepad, stick and tilt, sound, particles, an `ai:` contract, six tests that
  play the rules in Node, `npm run balance`, and a door for agents over MCP. About 44 KB
  gzipped when built.

### Accessible 3D and `describeView` — `@clarity-js/gl`

- `<Scene a11y={ accessible }>`: every node with a `label` gets a real element laid over the
  place where it is drawn. A node that can be clicked is a `<button>`: Tab reaches it, Enter
  and Space press it, and so does a screen reader. `role`, `focusable`, `aria`; `on:focus`,
  `on:blur`, `on:keydown`, `on:keyup`. `<Scene label>` names the picture and `announce` has a
  screen reader say a message. Not yet tried with a real screen reader.
- `describeView(scene)`: what is in the picture, in words and numbers, for an agent that cannot
  see it: each named thing, where on the screen, how far, what stands in front of it.

### An MCP server — `clarity mcp`

- Any agent that speaks the Model Context Protocol (Claude Code, Claude Desktop, Cursor …) can
  read and play a Clarity page. The page calls `connectAgent()` from `@ozsarman/clarityjs/agent`
  and is opened with `?agent` in its address; the agent's tools are `clarity_games`,
  `clarity_read`, `clarity_act`, `clarity_clock` (hold time, step it frame by frame),
  `clarity_wait`, `clarity_view` and `clarity_screenshot`. It gets what the page's `ai:`
  contracts allow and nothing else. Only pages of the same computer may connect, unless an
  origin is named with `--allow`.
- The server speaks MCP revision 2026-07-28, which has no handshake, and the revisions before
  it, which begin with `initialize`.
- A compiled `ai:` contract says what each action takes (`params`).
- `describePage()`: a page in words (roles, names, values, states, the text showing).

### A skill for making a whole game — `skills/clarity-game`

- The order to work in, from a one-page design to a game that is played, replay-tested and
  balanced, and the test for each step. `scripts/playtest.mjs` plays the rules on many seeds
  and judges the result against targets in words.

### Sizes

- `@clarity-js/gl`, everything: 64.8 KB gzipped (32 KB in 0.14). A page carries what it uses:
  the smallest 3D page is 19.6 KB (19.1). `@clarity-js/audio`: 5.3 KB. The game loop with all
  of input: 5.4 KB (4.3).

---

## [0.14.0] — 2026-11-28

Two versions' worth of work in one release. 0.13 was finished on `master` and never published on
its own, so 0.14.0 carries both: first what was planned as 0.14, then 0.13. `@clarity-js/gl`
0.1.0 goes to npm with it, and `create-clarity` 0.2.1 scaffolds against this release.

### Packaging

- `@clarity-js/gl` asks for `@ozsarman/clarityjs` 0.14 or later and ships its licence file.
- `create-clarity` 0.2.1 writes `^0.14.0` into a new project.
- `clarity --version` prints the version. The messages of `clarity format` and `clarity lint`
  that were still in Turkish are in English.

### Pointer events on meshes, picking and an orbit control — `@clarity-js/gl`

- `<Scene events={ pointerEvents }>` lets meshes and groups hear the pointer: `on:click`,
  `on:dblclick`, `on:contextmenu`, `on:pointerdown`, `on:pointerup`, `on:pointermove`,
  `on:pointerover`, `on:pointerout` (as props: `onClick`, `onPointerOver` …). The nearest mesh
  under the pointer is the target whether or not it listens, so what is in front hides what is
  behind; the event rises through the target's parents until `e.stopPropagation()`. A handler
  is told the node it is on, the mesh that was hit, the point, the normal and the distance.
  `pickable={ false }` lets the pointer through; the cursor becomes a hand over what takes a
  click; the end of a drag is not a click. A page that does not ask for `pointerEvents` does not
  carry the code, and a mesh with a handler in such a scene says so in the console.
- `raycast(root, origin, direction, { layers, far })`: every mesh a ray meets, nearest first,
  with the point, the face's normal, the distance and the triangle. Tried against triangles,
  after one sphere for each geometry; a skinned mesh where its bones have put it; only the side
  of a face that is drawn. Not picked: copies drawn by instancing, lines, points.
- `<Orbit>` and `createOrbit(camera, element, options)`: drag to turn about a target, wheel or
  pinch for distance, right-drag, two fingers or shift-drag to slide the target, arrow keys and
  `+` `−`. Limits on distance and angle, eased motion that ends (nothing is drawn at rest), and
  `azimuth`, `polar`, `distance`, `target` that can be state.
- The scene api gains `render()` (a picture now) and, with `events`, `pick(clientX, clientY)`.
  A scene's element carries its api as `__glscene`, for tools.

### One quality dial, and uniforms that follow state — `@clarity-js/gl`

- `createQuality({ levels, start, fps, auto })`: one signal (`'low' | 'medium' | 'high'`, or your
  own levels) with a row of settings for each. `<Scene quality>` follows it for resolution,
  shadows, the size of the shadow map and whether the lens is used; `quality.use(key)` is a
  computed for everything else. With `auto` it steps down a level when pictures come slower
  than `fps`, and waits to see what that did. The lens is handed the dial.
- A uniform may be a `{ value }` box, a signal or computed, or a function: the renderer reads it
  when it draws. `<Mesh material={ yours } uniforms={ { uHeat: heat } } />` sets uniforms from
  state. Either way a change asks for one new picture.

### Recording and replay — `@ozsarman/clarityjs/replay`

- `recordSim(sim)` keeps a simulation's seed, every step and every action; `replaySim(make, tape)`
  takes a new simulation through the same run and throws if it does not end where the recording
  did. A recording begun part-way carries the moment it began in.
- `recordPage({ input })` keeps every frame of the shared clock and every change of input;
  `replayPage(tape, { input, speed })` pauses the clock and steps it through them again, all at
  once or at the speed of the screen. `rec.note(kind, …)` puts something of your own on the tape.
- A tape is plain data and goes through JSON. A replay is exact when time comes from the clock
  and chance from a seed; `Math.random()` and `Date.now()` are not on the tape.
- `createInput()` gains `press(code)`, `release(code)`, `listen(fn)`, `feed(kind, …)` and
  `mute(on)`. `clock.elapsed` can be set.

### Golden frames — `@ozsarman/clarityjs/golden`

- `matchGolden(file, frame, { threshold, tolerance })` compares a frame with the PNG kept in
  `file`. No file yet, or `CLARITY_UPDATE_GOLDEN=1`: the frame is written. When they differ it
  leaves `.actual.png` and `.diff.png` beside it. `compareFrames`, `encodePNG` and `decodePNG`
  are there to use by themselves; the PNG code needs nothing but Node's zlib.
- `readFrame(scene)` and `packFrame(frame)` in `@clarity-js/gl` give the picture a scene draws,
  as bytes and as text that crosses from the page to the test.

### Hot reload

- **Fixed: editing a `.clarity` file in dev did nothing until the page was reloaded.** The
  hot-reload code kept a list of mounted components that nothing ever added to, and accepted the
  update without acting on it. Now `mount()` reports what it mounts (in dev), an edited root is
  unmounted and mounted again from the new code, and every component in it gets back the state
  its predecessor had (matched by component name, in document order). An edited child is passed
  up to the file that holds the root. Plain variables in a component body start again.
- Shaders are swapped into the running scene: saving a `.glsl`, `.vert` or `.frag` file, or a
  module that marks its shaders with `/* glsl */`, puts the new text into every material built
  from the old one. Nothing is mounted again, so the scene, the camera and the game go on. A
  shader that does not compile is refused, with the error in the console, and the old one keeps
  drawing. If something other than shader text changed in such a module, it is handled as an
  ordinary update.
- `.glsl`, `.vert` and `.frag` files can be imported: the import is the file's text. The plugin
  takes `shaders: false` to switch all of this off.

### `ai:actionable` is the whole list — breaking

- An agent can call only the actions listed in `ai:actionable`. In 0.12 an `action` that was not
  listed still ran through `contract.act()` and warned once; now it is refused before it runs:
  `act()` throws, nothing changes, and the attempt is recorded in the audit trail as
  `unknown_action` with `reason: 'not in ai:actionable'`. The contract's `actionable` object
  holds the listed names and nothing else.
- A component with `action`s and no `ai:actionable` line offers agents no actions at all.
  **To upgrade:** add every action an agent should be able to call to `ai:actionable`.
- `setAIStrictActions()` (the 0.12 switch for this rule) remains as a function that does nothing.
- Pages compiled by 0.12 follow the rule as soon as the runtime is 0.13: their unlisted actions
  call the same check.

### The simulation kit — `@ozsarman/clarityjs/sim`, `clarity balance`

- `createSim({ seed, setup, step, actions, report })`: the rules of a game as a simulation, apart
  from the page: `step(dt)`, `report()`, one method per action (and `act(name, …)`), `events` and
  `on(fn)`, a `log` of every action with its time, `snapshot()` / `restore()`.
- `createRng(seed)`: seeded chance that is the same on every machine: `rng()`, `range`, `int`,
  `chance`, `pick`, `shuffle`, `sign`, `fork(label)`, and a `state` to save and go back to.
- `runSim(make, { seed, seconds, policy, until })` plays one game with no page;
  `balance(make, { seeds })` plays one a seed and reports how many reached the end, in what time,
  and how the numbers of the final reports spread.
- `clarity balance rules.js [--seeds 24] [--seconds 60] [--until "score >= 10"] [--measure a,b]
  [--min-rate 1] [--json]`: the same from the command line, for any module that exports its
  simulation maker (and, if it has one, its `advise` policy). It runs the showcase's own rules
  as they are: `clarity balance website/demos-src/src/lagoon/sim.js --until "came >= 7"`.

### `@clarity-js/gl`: types, and a lost context that comes back

- `index.d.ts` declares every export of the package: the components and their props, the
  renderer, nodes, geometry, materials, lights, the glTF loader and the animator. A test keeps
  the declarations and the exports in step.
- When the browser takes the WebGL context away and gives it back, the renderer puts everything
  on the GPU again by itself: programs and geometry as they are next drawn, textures and render
  targets at once, into the same objects the page already holds. `<Scene>` draws again.
  `renderer.onRestore(fn)` tells you; `renderer.stats.restored` counts. (Before, a page that lost
  its context stayed blank until it was reloaded.)

### glTF models and skeletal animation — `@clarity-js/gl`

- `loadGLTF(url | bytes | json, { lights, castShadow, receiveShadow })` reads glTF 2.0 (`.glb` and
  `.gltf`): meshes (indices, strips and fans, interleaved, normalised and sparse data), the node
  tree, metallic-roughness materials, skins, and animations of position, rotation and scale. It
  returns `{ scene, nodes, meshes, materials, skins, clips, names, bounds, find(), dispose() }`.
  Not read: morph targets, cameras and lights in the file, Draco / meshopt / KTX2 (it says so).
- `Skin`: a skeleton whose joints are Nodes. Bones reach the vertex shader as a float texture;
  `standard()`, `basic()`, `textured()` and the shadow pass move with them, and a mesh with no
  skin costs nothing. `SKIN` is the GLSL for a shader of your own.
- `createAnimator(model)`: `play(name, { loop, fade, speed })`, `stop`, `seek`, `update(dt)`,
  `onFinish`; clips fade into one another, and are plain data that can be written in code.
- `textured(lights, { map, normalMap, surfaceMap, emissiveMap, alphaTest, transparent, … })`: the
  lit material with pictures (normal maps need no tangents). A page that uses none does not carry it.
- `<Model src animation loop speed fade castShadow receiveShadow onLoad />` inside `<Scene>`.
- Metals now mirror the sky and ground light instead of staying black.
- The smallest 3D page grows from 17.7 to 18.3 KB (gzip); the whole package is 27 KB.

### A skill pack for the renderer — `/skills`

- Six [Agent Skills](https://agentskills.io) that teach a coding agent to build 3D scenes, effects
  and small games with Clarity.js and `@clarity-js/gl`: `clarity-gl` (the core), `clarity-gl-shaders`,
  `clarity-gl-vfx`, `clarity-gl-models`, `clarity-gl-game`, `clarity-gl-polish`. Install with
  `npx skills add https://gitlab.com/ozsarman/clarity.js`, or copy the folders.
- The recipes are real modules that import only `@clarity-js/gl`: particles in one draw call
  (`puff`, `glow`, `streak`), lightning with forks, procedural flames, water ripples on a feedback
  texture, an HDR lens (bloom, grade, flash, aberration, heat haze), shake / pulse / hit-stop /
  springs, shader chunks (noise, voronoi, fresnel, fire, dissolve, triplanar, palette), a studio
  written as a function with glass, liquid, force-field and dissolve materials, model building
  (curves, lathes, joining, painting, instanced copies), seeded randomness, and sound made with
  Web Audio. Plus a complete template game in three files, and a capture script that steps a
  page's clock and photographs it on a phone and a desktop screen.
- **Storm in a Tea Glass** (`website/demos-src/src/TeaStorm.clarity`): the pack's showcase. Four
  kinds of weather in one glass of tea, each with a second face when it is stirred: eight things
  to meet, by thumb or by an agent through the AI contract. Every effect is a recipe from the
  pack, imported unchanged; no model files, no textures, no three.js; 45 KB of JavaScript (gzip).
- **The Lagoon Wakes** (`website/demos-src/src/Lagoon.clarity`): a second page made with the pack,
  in daylight. A reef lagoon seen from the air and a food web started from the bottom: a pinch of
  plankton opens the corals, fish come, then a manta, a turtle and reef sharks, and a lagoon that
  is loud enough brings a pod of orcas in through the channel. Caustics from the curvature of the
  waves, ripples that bend what is under them, instanced fish, corals and shadows, animals
  modelled in code that swim in the vertex shader. Thirteen kinds of coral (SPS, LPS, soft and
  leather) that open their polyps, sway, pulse, grow where they are fed and fluoresce at night;
  zoom and pan from the air, a dive under the surface with light shafts and the sky seen from
  below; sunrise, day, sunset and night. Rules in plain seeded JS, played in Node and by an agent
  through `ai:actionable = [start, feed, splash, look, dive, setTime]`. 57 KB of JavaScript (gzip).
- Tested like the framework: the documents are linted (names, descriptions, every file they point
  at, every `@clarity-js/gl` import in a recipe or an example), the recipes have unit tests, and
  the end-to-end run compiles every recipe on a real GPU context, builds the template game as it
  is and lets an agent win it.

### Clarity's own renderer — `@clarity-js/gl` 0.1.0 (new package)

- WebGL2 with no dependencies: programs with uniforms found by reflection, geometry with
  instancing, data and 3D textures, render targets (HDR, multisampled, readable depth, shadow maps
  compared by the GPU), a small scene graph, a camera, shapes, math, and the pieces of a lens
  (`createPass`, `createBloom`, `createFeedback`, `createAutoScale`). `<Scene root={…}>` puts it on
  the shared frame clock. Clarity draws 3D by itself, without three.js.
- **The scene as markup.** `<Mesh>`, `<Group>`, `<Primitive>`, `<HemisphereLight>`, `<AmbientLight>`,
  `<DirectionalLight>` and `<PointLight>` inside `<Scene>`, every prop bound to state. Each is a
  hidden element whose place in the DOM mirrors the scene, so `<list>` and `<when>` work as they
  do everywhere else. Shapes by name (`box`, `sphere`, `icosahedron`, `octahedron`, `plane`,
  `ground`, `cylinder`, `cone`, `torus`) or as your own triangle list.
- **Light.** `createLights()`: light from sky and ground, a sun with a soft shadow map, four lamps,
  fog (by distance or density). `standard` (matte colour under a GGX highlight, emissive, metal,
  see-through) and `basic` materials; `LIGHTS`, the same light as a GLSL chunk for your own
  shaders. Straight to the screen a material tone-maps and encodes itself; under a lens it stays
  linear. A light built by hand is a `Node` with a `light` on it.
- **Every 3D demo on the site is drawn by it: there is no three.js on any page of clarity-js.com.**
  JavaScript a WebGL browser downloaded before → now (gzip, the WebGPU renderer the old pages
  fetched where they could is another 206 KB on top of "before"):
  - **Orb Run**: 207 KB → 27 KB. The scene is the markup it was, imported from a different package.
  - **Coral Light**: 233 KB → 50 KB. One lit shader with caustics, sway, bleaching and tail beats
    switched on where they belong; corals are tubes, domes and fins joined into one geometry per
    kind (`reef/shape.js`). Same reef, same pearls, the same E2E run to the same step.
  - **Serpentine**: 234 KB → 55 KB. The layered skin (matte, highlight, clear coat, thin film) and
    the room the scales mirror are now `serpentine/light.js`: the studio is a function of
    direction — a pale room with six soft boxes — instead of an environment map, measured against
    the old pictures ball by ball (lamps, clear coat and iridescence within a few per cent).
- Found and fixed on the way. Coral Light: the shark, the turtle, the manta and every school swam
  tail-first (their noses pointed against their velocity); the manta was white on top and dark
  below; the fishes' forked tails were hidden inside their bodies; the shark's pectoral fins
  pointed one forwards and one back. Serpentine: `focus` threw for every snake but the first, so an
  agent could only ever look at the python.
- Also new: `Node(geometry, material)` is what gets drawn (the separate `Mesh` class is gone; `Mesh`
  is now the component), with `order`, `layers` and an optional `quaternion`; `quat.look`,
  `quat.slerp`, `quat.multiply`; `Geometry` `mode` (`lines`, `points`); `Texture` formats `srgb8`
  (a canvas you drew) and `rgba32f` (a table a vertex shader reads); `octahedron`, `gridLines`;
  normals stay square to a surface under uneven scale; `<Scene lights={…}>` and
  `api.screenshot()`. Lights and materials are dropped by the bundler from pages that light their
  own surfaces.
- **Dustup runs on it.** The page went from 840 KB of JavaScript (227 KB gzip, three.js included) to
  one 112 KB file (42 KB gzip). Same picture, same rules, same E2E test.
- **Lightkeeper runs on it too.** The whole night moved over: the swell, the wakes, the beam in
  the air, the lighthouse, the boats. JavaScript on the page: 836 KB (224 KB gzip) → one 114 KB
  file (43 KB gzip). Draw calls at the same moment of the night: 170 → 52, because the headland,
  the lighthouse and the house are now one mesh, every rock of the night is one mesh, and every
  lamp and flare is one instanced draw. Pointing at the sea aims the light at the same spot as
  before, to the centimetre, on phone and desktop screens.
- New for that port: `Texture` (pixels you made yourself; it reaches the GPU the first time a
  shader uses it, so a world can be built before there is a renderer; `mipmap`, `touch()`),
  shapes `sphere`, `cone`, `torus`, `lathe`, `plane`, a tapered or open `cylinder`, `scale`,
  `rotateX`, and `normals(triangles, crease)` (facets at 0, rounded edges under the crease angle),
  `camera.ray(x, y)`. Unit tests for the parts that need no GPU (shapes, normals, camera, scene graph).

### Effects — `@clarity-js/fx` 0.1.0 (new package, on npm since 2026-11-27)

- The pieces a lens is made of, for `<Scene effects={…}>`: `createPass` (a full-screen shader
  pass), `createTarget` (HDR target, optional depth texture and MSAA), `createBloom` (13-tap
  mip chain with a Karis average, tent upsample), `createFeedback` (a texture that feeds back
  into itself: wakes, trails, ink), `noiseTexture3D` (tileable fog noise), `createAutoScale`
  (lowers the render scale when a device cannot hold the frame rate) and `GLSL` chunks (ACES,
  sRGB, dither noise). 3.0 KB gzip without three.js; types included.

### Removed from the repository — `packages/clarity-three` and `packages/clarity-fx`

- Nothing here draws with three.js any more, so the two packages built on it left the repository.
  The pieces of a lens live in `@clarity-js/gl` (`createPass`, `createBloom`, `createFeedback`,
  `createAutoScale`, `GLSL`). What is already published on npm stays there as it is and gets no
  further releases. `three` is no longer a dev dependency.
- The scene-as-markup tests moved over instead of going with it: the ten jsdom tests that used to
  check three.js objects now run the real `@clarity-js/gl` renderer against a stand-in WebGL2
  context (`tests/runtime/scene.js`): markup → nodes, `<list>` / `<when>`, lights as nodes, freeing
  on removal and unmount, drawing on demand, a lens.
- The size gate measures the renderer in their place: all of `@clarity-js/gl` is 20 KB gzip, and
  the smallest page with something 3D on it (the runtime, a lit and shadowed mesh bound to state)
  is 18 KB gzip.
- `llms.txt` teaches agents `@clarity-js/gl`.

### Demos

- The demos speak English only. Coral Light and Serpentine no longer switch to Turkish in a
  Turkish browser, and the EN/TR button is gone; the E2E tests open them with a Turkish locale to
  keep it that way.
- **Lightkeeper** (`/demos/Lightkeeper.html`): a one-thumb lighthouse game. Boats come home through the
  rocks; a skipper steers round a rock only once your beam has touched it. The rules are a
  plain-JS simulation that also runs in Node (`website/scripts/lightkeeper-balance.mjs` plays whole
  nights to keep it fair). The beam is ray-marched inside its cone with a shadow map cutting
  shafts behind boats; wakes and glowing plankton are a feedback texture; fog, a storm with
  rain and lightning, and a sunrise. `ai:actionable = [start, aim]`; a built-in AI keeper plays
  through the contract. E2E-tested with the CI browser. First built on three.js, now drawn by
  `@clarity-js/gl`. Three things changed in the picture, all on purpose: the swell now really
  rises in the storm (the boats always rode the storm's waves; the water under them did not),
  rocks are paler on top and dark at the waterline (it was the other way round), and rocks and
  hulls throw the beam's shadow on each other, not only on the water.
- **Dustup** (`/demos/Dustup.html`): a one-thumb desert chase. The riders are faster than you, but a
  rider can only chase what he can see, and he cannot see through the dust a sliding car throws.
  The rules are a plain-JS simulation that also runs in Node (`website/scripts/dustup-balance.mjs`:
  the built-in driver reaches nightfall in 16 of 20 evenings, the same driver without dust in 1). The
  picture draws the same puffs the rules use: a top-down dust map, long dust and rock shadows from
  a sun that sets over four minutes, the dust itself ray-marched with the sun's shadow map, then
  moonlight and headlamps. Drawn by `@clarity-js/gl`, with no three.js on the page.
  `ai:actionable = [start, steer]`; a built-in AI driver plays through the contract. E2E-tested
  with the CI browser.

---

## [0.12.0] — 2026-11-27

### 3D and games — `@clarity-js/three` (new package, 0.1.0)

- Declarative three.js: `<Scene>`, `<Mesh>`, `<Group>`, `<Primitive>`, `<Model>` (glTF/GLB, cached
  per URL, cloned per instance, animation cross-fade), `<Camera>`, ambient / hemisphere /
  directional / point / spot lights. Every prop may be a signal; a change updates only the
  three.js property bound to it.
- `effects` prop: render through a post-processing pipeline (e.g. EffectComposer + bloom).
- The DOM mirrors the scene graph (hidden `<clarity-3d>` elements), so `<list>`, `<when>`, keyed
  moves and nesting work unchanged. Geometries, materials and URL textures are disposed on unmount.
- Renderer: `auto` uses WebGPU when the browser can hand out an adapter and WebGLRenderer
  otherwise; the WebGPU renderer is a dynamic import. Rendering is on demand (`frameloop`).
- Picking with bubbling (`on:click`, `onPointerOver/Out/Down/Up/Move`), `describeScene()` for
  agents and tests, `invalidate()`, `ref` to the three.js object.

### Game loop, input, motion

- Shared frame clock: `frame((dt, elapsed) => …)` (stops on unmount, runs in a batch) and
  `clock.pause / resume / step / advance / timeScale` — deterministic runs for tests and agents.
- `@ozsarman/clarityjs/input`: keyboard, gamepad (polled only while one is connected), pointer and
  an on-screen joystick as signals; keys are released on window blur; typing in fields is ignored.
- `@ozsarman/clarityjs/motion`: `reducedMotion` follows `prefers-reduced-motion` (with an app
  override); `<Transition>` / `<TransitionGroup>` skip animations while it is on.

### AI contract

- `read()` and `snapshot()` return copies. Before, an agent could change state by mutating an
  object it had read, bypassing the actions.
- **Deprecation:** an agent calling an action that is not in `ai:actionable` now logs a one-time
  warning. From 0.13 `ai:actionable` is a strict allowlist; `setAIStrictActions(true)` turns that
  on today.

### Hydration and SSR (bugs found by running a scaffolded SSR app in a browser)

- **hydrateRoot rewritten.** Compiled components build their DOM bottom-up, so the old
  document-order walker never matched: every hydration warned about mismatches and threw the
  server DOM away. It now renders detached, compares with the server HTML (tags, attributes, text,
  child counts; comments and whitespace ignored), reports differences with paths
  (`onMismatch`, return value), carries over typed input, checkbox/select state and focus, swaps
  in one step and runs `onMount` once the nodes are in the document.
- `renderToString` disposes everything the render created. Before, every request left effects
  subscribed to router signals; the next request re-ran them outside the render and crashed.
- The server DOM supports `classList`, `append`, `replaceChildren` (`<Link>` and the pages router
  failed on the server); onMount never runs on the server.
- Pages router: `Routes.preload(url)` loads a lazy page before rendering, so the server sends the
  page and the client hydrates the same page.
- `create-clarity --ssr` produced an app that did not run (missing `App.clarity`, no hydration,
  no client script). It now follows Vite's SSR setup: `npm run dev` renders through Vite
  middleware, `npm run build` creates dist/client + dist/server, `npm run serve` runs production.
- Browser entry: bundlers load `src/browser.js`, which leaves out the Node-only SSG/ISR helpers.
  Importing `@ozsarman/clarityjs` in client code used to pull in `node:fs` and the SPA template
  failed to build in Vite.

### Accessibility

- After `navigate`, `navigateReplace` and back/forward, focus moves to the new page's heading
  (`[data-route-focus]`, `main h1`, `h1`, `main`; or a selector / function / `'none'`) and a
  polite live region announces it (`createRouter({ focus, announce })`). Lazily loaded pages are
  awaited first.

### Quality

- Playwright end-to-end suite (`npm run test:e2e`): the demos, plus apps scaffolded with
  create-clarity from the commit under test (SSR + hydration + navigation, SPA routing). Runs in CI.
- Bundle-size gate (`npm run size:check`, `size-budget.json`) in the CI test job.
- 400 unit/runtime tests (27 new) and 8 browser tests.

### Demos & site

- **Coral Light**: an underwater game on `@clarity-js/three` — a young sea turtle brings a
  bleached reef back to colour. Procedural instanced reef, caustics, god rays, bloom, schools of
  fish, a hunting shark, an EN/TR field guide, Web Audio soundscape, touch controls; an AI diver
  plays it through the AI contract.
- **Serpentine**: eight snakes in one living knot, on `@clarity-js/three`. A live particle
  simulation (each body follows its own head over and under the others; pick one up and it
  hangs like a rope), GPU-built bodies with per-scale procedural skin, eyes and tongues,
  thin-film iridescence, and a macro lens (depth of field, AO). Opens on the whole knot,
  grown ahead of time by the same simulation (`website/scripts/bake-serpentine.mjs`).
- **Orb Run**: a 3D game on `@clarity-js/three`; play it, or let the AI pilot play through the
  game's AI contract. `window.clarity` gives outside agents the same contract and the clock.
- Docs: new "3D & games" page; routing (focus and announcements) and SSR (hydration) updated.
- Runtime: 24.2 KB min / 8.5 KB gzip (was 23.8 / 8.4); compiled counter 1.8 KB gzip.

---

## [0.11.0] — 2026-10-04

### Reactivity

- **In-place mutation updates the view.** `user.name = x`, `todos[i].done = true`,
  `items.push(x)`, `items.splice(…)`, `m.set(k, v)`, `tags.add(t)`, `delete cfg.k` and
  `pos.x++` on a state now notify it — no more rebuilding an object or array to refresh
  the screen. The compiler finds the state at the root of the member chain and emits
  `_mutated(state, _mutRoot(state)…)`. The root is read untracked, so an effect that
  mutates a state does not subscribe to it and loop; inside a `computed` the read stays
  tracked and no notification is sent.
- Inside `<list>`, `item.done = true` updates the row **and** the list's source state
  (when `items={state}`), so computeds such as `remaining` follow. A row whose item is the
  same object refreshes after any in-place mutation of the source.
- New `signal.notify()` for mutations made through another reference.

### AI contract

- `ai:actionable` must name an action, a callback prop or an imported/local function.
  An undefined name (it used to compile and fail only when an agent called it) or a
  state is now a compile error with a clear message.

### Demos & site

- ShopCart: `addToCart`, `changeQty`, `removeFromCart`, `clearCart` are real actions
  (the old `ai:actionable` listed two that did not exist); lines are mutated in place.
- Reactivity docs: new "Changing objects and arrays in place" section.
- `website/DEPLOY.md` describes the real deployment (nginx on the OVH server).

### Cleanup

- Removed dead and duplicate files: `src/bundle-runtime.js`, `dist/`, the root
  `clarity-vite-plugin.js`, `tools/eslint-plugin/` (→ `packages/eslint-plugin-clarity`),
  `vscode-extension/` (→ `packages/vscode-clarity`), old commit scripts and announcement
  drafts, a stray `.docx`, and unused CSS helpers in `scoped-css.js`. `CHANGES.md` was
  merged into this file. `examples/*.js` regenerated with the current compiler.
- 373 tests (8 new mutation tests, 2 AI-contract tests; 4 tests of the removed
  `tools/eslint-plugin` copy dropped — the package version is still tested).

## [0.10.0] — 2026-10-04

A correctness release. The compiler and runtime were rebuilt around real JavaScript parsing,
owner scopes and keyed reconciliation; every fix ships with a runtime regression test that
executes compiled output in jsdom (367 tests, up from 286).

### Compiler
- Embedded JavaScript is parsed with **acorn** and rewritten with real scoping. All modern JS
  works (regex, `??`, `?.`, `typeof`, compound assignment, spread, async arrows); invalid code is
  a `ParseError` with line/column instead of silently compiling to `null`. Fixes an infinite loop
  (out-of-memory) on `Math.max(...xs)` and `foo(async () => 1)`.
- New: plain JS declarations in component bodies, auto-tracking `effect { }`, arrow and
  function-reference event handlers, `<list as="todo" index="i">`, unquoted attribute values,
  the full HTML entity table, void tags without `/>`, default and aliased imports.
- SVG and MathML are created in the right namespace (`createElementNS`), including SVG-only
  component roots; `foreignObject` switches back to HTML.
- Signal reads/writes are rewritten only for actual signals: locals are no longer turned into
  `.set()`, `sig.get()` no longer becomes `.get().get()`, and methods on state values work.
- Computeds passed as props render their value (was `[object Object]`); `state c = prop` stores
  the value, not the signal. JSX whitespace follows HTML-like rules.

### Runtime
- Glitch-free two-phase updates; owner scopes (`createRoot`, `onDispose`, `untrack`,
  `isReactive`). `<when>`, `<list>`, `<Route>`, `<catch>` and `<Provider>` dispose everything they
  own — no more growing subscriber counts.
- Keyed `<list>` reconciliation with LIS moves and per-row item/index signals; the default key is
  item identity; `items` expressions read signals.
- `onMount` runs after `<when>`/`<list>` content exists, including for components mounted later.
  `<catch>` renders; context survives inside `<when>`/`<list>`.
- `value`/`checked` are set as properties; URL attributes go through the `javascript:` guard.

### AI permissions
- Multiple `ai:*` declarations are merged; `ai:readable [user.name]` exposes only that field;
  readable∩forbidden is a compile error; computeds derived from forbidden state are tainted.
- Agent calls run through a scoped guard (async-safe), so the app's own render effects no longer
  throw during an agent action. `act('constructor')` and other prototype names are rejected.

### CSS, router, tooling
- One string- and comment-safe CSS scoper: `@keyframes` untouched, scoped rules also match the
  component root, scope ids hashed per file.
- `<Link>` renders clean hrefs, forwards attributes, sets `aria-current` correctly and survives
  malformed URLs.
- Vite plugin detects production builds correctly and extracts CSS; `clarity build` writes the
  runtime next to its output.
- LICENSE added; a single version source; authorship fixed; `@clarity-js/ssr` peer range `>=0.9.0`;
  llms.txt rewritten for this release.

### Size and speed
- Full runtime: 23.4 KB min / 8.2 KB gzip (was 13.0 / 4.8). A compiled counter app ships
  1.7 KB gzip. Website, README and BENCHMARKS updated; the "13 KB runtime" claim is retired.
- Same-machine benchmark (N=5,000): create +7%, updateAll +22%, update10 and clear unchanged.

### Breaking changes
- Expression AST nodes are ESTree; `acorn` and `astring` are now regular dependencies.
- Stricter parsing: stray tokens, invalid JS, mismatched tags and `}` in JSX text are errors.
- `effect on(a)` no longer subscribes to what its body reads; effects run after render.
- `null`/`undefined` render as empty; null/false attributes are removed.
- `<Link>` renders `/path` instead of `#/path`; scope classes become `_c-Name-<hash>`, and `*` in
  `style {}` is scoped.

---

## [0.9.1] — 2026-06-10

### Fixed
- **Hyphenated attribute names are no longer split.** `stroke-width`, `stroke-dasharray`,
  `text-anchor`, `data-*`, `aria-*` etc. were tokenized as `name`, `-`, `part` inside a tag and
  emitted as two attributes (`setAttribute('stroke', true)` + `setAttribute('width', …)`), which
  broke SVG rendering (gauges/sparklines/donuts showed no strokes). The JSX attribute parser now
  rejoins `name-part-part` into a single attribute name. `on:`/`bind:` directives and normal
  attributes are unaffected.

---

## [0.9.0] — 2026-06-10

### Added — compile-time security (a category compiled + permission-aware frameworks can own)

Native `clarity build` flags (and `compile(src, { secure, … })`):

- **`--secure`** — compile-time security gate:
  - **Leak lint** — build fails if an `ai:forbidden` field is referenced in `render()` (or also
    declared `ai:readable`), so secrets can't reach the DOM by mistake.
  - **XSS lint** — build fails on dangerous sinks (`innerHTML`/`outerHTML` assignment,
    `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, `javascript:` URLs).
  - **`ai:forbidden` elimination** — forbidden `state` initializers are redacted to
    `"[[REDACTED]]"` before codegen, so secret values never exist in the shipped bundle.
- **`--minify`** — string-safe AST identifier-shortening (~20–24% smaller).
  Requires `acorn`/`astring` (optionalDependencies; skipped with a warning if absent).
- **`--obfuscate`** — masks locally-declared names (signals, computeds, handlers, internals) to
  opaque names while preserving imports, exported component names, object/property keys, member
  names and string literals (the AI contract stays intact).

New passes live in `src/secure.js` (pure-AST, no deps) and `src/secure-mangle.js` (acorn/astring).
Default `clarity build` output is unchanged — all security passes are opt-in.

### Added — packages

- **`@clarity-js/secure`** — full security suite (the above + integrity-signing) as a build tool.
- **`@clarity-js/ui`** — visual component kit starter (Table, Combobox, Form); pairs with `@clarity-js/forms`.
- **`clarity-ai`** — tamper-evident **signed audit** (`buildChain` / `verifyChain` / `attachSignedAudit`):
  a hash chain over `getAIAuditLog()` entries that detects any edit/removal (e.g. an agent hiding a
  forbidden-access attempt).

### Note
`--minify` / `--obfuscate` do **not** run on a plain `clarity build` — opt in per build.

---

## [0.8.1] — 2026-06-09

### Fixed — compiler & runtime robustness (the real "AI-native score" blockers)
Bugs surfaced by building real apps + an LLM cold-authoring test (see `clarity-showcase/`,
`AI_NATIVE_SCORECARD.md`). These were the friction for both humans and AI writing Clarity:

- **Reserved words now allowed as member names and object keys.** `obj.data`, `res.state`,
  `{ data: …, action: … }` and `{ "data-x": … }` previously failed with `Expected IDENT`.
  Keywords are special only at statement position now — unblocking Chart.js (`data:` is
  mandatory) and everyday JS/library interop.
- **Object spread in an arrow body compiles correctly.** `arr.map(e => ({ ...e, k: v }))`
  now emits a parenthesised object `(e) => ({ ... })` instead of an invalid block.
- **Boolean attributes toggle presence.** `disabled={ !ok }` now removes the attribute when
  falsy (sets the property/presence when truthy) instead of `setAttribute('disabled', false)`
  which left elements permanently disabled.
- **Props are unwrapped as signals inside a child's `computed`.** A child `computed pts =
  series.map(…)` previously saw the raw signal (`series.map is not a function`); props are now
  duck-typed with `.get()` the same as local state.
- **AI contracts without `onMount` are registered for `aiDiscover()`.** A component declaring
  `ai:readable/actionable/forbidden` but no `onMount` was invisible to agents; now any node
  with an AI contract is registered on mount.

### Added
- **i18n discoverable aliases:** `formatDate` / `formatNumber` / `formatCurrency` /
  `formatRelative` (aliases for the terse `d` / `n` / `currency` / `relative`).

### Tests
- 278 → **286 tests**, all green. Runtime 13.3 KB. All 11 showcase sources still compile.

---

## [0.8.0] — 2026-06-08

### Added — AI Agent SDK theme (the differentiator, made programmatic)
- **AI audit streaming** (`@ozsarman/clarityjs/ai-stream`): `createAuditStream`
  (bridge the AI audit feed to any sink, with replay + filter),
  `attachAuditStreamToServer` (broadcast over a `ws`-style server),
  `connectAuditStream` (browser client with auto-reconnect), `serializeAuditEntry`.
- **clarity-ai TS SDK v0.5.0**: full `index.d.ts` type declarations; new
  `ai.stream()` / `ai.connect()` methods. (Batch AI actions already shipped.)
- **AI Contracts devtools tab**: the in-page devtools (`src/devtools.js`) now has
  an **AI** tab — a live view of every component's `ai:readable` / `ai:actionable` /
  `ai:forbidden` contract plus a real-time audit feed.

### Added — Build & ecosystem
- **`webpack-loader-clarity`** and **`rollup-plugin-clarity`** packages — use
  `.clarity` files in legacy / CRA / bare-Rollup builds. Both wrap the compiler and
  inject scoped CSS at runtime.
- **Compiler optimizer** (`src/optimizer.js`, opt-in via `compile(src, { optimize: true })`):
  constant folding, logical short-circuit, ternary collapse, and dead-DOM elimination
  (`{ false }` children, `<when test={false}>` with no else). Returns `optimizeStats`.
- **`memo()` HOC** (runtime): reuse a component's DOM node when props are
  shallow-equal — for large lists where most rows don't change.

### Performance / docs
- `benchmarks/` harness + `BENCHMARKS.md` (Clarity vs Solid vs React 19, reproducible).
- 261 → **278 tests**, all green. Runtime **13.3 KB** minified (< 15 KB budget).

---

## [0.7.0] — 2026-06-08

### Added — Security hardening (`@ozsarman/clarityjs/security`)
- New **`security`** module: dependency-free XSS / CSP / CSRF toolkit, the natural
  companion to the AI permission model (`ai:forbidden` governs what an agent may
  *touch*; this governs what untrusted data may *become*).
- **XSS:** `sanitizeURL` (blocks `javascript:`/`vbscript:`/`data:` URLs, including
  control-char bypasses like `java\tscript:`, while allowing `data:image/*`),
  `sanitizeHTML` (strips `<script>`, inline `on*=` handlers, and `javascript:`
  attribute URLs), and `safeJSONForScript` (escapes `</script>` and U+2028/2029
  for safe inline-`<script>` state embedding).
- **CSP:** `createNonce`, `buildCSP`, `createCSP` — nonce-bound Content-Security-Policy
  builders.
- **CSRF:** `createCSRFToken`, `validateCSRFToken` (timing-safe), `csrfField`,
  `withCSRFProtection` middleware — stateless double-submit pattern.
- **Security audit log:** `getSecurityAuditLog` / `onSecurityEvent` /
  `clearSecurityAuditLog`, mirroring the AI audit log.

### Fixed — Security
- **Runtime now neutralises dangerous URL attributes.** `javascript:`/`vbscript:`
  URLs reaching `href`/`src`/`action`/… are blanked at `setAttribute` time (an
  ~8-line inline guard — the runtime size budget is unchanged at 13.0 KB).
- **SSR state injection is no longer a `</script>` breakout vector.** All three
  `window.__CLARITY_DATA__` injection sites use `safeJSONForScript`.
- **SSR attribute serialization** sanitizes URL-bearing attributes.

### Added — Scoped slots & `let:` destructuring
- Scoped slots now work end-to-end. `let:` was previously split by the lexer into
  separate boolean attributes and never reached codegen — the parser now has a
  dedicated `let:` directive and a `:prop={expr}` shorthand.
- **`let:` destructuring:** `let:{ id, name }` (object, incl. renaming
  `{ name: title }` and defaults), `let:[a, b]` (array), and multiple positional
  bindings `let:item let:index` → `(item, index) => …`.
- Slot definitions pass multiple `:prop={expr}` values to the slot function
  positionally, lining up one-to-one with the consumer's `let:` bindings.

### Added — Template type checking (Volar)
- **`checkTemplateScope`** flags undeclared identifiers inside `render` blocks
  (props / state / computed / imports / `let:` bindings / globals are in scope;
  `let:` bindings are correctly scoped to their `<template>` subtree). Wired into
  `createClarityTypeChecker().checkSource()` (diagnostic code `9012`).
- **`typegen`** now emits a per-component `…Slots` interface: scoped slots are
  typed as render functions, plain slots as `Node | Node[]`.

### Tests
- 234 → **261 tests**, all green (27 new: security, scoped slots + destructuring,
  template type checking).

---

## [0.6.3] — 2026-06-08

### Added
- **Published to npm** as the scoped package **`@ozsarman/clarityjs`**, plus the
  **`create-clarity`** scaffolder (`npm create clarity@latest`).
- Package entry (`@ozsarman/clarityjs`) now exports the core runtime primitives:
  `mount`, `signal`, `computed`, `effect`, `batch`, `h`.

### Fixed
- Optional, Node-only dynamic imports (`sharp`, `node-fetch`, `jsdom`, `esbuild`,
  and the ISR file-router) are now **bundler-safe** — Vite/esbuild no longer fail to
  pre-bundle the package when a browser/SPA app imports it.
- `bin` path normalized so the `clarity` CLI survives `npm publish`.

### Changed
- npm package identity is **`@ozsarman/clarityjs`** (the unscoped `clarity-js` is
  Microsoft Clarity's analytics library, and npm rejects look-alikes). The brand
  **Clarity.js**, the domain **clarity-js.com** and the GitLab repo are unchanged —
  only the npm identity is scoped. All imports use `@ozsarman/clarityjs/...`.

---

## [Unreleased — Phase 2: Beta Ready]

### Added — Phase 2

#### Async State (`@ozsarman/clarityjs/async-state`)
- **`createQuery(key, fetchFn, options?)`** — Reactive, cached, auto-fetching data source.
  Stale-while-revalidate semantics, configurable retry with exponential back-off,
  window-focus refetch, polling interval, reactive key support.
  Returns `{ data, error, loading, stale }` signals + `refetch()`, `mutate()`, `invalidate()`, `cancel()`, `dispose()`.
- **`createMutation(mutateFn, options?)`** — POST / PUT / DELETE wrapper.
  `loading`, `error`, `data` signals, `onSuccess` / `onError` / `onSettled` callbacks,
  `invalidates` option for automatic query cache invalidation.
- **`prefetchQuery(key, data)`** / **`getCacheEntry(key)`** / **`invalidateQuery(key)`** /
  **`clearQueryCache()`** — Global cache utilities for SSR → client state transfer and testing.
- TypeScript declarations for all async-state APIs (`QueryState<T>`, `MutationState<T,V>`, etc.).
- `./async-state` export path added to `package.json`.

#### SSR Package (`@clarity-js/ssr`)
- **`renderPage(options)`** / **`createRenderer(defaults)`** — Framework-agnostic HTML renderer.
- **`createExpressMiddleware(options)`** / **`createFileRouter(options)`** — Express integration.
- **`createFastifyPlugin(fastify, options)`** — Fastify plugin (supports `routes: '*'` wildcard).
- **`FileRouter`** — File-system router: `[slug].js` → `:slug`, `match(urlPath)`.
- **`generateStaticSite(options)`** / **`generateSitemap(options)`** — Static site generation + sitemap.
- Full TypeScript declarations (`packages/clarity-ssr/types.d.ts`).

#### Developer Tools (`@ozsarman/clarityjs/devtools`)
- **`initDevtools(options?)`** — In-page overlay panel, Shadow DOM isolated.
  Three tabs: Components (name, signal count, render count), Signals (label + live value),
  Perf (total renders, mini bar chart of most-rendered components).
  Keyboard shortcut: `Ctrl+Shift+D` / `⌘⇧D`. Anchored to any corner.
  No-op in SSR / Node.js environments. Returns `{ dispose }` handle.
- Instrumentation API: `_devRegisterComponent`, `_devUnregisterComponent`,
  `_devRegisterSignal`, `_devRecordRender` for runtime patching.
- `./devtools` export path added to `package.json`.

#### ESLint Plugin — New Rules (`tools/eslint-plugin`)
- **`clarity/missing-cleanup`** — Warns when `effect()` sets up a DOM listener /
  timer without returning a cleanup function or calling `onCleanup()`.
- **`clarity/stale-signal`** — Warns when `signal.get()` is called outside of
  `effect()` or `computed()` (non-reactive scope produces a stale snapshot).
- Both rules ship in the `recommended` config.

### Added — Phase 1 (Alpha Fix)

- **`hydrateRoot(container, ComponentFn, props?)`** — Client-side hydration of
  server-rendered HTML. Reads `window.__CLARITY_DATA__` for server-seeded state,
  adopts existing DOM nodes where possible, and attaches reactive effects without
  a visible content shift. Exported from `@ozsarman/clarityjs/hydrate`.
- **`isHydrated(container)`** — Check whether a container has been hydrated.
- **`getSSRData()`** — Read `window.__CLARITY_DATA__` safely (returns `{}` when absent).
- **`ErrorBoundary({ children, fallback?, onError? })`** — Catches errors thrown
  during child component rendering and displays a fallback UI instead of crashing
  the page. Includes a default dev-friendly error box with stack traces. Exported
  from both `@ozsarman/clarityjs` and `@ozsarman/clarityjs/runtime`.
- **`./hydrate` and `./ssr` export paths** added to `package.json` exports map.
- **Improved TypeScript types** — `ClarityComponent<P>` generic type, full types for
  `hydrateRoot`, `HydrateRootResult`, `ErrorBoundary`, `ErrorBoundaryOptions`,
  and `ErrorBoundaryElement`.

### Changed
- `mount()` type signature now uses the `ClarityComponent<P>` generic.
- `src/index.js` re-exports `ErrorBoundary`, `hydrateRoot`, `isHydrated`, `getSSRData`,
  `createQuery`, `createMutation`, cache utilities, and `initDevtools`.

---

## [0.2.0] — 2026-01

### Added
- Full compiler pipeline: Lexer → Parser → AST → CodeGenerator → vanilla JS
- TypeGenerator for `.d.ts` output + V3 source maps
- Signal, computed, effect, batch, reactive() reactive primitives
- JSX directives: `<when>`, `<list>`, `<else>`, Fragment, Portal, Slot, Spread
- Dynamic component, Lazy / Suspense
- Built-in Router: Route, Link, Switch, Outlet, nested routes, route guards
- SSR: `renderToString`, `renderToStringAsync`, `renderToDocument`
- AI Agent SDK: `action {}`, `ai:readable`, `ai:actionable`, `_protectedSignal`
- ClarityAI class, audit log, `withAI()`, `onAIAction()`
- Vite plugin, CLI (`clarity build` / `clarity dev` / `clarity preview`)
- HMR dev server (WebSocket-based)
- ESLint plugin (4 rules)
- VSCode extension (syntax highlighting + LSP)
- Test framework: `clarity-test.js` (jsdom-based), 156 tests, 0 failures

---

## [0.1.0] — 2025-12

### Added
- Initial proof-of-concept: signal reactivity core
- Basic lexer + parser for `.clarity` DSL
- Minimal DOM rendering via `h()` and `mount()`

---

## Earlier history (0.0.1 – 0.6.0)

These entries were kept in a separate `CHANGES.md` until 0.11; they are merged here unchanged.

### [Unreleased] — Live AI-permissions demo + site polish

### Added

- **Live "AI permissions" page** (`website/pages/ai.clarity`, route `/ai`, prominent in
  the nav) — a real, compiled `CheckoutForm` component beside an "AI agent" panel that
  calls the component's generated `__clarity_ai__` contract. Buttons run `snapshot()`,
  `read('email')`, `act('applyDiscount')`, and attempt `read('paymentToken')` /
  `act('leakToken')` — the forbidden ones are **blocked for real** (`ClarityAIForbiddenError`),
  with a live audit log streaming via `onAIAction`. Nothing is mocked. Landing hero now
  leads with the permission model and links to the live demo.

### Changed

- Nav brand simplified to the `Clarity.js` wordmark (dropped the stray "C" logo glyph).

---

### [Unreleased] — Real `ai:forbidden` enforcement

### Added / Changed

- **`ai:forbidden` is now enforced at runtime, not just declared** — the framework's
  core differentiator now has teeth.
  - `_protectedSignal` (which wraps every `ai:forbidden` state signal) blocks **both
    reads and writes** while inside an AI `act()` call, throwing the new typed
    `ClarityAIForbiddenError` and recording a `forbidden_read` / `forbidden_write`
    audit entry. Normal user/app/effect code is unaffected (guard only fires in
    AI-action context). `src/runtime.js`.
  - New `_aiThrowForbidden(component, field, kind)` helper and exported
    `ClarityAIForbiddenError` class (`@ozsarman/clarityjs`).
  - The generated AI contract gains **`read(field)`** — the single sanctioned read
    entrypoint: returns declared-readable values, throws `ClarityAIForbiddenError`
    (audited) for forbidden/undeclared fields. `src/codegen.js`.
  - **Leak fix:** statement reads (`return x`, `const y = x`, `if (x)`) are now
    signal-aware (`x.get()`), so an action can no longer return or alias a forbidden
    signal object to escape the guard (`_genReadValue`). End-to-end verified: a
    compiled component blocks `read(secret)`, `act(){ return secret }` and
    `act(){ const s = secret; return s }`, while legitimate reads/actions work.
- **`ai:` directive `=` is now optional** — both `ai:readable [x]` and
  `ai:readable = [x]` parse (`src/parser.js`).
- Tests: +6 enforcement tests (234 total green).

---

### [Unreleased] — Mount cascade fix

### Fixed

- **Nested `onMount`/`onCleanup` now fire inside router-rendered pages** (`src/runtime.js`, `src/pages-router.js`). Previously `mount()` only called the root node's `__clarity_mount__`, and `createPagesRouter` never ran mount hooks at all — so a component nested inside a page (e.g. a game mounted via `onMount`) never initialised. Added `_runMountHooks`/`_runCleanupHooks` that walk the subtree; `mount()` uses them, and the pages router runs mounts on the page it inserts and cleanups on the page it replaces (so e.g. game loops stop on navigation). Regression-tested.

---

### [Unreleased] — Game loop + showcase games

### Added

- **`createGameLoop()` / `useRaf()`** (`src/game-loop.js` + `@ozsarman/clarityjs/game-loop`) — a small requestAnimationFrame loop with fixed or variable timestep. `createGameLoop({ update(dt), render, fps })` returns `{ start, stop, toggle, isRunning }`; `useRaf(fn)` runs per-frame and auto-stops on component unmount via `onCleanup`. Honest scope: Clarity is a DOM/UI framework, this drives DOM games/animations — not a WebGL engine. Exported from index + `package.json`; unit-tested (fixed-timestep dt, lifecycle stop).
- **Showcase games** (`website/`) — three games built with Clarity.js on a new `/showcase` page, linked from the nav:
  - **Match-3** — every cell is a `signal` with its own `effect`; a swap/clear updates only the changed cells (fine-grained reactivity demo, no diffing). Logic in `website/src/games/match3.js`.
  - **Flappy Bird** and **Endless Runner** — `createGameLoop`-driven, gravity/collision, reactive-free 60fps imperative updates with restart. `website/src/games/{flappy,runner}.js`.
  - Thin `.clarity` shells (`website/components/games/*`) mount each game via `ref` + `onMount`/`onCleanup`.

---

### [Unreleased] — Official website (dogfooding)

### Added

- **`website/` — the official Clarity.js site, built with Clarity.js** — file-based routing (`scanPages`), 12 routes (landing, examples with a live counter, full docs: getting-started, reactivity, components, routing, SSR & data, server actions, styling, testing, API reference, 404). Shared `.clarity` components (Nav/Footer/CodeBlock/DocsSidebar), design system, code samples as plain strings rendered via `CodeBlock`. Vite build verified (per-route code-split chunks). GitLab Pages CI (`.gitlab-ci.yml`) + clarity-js.com custom-domain deploy guide (`website/DEPLOY.md`).
- **`Link` now forwards `class` / `className`** (`src/router.js`) — so router links can be styled; the active class is still toggled separately.

### Fixed

- Parser: `_isJSXAttrName()` lets keyword tokens (`action`, `data`, …) be JSX attribute names (shipped with the form-action DSL).

---

### [Unreleased] — v0.6.0 Sprint 2 (fullstack)

### Added

- **`<form action={serverAction}>` DSL** (`src/codegen.js`, `src/parser.js`) — Server Actions form entegrasyonu. `action` değeri bir ifade olduğunda (`{...}`), derleyici submit'i yakalayan bir handler üretir: `e.preventDefault()`, `FormData`'yı düz nesneye çevirir ve action'ı çağırır. `useServerAction()` client'ını (`{ execute }`) veya düz fonksiyonu kabul eder. String literal action (`action="/url"`) native form post olarak bırakılır (progressive enhancement). Parser düzeltmesi: `action` (ve diğer dil anahtar kelimeleri) artık JSX attribute adı olarak kabul ediliyor (`_isJSXAttrName`).

- **`useServerData()` — bileşen düzeyi SSR data fetching** (`src/server-data.js` + `@ozsarman/clarityjs/server-data`) — herhangi bir bileşenin sunucuda veri çekip HTML'e gömmesini ve client'ta yeniden çekmeden hydrate etmesini sağlar (SvelteKit `load` / Nuxt `useAsyncData` eşdeğeri).
  - `useServerData(key, fetcher, { initialData })` → `{ data, loading, error, refetch }` (signal accessor'lar). Client navigasyonunda (SSR yoksa) tarayıcıda fetch eder (SWR gibi); hydration'da `window.__CLARITY_DATA__.__serverData[key]`'i benimser, yeniden fetch etmez.
  - `renderWithServerData(componentFn, props, ctx)` — iki geçişli orkestratör: 1. geçiş istenen key+fetcher'ları toplar, hepsini await eder, 2. geçiş çözülmüş veriyle render eder. Server data kullanılmazsa 2. geçiş atlanır. `ctx` her fetcher'a iletilir; sonuç `state.__serverData`'ya gömülür.
  - `renderToDocumentWithData(componentFn, options)` — server data'yı `window.__CLARITY_DATA__`'ya gömerek tam HTML dokümanı üretir.

- **File-based pages routing — Vite tam entegrasyonu** — `pages/` dizinindeki her `.clarity` dosyası otomatik bir route olur.
  - **`scanPages: true` Vite seçeneği** (`src/vite-plugin.js`) — `pages/`'i tarar ve `virtual:clarity-pages` sanal modülünü üretir: lazy (`() => import()`) ve code-split bir route tablosu + kullanıma hazır `Routes` bileşeni. Kök seviyesindeki `loading`/`error`/`not-found` konvansiyonları otomatik bağlanır. Dev'de `pages/` altında dosya eklenince/silinince route tablosu otomatik yenilenir (watcher → full-reload).
  - **`[slug]` → `:slug` dönüşümü** — `src/pages-router.js`'deki `filePathToRoutePattern()`: `index`→`/`, `[slug]`→`:slug`, `[...all]`→`*` (catch-all).
  - **`createPagesRouter()`** (`src/pages-router.js` + `@ozsarman/clarityjs/pages-router`) — path'e reaktif, lazy chunk yükleyen, modül-cache'li router bileşeni; `loading`/`notFound`/`error` fallback'leri. Saf yardımcılar: `routeScore`, `sortRoutes` (statik > dinamik > catch-all özgüllük sıralaması), `selectRoute`, `buildRouteTable`.
  - **`create-clarity` Router add-on'u artık file-based** — `pages/index.clarity`, `about.clarity`, `[slug].clarity`, `not-found.clarity` üretir; `vite.config` `scanPages: true`; `main` `virtual:clarity-pages`'ten `Routes` mount eder; TS için sanal modül tip bildirimi.

### Changed

- `src/index.js`: `filePathToRoutePattern`, `routeScore`, `sortRoutes`, `selectRoute`, `buildRouteTable`, `createPagesRouter` export edildi.
- `package.json`: `./pages-router` export'u eklendi.

---

### [Unreleased] — v0.6.0 Sprint 1 (critical DX gaps)

### Added

- **`create-clarity` scaffolding CLI** (`packages/create-clarity/`) — `npm create clarity@latest [name]`. Zero-dependency interactive scaffolder (Node built-ins only, so it starts instantly via `npm create` / `npx`). Prompts for a template (Basic SPA or SSR) and any combination of add-ons (TypeScript, Router, i18n, Testing), then writes a ready-to-run Vite project wired to the Clarity compiler with a working counter component demonstrating `state`, `beforeMount` and `onMount`. Flags for non-interactive/CI use: `--ssr`/`--spa`, `--ts`, `--router`, `--i18n`, `--testing`, `-y`, and `--local <path>` (use a local clarity-js checkout via a `file:` dependency). Modules: `bin/create-clarity.js`, `lib/prompts.js` (readline-based text/select/multiselect/confirm), `lib/templates.js`, `lib/scaffold.js`.
- **`beforeMount` lifecycle hook** — runs after a component renders but before its root node is inserted into the DOM (Vue `onBeforeMount` semantics). Available both as a `.clarity` block (`beforeMount { ... }`) and as a runtime function (`import { beforeMount } from '@ozsarman/clarityjs'`). Pipeline: lexer `BEFORE_MOUNT` token + `beforeMount` keyword; parser `BeforeMountBlock` node; codegen emits the block body inline immediately before the component returns its node; runtime `beforeMount()` registers callbacks that `_withComponent` runs synchronously after render, before mount. `typegen` emits a `@lifecycle beforeMount` JSDoc tag.
- **`useFetch()` — Nuxt-style alias over `createQuery`** (`src/async-state.js`) — familiar entry point for Nuxt users. `useFetch(url[, options])` auto-fetches a URL (JSON or text by content-type) with no fetcher needed; `useFetch(() => url)` supports a reactive URL; `useFetch(key, fetchFn, options)` is a full pass-through to `createQuery`. Returns the same `QueryState` (data/loading/error signals, `refetch`, `invalidate`).
- **`eslint-plugin-clarity` expanded to 9 rules** (`packages/eslint-plugin-clarity/`, v0.4.0) — added `no-async-effect` (no async callback to `effect()`/`computed()`), `no-mutating-signal-get` (no in-place mutation of `signal.get()`), `no-conditional-lifecycle` (lifecycle hooks must be unconditional top-level calls), `require-effect-cleanup` and `no-stale-signal-read` (consolidated from `tools/eslint-plugin`, ported to CommonJS). New `recommended`/`flat/recommended` and `all`/`flat/all` configs; publish-ready `package.json` (`files`, `engines`, keywords). All new rules validated with ESLint 9 `RuleTester`.

### Changed

- `src/index.js`: exported `useFetch` and `beforeMount`.
- **`createMutation().mutate()`** now returns the underlying promise (resolves with the mutation result, rejects on failure — the error is still captured in the `error` signal). Previously it was fire-and-forget and returned `undefined`, which made the result un-awaitable; `mutateAsync` behaviour is unchanged.

---

### [0.5.2] — 2026-04-30

### Added

- **Edge Runtime** (`src/edge.js` + `@ozsarman/clarityjs/edge`) — Zero-Node.js dependency runtime for Cloudflare Workers, Deno Deploy, Vercel Edge Functions, and Bun. `detectEdgeRuntime()` returns `'cloudflare' | 'deno' | 'bun' | 'vercel-edge' | 'node' | 'unknown'`. `isEdgeRuntime` boolean constant. Request normalization: `normalizeRequest(req)` adapts any incoming Request to a standard shape. Response helpers: `htmlResponse(body, init?)`, `jsonResponse(data, init?)`, `redirectResponse(url, status?)`, `streamResponse(readable, init?)`. `renderEdge(ComponentFn, req, opts)` full SSR render for edge. `createEdgeHandler({ render, actions, middleware?, cors? })` factory that produces a `{ fetch(req, env, ctx) }` handler compatible with all edge platforms. `adaptFetchHandler(fn)` Vercel-edge adapter. `createEdgeCache({ ttl, staleWhileRevalidate })` in-memory cache with SWR semantics. `getGeo(req)` geo-IP headers reader. `getEnv(name, env?)` cross-runtime env accessor. `randomId(n)` cryptographically random string. `hmacSign(data, secret)` HMAC-SHA-256 signing.
- **TypeScript Language Service Plugin + Volar Integration** (`src/ts-plugin.js` + `@ozsarman/clarityjs/ts-plugin`) — `init(modules)` TypeScript language service plugin factory. `createClarityTypeChecker({ rootDir, strict })` fast in-process type-checker: prop type validation against `.d.ts` interfaces, signal type narrowing, `ai:` annotation validation. Emits TS-compatible diagnostics. `createClarityVolarPlugin()` Volar/Vue-Language-Tools compatible plugin factory for `.clarity` files in VS Code: registers virtual TS module per `.clarity` file, enables go-to-definition, rename symbol, find references, and inline prop type errors in the editor without leaving `.clarity` source. `TSCONFIG_PRESET` — recommended `compilerOptions` for Clarity projects. `AMBIENT_DECLARATIONS` — global `.d.ts` string registering `*.clarity` module shapes.
- **`createMutation()` optimistic updates** (`src/async-state.js`) — `createMutation(mutateFn, { optimistic, onMutate, onSuccess, onError, onSettled, invalidates })`. `optimistic(variables, currentData) => newData` applies an optimistic patch immediately; on mutation failure, the previous data is automatically restored. `onMutate` may return a rollback context object passed to `onError`. Both `options.optimistic` and `onMutate`-based manual rollback patterns are supported simultaneously. Signal `data` reflects optimistic state during flight; `loading` and `error` signals remain accurate throughout.
- **Scoped slots with value passing** (`src/codegen.js`) — `<slot name="item" :value={item} />` now passes a value through to the parent's slot projection. Slot consumers receive the value as a prop: `<template slot="item" let:value={todo}>{todo.title}</template>`. Both named and default slots support `:value` passing. Compiler emits `_slotProps` object per named slot and destructures it on the consumer side.
- **`createRef()` imperative ref API** (`src/runtime.js`) — `createRef(initialValue?)` returns a `{ current }` signal-backed object. Assignment to `ref.current` is reactive; effects depending on it re-run. `useRef(el)` callback variant for use with `ref={}` JSX prop. `onUpdate(fn)` lifecycle hook: `fn` runs after every reactive update (not on the initial mount), useful for DOM measurements that need to run post-patch.
- **File-based routing conventions** (`src/file-conventions.js` + `@ozsarman/clarityjs/file-conventions`) — Next.js App Router / SvelteKit style special file conventions for `pages/` directories. `LOADING_FILE`, `ERROR_FILE`, `NOT_FOUND_FILE`, `LAYOUT_FILE` constants. `registerConventions(segmentPrefix, { loading, error, notFound })` — manual registry. `resolveConventions(path)` — nearest ancestor lookup. `wrapWithConventions(PageFn, conventions)` — wraps a page in `Suspense` (loading) + `ErrorBoundary` (error). `scanConventions(pagesDir)` — recursive scan + auto-register. `resolveNotFound()` — returns registered `not-found.js` handler or `DefaultNotFound`. `DefaultNotFound` and `DefaultLoading` built-in fallback components. `createFileRouter({ pagesDir, notFound?, loading?, error? })` — single-call factory: scans pages, registers conventions, returns `{ Root }` mount point. `clarityConventionsPlugin()` — Vite plugin that watches convention files and triggers HMR on change.
- **DevTools performance profiler** (`src/devtools.js`) — Enhanced in-page overlay with a fourth **Perf** tab. Per-component render timing: `_devRenderStart(id)` / `_devRenderEnd(id, durationMs)` record every render cycle; average ms and render count are shown per component with color coding (green < 4ms, amber < 16ms, red ≥ 16ms). Signal update frequency: `_devRecordSignalUpdate(label)` increments per-signal update counters; shown in the Signals tab as a bar chart. Rolling performance timeline: `_perfTimeline` (max 200 entries) visualized as an SVG sparkline. `_devClearPerfData()` resets all counters. New exports: `_devRecordSignalUpdate`, `_devRenderStart`, `_devRenderEnd`, `_devClearPerfData`.
- **Error Overlay** (`src/error-overlay.js` + `@ozsarman/clarityjs/error-overlay`) — Dev-mode Shadow DOM error UI, isolated from page styles. `initErrorOverlay({ catchRuntime?, catchHMR? })` attaches global handlers: `window.onerror`, `unhandledrejection`, Vite `vite:error` HMR event, and Clarity compiler `clarity:error` custom event. Multiple errors accumulate and are navigable with arrow keys or `←` / `→` buttons. Each error card shows: badge (compiler / runtime / network), message, file + line:col location, code frame with `^` pointer highlighting, collapsible stack trace. Keyboard shortcut: `Escape` dismisses. `_overlayShowError(err)` and `_overlayDismiss()` programmatic API. Catppuccin Mocha color theme; zero external dependencies.
- **`clarity analyze` CLI + Bundle Analyzer** (`src/analyze.js`) — `clarity analyze [distDir] [--out path] [--open] [--json] [--verbose]`. `analyzeBundle({ distDir, outDir, outFile, open, json, verbose })` scans `dist/` for `.js` / `.mjs` / `.css` chunks, builds a hierarchical tree, and emits an interactive HTML report with a squarified treemap SVG. Chunk types color-coded: route (purple), vendor (blue), framework (green), entry (orange), chunk (gray). Tooltip on hover shows filename, size, and percent of total. Right-panel chunk list sortable by size. `--json` flag emits machine-readable `clarity-bundle-report.json`. CLI prints top-5 largest chunks with ASCII bar visualization.
- **Snapshot testing + component mocking** (`src/clarity-test.js`) — `toMatchSnapshot(element, name, opts?)` writes / compares `.clarity-snapshots/<name>.snap` files. Snapshot format: `// Snapshot: name\nhtml\n---\n` blocks, one file per test file. `CLARITY_UPDATE_SNAPSHOTS=1` env var updates all snapshots. `SnapshotMismatchError` with unified diff on failure. `pruneSnapshots(testFile)` removes obsolete snapshots. `mockComponent(ComponentFn, mockImpl)` replaces a component during a test and returns `{ mock, calls, restore }`. `mockSignal(initialValue)` returns a signal-compatible mock with `get`, `set`, `update`, `peek`, `subscribe` and a `history` array of all values set.
- **i18n RTL language support** (`src/i18n.js` + `@ozsarman/clarityjs/i18n`) — `RTL_LOCALES` Set of 18 RTL-written language codes (Arabic, Hebrew, Farsi, Urdu, Sindhi, Pashto, and more). `isRTLLocale(code)` predicate. `createI18n({ locale, messages, fallback?, loader? })` factory. `I18nInstance` exposes: `locale` signal, `isRTL` computed, `dir` computed (`'rtl' | 'ltr'`), `t(key, vars?, count?)` with dot-path lookup + `{variable}` interpolation + `Intl.PluralRules` pluralization, `n(value, opts?)` / `currency(value, currency)` via `Intl.NumberFormat`, `d(value, opts?)` via `Intl.DateTimeFormat`, `relative(value, unit, opts?)` via `Intl.RelativeTimeFormat`, `setLocale(code)` async locale switch, `loadLocale(code, loader)` lazy message registration. Reactive `<html dir>` and `<html lang>` updates via `effect()` (no-op in SSR). `applyDir(el, rtl)` helper applies `dir` attribute to any element. `BiDiWrapper({ rtl, children })` inline RTL wrapper component. `useI18n()`, `t()`, `getLocale()`, `getIsRTL()` module-level helpers.
- **`bind:value` two-way binding enhancements** (`src/codegen.js`) — `bind:value={signal}` now handles six element contexts: (1) `<input type="text">` / `<textarea>` — `value` property + `input` event; (2) `<input type="number">` / `<input type="range">` — `valueAsNumber` with `NaN` guard; (3) `<input type="checkbox">` — `checked` property + `change` event; (4) `<input type="checkbox" bind:group={arraySignal}>` — array-based checkbox group: effect drives `checked = array.includes(el.value)`, change handler splices in/out; (5) `<input type="radio" bind:group={signal}>` — single-value radio group; (6) `<select>` — `value` + `change`, with `<select multiple>` collecting to array. Type detection uses sibling `type="..."` attribute in the JSX attrs array.
- **CSS Modules `:local()` / `:global()` opt-in/opt-out** (`src/scoped-css.js`) — `cssModules(css, scopeId, { globalDefault? })` extended: `:local(.className)` renames the class and emits it to `classMap`; `:global(.className)` bypasses renaming; mixed selectors like `.header :global(.icon)` are token-scanned by `_processLocalGlobalFragments()`. `globalDefault: true` mode inverts the default (all local unless wrapped in `:global()`). `extractStyles()` now returns `{ module }` for `<style module>` blocks. `classMap` export is injected as `export const styles = {...}` in the Vite-transformed module.
- **Generic component syntax** (`src/parser.js` + `src/typegen.js`) — `component List<T>` and `component Pair<K extends string, V>` syntax. Lexer already tokenized `<T` as `JSX_OPEN(T)`; parser now detects this token after the component name and accumulates type parameter nodes. `_parseTypeParam(name)` reads optional `extends <Type>` constraint (including dotted paths like `extends Array.Item`). AST `Component` node gains `typeParams: [{ name, constraint }]`. TypeGen `_genComponentTypes()` emits: `export interface ListProps<T> { ... }`, `export declare function List<T>(props?: ListProps<T>): HTMLElement;`, fully typed `ListInternals<T>` interface.

### Changed
- `src/index.js`: added exports for `initErrorOverlay`, `_overlayShowError`, `_overlayDismiss`, `_devRecordSignalUpdate`, `_devRenderStart`, `_devRenderEnd`, `_devClearPerfData`, `createI18n`, `useI18n`, `t`, `getLocale`, `getIsRTL`, `isRTLLocale`, `RTL_LOCALES`, `applyDir`, `BiDiWrapper`, `cssModules`, `init`, `createClarityTypeChecker`, `createClarityVolarPlugin`, `TSCONFIG_PRESET`, `AMBIENT_DECLARATIONS`, `registerConventions`, `resolveConventions`, `resetConventionRegistry`, `wrapWithConventions`, `scanConventions`, `resolveNotFound`, `DefaultNotFound`, `DefaultLoading`, `createFileRouter`, `clarityConventionsPlugin`, `LOADING_FILE`, `ERROR_FILE`, `NOT_FOUND_FILE`, `LAYOUT_FILE`, `SPECIAL_FILES`, `detectEdgeRuntime`, `isEdgeRuntime`, `normalizeRequest`, `htmlResponse`, `jsonResponse`, `redirectResponse`, `streamResponse`, `renderEdge`, `createEdgeHandler`, `adaptFetchHandler`, `createEdgeCache`, `getGeo`, `getEnv`, `randomId`, `hmacSign`, `createRef`, `useRef`, `onUpdate`.
- `package.json` exports map: added `./error-overlay`, `./analyze`, `./i18n`, `./ts-plugin`, `./file-conventions`, `./edge`.
- `package.json` scripts: added `"size"` (runtime minified byte count) and `"size:full"` (full bundle size via esbuild).
- `src/vite-plugin.js`: added `configureServer` hook capturing `server.ws`; compiler errors now broadcast as `clarity:error` custom HMR events consumed by the error overlay. Added `<style module>` extraction and `cssModules()` processing in `transform()` hook.
- Runtime bundle: measured at **11,770 bytes minified / 4,307 bytes gzipped** (target: < 15KB ✅).

---

### [0.5.1] — 2026-04-30

### Added

- **Server Actions** (`src/server-actions.js`) — type-safe client→server RPC. `defineServerAction(name, handler)` registers a named async function in the global registry. `createActionRouter(...modules)` builds an HTTP dispatcher with `.express()` (Express/Fastify) and `.fetch()` (edge workers / Bun / Deno) adapters. Endpoint convention: `POST /_clarity/actions/:name`. `createServerClient({ baseUrl, prefix, headers })` client factory — auto-detects base URL from `__CLARITY_SERVER__` global or `VITE_CLARITY_SERVER_URL` env. `useServerAction(client, name, opts)` reactive hook returning `{ execute, loading, error, data, reset }` signals. Optimistic update support via `opts.optimistic(input, currentData) => newData` with automatic rollback on error. Middleware composition: `composeActionMiddleware(...fns)`, built-in `logActionMiddleware`, `createAuthMiddleware(getToken, verify)`. `registerServerModule(mod)` auto-registers all `defineServerAction` exports from a "use server" module.
- **`clarity ssg` CLI command** — `clarity ssg [pagesDir] [--out dist] [--base <url>] [--concurrent N] [--verbose]` calls `generateStaticSite()` and reports pages generated + errors.
- **View Transition API** (`src/router.js`) — `navigate()` and `navigateReplace()` now accept `{ viewTransition: true }` option. Global toggle via `createRouter({ viewTransition: true })`. `<Link viewTransition />` per-link override. `useViewTransition()` hook: `{ isTransitioning: Signal<boolean>, startTransition(cb) }` — graceful no-op in browsers without `document.startViewTransition`.

### Changed
- `src/index.js`: added exports for all Server Actions API, `useViewTransition`.
- `package.json` exports map: added `./server-actions`.
- `src/cli.js`: added `clarity ssg` command; updated banner + footer version to `v0.5.0`.
- `src/router.js`: `_config.viewTransition` option, `_transitioning` signal, `useViewTransition()` hook, per-link `viewTransition` prop on `<Link>`.

---

### [0.5.0] — 2026-04-29

### Added

- **Static Site Generation** (`src/ssg.js`) — `generateStaticSite({ pagesDir, outDir, publicDir, concurrent })`. Scans `pages/`, resolves `getStaticPaths()` for dynamic routes, calls `getStaticProps({ params })`, renders via `renderToDocument()`, writes `index.html` files. Concurrent rendering (default 4 at a time). Supports `notFound: true` and `revalidate` in `getStaticProps` return. Writes `_clarity_isr.json` metadata for ISR. Copies `public/` to output. `fetchStaticProps(file, params)`, `fetchStaticPaths(file)`, `createSSGContext(params, props)` helpers.
- **Incremental Static Regeneration** (`src/isr.js`) — `revalidatePath(path, opts)` on-demand single-page regen, `revalidateTag(tag, opts)` batch regen by tag. `createISRMiddleware(opts)` Express stale-while-revalidate: serves cached HTML instantly, background-regenerates stale pages without blocking. `startISRScheduler({ outDir, interval })` periodic background revalidation. Metadata store: `_clarity_isr.json` with `{ revalidate, file, params, generatedAt, expiresAt }` per route.
- **Islands Architecture** (`src/islands.js`) — `createIsland(ComponentFn, props, { strategy, id, importPath })` renders static HTML + embeds hydration metadata in `<clarity-island data-island='...' data-strategy='...'>`. `hydrateIslands(componentMap)` client-side scanner schedules hydration by strategy: `load` (immediate), `idle` (requestIdleCallback), `visible` (IntersectionObserver + 50px rootMargin), `hover` (mouseenter/touchstart), `none` (static only). `defineServerComponent(fn)` marks zero-JS server components. `transformIslandDirective(code)` Vite transform for `island:client` directive. `renderPageWithIslands(PageComponent, props, islandDefs)` SSR helper.
- **Image Optimization** (`src/image.js`) — `ClarityImage({ src, alt, width, height, sizes, quality, priority, placeholder, blurDataURL, objectFit, onLoad, onError })`. Responsive `srcset` with 16 breakpoints (16→3840px). Lazy loading (`loading="lazy"`) by default, eager + `fetchpriority="high"` for `priority` images. Blur placeholder via `background-image`. SSR mode returns `{ __clarityImageSSR, html }` with full attribute set. `setImageLoader(fn)` custom CDN loader. `createImageMiddleware(opts)` Express endpoint at `/_clarity/image` (dev: pass-through, prod: sharp WebP/AVIF). `optimizeImages(publicDir, outDir, opts)` build-time batch optimization.
- **Font Optimization** (`src/font.js`) — `GoogleFont(family, { weights, subsets, display, preload, variable, italic, axes })` Google Fonts with self-hosting support. `LocalFont({ src, variable, display, preload, family, unicodeRange })` local `@font-face` with woff2 preload. `SystemFonts` — zero-download system font stacks (sans/mono/serif). `renderFontHead()` SSR head injection (preconnect + stylesheet + preload links + CSS variable rules). `downloadGoogleFonts(fonts, outDir)` build-time download + URL rewrite to self-hosted. `optimizeFonts(opts)` Vite plugin hook. `applyFontDisplay(css, display)` CSS utility.
- **Layout System** (`src/layout.js`) — `defineLayout(name, ComponentFn, { parent })` programmatic layout registry with nested layout chains. `definePageMeta({ layout, title, auth, middleware })` page-level metadata. `buildLayoutChain(name)` resolves parent chain (outermost first). `wrapWithLayouts(PageComponent, chain)` wraps page in layout cascade. `renderWithLayouts(PageComponent, props, layoutName)` SSR render with layouts. `scanAndRegisterLayouts(pagesDir)` auto-scans `pages/**/_layout.js` and registers with parent relationships. `initLayoutRouter(opts)` client-side layout routing on `popstate`/`clarity:navigate`. `BlankLayout` and `HTMLShellLayout` built-ins.
- **Language Server** (`packages/clarity-language-server/`) — Full LSP implementation for `.clarity` files. Diagnostics (parse errors + regex-based lint fallback). Autocomplete: 30+ built-in symbols with detail + docs, snippets for `component`, `signal-pair`, `effect-template`, `getStaticProps`. Hover docs for core APIs. Go-to-definition for in-file symbols. Document symbols (components, signals, computed, functions). Code actions: quick-fix for `missing-render`. Format on save (delegates to `src/linter.js`). VS Code client (`src/client.js`) with IPC transport, debug mode on port 6009. Works with Neovim, Zed, and any LSP-compatible editor via `--stdio`.
- **Formatter** (`src/linter.js` + `clarity format` CLI) — `formatCode(source, opts)`: line ending normalization, trailing whitespace, import ordering, component block indent, JSX attribute wrapping at `printWidth`, quote normalization (single/double), trailing comma add/remove, final newline. `formatFile(filePath, { write })` with `--check` mode (non-zero exit if changed, for CI). `clarity format --stdin` pipe mode for editor integration. `.clarity-lint.json` / `.clarityrc.json` / `package.json#clarity.format` config.
- **Linter** (`src/linter.js` + `clarity lint` CLI) — `lintCode(source, { rules, fix })`. 10 built-in rules: `render-block-required` (error), `no-direct-mutation` (error), `no-duplicate-signals` (error), `require-alt` (error), `component-name-pascal` (warn), `no-unused-signals` (warn), `prefer-computed` (warn), `no-async-render` (warn), `no-console` (off), `signal-naming-convention` (off). `--fix` mode: applies fixable issues (PascalCase rename). Report formats: `pretty` (colored, terminal), `compact` (one-line per issue), `json`. `lintFile(filePath, opts)`, `processDirectory(dir, mode, opts)` for batch ops.

### Changed
- `src/index.js`: added exports for `ClarityImage`, `setImageLoader`, `createImageMiddleware`, `optimizeImages`, `GoogleFont`, `LocalFont`, `SystemFonts`, `renderFontHead`, `downloadGoogleFonts`, `optimizeFonts`, `applyFontDisplay`, `defineLayout`, `getLayout`, `definePageMeta`, `buildLayoutChain`, `wrapWithLayouts`, `renderWithLayouts`, `scanAndRegisterLayouts`, `initLayoutRouter`, `BlankLayout`, `HTMLShellLayout`, `generateStaticSite`, `fetchStaticProps`, `fetchStaticPaths`, `createSSGContext`, `revalidatePath`, `revalidateTag`, `createISRMiddleware`, `startISRScheduler`, `createIsland`, `hydrateIslands`, `defineServerComponent`, `isServerComponent`, `renderPageWithIslands`, `formatCode`, `formatFile`, `lintCode`, `lintFile`, `processDirectory`, `formatLintReport`, `loadConfig`.
- `package.json` exports map: added `./image`, `./font`, `./layout`, `./linter`, `./ssg`, `./isr`, `./islands`.
- `src/cli.js`: added `clarity format` and `clarity lint` commands. Updated help text and banner version to 0.4.0.
- Version bump: `0.4.0 → 0.5.0`.

---

### [0.4.0] — 2026-04-29

### Added

- **History API Router** (`src/router.js` full rewrite) — replaces hash-based routing with `pushState`/`replaceState`. New exports: `back()`, `forward()`, `currentQuery` (reactive query params signal), `createRouter({ scrollBehavior, base, trailingSlash })`, `setServerPath(path)`, `createSSRMiddleware()` (Express middleware), `renderWithPath(path, fn, props)`. Global `<a>` click interceptor intercepts same-origin links. `<Link>` now emits real `href="/about"` (no `#` prefix).
- **Prefetch / Code Splitting** (`src/router.js`) — `prefetchRoute(path)`, `registerRouteChunk(pattern, importFn)`, `injectModulepreloads(path)`. `<Link prefetch={true}>` prefetches the target route chunk on `mouseenter`. `globalThis.__clarityRouteManifest__` consumed for manifest-based `<link rel="modulepreload">` injection.
- **Head/Meta Management** (`src/head.js`) — `createHead({ titleTemplate, defaultTitle })`, `useHead({ title, description, og, twitter, meta, link, script })`, `renderHead(head)` (SSR serialization → `{ title, metas, links, scripts }` HTML strings). Reactive DOM patching via `effect()`. `data-clarity-head` attribute marks managed `<meta>` and `<link>` elements for clean replacement.
- **Named Slots compiler support** (`src/codegen.js`) — `<template slot="name">...</template>` is now treated transparently: the template wrapper is expanded and its children are grouped into the named slot bucket. The existing `slot="name"` on regular elements continues to work. Both are fully backward-compatible.
- **`@clarity-js/forms`** (`packages/clarity-forms/`) — `createForm({ fields, schema, onSubmit, options })`, `useForm`, `useField(form, name)`. Per-field: `value` (signal), `error` (signal), `isTouched` (signal), `isDirty` (computed), `touch()`, async validation support. Form-level: `isValid`, `isDirty`, `isTouched`, `errors`, `values` (all computed), `handleSubmit()`, `validate()`, `reset()`, `setValues()`, `setErrors()`, `getFieldProps(name)`. Built-in rules: `required()`, `email()`, `minLength()`, `maxLength()`, `pattern()`, `min()`, `max()`, `custom()`, `asyncValidator()`. Zod and Yup schema integration via `schema` option. `createFormArray({ factory })` for repeating form rows with `append()`, `remove()`, `move()`.
- **Route-level code splitting** (`src/vite-plugin.js`) — new `codeSplitting: boolean` and `pagesDir: string` options. `config()` hook pre-scans `pages/` and injects `build.rollupOptions.output.manualChunks` so each page becomes its own chunk named `route-<slug>.js`. `generateBundle()` emits `clarity-route-manifest.json` mapping route paths to chunk filenames + import dependencies.
- **FileRouter lazy imports** (`packages/clarity-ssr/file-router.js`) — page route entries now include `importFn: () => import(url)` for lazy client-side loading. New `registerChunks(router)` method wires all routes to the router's prefetch registry.

### Changed
- `src/index.js` exports updated: added `back`, `forward`, `currentQuery`, `setServerPath`, `createRouter`, `createSSRMiddleware`, `renderWithPath`, `prefetchRoute`, `registerRouteChunk`, `injectModulepreloads`, `createHead`, `getHead`, `useHead`, `renderHead`, `_setHeadLifecycleHook`.
- `package.json` exports map: added `./head` entry pointing to `src/head.js`.
- ROADMAP: v0.3.0 → v0.4.0 completed; v0.4.0 AI SDK → v0.5.0; v0.5.0 DX Polish → v0.6.0.
- Version will bump `0.3.0 → 0.4.0`.

---

All notable changes to Clarity.js are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

### [0.3.0] — 2026-04-29

### Added

- **Streaming SSR** (`src/ssr.js`) — `renderToStream()` returns a Node.js `Readable` (`.pipe(res)`) or Web `ReadableStream` (`{ webStream: true }`). Shell (head) flushes immediately so the browser starts fetching assets before the component renders.
- **Global Store** (`src/store.js`) — `createStore(id, { state, getters, actions })` returns a `useXxxStore()` hook. Singleton per id, signal-based, `$patch`, `$reset`, `$subscribe`, `$dispose`. `getStoreRegistry()`, `resetAllStores()`, `disposeAllStores()` for tests/SSR.
- **Scoped CSS** (`src/scoped-css.js`) — `extractStyles(source, filename)` strips `<style scoped>` and `<style>` blocks, `scopeCSS(css, scopeId)` rewrites selectors, `injectScopeAttr(code, scopeId)` patches generated JS. Vite plugin now auto-processes scoped CSS: injects `<style>` at runtime in dev, collects for production bundle.
- **Portal** (`src/runtime.js`) — `createPortal(children, target)` renders children into a DOM node outside the component tree. Returns an anchor comment; cleanup auto-removes portal children on unmount.
- **Suspense component** (`src/runtime.js`) — `Suspense({ children, fallback })` wraps `lazy()` children: shows fallback while loading, swaps in content when all promises resolve.
- **Transitions** (`src/transitions.js`) — `Transition` (CSS class enter/leave + JS hooks), `TransitionGroup` (FLIP animation for lists), `useTransition()` programmatic API, `injectTransitionStyles(presets)` for built-in presets (`fade`, `slide-up`, `slide-down`, `scale`, `slide-right`, `slide-left`).
- **`@clarity-js/i18n`** (`packages/clarity-i18n/`) — `createI18n({ locale, messages, loader })`, `t(key, values, count)`, `d(date, format)`, `n(num, format)`, `setLocale()`, `loadLocale()`, `mergeMessages()`, `useI18n()`, `setGlobalI18n()`. Pluralization, dot-path keys, deep merge, reactive locale signal.
- **`@clarity-js/testing`** (`packages/clarity-testing/`) — `render(Component, props)`, `fireEvent.*`, `screen.*`, `waitFor()`, `act()`, `nextTick()`. Full `getByText`, `getByRole`, `getByLabelText`, `getByPlaceholder`, `getByTestId`, `findBy*` (async). Minimal stub DOM for Node.js; `setupDOM()`/`teardownDOM()` for JSDOM integration.
- **Devtools postMessage protocol** (`src/devtools.js`) — `window.postMessage` bridge: `component:add`, `component:remove`, `signal:update`, `render:tick`, `snapshot`. Extension can request snapshots, highlight components, and set signal values at runtime.
- **Browser extension** (`packages/clarity-devtools-ext/`) — Chrome Manifest v3 extension. Components / Signals / AI tabs, search filter, click-to-inspect. Communicates via postMessage protocol.
- **API Routes in FileRouter** (`packages/clarity-ssr/file-router.js`) — `pages/api/` convention. Export `GET`, `POST`, `PUT`, `PATCH`, `DELETE` handlers. `middleware` array export. `matchAPI(urlPath, method)` and `applyToExpress(app)` auto-registers all routes (page + API).
- **Page loader** (`packages/clarity-ssr/file-router.js`) — page files can export `async function loader({ params, query, req })` for server-side data fetching (Next.js `getServerSideProps` equivalent).

### Changed
- `src/index.js` exports updated: `renderToStream`, `createStore`, `getStoreRegistry`, `resetAllStores`, `disposeAllStores`, `extractStyles`, `scopeCSS`, `injectScopeAttr`, `collectStyles`, `hashId`, `createPortal`, `Suspense`, `Transition`, `TransitionGroup`, `useTransition`, `injectTransitionStyles`.
- `src/vite-plugin.js` — now imports and uses `scoped-css.js`; auto-processes `<style scoped>` blocks during transform.
- Version will bump `0.2.0 → 0.3.0`.

---

### [0.2.0] — 2026-04-08

### Added
- **Client-side Router** (`src/router.js`) — hash-based router with named params (`:id`). Public API: `navigate(path)`, `currentPath()`, `matchRoute(pattern, path)`, `Route(…)`, `Link(…)`, `Switch(…)`. Exported from `@ozsarman/clarityjs/router`.
- **`<Route path="/about">` JSX directive** — renders children reactively when the hash path matches the pattern. Named params injected into child context. Auto-imports router functions only when used.
- **`<Link to="/about">` JSX directive** — compiles to an `<a>` element that calls `navigate()` on click. Active link gets `clarity-link-active` class and `aria-current="page"`.
- **`<catch>` Error Boundary directive** — wraps child rendering in `try/catch`. If any child throws during render, shows the `fallback` expression instead (or a default error message). Logs via `console.error`.
- **`clarity dev` command** — zero-config development server with live reload via SSE. Serves static files, compiles `.clarity` files on-the-fly, auto-reloads the browser on file changes. Options: `--port`, `--open`.
- **`src/dev-server.js`** — Node.js HTTP dev server implementation with SSE live-reload, recursive file watching, `.clarity` on-the-fly compilation, and runtime/router self-serving.
- **Stateful HMR in Vite plugin** (`src/vite-plugin.js`) — on hot update, snapshots signal state via `__clarity_ai__.snapshot()` before unmounting, then re-mounts the new component version with the preserved state. No state loss on code changes.
- **`@ozsarman/clarityjs/router` export path** in `package.json` exports map.
- **Router re-export** from `@ozsarman/clarityjs` main entry (`navigate`, `currentPath`, `matchRoute`, `Route`, `Link`, `Switch`).
- 6 new tests: Router (4), Error Boundaries (2). Total: 42 tests.

### Changed
- `package.json` version bumped `0.1.0 → 0.2.0`.
- CLI banner updated to v0.2.0.
- Generated file header updated: `v0.0.1 → v0.1.0` (will be `v0.2.0` in next pass).
- `CodeGenerator` constructor now accepts `routerPath` option (default: `'./clarity-router.js'`).
- `generate()` now initialises `_usedRouter` Set; emits a router import line only when `<Route>` or `<Link>` is used.

---

All notable changes to Clarity.js are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

### [0.1.0] — 2026-04-08

### Added
- **onMount / onCleanup lifecycle hooks** — `onMount { ... }` runs after the component is inserted into the DOM; `onCleanup { ... }` runs on unmount.
- **children prop + `<slot />`** — components can accept children via the `children` prop and render them with `<slot />`.
- **V3 Source Maps** — inline source maps generated when compiling with `--source-map`. `.clarity` files are now debuggable in browser devtools. Implemented in `src/sourcemap.js`.
- **TypeScript `.d.ts` generation** — `clarity types <file.clarity>` emits a fully-typed declaration file with props interfaces, Signal/Computed types, and AI contract JSDoc annotations. Implemented in `src/typegen.js`.
- **AI Runtime Bridge** — components with `ai:` declarations now attach a `__clarity_ai__` contract object to their root DOM element at runtime, exposing `snapshot()`, `act()`, `readable`, `actionable`, and `forbidden`. This is the mechanism AI agents use to query live component state.
- **AI Registry** — `aiQuery(element)` and `aiDiscover()` exported from the runtime for programmatic discovery of all mounted AI-enabled components.
- **Props reactivity (duck-typing)** — parent components can pass signals to children. The child uses `param?._type === 'signal' ? param.get() : param` so it works whether the parent passes a signal or a plain value.
- **ref support** — `<input ref={myRef} />` sets `myRef.set(el)` (if signal) or calls `myRef(el)` (if function) after the element is created.
- **Template string support** — `` `Hello ${name}!` `` is parsed into a `TemplateLiteral` AST node with reactive signal interpolation. Signals inside `${}` automatically call `.get()`.
- **Effect disposer tracking** — all `effect()` calls are wrapped with `_e()` which collects their dispose functions in `_disposes[]`. On unmount, `_disposes.forEach(d => d())` prevents memory leaks.
- **GitHub Actions CI** — `.github/workflows/ci.yml` runs tests on Node 18, 20, and 22. Auto-publishes to npm on `release:` commits to main.
- **npm publish setup** — `package.json` now has `exports`, `files`, `types`, and `prepublishOnly` fields.
- **TypeScript ambient declarations** — `types/index.d.ts` provides `Signal<T>`, `Computed<T>`, `AIContract`, and all compiler/runtime function signatures.

### Changed
- `_genComponent` now always includes `children` in destructured params so `<slot />` works even when no children are passed.
- `_genExprRead` and `_exprReadsSignals` now accept a `params` argument for duck-typing reactive props.
- `_genAssignTarget` now passes `_currentParams` to `_genExprRead` so signal refs in assignment RHS are properly duck-typed.
- `compile()` now returns `{ code, map, dts, ast, tokens }` instead of just a string.
- Version bumped `0.0.1 → 0.1.0`.

### Fixed
- Duplicate `paramNames` variable declaration in `_genComponent` (renamed to `compParamNames` / `destructuredParams`).
- Source map marker regex was not matching indented markers (fixed leading `\s*`).

---

### [0.0.1] — 2026-03-15

### Added
- Initial release.
- Lexer → Parser (Pratt-style) → CodeGenerator pipeline.
- `signal`, `computed`, `effect`, `batch` reactive runtime.
- `h()`, `appendChild()`, `when()`, `list()` DOM helpers.
- `mount()` with lifecycle support.
- `ai:readable`, `ai:actionable`, `ai:forbidden` language constructs (AST only in this version).
- Vite plugin (`src/vite-plugin.js`).
- VS Code extension (`vscode-extension/`).
- CLI (`clarity build`, `clarity check`, `clarity ast`, `clarity demo`).
- 21 tests — Lexer (7), Parser (8), Compiler Integration (6).
