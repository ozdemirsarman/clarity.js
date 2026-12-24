class_name BreakwaterCar
extends RefCounted
## Carried over from src/coinop/car.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what createCar().root / update / dispose needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.
## What createCar() holds (root, conditions, lamps, body, windows, wiper, phase, last) is taken as the play wrote it down (made.json): their making hangs on what the code that builds the meshes worked out, and that code is not carried.


class CreateCar:
	extends RefCounted
	var root
	var conditions
	var lamps
	var body
	var windows
	var wiper
	var phase
	var last
	
	func _init(..._given: Array):
		var made_ = Clarity.made("../coinop/car.js#createCar", self)
		root = made_.closure.get("root")
		conditions = made_.closure.get("conditions")
		lamps = made_.closure.get("lamps")
		body = made_.closure.get("body")
		windows = made_.closure.get("windows")
		wiper = made_.closure.get("wiper")
		phase = made_.closure.get("phase")
		last = made_.closure.get("last")
	
	func update(p = {}):
		var t = JS.or_(p.get("time"), 0.0)
		var rain = JS.or_null(p.get("rain"), 0.74)
		var wet = minf(1.0, rain + JS.or_(p.get("sleet"), 0.0) * 0.83)
		if last != null and t < last:
			phase = 0.0
		var dt = 0.0 if last == null else minf(0.2, maxf(0.0, t - last))
		if wet > 0.05:
			phase = fmod(phase + dt * (2.1 + 3.1 * wet), PI * 2.0)
		elif phase > 0.001:
			phase = fmod(minf(PI * 2.0, phase + dt * 4.3), PI * 2.0)
		last = t
		var a = conditions.value
		var b = lamps.value
		a[0] = t
		a[1] = wet
		a[2] = JS.or_(p.get("cover"), 0.0)
		a[3] = JS.or_(p.get("bolt"), 0.0)
		b[0] = JS.or_(p.get("lights"), 0.0)
		b[1] = JS.or_null(p.get("neon"), 1.0)
		b[3] = phase
	
	func dispose():
		body.geometry.dispose()
		windows.geometry.dispose()
		wiper.geometry.dispose()
	
static func createCar(..._given: Array):
	return CreateCar.new()

## A thing the play wrote down as made by one of these, for a name elsewhere that holds it (clarity.gd asks).
static func made_(maker: String):
	match maker:
		"createCar": return CreateCar.new()
	return null
