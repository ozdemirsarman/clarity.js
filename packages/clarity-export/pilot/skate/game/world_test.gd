extends SceneTree
## Holds the scene's component as the tool carried it (world_auto.gd, from World.clarity, written by no hand) to the
## JavaScript: the same frames of uneven length and the same things a person does (world-trace.json), and every call it
## makes on the camera and everything it tells the page must be the same, frame for frame.
##   godot --headless --path <project> --script res://skate/game/world_test.gd

const TOLERANCE := 1.0e-9

class Quiet:
	extends RefCounted
	func update(_ride: Variant, _paused: Variant) -> void:
		pass

func _init() -> void:
	var trace = JSON.parse_string(FileAccess.get_file_as_string("res://skate/game/world-trace.json"))
	var frame_no := [0]
	var statuses: Array = []
	var loads: Array = []
	var controller := [null]
	var settings := {"paused": false, "soft": false, "angle": 0.0}
	var world = SkateWorld.World(settings, func(v): loads.append([frame_no[0], v]), func(c): controller[0] = c, func(v): statuses.append([frame_no[0], v]), Quiet.new())
	var api := Clarity.SceneApi.new()
	api.canvas.fixed = Vector2(trace.canvas[0], trace.canvas[1])
	world.mount()
	world.created.call(api)
	var reads: Array = []
	# the frames' lengths written as the JavaScript writes them: read back from the JSON, 1/60 is not always the same
	# double, and the component's fixed steps (carry >= 1/120) would then fall on other frames
	var lengths: Array = [1.0 / 60.0, 1.0 / 60.0, 1.0 / 144.0, 1.0 / 30.0, 1.0 / 60.0, 0.25, 1.0 / 90.0, 1.0 / 60.0, 1.0 / 120.0, 0.045]
	for i in lengths.size():
		if absf(lengths[i] - float(trace.lengths[i])) > 1.0e-15:
			print("WORLD: the frames' lengths here are not the trace's")
			quit(1)
			return
	for f in range(1, int(trace.frames) + 1):
		frame_no[0] = f
		var a = trace.actions.get(str(f))
		if a != null:
			var c: Dictionary = controller[0]
			match String(a[0]):
				"trick": c.trick.call(a[1])
				"steer": c.steer.call(float(a[1]))
				"release": c.release.call()
				"reset": c.reset.call(bool(a[1]))
				"read": reads.append([f, c.read.call()])
				"settings":
					settings = settings.duplicate()
					for k in a[1]:
						settings[k] = a[1][k]
					world.props({"settings": settings})
				"resize":
					api.canvas.fixed = Vector2(a[1], a[2])
					world.observer.fire()
		Clarity.tick(float(lengths[f % lengths.size()]))
	world.cleanup()

	var problems: Array = []
	var worst := [0.0]
	var close := func(x: Variant, y: Variant) -> bool:
		if typeof(x) == TYPE_BOOL or typeof(y) == TYPE_BOOL or typeof(x) == TYPE_STRING or typeof(y) == TYPE_STRING:
			return str(x) == str(y) if typeof(x) == TYPE_STRING or typeof(y) == TYPE_STRING else bool(x) == bool(y)
		var d := absf(float(x) - float(y)) / maxf(1.0, absf(float(y)))
		worst[0] = maxf(worst[0], d)
		return d <= TOLERANCE
	# the camera: every perspective() and place(), at the same frame with the same numbers
	var mine: Array = []
	for c in api.camera.calls:
		mine.append(c)
	var theirs: Array = trace.calls
	var at := 0
	var compared := 0
	# the calls are recorded without their frame here; the JavaScript's carry it, so compare in order
	if mine.size() != theirs.size():
		problems.append("%d calls on the camera here, %d there" % [mine.size(), theirs.size()])
	for i in mini(mine.size(), theirs.size()):
		var m: Array = mine[i]
		var t: Array = theirs[i]
		var flat: Array = [m[0]]
		if m[0] == "place":
			flat += [m[1][0], m[1][1], m[1][2], m[2][0], m[2][1], m[2][2]]
		else:
			flat += [m[1], m[2], m[3], m[4]]
		if flat[0] != t[1] or flat.size() != t.size() - 1:
			problems.append("call %d: %s here, %s there" % [i, flat[0], t[1]])
			break
		for k in range(1, flat.size()):
			compared += 1
			if not close.call(flat[k], t[k + 1]):
				problems.append("call %d (%s, frame %d): %s here, %s there" % [i, flat[0], int(t[0]), str(flat[k]), str(t[k + 1])])
				break
		if problems.size() > 3:
			break
	# what it told the page
	if statuses.size() != trace.statuses.size():
		problems.append("%d notices to the page here, %d there" % [statuses.size(), trace.statuses.size()])
	for i in mini(statuses.size(), trace.statuses.size()):
		var s: Array = statuses[i]
		var t: Array = trace.statuses[i]
		if int(s[0]) != int(t[0]):
			problems.append("notice %d at frame %d here, %d there" % [i, s[0], t[0]])
			break
		for k in t[1]:
			compared += 1
			if not s[1].has(k) or not close.call(s[1][k], t[1][k]):
				problems.append("notice %d (frame %d): %s is %s here, %s there" % [i, int(t[0]), k, str(s[1].get(k)), str(t[1][k])])
				break
	if str(loads.map(func(l): return l[1])) != str(trace.loads.map(func(l): return l[1])):
		problems.append("loaded %s here, %s there" % [str(loads), str(trace.loads)])
	for i in mini(reads.size(), trace.reads.size()):
		for k in trace.reads[i][1]:
			compared += 1
			if not close.call(reads[i][1].get(k), trace.reads[i][1][k]):
				problems.append("read(): %s differs" % k)
	print("the component over %d frames: %d camera calls, %d notices to the page, %d values compared; the largest gap is %s" % [int(trace.frames), mine.size(), statuses.size(), compared, String.num_scientific(worst[0])])
	print("WORLD: " + ("the component as the tool carried it does what World.clarity does" if problems.is_empty() else "differs — " + "; ".join(problems.slice(0, 4))))
	quit(0 if problems.is_empty() else 1)
