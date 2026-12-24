class_name BreakwaterVehicles
extends RefCounted
## Carried over from src/breakwater/vehicles.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what createVehicles().root / update / dispose, plate().node / dispose needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.
## What plate(), createVehicles() hold (texture, g; root, player, other, car, uniforms, tag, otherTag, shadow, ghostShadow, spray) is taken as the play wrote it down (made.json): their making hangs on what the code that builds the meshes worked out, and that code is not carried.

static var _race_auto = preload("res://breakwater/game/race_auto.gd").new()


class Plate:
	extends RefCounted
	var texture
	var g
	var node
	
	func _init(..._given: Array):
		var made_ = Clarity.made("vehicles.js#plate", self)
		texture = made_.closure.get("texture")
		g = made_.closure.get("g")
		node = made_.returned.get("node")
	
	func dispose():
		texture.dispose()
		g.dispose()
	
static func plate(..._given: Array):
	return Plate.new()

class CreateVehicles:
	extends RefCounted
	var root
	var player
	var other
	var car
	var uniforms
	var tag
	var otherTag
	var shadow
	var ghostShadow
	var spray
	
	func _init(..._given: Array):
		var made_ = Clarity.made("vehicles.js#createVehicles", self)
		root = made_.closure.get("root")
		player = made_.closure.get("player")
		other = made_.closure.get("other")
		car = made_.closure.get("car")
		uniforms = made_.closure.get("uniforms")
		tag = made_.closure.get("tag")
		otherTag = made_.closure.get("otherTag")
		shadow = made_.closure.get("shadow")
		ghostShadow = made_.closure.get("ghostShadow")
		spray = made_.closure.get("spray")
	
	func update(s):
		var lean = (s.get("lane") * BreakwaterVehicles._race_auto.spacing - s.get("x")) / BreakwaterVehicles._race_auto.spacing
		uniforms.run.value = [s.get("distance"), 0.92, s.get("time"), minf(1.0, s.get("speed") / 120.0)]
		player.position = [BreakwaterVehicles._race_auto.center(s.get("distance")) + s.get("x"), 0.008, 0.0]
		player.rotation = [0.0, -BreakwaterVehicles._race_auto.heading(s.get("distance")) - lean * 0.088, 0.0 if JS.truthy(s.get("soft")) else -lean * 0.031]
		car.update({"time": s.get("time"), "rain": 0.9, "neon": 1.0, "lights": 1.0})
		other.position = [BreakwaterVehicles._race_auto.center(s.get("foe")) + BreakwaterVehicles._race_auto.spacing * s.get("foeLane"), 0.012, s.get("distance") - s.get("foe")]
		other.rotation = [0.0, -BreakwaterVehicles._race_auto.heading(s.get("foe")), 0.0]
		other.visible = s.get("foe") - s.get("distance") < 230.0 and s.get("foe") - s.get("distance") > -13.0
	
	func dispose():
		car.dispose()
		tag.dispose()
		otherTag.dispose()
		for n in [shadow, ghostShadow, spray]:
			n.geometry.dispose()
	
static func createVehicles(..._given: Array):
	return CreateVehicles.new()

## A thing the play wrote down as made by one of these, for a name elsewhere that holds it (clarity.gd asks).
static func made_(maker: String):
	match maker:
		"plate": return Plate.new()
		"createVehicles": return CreateVehicles.new()
	return null
