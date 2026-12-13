extends SceneTree
## The page, carried: Experience.clarity's script as js2gd wrote it (page_auto.gd), run by clarity_page.gd on the page
## the exporter made (page.tscn), given the steps the JavaScript was given in Node (trace-page.mjs → page-trace.json):
## keys held and let go, the page's buttons, touches and drags on the scene, the dialog, the window losing the focus or
## put away, time passing. After every step each binding's value (words, classes, disabled, a mark's place, whether a
## part is there), what the page asked of the component in it and of the sound, the props it handed that component and
## whether its dialog is open have to be what the JavaScript had.
##   godot --headless --path <project> --script res://skate/game/page_test.gd

class Recorder:
	extends RefCounted
	var calls: Array
	func _init(into: Array) -> void:
		calls = into
	func set_(v) -> void:
		calls.append(["audio.set", v])
	func silence() -> void:
		calls.append(["audio.silence"])
	func dispose() -> void:
		calls.append(["audio.dispose"])
	func update(_a = null, _b = null, _c = null) -> void:
		pass

class WorldStub:
	extends RefCounted
	var given := {}
	func props(g: Dictionary) -> void:
		given = g
	func mount() -> void:
		pass
	func cleanup() -> void:
		pass

var calls := []
var differ := 0
var checked := 0
var told := 0

func _initialize() -> void:
	JS.manual = true
	Clarity.hidden_now = false
	var trace: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://skate/game/page-trace.json"))
	var controller := {
		"reset": func(a): calls.append(["reset", a]),
		"trick": func(n): calls.append(["trick", n]),
		"steer": func(v): calls.append(["steer", v]),
		"release": func(): calls.append(["release"]),
		"read": func(): return {}}
	var world := WorldStub.new()
	var component = SkatePage.Experience()
	component.audio = Recorder.new(calls)
	var page := ClarityPage.new()
	page.silent_links = true
	root.add_child(page)
	page.setup(load("res://skate/page.tscn"), "res://skate/game/page-bindings.json", component, {
		"World": func(settings, onLoad, onConnect, onStatus, sound):
			world.given = {"settings": settings, "onLoad": onLoad, "onConnect": onConnect, "onStatus": onStatus, "sound": sound}
			return world})
	page.mount()
	for r in trace.steps:
		var s: Array = r.step
		var from := calls.size()
		match String(s[0]):
			"connect": world.given.onConnect.call(controller)
			"load": world.given.onLoad.call(s[1])
			"status": world.given.onStatus.call(s[1])
			"press": page.press(s[1], s[2], s[3] if s.size() > 3 else {})
			"key": page.key(s[1], s[2], s[3] if s.size() > 3 else {})
			"screen": page.screen(s[1], s[2], s[3], s[4] if s.size() > 4 else {})
			"blur": page.window_event("window", "blur")
			"hidden":
				Clarity.hidden_now = s[1]
				page.window_event("document", "visibilitychange")
			"time": JS.advance(s[1])
		page.refresh()
		compare(s, "calls", r.calls, calls.slice(from))
		for fn in r.bindings:
			compare(s, fn, r.bindings[fn], page.values.get(fn))
		for fn in page.values:
			if not r.bindings.has(fn):
				compare(s, fn, null, page.values[fn])
		compare(s, "props", r.props, world.given.settings)
		compare(s, "dialog", r.open, page.dialogs.keys())
		told += r.calls.size()
	page.unmount()
	print("PAGE: %d steps, %d values and calls compared, %d calls to the component and the sound, %d differ" % [trace.steps.size(), checked, told, differ])
	quit(1 if differ > 0 else 0)

func compare(step: Array, what: String, want: Variant, got: Variant) -> void:
	checked += 1
	if not same(want, got):
		differ += 1
		if differ <= 12:
			print("PAGE differ at %s, %s: JavaScript %s, Godot %s" % [JSON.stringify(step), what, JSON.stringify(want), JSON.stringify(got)])

## the same value: numbers to a hair, the numbers inside words too; a value JavaScript left undefined is null here
func same(a: Variant, b: Variant) -> bool:
	if a == null or b == null:
		return a == null and b == null
	if (a is float or a is int) and (b is float or b is int):
		return absf(float(a) - float(b)) <= 1e-9 * maxf(1.0, absf(float(a)))
	if a is String and b is String:
		if a == b:
			return true
		var number := RegEx.create_from_string("-?\\d+(\\.\\d+)?(e[-+]?\\d+)?")
		var na := number.search_all(a)
		var nb := number.search_all(b)
		if na.size() != nb.size() or number.sub(a, "#", true) != number.sub(b, "#", true):
			return false
		for i in na.size():
			if not same(na[i].get_string().to_float(), nb[i].get_string().to_float()):
				return false
		return true
	if a is Array and b is Array:
		if a.size() != b.size():
			return false
		for i in a.size():
			if not same(a[i], b[i]):
				return false
		return true
	if a is Dictionary and b is Dictionary:
		for k in a:
			if not same(a[k], b.get(k)):
				return false
		for k in b:
			if not a.has(k) and b[k] != null:
				return false
		return true
	if a is bool or b is bool:
		return typeof(a) == typeof(b) and a == b
	return a == b
