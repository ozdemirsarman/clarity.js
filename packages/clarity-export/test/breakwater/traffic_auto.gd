class_name BreakwaterTraffic
extends RefCounted
## Carried over from src/breakwater/traffic.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what createTraffic().root / update / dispose needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.
## What createTraffic() holds (root, entries, geometries) is taken as the play wrote it down (made.json): their making hangs on what the code that builds the meshes worked out, and that code is not carried.

static var _race_auto = preload("res://breakwater/game/race_auto.gd").new()


class CreateTraffic:
	extends RefCounted
	var root
	var entries
	var geometries
	
	func _init(..._given: Array):
		var made_ = Clarity.made("traffic.js#createTraffic", self)
		root = made_.closure.get("root")
		entries = made_.closure.get("entries")
		geometries = made_.closure.get("geometries")
	
	func update(s):
		for i in range(0, entries.size()):
			var t = s.get("traffic")[i]
			var t0_ = entries[i]
			var vehicle = JS.dot(t0_, "vehicle")
			var motion = JS.dot(t0_, "motion")
			var gap = t.d - s.get("distance") if JS.truthy(t) else INF
			vehicle.visible = gap > -10.0 and gap < 145.0
			if not vehicle.visible:
				continue
			vehicle.position = [BreakwaterTraffic._race_auto.center(t.d) + t.lane * BreakwaterTraffic._race_auto.spacing, 0.0, -gap]
			JS.put(vehicle.rotation, 1.0, -BreakwaterTraffic._race_auto.heading(t.d))
			motion.value = [0.0 if JS.truthy(s.get("soft")) else s.get("time"), t.d, i * 2.4, i]
	
	func dispose():
		for g in geometries:
			JS.invoke(g, "dispose", [])
	
static func createTraffic(..._given: Array):
	return CreateTraffic.new()

## A thing the play wrote down as made by one of these, for a name elsewhere that holds it (clarity.gd asks).
static func made_(maker: String):
	match maker:
		"createTraffic": return CreateTraffic.new()
	return null
