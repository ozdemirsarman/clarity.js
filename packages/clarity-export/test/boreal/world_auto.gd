class_name BorealWorld
extends RefCounted
## Carried over from src/exhibit/World.clarity by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what World().mount / cleanup / props / created / scene needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.


class World_:
	extends RefCounted
	var factory
	var title
	var settings
	var onMode
	var onStatus
	var onBridge
	var audio
	var stage
	var api
	var live
	var closed
	var t
	var old
	var lastText
	var stop
	var resize
	var watch
	var created
	var scene
	
	func _init(factory, title, settings, onMode, onStatus, onBridge, audio):
		self.factory = factory
		self.title = title
		self.settings = settings
		self.onMode = onMode
		self.onStatus = onStatus
		self.onBridge = onBridge
		self.audio = audio
		stage = factory.call()
		live = false
		closed = false
		t = 0.0
		lastText = ""
		created = attach
		scene = stage.root
	
	func draw(delta):
		if not JS.truthy(api) or closed or not live or JS.truthy(Clarity.hidden()):
			return
		var current = settings
		if delta > 0.0 and JS.truthy(current.paused) and old == current:
			return
		old = current
		var dt = 0.0 if JS.truthy(current.paused) else minf(0.105, maxf(0.0, delta))
		t += dt
		var state = JS.merged(current, {"time": t, "dt": dt, "aspect": api.canvas.clientWidth / maxf(1.0, api.canvas.clientHeight)})
		audio.update(state)
		var text = JS.or_(stage.update(state, api), "")
		if text != lastText:
			lastText = text
			onStatus.call(text)
		JS.invoke(api, "invalidate", ["exhibit frame"])
	
	func attach(a):
		api = a
		JS.clear_timeout(watch)
		resize = Clarity.Resize.new(func(): return draw(0.0))
		JS.invoke(resize, "observe", [a.get("canvas")])
		onBridge.call({"tap": tap, "time": func(): return t})
		_then1()
	
	func tap(x, y):
		var result = JS.call_opt(stage, "tap", [x, y, api])
		draw(0.0)
		return result
	
	func _then1():
		if not closed:
			live = true
			draw(0.0)
			JS.invoke(api, "render", [])
			onMode.call("live")
	
	func _part2(e):
		if not closed:
			printerr(title, e)
			onMode.call("failed")
	
	func mount():
		watch = JS.set_timeout(_part3, 3800.0)
		stop = Clarity.frame(draw)
	
	func _part3():
		if not JS.truthy(api) and not closed:
			onMode.call("still")
	
	func cleanup():
		closed = true
		JS.clear_timeout(watch)
		JS.call_value(stop, [])
		JS.call_opt(resize, "disconnect_", [])
		stage.dispose()
	
	func props(given):
		if given.get("factory") != null:
			factory = given.get("factory")
		if given.get("title") != null:
			title = given.get("title")
		if given.get("settings") != null:
			settings = given.get("settings")
		if given.get("onMode") != null:
			onMode = given.get("onMode")
		if given.get("onStatus") != null:
			onStatus = given.get("onStatus")
		if given.get("onBridge") != null:
			onBridge = given.get("onBridge")
		if given.get("audio") != null:
			audio = given.get("audio")
	
static func World(factory, title, settings, onMode, onStatus, onBridge, audio):
	return World_.new(factory, title, settings, onMode, onStatus, onBridge, audio)
