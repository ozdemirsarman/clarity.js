extends SceneTree
## Holds what js2gd carried of the scene's own per-frame code (rider_auto.gd, sky_auto.gd, roofs_auto.gd, and the
## camera in world_auto.gd) to the JavaScript: for 520 states of the ride the pose table, the shadow's strokes, the
## sparks, the cloud banks, the roofs and the camera must be the numbers the Clarity scene gave (glue-trace.json).
## The camera is the component's own: its draw() runs on each state, with the ride held where the trace has it (no step
## of the rules) and its easing where the trace had it, and what draw() asks of the camera is read. Nothing here was
## written by hand: the stand-ins of clarity.gd are read the way the trace read the real objects.
##   godot --headless --path <project> --script res://skate/game/scene_test.gd

const TOLERANCE := 2.0e-5

class Quiet:
	extends RefCounted
	func update(_ride: Variant, _paused: Variant) -> void:
		pass

var worst := {}
var wrong := {}

func compare(what: String, got: Variant, want: Variant) -> void:
	var d := 0.0
	if got is float or got is int:
		d = absf(float(got) - float(want)) / maxf(1.0, absf(float(want)))
	elif got == null or got.size() != want.size():
		d = INF
	else:
		for i in got.size():
			d = maxf(d, absf(float(got[i]) - float(want[i])) / maxf(1.0, absf(float(want[i]))))
	worst[what] = maxf(worst.get(what, 0.0), d)
	if d > TOLERANCE:
		wrong[what] = wrong.get(what, 0) + 1

func _init() -> void:
	var trace = JSON.parse_string(FileAccess.get_file_as_string("res://skate/game/glue-trace.json"))
	var world = SkateWorld.World({"paused": false, "soft": false, "angle": 0.0}, func(_v): pass, func(_c): pass, func(_v): pass, Quiet.new())
	var api := Clarity.SceneApi.new()
	world.api = api
	world.live = true
	var rider = world.rider
	var sky = world.sky
	var roofs = world.roofs
	var shadow = rider.root.children[0]
	var model = rider.root.children[1]
	var filings = rider.root.children[2]
	var banks = sky.root.children[1]
	var began := Time.get_ticks_usec()
	for f in trace.samples:
		world.props({"settings": f.config})
		world.ride = f.state
		world.side = f.before.side
		world.crane = f.before.crane
		world.carry = -1.0                                        # the ride stays where the trace has it
		world.lastNotice = floorf(float(f.state.time) * 10.0)     # and there is nothing new to tell the page
		api.canvas.fixed = Vector2(float(f.aspect) * 1000.0, 1000.0)
		api.camera.fov = -1.0                                     # so draw() hands the camera its field of view
		world.draw(1.0 / 60.0)                                    # the camera eases at the screen's pace, as traced
		var cam := {"eye": api.camera.eye, "look": api.camera.look, "fov": api.camera.fov}
		compare("the pose (16 joints)", model.material.uniforms.tPose.value.data, f.pose)
		compare("the wheels' turn", model.material.uniforms.wheelTurn.value, f.wheelTurn)
		compare("the rider's place", rider.root.position, f.rider)
		compare("the shadow's strokes", shadow.material.uniforms.strokes.value.data, f.strokes)
		compare("the shadow's course", shadow.material.uniforms.course.value, f.course)
		compare("the shadow's place", shadow.position, f.shadow)
		if JS.truthy(filings.visible) != bool(f.sparks.visible):
			wrong["the sparks"] = wrong.get("the sparks", 0) + 1
		if f.sparks.visible:
			compare("the sparks", filings.material.uniforms.emission.value, f.sparks.emission)
			compare("the sparks", filings.material.uniforms.frontContact.value, f.sparks.front)
			compare("the sparks", filings.material.uniforms.rearContact.value, f.sparks.rear)
		compare("the wind", banks.material.uniforms.wind.value, f.wind)
		compare("the cloud banks", banks.geometry.attributes.center.data, f.centers)
		compare("the cloud banks", banks.geometry.attributes.shape.data, f.shapes)
		var places := []
		for tower in roofs.root.children:
			places.append(tower.position[2])
		compare("the roofs", places, f.towers)
		compare("the roofs' clock", roofs.root.children[0].children[0].material.uniforms.tick.value, f.tick)
		compare("the roofs' travel", roofs.root.children[0].children[0].material.uniforms.travel.value, f.travel)
		compare("the camera", cam.eye, f.eye)
		compare("the camera", cam.look, f.look)
		compare("the camera", cam.fov, f.fov)
	var each: float = (Time.get_ticks_usec() - began) / 1000.0 / float(trace.samples.size())
	var failed := 0
	for what in worst:
		var bad: int = wrong.get(what, 0)
		if bad > 0:
			failed += 1
		print("%s: the largest gap is %s%s" % [what, String.num_scientific(worst[what]), "" if bad == 0 else " — %d frames differ" % bad])
	for what in wrong:
		if not worst.has(what):
			failed += 1
			print("%s: %d frames differ" % [what, wrong[what]])
	print("SCENE: " + ("%d frames, the same numbers as the Clarity scene, from code no hand wrote (%.2f ms a frame here)" % [trace.samples.size(), each] if failed == 0 else "%d parts differ" % failed))
	quit(0 if failed == 0 else 1)
