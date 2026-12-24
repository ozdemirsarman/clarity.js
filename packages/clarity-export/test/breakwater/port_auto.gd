class_name BreakwaterPort
extends RefCounted
## Carried over from src/breakwater/port.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what createPort().root / update / dispose needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.
## What createPort() holds (root, tide, assets, geometries, dead, chunks, lens) is taken as the play wrote it down (made.json): their making hangs on what the code that builds the meshes worked out, and that code is not carried.


class CreatePort:
	extends RefCounted
	var root
	var tide
	var assets
	var geometries
	var dead
	var chunks
	var lens
	
	func _init(..._given: Array):
		var made_ = Clarity.made("port.js#createPort", self)
		root = made_.closure.get("root")
		tide = made_.closure.get("tide")
		assets = made_.closure.get("assets")
		geometries = made_.closure.get("geometries")
		dead = made_.closure.get("dead")
		chunks = made_.closure.get("chunks")
		lens = made_.closure.get("lens")
	
	func update(s):
		var d = JS.or_(s.get("distance"), 0.0)
		JS.put(root.position, 2.0, d)
		tide.value = [s.get("time"), d, JS.or_(s.get("x"), 0.0), JS.or_(s.get("speed"), 0.0)]
		for chunk in chunks:
			var bridge = chunk.start == 400.0
			chunk.node.visible = chunk.start + (220.0 if bridge else 140.0) > d and chunk.start < d + 440.0
		lens.visible = d > 540.0
		JS.put(lens.rotation, 1.0, -0.72 + (0.0 if JS.truthy(s.get("soft")) else s.get("time") * 0.38))
	
	func dispose():
		dead = true
		for g in geometries:
			JS.invoke(g, "dispose", [])
		for a in assets:
			JS.invoke(a, "dispose", [])
	
static func createPort(..._given: Array):
	return CreatePort.new()

## A thing the play wrote down as made by one of these, for a name elsewhere that holds it (clarity.gd asks).
static func made_(maker: String):
	match maker:
		"createPort": return CreatePort.new()
	return null
