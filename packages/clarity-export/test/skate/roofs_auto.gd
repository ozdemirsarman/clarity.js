class_name SkateRoofs
extends RefCounted
## Carried over from src/skate/roofs.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what createRoofs().root / update / dispose needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.

static var PERIOD = 72.0

class CreateRoofs:
	extends RefCounted
	var root
	var tick
	var travel
	var stone
	var instances
	var dead
	
	func _init():
		root = Clarity.node()
		tick = {"value": 0.0}
		travel = {"value": 0.0}
		stone = {"value": null}
		instances = []
		var opaque = Clarity.material({"tick": tick, "mineral": stone, "travel": travel})
		var shadow = Clarity.material({"travel": travel})
		for i in range(-1, 2 + 1):
			var group = Clarity.node()
			var concrete = Clarity.node(null, opaque)
			var cast = Clarity.node(null, shadow)
			concrete.cull = false
			cast.cull = false
			concrete.name = "Sunset residential roof, cooling plant and enamel grind rail"
			cast.name = "Roof plant contact and projected shadows"
			cast.order = 2.0
			group.name = "Brutalist slab tower " + JS.str_(i)
			group.add(concrete, cast)
			root.add(group)
			instances.append(group)
		dead = false
		_then1(Clarity.picture("roof-mineral.webp"))
		update({})
	
	func _then1(tex):
		if dead:
			tex.dispose()
		else:
			stone.value = tex
	
	func update(state):
		var d = JS.or_(state.get("distance"), 0.0)
		var cycle = fmod(fmod(d, SkateRoofs.PERIOD) + SkateRoofs.PERIOD, SkateRoofs.PERIOD)
		tick.value = JS.or_(state.get("time"), 0.0)
		travel.value = d
		for i in range(0, instances.size()):
			instances[i].position = [0.0, 0.0, cycle - (i - 1.0) * SkateRoofs.PERIOD]
	
	func dispose():
		dead = true
		JS.call_opt(JS.dot(stone, "value"), "dispose", [])
	
static func createRoofs():
	return CreateRoofs.new()
