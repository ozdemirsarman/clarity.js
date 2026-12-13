extends Node3D
## Afterglow Skate, playing in Godot.
## The picture is the scene the exporter made (skate.tscn: the Clarity meshes and shaders), the page around it is the
## page it made (page.tscn: the words, panels and buttons as the browser laid them out). Everything that moves them was
## carried from the scene's own code by the tools, none of it by hand:
##   page_auto.gd, page-bindings.json          the page (Experience.clarity): its script by js2gd, its markup's bindings
##                                             and events by component-of.mjs; clarity_page.gd runs them on page.tscn
##   world_auto.gd                             the component in the page (World.clarity): the loop that steps the ride
##                                             120 times a second, the camera, what it tells the page
##   ride_auto.gd                              the rules (ride.js)
##   rider_auto.gd, sky_auto.gd, roofs_auto.gd  what the rider, the clouds and the roofs do each frame
##   sound_auto.gd                             the sound's rules (sound.js), played through clarity_audio.gd
## Written by hand: this file, which puts them together, and skate_pad.gd, a gamepad (the Steam Deck's controls) said
## to the page as the keys it knows.
##   ← →  or  A D, a stick: carve      Space / ↑ / pad A: ollie      X / pad X: kickflip      C / pad Y: camera
##   P / Start: pause      Select: ride it yourself or watch the line      M: sound      F: only the picture
##   I or ?: the controls      R: start again      a touch: tap to ollie, swipe up to kickflip, drag sideways to carve

const STEP := 1.0 / 120.0

var page: ClarityPage
var experience     # the page's script, as js2gd carried it from Experience.clarity
var world          # the component in the page, as js2gd carried it from World.clarity
var api: Clarity.SceneApi

func _ready() -> void:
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
	add_child(preload("res://skate/game/skate_pad.gd").new(page))
	page.mount()
	world.created.call(api)
	_check()

func _process(delta: float) -> void:
	Clarity.tick(delta)       # the page's frame loop: the component's draw()

## For a check on a machine nobody sits at:  <game> -- --shot=<picture.png> [--at=<seconds>]
## plays the demonstration to that moment, saves what the screen shows, and leaves.
func _check() -> void:
	var shot := ""
	var at := 5.3
	var run := 0.0
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--shot="):
			shot = arg.trim_prefix("--shot=")
		elif arg.begins_with("--at="):
			at = float(arg.trim_prefix("--at="))
		elif arg.begins_with("--run="):
			run = float(arg.trim_prefix("--run="))
		elif arg == "--sound":
			experience.sound()
	if shot == "":
		return
	# first, if asked, the game as it runs by itself for a while: how many pictures a second
	var pace := ""
	if run > 0.0:
		var from := Time.get_ticks_usec()
		var frames := 0
		while Time.get_ticks_usec() - from < int(run * 1e6):
			await get_tree().process_frame
			frames += 1
		pace = " | %.1f pictures a second over %.1f s%s" % [frames / ((Time.get_ticks_usec() - from) / 1e6), run, ", sound playing" if experience.audio.wheels != null and experience.audio.wheels.playing else ""]
	set_process(false)
	experience.audio.silence()
	var rules = SkateWorld._ride_auto
	world.ride = rules.newRide(true)
	for i in int(round(at * 120.0)):
		rules.tickRide(world.ride, STEP)
	experience.set_({"paused": true})
	page.refresh()
	world.draw(0.0)
	experience.set_({"paused": false})
	experience.tick(JS.invoke(experience.controller, "read", []))
	page.refresh()
	for i in 8:
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(shot)
	var note := FileAccess.open(shot + ".txt", FileAccess.WRITE)
	note.store_string("%s | %s | %s | the ride at %.3f s: %.2f m, score %d, %s%s\n" % [OS.get_name(), RenderingServer.get_video_adapter_name(), RenderingServer.get_video_adapter_api_version(), world.ride.time, world.ride.distance, int(world.ride.score), world.ride.trick, pace])
	note.close()
	get_tree().quit()

func _exit_tree() -> void:
	page.unmount()
