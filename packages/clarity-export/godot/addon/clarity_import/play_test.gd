extends SceneTree
## The game held to its JavaScript (stage 4 of `clarity export godot`). tools/trace-play.mjs played the scene without
## a browser, from a seed: every click the page's markup listens for, every key its handler knows, touches, drags and
## swipes on the scene, its states and dialogs, the window resized, out of focus and put away, the page left and come
## back to (what it keeps between visits read from its file again), time passing; and wrote
## down what came of it (play-trace.json). Here the game the exporter made (game.tscn: the host, the page, the
## components in it, the scene, all as the tools carried them) is given the same steps through the doors a person's
## input comes in by (ClarityPage.press, key, screen; Clarity.tick for a frame, of 1/120 s or of another screen's
## length; JS.advance for time), and
## after every step it has to be where the JavaScript was: each binding's value, what the page hands its components,
## the dialogs open, every call on the camera and on the audio, the voices playing, and every few steps the numbers
## the scene's code changes on what it draws. Nothing here knows a scene: it is the same file for every export.
##   godot --headless --path <project> --script res://addons/clarity_import/play_test.gd -- <scene name>

const STEP := 1.0 / 120.0
const CLOSE := 1.0e-9        # numbers the code works out
const DRAWN := 2.0e-5        # numbers on what is drawn: kept as 32-bit floats on one side or the other

var differ := 0
var said := 0
var checked := {"page": 0, "camera": 0, "audio": 0, "drawn": 0}
var worst := 0.0
var number := RegEx.create_from_string("-?\\d+(\\.\\d+)?(e[-+]?\\d+)?")

