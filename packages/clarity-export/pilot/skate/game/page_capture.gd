extends SceneTree
## The page Godot runs, put in the six states the browser was photographed in (shoot-page.mjs) with the same ride told
## to it, and photographed the same way: the interface only, over the colour behind the scene.
##   godot --path <project> --resolution 1280x800 --script res://skate/game/page_capture.gd -- <states.json> <outDir>

class Quiet:
	extends RefCounted
	func set_(_v) -> void:
		pass
	func silence() -> void:
		pass
	func dispose() -> void:
		pass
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

func _initialize() -> void:
	go()

func go() -> void:
	var args := OS.get_cmdline_user_args()
	var told: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(args[0]))
	var out := args[1]
	var rgb := RegEx.create_from_string("\\d+(\\.\\d+)?").search_all(String(told.behind))
	RenderingServer.set_default_clear_color(Color8(int(rgb[0].get_string()), int(rgb[1].get_string()), int(rgb[2].get_string())))
	var controller := {"reset": func(_a): pass, "trick": func(_n): pass, "steer": func(_v): pass, "release": func(): pass, "read": func(): return {}}
	for s in told.states:
		var world := WorldStub.new()
		var component = SkatePage.Experience()
		component.audio = Quiet.new()
		var page := ClarityPage.new()
		page.silent_links = true
		root.add_child(page)
		page.setup(load("res://skate/page.tscn"), "res://skate/game/page-bindings.json", component, {
			"World": func(settings, onLoad, onConnect, onStatus, sound):
				world.given = {"settings": settings, "onLoad": onLoad, "onConnect": onConnect, "onStatus": onStatus, "sound": sound}
				return world})
		page.mount()
		world.given.onConnect.call(controller)
		world.given.onLoad.call("live")
		var run: Dictionary = s.run.duplicate()
		# the caption's words back to what the ride called it
		run.label = ""
		for k in component.words:
			if s.run.caption != "" and (component.words[k] == s.run.caption or component.turkish[k] == s.run.caption):
				run.label = k
		run.erase("caption")
		world.given.onStatus.call(run)
		if s.go != null:
			var how := String(s.go).split(" ", false, 1)
			if how[0] == "key":
				page.key("keydown", how[1])
			else:
				for p in page.table.parts:
					if how[1].trim_prefix(".") in page.table.parts[p].classes:
						page.press(p, "click")
						break
		world.given.onStatus.call(run)
		page.refresh()
		for i in 3:
			await process_frame
		await RenderingServer.frame_post_draw
		print("PAGE %s: states %s, head %s, foot %s" % [s.name, JSON.stringify(page.active), page.nodes.get("as/head").visible if page.nodes.has("as/head") else "-", page.nodes.get("as/foot").visible if page.nodes.has("as/foot") else "-"])
		var picture := root.get_texture().get_image()
		picture.save_png("%s/godot-%s.png" % [out, s.name])
		page.unmount()
		page.queue_free()
		await process_frame
	print("PAGE pictures: %d states" % told.states.size())
	quit()
