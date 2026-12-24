extends Node3D
## Afterglow Skate, playing in Godot. Written by `clarity export godot` from what it found in the scene, again on every
## export: change the scene (or its clarity.export.json), not this file.
## The picture is the scene the exporter made (skate.tscn: the Clarity meshes and shaders), the page around it is
## the page it made (page.tscn: the words, panels and buttons as the browser laid them out). What moves them was
## carried from the scene's own code by the tools, none of it by hand:
##   world_auto.gd                     World.clarity, a component in the page: what it gives back
##   page_auto.gd, page-bindings.json  Experience.clarity, the page: all it gives back runs in clarity_page.gd
##   sky_auto.gd                       sky.js, createSky reached
##   roofs_auto.gd                     roofs.js, createRoofs reached
##   rider_auto.gd                     rider.js, createRider reached
##   ride_auto.gd                      ride.js, newRide, nextFeature, pop, tickRide reached
##   sound_auto.gd                     sound.js, makeSkateSound reached
## clarity_page.gd runs the page on page.tscn, with its own keys, clicks and touches. skate_pad.gd says a gamepad (the
## Steam Deck's controls) to it as those keys:
##   A: Space
##   X: x
##   Y: c
##   Start: p
##   Select: a click on as/foot/console/actions/drive
##   the stick and the d-pad: ArrowLeft ArrowRight
##
## A check on a machine nobody sits at:  <game> -- --shot=<picture.png> [--at=<seconds>] [--run=<seconds>] [--state=<a>,<b>]
## --run first plays the game as it is for that long and counts the pictures a second. Then the page starts again on
## a clock of its own, and the states named are switched on (audible, paused, tr, cinema). The clock is stepped 1/120 s at a
## time to --at (5.3 s), what the screen shows is saved, and a note beside it says what the page says.

const STEP := 1.0 / 120.0
const STATES := {
	"audible": ["click", "as/head/tools/sound"],
	"paused": ["click", "as/head/tools/pause"],
	"tr": ["click", "as/head/tools/locale"],
	"cinema": ["key", "f"],
}   # the page's states, found by trying it: the click or the key that switches each

var page: ClarityPage
var experience     # the page's script, as js2gd carried it from Experience.clarity
var world          # the component in the page that holds the scene, as js2gd carried it from World.clarity
var api: Clarity.SceneApi
var pad: Node      # skate_pad.gd

func _ready() -> void:
	JS.manual = JS.manual or (_arg("shot") != "" and float(_arg("run")) <= 0.0)   # a test that plays the game sets the clock itself
	_start()
	pad = preload("res://skate/game/skate_pad.gd").new(page)
	add_child(pad)
	if _arg("shot") != "":
		_check()

## The page, the components in it and the scene they hold, tied together and started.
func _start() -> void:
	var scene := $Scene
	ClarityAudio.dir = "res://skate/sound/"
	experience = SkatePage.Experience()
	page = ClarityPage.new()
	add_child(page)
	page.setup(preload("res://skate/page.tscn"), "res://skate/game/page-bindings.json", experience, {
		"World": func(settings, onLoad, onConnect, onStatus, sound): return SkateWorld.World(settings, onLoad, onConnect, onStatus, sound)})
	world = page.children["as/world/World"]
	print("clarity: %d parts of the scene tied to the code that moves them" % Clarity.bind(world.scene, scene))
	api = Clarity.SceneApi.new(scene.get_node("Camera"))
	api.root = world.scene
	page.mount()
	world.created.call(api)

## The page put away (its onCleanup and its components'), for a start from the beginning.
func _stop() -> void:
	page.unmount()
	remove_child(page)
	page.free()

func _process(delta: float) -> void:
	Clarity.tick(delta)       # the page's frame loop: the components' frame functions

func _check() -> void:
	var shot := _arg("shot")
	var at := float(_arg("at")) if _arg("at") != "" else 5.3
	var run := float(_arg("run"))
	# first, if asked, the game as it runs by itself for a while: how many pictures a second
	var pace := ""
	if run > 0.0:
		var from := Time.get_ticks_usec()
		var frames := 0
		while Time.get_ticks_usec() - from < int(run * 1e6):
			await get_tree().process_frame
			frames += 1
		pace = " | %.1f pictures a second over %.1f s" % [frames / ((Time.get_ticks_usec() - from) / 1e6), run]
	set_process(false)
	if run > 0.0:
		_stop()
		JS.manual = true
		JS.now_ms = 0.0
		JS.waiting = []
		Clarity._elapsed = 0.0
		_start()
		pad.page = page
	var states := _arg("state").split(",", false)
	for s in states:
		_switch(s)
	var steps := int(round(at / STEP))
	for i in steps:
		JS.advance(STEP * 1000.0)
		Clarity.tick(STEP)
	page.refresh()
	for i in 8:
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(shot)
	var words := PackedStringArray()
	for b in page.table.bindings:
		if b.kind == "text" and page.values.has(b.fn):
			var w := str(page.values[b.fn]).strip_edges()
			if w != "" and not words.has(w):
				words.append(w)
	var says := " · ".join(words)
	if says.length() > 160:
		says = says.substr(0, 159) + "…"
	var note := FileAccess.open(shot + ".txt", FileAccess.WRITE)
	note.store_string("%s | %s | %s | the page at %.3f s (%d steps of 1/120 s)%s says: %s%s\n" % [OS.get_name(), RenderingServer.get_video_adapter_name(), RenderingServer.get_video_adapter_api_version(), JS.now_ms / 1000.0, steps, (" with " + ", ".join(states)) if states.size() else "", says, pace])
	note.close()
	get_tree().quit()

## A state of the page switched on as a person would: its click (pointer down, up, click) or its key (down, up).
func _switch(state: String) -> void:
	if not STATES.has(state):
		push_error("the page has no state %s (%s)" % [state, ", ".join(STATES.keys())])
		return
	var way: Array = STATES[state]
	if way[0] == "key":
		page.key("keydown", way[1])
		page.key("keyup", way[1])
	else:
		for type in ["pointerdown", "pointerup", "click"]:
			page.press(way[1], type)
	page.refresh()

## --<name>=<value> after the -- of the command line ("" if it is not there)
func _arg(name: String) -> String:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--" + name + "="):
			return arg.trim_prefix("--" + name + "=")
	return ""

func _exit_tree() -> void:
	if is_instance_valid(page) and ClarityPage.current == page:   # not put away already
		page.unmount()
