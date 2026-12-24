class_name BreakwaterWorld
extends RefCounted
## Carried over from src/breakwater/World.clarity by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what World().mount / cleanup / props / created / scene needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.

static var _race_auto = preload("res://breakwater/game/race_auto.gd").new()


class World_:
	extends RefCounted
	var picture
	var onGraphics
	var port
	var cars
	var traffic
	var root
	var api
	var resize
	var watch
	var created
	var scene
	
	func _init(picture, onGraphics):
		self.picture = picture
		self.onGraphics = onGraphics
		port = BreakwaterPort.createPort()
		cars = BreakwaterVehicles.createVehicles()
		traffic = BreakwaterTraffic.createTraffic()
		root = Clarity.node().add(port.root, cars.root, traffic.root)
		effect_0()
		created = ready
		scene = root
	
	func draw(s):
		if not JS.truthy(api):
			return
		var a = api.canvas.clientWidth / maxf(1.0, api.canvas.clientHeight)
		var sx = BreakwaterWorld._race_auto.center(s.get("distance"))
		var mobile = a < 0.85
		var v = JS.merged(s, {"aspect": a})
		var running = s.get("phase") == "run" or s.get("phase") == "finish"
		var rear = 9.2 if mobile else 7.8
		var ax = 0.58 if mobile else -1.33
		var follow = maxf(0.0, 1.0 - s.get("elapsed") / 2.0) if running else 1.0
		var behind = BreakwaterWorld._race_auto.heading(s.get("distance")) * rear
		var wobble = 0.0 if JS.truthy(s.get("soft")) else sin(s.get("time") * 27.0) * s.get("speed") * 0.00005
		var side = sx + s.get("x") * 0.8 - behind + ax * (0.13 + 0.87 * follow)
		api.camera.place([side, (2.34 if mobile else 2.24) + wobble, rear + 0.55 * s.get("speed") / 250.0], [BreakwaterWorld._race_auto.center(s.get("distance") + 17.0) + s.get("x") * 0.48, 1.23 if mobile else 1.35, -17.0])
		port.update(v)
		cars.update(v)
		traffic.update(v)
		JS.invoke(api, "invalidate", ["port sprint"])
	
	func ready(scene):
		api = scene
		JS.clear_timeout(watch)
		onGraphics.call(true)
		resize = Clarity.Resize.new(func(): return draw(picture))
		JS.invoke(resize, "observe", [api.canvas])
		draw(picture)
	
	func mount():
		watch = JS.set_timeout(_part1, 4500.0)
	
	func _part1():
		if not JS.truthy(api):
			onGraphics.call(false)
	
	func cleanup():
		JS.clear_timeout(watch)
		JS.call_opt(resize, "disconnect_", [])
		cars.dispose()
		port.dispose()
		traffic.dispose()
	
	func effect_0():
		draw(picture)
	
	func props(given):
		if given.get("picture") != null:
			picture = given.get("picture")
		if given.get("onGraphics") != null:
			onGraphics = given.get("onGraphics")
		effect_0()
	
static func World(picture, onGraphics):
	return World_.new(picture, onGraphics)