func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	if args.is_empty():
		print("TRACE: say the scene's name after --")
		quit(2)
		return
	var name := args[0]
	var trace = JSON.parse_string(FileAccess.get_file_as_string("res://%s/game/play-trace.json" % name))
	if not (trace is Dictionary) or trace.get("format") != "clarity-play-trace":
		print("TRACE: res://%s/game/play-trace.json is not a play trace" % name)
		quit(2)
		return
	JS.manual = true
	JS.now_ms = 0.0
	JS.waiting = []
	Clarity.hidden_now = false
	Clarity.view = Vector2(trace.view[0], trace.view[1])
	ClarityAudio.recording = true
	ClarityAudio.lengths = trace.lengths
	ClarityAudio.calls = []
	ClarityAudio.live = []
	ClarityAudio.clock = 0.0
	ClarityAudio.tick = 0
	# what the page keeps between visits (localStorage): a file of the test's own, empty at the start as the play's was
	JS.store_file = "user://clarity-play-test-storage.json"
	if FileAccess.file_exists(JS.store_file):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(JS.store_file))
	JS.store_forget()
	var game = load("res://%s/game/game.tscn" % name).instantiate()
	root.add_child(game)
	await process_frame          # the game is ready (the tree has started); no frame of its own has run yet
	game.set_process(false)
	var page: ClarityPage = game.page
	page.set_process(false)
	page.set_process_input(false)
	page.set_process_unhandled_input(false)
	page.silent_links = true
	ClarityAudio.flush()
	page.refresh()
	hold(["start"], "page", "the parts that take what the screen is given", trace.surface, page.surface)

	var lens = game.api.camera
	var tick := 0
	var clock := 0.0
	var camera_at := 0
	var audio_at := 0
	var bindings := {}
	var given := {}
	var open: Array = []
	var kept := {}
	var began := Time.get_ticks_usec()
	for r in trace.steps:
		var s: Array = r.s
		match String(s[0]):
			"time":
				# frames of 1/120 s, or of the length the step says (as a fraction: another screen's pace, a stalled frame)
				var dt := float(s[2]) / float(s[3]) if s.size() > 3 else STEP
				for i in int(s[1]):
					tick += 1
					clock += dt
					ClarityAudio.tick = tick
					ClarityAudio.advance(clock)
					JS.advance(dt * 1000.0)
					ClarityAudio.flush()
					Clarity.tick(dt)
					ClarityAudio.flush()
					page.refresh()
			"press": page.press(s[1], s[2], s[3] if s.size() > 3 else {})
			"click":
				# a click on a part; on a row of a <list>, which row
				for type in ["pointerdown", "pointerup", "click"]:
					page.press(s[1], type, {"row": s[2]} if s.size() > 2 else {})
			"key": page.key(s[1], s[2], s[3] if s.size() > 3 else {})
			"screen": page.screen(s[1], s[2], s[3], s[4] if s.size() > 4 else {})
			"blur": page.window_event("window", "blur")
			"hidden":
				Clarity.hidden_now = s[1]
				page.window_event("document", "visibilitychange")
			"resize":
				Clarity.view = Vector2(s[1], s[2])
				Clarity.resized()
			"again":
				# the page put away and made again, as when a person leaves it and comes back: what it kept is read
				# from its file, not from what this run still remembers
				game._stop()
				JS.store_forget()
				game._start()
				game.pad.page = game.page
				page = game.page
				page.set_process(false)
				page.set_process_input(false)
				page.set_process_unhandled_input(false)
				page.silent_links = true
				lens = game.api.camera
				camera_at = 0
			"end": page.unmount()
		ClarityAudio.flush()
		if String(s[0]) != "end":
			page.refresh()
			# the page: its bindings, what it hands its components, its dialogs
			for fn in r.get("b", {}):
				bindings[fn] = r.b[fn]
			for fn in bindings:
				hold(s, "page", fn, bindings[fn], page.values.get(fn))
			for fn in page.values:
				if not bindings.has(fn):
					hold(s, "page", fn, null, page.values[fn])
			for part in r.get("p", {}):
				given[part] = r.p[part]
			for c in page.table.children:
				checked.page += 1
				var has = page.component.call(c.fn)
				if not same_data(given.get(c.part), has):
					tell(s, "what %s is handed" % c.tag, given.get(c.part), data_of(has))
			if r.has("o"):
				open = r.o
			hold(s, "page", "the dialogs open", open, page.dialogs.keys())
			if r.has("k"):
				kept = r.k
			hold(s, "page", "what the page keeps between visits", kept, JS._stored())
		# the camera and the audio: every call since the step before, in order
		var asked: Array = []
		for c in lens.calls.slice(camera_at):
			asked.append([c[0], c[1][0], c[1][1], c[1][2], c[2][0], c[2][1], c[2][2]] if c[0] == "place" else c)
		camera_at = lens.calls.size()
		calls(s, "camera", r.get("c", []), asked)
		calls(s, "audio", r.get("a", []), ClarityAudio.calls.slice(audio_at))
		audio_at = ClarityAudio.calls.size()
		var voices: Array = []
		for v in ClarityAudio.live:
			voices.append([v.sound.name, v.volume, v.rate, v.pan])
		hold(s, "audio", "the voices playing", r.get("v", []), voices)
		# what the scene's code changes on what it draws
		if r.has("w"):
			for i in trace.watch.size():
				checked.drawn += 1
				var got = drawn(game.world.scene, trace.watch[i])
				if not same(r.w[i], got, DRAWN):
					tell(s, "drawn " + trace.watch[i], brief(r.w[i]), brief(got))
	var took := (Time.get_ticks_usec() - began) / 1.0e6
	root.remove_child(game)
	game.free()
	print("the game played %d steps, %d frames, %.1f s of its own time, in %.1f s here" % [trace.steps.size(), tick, clock, took])
	print("TRACE: %d steps, %.1f s of play: %d values of the page, %d calls on the camera, %d on the audio and %d things the code changes on what is drawn compared (the largest gap is %s), %d differ" % [trace.steps.size(), clock, checked.page, checked.camera, checked.audio, checked.drawn, String.num_scientific(worst), differ])
	quit(1 if differ > 0 else 0)

func hold(step: Array, kind: String, what: String, want: Variant, got: Variant) -> void:
	checked[kind] += 1
	if not same(want, got):
		tell(step, what, want, got)

## calls in order: as many, each of the same kind with the same numbers
func calls(step: Array, kind: String, want: Array, got: Array) -> void:
	checked[kind] += maxi(want.size(), got.size())
	if want.size() != got.size():
		tell(step, "%d calls on the %s here, %d there" % [got.size(), kind, want.size()], brief(want), brief(got))
		return
	for i in want.size():
		if not same(want[i], got[i]):
			tell(step, "call %d on the %s" % [i, kind], want[i], got[i])
			return

