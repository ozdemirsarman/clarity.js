class_name BorealGraphics
extends RefCounted
## Carried over from src/exhibit/graphics.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what view().* needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.


static func view(api, aspect, fov, eye, target, far = 270.0):
	if absf(api.get("camera").aspect - aspect) > 0.0001 or absf(api.get("camera").fov - fov) > 0.0001:
		api.get("camera").perspective(fov, aspect, 0.04, far)
	api.get("camera").place(eye, target)
