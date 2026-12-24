class_name BorealStage
extends RefCounted
## Carried over from src/boreal/stage.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what createStage().root / update / dispose needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.


class CreateStage:
	extends RefCounted
	var sky
	var shore
	var root
	var old
	var arrival
	var phase
	
	func _init():
		sky = BorealSky.createAurora()
		shore = BorealShore.createShore()
		root = Clarity.node().add(sky.root, shore.root)
		old = 0.0
		arrival = -100.0
		phase = 0.0
	
	func update(s, api):
		if s.get("action") != old:
			arrival = s.get("time")
			old = s.get("action")
		var age = s.get("time") - arrival
		var boost = pow(sin(PI * age / 9.0), 0.7) if age < 9.0 else 0.0
		phase += s.get("dt") * (1.0 + boost * 1.7)
		var yaw = s.get("yaw") * 0.205
		var p = 0.192 + s.get("pitch") * 0.079
		BorealGraphics.view(api, s.get("aspect"), (59.0 + 13.0 * maxf(0.0, 1.0 - s.get("aspect")) / 0.55) / s.get("zoom"), [0.0, 1.6, 0.0], [sin(yaw) * cos(p), 1.6 + sin(p), -cos(yaw) * cos(p)])
		var state = JS.merged(s, {"time": phase, "formation": s.get("preset"), "intensity": minf(1.4, 0.05 + s.get("level") * 0.94 + 0.56 * boost)})
		sky.update(state)
		shore.update(state)
		return ("Güneş atımı gölün üzerinde" if JS.truthy(s.get("tr")) else "Solar pulse over the lake") if boost > 0.1 else ""
	
	func dispose():
		sky.dispose()
		shore.dispose()
	
static func createStage():
	return CreateStage.new()
