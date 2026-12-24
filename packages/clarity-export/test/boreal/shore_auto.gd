class_name BorealShore
extends RefCounted
## Carried over from src/boreal/shore.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what createShore().root / update / dispose needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.

static var observer = [-1.4, 0.0, -17.35]

static func u(value):
	return {"value": value}

class CreateShore:
	extends RefCounted
	var root
	var wind
	var plate
	var terrain
	var dead
	
	func _init():
		root = Clarity.node()
		wind = BorealShore.u([0.0, 0.0, 0.74, 0.0])
		plate = BorealShore.u(null)
		terrain = Clarity.node(null, Clarity.material({"wind": wind, "shoreline": plate}))
		terrain.name = "Norwegian lake, open water and snowfield"
		terrain.cull = false
		terrain.visible = false
		terrain.order = -100.0
		var witness = Clarity.node(null, Clarity.material({"wind": wind}))
		witness.name = "Photographer on the snow"
		witness.position = BorealShore.observer
		witness.rotation = [0.0, -0.23, 0.0]
		witness.cull = false
		witness.order = 2.0
		root.add(terrain, witness)
		dead = false
		_then1(Clarity.picture("lakeshore.webp"))
	
	func free_(tex):
		JS.call_opt(tex, "dispose", [])
		JS.call_opt(JS.dot(tex, "data"), "close", [])
	
	func _then1(texture):
		if dead:
			free_(texture)
		else:
			plate.value = texture
			terrain.visible = true
	
	func update(s):
		wind.value = [JS.or_null(s.get("time"), 0.0), JS.or_null(s.get("formation"), 0.0), JS.or_null(s.get("intensity"), 0.74), 0.0]
	
	func dispose():
		dead = true
	
static func createShore():
	return CreateShore.new()
