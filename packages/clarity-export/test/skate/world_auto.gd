class_name SkateWorld
extends RefCounted
## Carried over from src/skate/World.clarity by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what World().mount / cleanup / props / created / scene needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.

static var _ride_auto = preload("res://skate/game/ride_auto.gd").new()


class World_:
	extends RefCounted
	var settings
	var onLoad
	var onConnect
	var onStatus
	var sound
	var sky
	var roofs
	var rider
	var root
	var ride
	var api
	var stop
	var observer
	var timer
	var live
	var closed
	var carry
	var lastNotice
	var steering
	var side
	var crane
	var lastSetting
	var fixed
	var created
	var scene
	
	func _init(settings, onLoad, onConnect, onStatus, sound):
		self.settings = settings
		self.onLoad = onLoad
		self.onConnect = onConnect
		self.onStatus = onStatus
		self.sound = sound
		sky = SkateSky.createSky()
		roofs = SkateRoofs.createRoofs()
		rider = SkateRider.createRider()
		root = Clarity.node().add(sky.root, roofs.root, rider.root)
		ride = SkateWorld._ride_auto.newRide()
		live = false
		closed = false
		carry = 0.0
		lastNotice = -1.0
		steering = 0.0
		side = 0.0
		crane = 0.0
		fixed = 1.0 / 120.0
		created = attach
		scene = root
	
	func info():
		var next = SkateWorld._ride_auto.nextFeature(ride.distance)
		var label = ride.label if ride.time - ride.eventTime < 1.08 else ""
		return {"distance": floorf(ride.distance), "lap": 1.0 + floorf(ride.distance / 72.0), "score": ride.score, "auto": ride.auto, "trick": ride.trick, "label": label, "next": next.kind, "meters": ceilf(next.meters), "bail": ride.bail > 0.0, "grind": JS.truthy(ride.grind)}
	
	func reset(auto):
		ride = SkateWorld._ride_auto.newRide(auto)
		steering = 0.0
		carry = 0.0
		lastNotice = -1.0
		onStatus.call(info())
		draw(0.0)
	
	func manual():
		if JS.truthy(ride.auto):
			reset(false)
	
	func startTrick(style):
		manual()
		if JS.truthy(SkateWorld._ride_auto.pop(ride, style)):
			onStatus.call(info())
			draw(0.0)
	
	func steer(value):
		manual()
		steering = value
	
	func draw(delta):
		if not JS.truthy(api) or not live or closed or JS.truthy(Clarity.hidden()):
			return
		var config = settings
		if delta > 0.0 and JS.truthy(config.paused) and lastSetting == config:
			return
		lastSetting = config
		if not JS.truthy(config.paused):
			carry += minf(0.12, maxf(0.0, delta))
			while carry >= fixed:
				if not JS.truthy(ride.auto):
					ride.steer = steering
				SkateWorld._ride_auto.tickRide(ride, fixed)
				carry -= fixed
		var aspect = api.canvas.clientWidth / maxf(1.0, api.canvas.clientHeight)
		var portrait = maxf(0.0, minf(1.0, (1.22 - aspect) / 0.71))
		var cameraBlend = 1.0 if JS.truthy(config.soft) or JS.truthy(config.paused) or not JS.truthy(delta) else 1.0 - exp(-delta * 3.6)
		side += ((1.0 if config.angle == 1.0 else 0.0) - side) * cameraBlend
		crane += ((1.0 if config.angle == 2.0 else 0.0) - crane) * cameraBlend
		var sway = 0.0 if JS.truthy(config.soft) else 1.0
		var t = ride.time
		var follow = ride.x * 0.73
		var intro = maxf(0.0, 1.0 - ride.time / 2.65) if JS.truthy(ride.auto) and not JS.truthy(config.soft) and config.angle == 0.0 else 0.0
		var wide = crane + 0.85 * intro * intro * (3.0 - 2.0 * intro) * (1.0 - portrait * 0.56)
		var eye = [follow + 1.65 - 0.88 * portrait + side * (2.75 - 0.72 * portrait) + wide * (6.15 - 2.25 * portrait) + 0.12 * sin(t * 0.37) * sway, 2.03 + 0.19 * portrait - 0.65 * side + wide * (2.0 - 0.35 * portrait) + ride.jump * 0.29 + 0.029 * sin(ride.distance * 1.16) * sway, 4.25 + 0.77 * portrait - 1.48 * side + wide * 3.28]
		var look = [follow - 0.14 * portrait + 0.12 * ride.lean, 1.05 + 0.15 * portrait + 0.32 * ride.jump - 0.1 * side - 0.3 * wide, -1.4 + 0.56 * side - 1.32 * wide]
		var fov = 49.0 + portrait * 10.0 + side * 2.0 - wide * 2.0
		if absf(api.camera.aspect - aspect) > 0.0001 or absf(api.camera.fov - fov) > 0.0001:
			api.camera.perspective(fov, aspect, 0.04, 310.0)
		api.camera.place(eye, look)
		var state = JS.merged(ride, {"camera": eye, "look": look, "aspect": aspect, "fov": fov, "soft": config.soft})
		sky.update(state)
		roofs.update(state)
		rider.update(state)
		sound.update(ride, config.paused)
		JS.invoke(api, "invalidate", ["rooftop session"])
		if floorf(t * 10.0) != lastNotice:
			lastNotice = floorf(t * 10.0)
			onStatus.call(info())
	
	func attach(scene):
		api = scene
		JS.clear_timeout(timer)
		observer = Clarity.Resize.new(func(): return draw(0.0))
		JS.invoke(observer, "observe", [api.canvas])
		onConnect.call({"reset": reset, "steer": steer, "trick": startTrick, "release": release, "read": info})
		_then1()
	
	func release():
		steering = 0.0
	
	func _then1():
		if closed:
			return
		live = true
		draw(0.0)
		JS.invoke(api, "render", [])
		onLoad.call("live")
	
	func _part2(e):
		if not closed:
			printerr("Afterglow Skate", e)
			onLoad.call("failed")
	
	func mount():
		timer = JS.set_timeout(_part3, 4000.0)
		stop = Clarity.frame(draw)
	
	func _part3():
		if not JS.truthy(api) and not closed:
			onLoad.call("still")
	
	func cleanup():
		closed = true
		JS.clear_timeout(timer)
		JS.call_value(stop, [])
		JS.call_opt(observer, "disconnect_", [])
		sky.dispose()
		rider.dispose()
		roofs.dispose()
	
	func props(given):
		if given.get("settings") != null:
			settings = given.get("settings")
		if given.get("onLoad") != null:
			onLoad = given.get("onLoad")
		if given.get("onConnect") != null:
			onConnect = given.get("onConnect")
		if given.get("onStatus") != null:
			onStatus = given.get("onStatus")
		if given.get("sound") != null:
			sound = given.get("sound")
	
static func World(settings, onLoad, onConnect, onStatus, sound):
	return World_.new(settings, onLoad, onConnect, onStatus, sound)
