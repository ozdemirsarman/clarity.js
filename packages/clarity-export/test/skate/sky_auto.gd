class_name SkateSky
extends RefCounted
## Carried over from src/skate/sky.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what createSky().root / update / dispose needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.

static var bankCount = 12.0
static var spacing = 19.0

static func boxUniform(value):
	return {"value": value}

static func random(id, channel):
	var n = sin(id * 83.412 + channel * 23.913) * 43758.5453
	return n - floorf(n)

class CreateBanks:
	extends RefCounted
	var centers
	var shapes
	var geometry
	var node
	
	func _init(texture, wind):
		centers = JS.floats(SkateSky.bankCount * 4.0)
		shapes = JS.floats(SkateSky.bankCount * 4.0)
		geometry = Clarity.geometry({"center": centers, "shape": shapes})
		node = Clarity.node(geometry, Clarity.material({"wind": wind, "vapor": SkateSky.boxUniform(texture)}))
		node.cull = false
		node.order = 1.0
		node.name = "Windborne cumulus banks"
	
	func update(distance):
		var segment = floorf(distance / SkateSky.spacing)
		for i in range(0, int(ceilf(SkateSky.bankCount))):
			var id = segment + (SkateSky.bankCount - i - 2.0)
			var z = distance - id * SkateSky.spacing - 5.0 + SkateSky.random(id, 0.0) * 5.0
			var sign_ = -1.0 if absf(fmod(id, 2.0)) == 0.0 else 1.0
			var width = 12.0 + SkateSky.random(id, 1.0) * 17.0
			var centerX = sign_ * (width + 16.0 + SkateSky.random(id, 2.0) * 18.0)
			var height = width * (0.27 + SkateSky.random(id, 3.0) * 0.13)
			var y = -height - 4.5 - SkateSky.random(id, 4.0) * 8.0
			var near = maxf(0.0, minf(1.0, (-z + 8.0) / 15.0))
			var far = maxf(0.0, minf(1.0, (z + 183.0) / 23.0))
			JS.set_at(centers, [centerX, y, z, width], i * 4.0)
			JS.set_at(shapes, [height, near * far * (0.34 + 0.34 * SkateSky.random(id, 5.0)), sign_, SkateSky.random(id, 6.0) * 2.0 - 1.0], i * 4.0)
		geometry.touch("center").touch("shape")
	
static func createBanks(texture, wind):
	return CreateBanks.new(texture, wind)

static func release(texture):
	JS.call_opt(texture, "dispose", [])
	JS.call_opt(JS.dot(texture, "data"), "close", [])

class CreateSky:
	extends RefCounted
	var root
	var wind
	var dead
	var panorama
	var bankMap
	var dome
	var banks
	
	func _init():
		root = Clarity.node()
		wind = SkateSky.boxUniform([0.0, 0.0, 0.0, 0.0])
		root.name = "Cobalt inversion"
		dead = false
		panorama = null
		bankMap = null
		dome = null
		banks = null
		_then1(["cobalt-sky.webp", "cumulus.webp"].map(func(url): return Clarity.picture(url)))
	
	func _then1(textures):
		if dead:
			for it_ in textures:
				SkateSky.release(it_)
			return
		panorama = textures[0]
		bankMap = textures[1]
		dome = Clarity.node(null, Clarity.material({"survey": SkateSky.boxUniform(panorama), "wind": wind}))
		dome.name = "Solar horizon"
		dome.order = -1000.0
		dome.cull = false
		banks = SkateSky.createBanks(bankMap, wind)
		JS.invoke(banks, "update", [0.0])
		root.add(dome, banks.node)
	
	func update(state):
		var t = JS.or_null(state.get("time"), 0.0)
		var d = JS.or_null(state.get("distance"), 0.0)
		wind.value = [t, d, 0.0, 0.0]
		JS.call_opt(banks, "update", [d])
	
	func dispose():
		dead = true
		JS.call_opt(JS.dot(dome, "geometry"), "dispose", [])
		JS.call_opt(JS.dot(JS.dot(banks, "node"), "geometry"), "dispose", [])
		SkateSky.release(panorama)
		SkateSky.release(bankMap)
	
static func createSky():
	return CreateSky.new()
