class_name BorealSky
extends RefCounted
## Carried over from src/boreal/sky.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what createAurora().root / update / dispose needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.
## What createAurora() holds (root, noise, weather, shell, glow, pleats) is taken as the play wrote it down (made.json): their making hangs on what the code that builds the meshes worked out, and that code is not carried.


class CreateAurora:
	extends RefCounted
	var root
	var noise
	var weather
	var shell
	var glow
	var pleats
	
	func _init(..._given: Array):
		var made_ = Clarity.made("sky.js#createAurora", self)
		root = made_.closure.get("root")
		noise = made_.closure.get("noise")
		weather = made_.closure.get("weather")
		shell = made_.closure.get("shell")
		glow = made_.closure.get("glow")
		pleats = made_.closure.get("pleats")
	
	func update(s):
		weather.value = [JS.or_null(s.get("time"), 0.0), JS.or_null(s.get("formation"), 0.0), JS.or_null(s.get("intensity"), 0.74), 0.0]
	
	func dispose():
		shell.dispose()
		pleats.dispose()
		glow.dispose()
		noise.dispose()
	
static func createAurora(..._given: Array):
	return CreateAurora.new()

## A thing the play wrote down as made by one of these, for a name elsewhere that holds it (clarity.gd asks).
static func made_(maker: String):
	match maker:
		"createAurora": return CreateAurora.new()
	return null