func tell(step: Array, what: String, want: Variant, got: Variant) -> void:
	differ += 1
	said += 1
	if said <= 16:
		print("TRACE differ at %s, %s: JavaScript %s, Godot %s" % [JSON.stringify(step), what, JSON.stringify(want), JSON.stringify(got)])

func brief(v: Variant) -> Variant:
	if (v is Array or v is PackedFloat32Array) and v.size() > 8:
		var out: Array = []
		for i in 8:
			out.append(v[i])
		out.append("… %d in all" % v.size())
		return out
	return v

## A thing the scene's code changes, by its place in what the component draws: "<child.child…>|p" a node's place,
## |r its turn, |s its size, |v whether it shows, |u|<name> a number or a table a shader reads, |a|<name> a mesh attribute.
func drawn(root: Variant, path: String) -> Variant:
	var bits := path.split("|")
	var thing = root
	if bits[0] != "":
		for i in bits[0].split("."):
			if thing == null or int(i) >= thing.children.size():
				return null
			thing = thing.children[int(i)]
	if thing == null:
		return null
	match bits[1]:
		"p": return thing.position
		"r": return thing.get("rotation")
		"s": return thing.scale
		"v": return [1.0 if JS.truthy(thing.visible) else 0.0]
		"u":
			if thing.material == null or not thing.material.uniforms.has(bits[2]):
				return null
			var v = thing.material.uniforms[bits[2]].get("value")
			if v is Clarity.Table:
				return v.data
			if v is float or v is int:
				return [float(v)]
			if v is bool:
				return [1.0 if v else 0.0]
			return v
		"a":
			if thing.geometry == null or not thing.geometry.attributes.has(bits[2]):
				return null
			return thing.geometry.attributes[bits[2]].get("data")
	return null

## what a table holds that can be written down (a function or an object handed over is not)
func data_of(v: Variant) -> Variant:
	if v is Dictionary:
		var out := {}
		for k in v:
			if not (v[k] is Callable):
				out[k] = data_of(v[k])
		return out
	if v is Object:
		return {}
	return v

## what the page hands a component: the values that can be written down are the same (the functions and objects
## among them are not looked into)
func same_data(want: Variant, got: Variant) -> bool:
	if want is Dictionary:
		if got is Object:
			return true
		if not (got is Dictionary):
			return false
		for k in want:
			if not same_data(want[k], got.get(k)):
				return false
		for k in got:
			if not want.has(k) and got[k] != null and not (got[k] is Callable) and not (got[k] is Object):
				return false
		return true
	return same(want, got)

## the same value: numbers to a hair, the numbers inside words too; a value JavaScript left undefined is null here
func same(a: Variant, b: Variant, tolerance := CLOSE) -> bool:
	if a == null or b == null:
		return (a == null and b == null) or (a == null and b is float and is_nan(b))
	if (a is float or a is int) and (b is float or b is int):
		var gap := absf(float(a) - float(b)) / maxf(1.0, absf(float(a)))
		if gap <= tolerance:
			worst = maxf(worst, gap)
		return gap <= tolerance
	if a is String and b is String:
		if a == b:
			return true
		var na := number.search_all(a)
		var nb := number.search_all(b)
		if na.size() != nb.size() or number.sub(a, "#", true) != number.sub(b, "#", true):
			return false
		for i in na.size():
			if not same(na[i].get_string().to_float(), nb[i].get_string().to_float(), tolerance):
				return false
		return true
	if (a is Array or a is PackedFloat32Array) and (b is Array or b is PackedFloat32Array):
		if a.size() != b.size():
			return false
		for i in a.size():
			if not same(a[i], b[i], tolerance):
				return false
		return true
	if a is Dictionary and b is Dictionary:
		for k in a:
			if not same(a[k], b.get(k), tolerance):
				return false
		for k in b:
			if not a.has(k) and b[k] != null:
				return false
		return true
	if a is bool or b is bool:
		return typeof(a) == typeof(b) and a == b
	return typeof(a) == typeof(b) and a == b
