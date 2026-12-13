extends RefCounted
## Carried over from out/camera.js by the Clarity → Godot exporter (js2gd), rule by rule.
## The names are the JavaScript's own, so the two files read side by side. Yours to change from here.

func camera(ride, config, aspect, delta, memory):
	var side = memory.side
	var crane = memory.crane
	var portrait = maxf(0.0, minf(1.0, (1.22 - aspect) / 0.71))
	var cameraBlend = 1.0 if JS.truthy(config.soft) or JS.truthy(config.paused) or not JS.truthy(delta) else 1.0 - exp(-delta * 3.6)
	side += ((1.0 if config.angle == 1.0 else 0.0) - side) * cameraBlend
	crane += ((1.0 if config.angle == 2.0 else 0.0) - crane) * cameraBlend
	var sway = 0.0 if JS.truthy(config.soft) else 1.0
	var t = ride.time
	var follow = ride.x * 0.73
	var intro = maxf(0.0, 1.0 - ride.time / 2.65) if JS.truthy(ride.auto) and not JS.truthy(config.soft) and config.angle == 0.0 else 0.0
	var wide = crane + 0.85 * intro * intro * (3.0 - 2.0 * intro) * (1.0 - portrait * 0.56)
	var eye = [follow + 1.65 - 0.88 * portrait + side * (2.75 - 0.72 * portrait) + wide * (6.15 - 2.25 * portrait) + 0.12 * sin(t * 0.37) * sway, 2.03 + 0.19 * portrait - 0.65 * side + wide * (2.0 - 0.35 * portrait) + ride.jump * 0.29 + 0.029 * sin(ride.distance * 1.16) * sway, 4.25 + 0.77 * portrait - 1.48 * side + wide * 3.28]
	var look = [follow - 0.14 * portrait + 0.12 * ride.lean, 1.05 + 0.15 * portrait + 0.32 * ride.jump - 0.1 * side - 0.3 * wide, -1.4 + 0.56 * side - 1.32 * wide]
	var fov = 49.0 + portrait * 10.0 + side * 2.0 - wide * 2.0
	memory.side = side
	memory.crane = crane
	return {"eye": eye, "look": look, "fov": fov}
