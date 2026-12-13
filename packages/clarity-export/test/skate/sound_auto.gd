class_name SkateSound
extends RefCounted
## Carried over from src/skate/sound.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what makeSkateSound().set / update / silence / dispose needs. The code that makes a clip's samples stayed behind: the exporter wrote the clips as files.
## A function that makes things is a class here; audio is the stand-in of clarity_audio.gd. Yours to change from here.


class MakeSkateSound:
	extends RefCounted
	var clips
	var hits
	var on
	var dead
	var wheels
	var air
	var steel
	var seq
	
	func _init():
		clips = {}
		hits = {}
		on = false
		dead = false
		seq = -1.0
	
	func clip(key, layers, loop = false):
		if clips.has(key):
			return clips.get(key)
		var hz = 24000.0
		var source = ClarityAudio.sound(null, {"name": "Afterglow / " + JS.str_(key), "sampleRate": hz})
		JS.put(clips, key, source)
		return source
	
	func quiet():
		for v in [wheels, air, steel]:
			JS.call_opt(v, "stop", [0.07])
		steel = null
		air = steel
		wheels = air
		for v in hits:
			JS.invoke(v, "stop", [0.06])
		hits.clear()
	
	func hit(name, layers, volume):
		var voice = clip(name, layers).play({"volume": volume})
		JS.put(hits, voice, true)
		JS.then_(voice.ended, func(): return hits.erase(voice))
	
	func update(s, paused):
		if not on or JS.truthy(paused) or JS.truthy(Clarity.hidden()) or dead:
			if JS.truthy(wheels) or JS.truthy(hits.size()):
				quiet()
			seq = s.get("eventId")
			return
		if ClarityAudio.state != "running":
			return
		if not JS.truthy(wheels):
			wheels = clip("urethane", [{"wave": "noise", "seed": 41.0, "time": 3.27, "highpass": 95.0, "filter": 820.0, "volume": 0.62}, {"wave": "triangle", "freq": 64.0, "time": 3.27, "volume": 0.15}, {"wave": "noise", "seed": 6.0, "time": 3.27, "highpass": 520.0, "filter": 1680.0, "volume": 0.18}], true).play({"loop": true, "volume": 0.0})
			air = clip("roof wind", [{"wave": "noise", "seed": 94.0, "time": 3.64, "highpass": 150.0, "filter": 2100.0, "volume": 0.5}], true).play({"loop": true, "volume": 0.16, "pan": -0.16})
			steel = clip("steel", [{"wave": "noise", "seed": 527.0, "time": 2.2, "highpass": 920.0, "filter": 4150.0, "volume": 0.49}, {"wave": "saw", "freq": 387.0, "time": 2.2, "filter": 1200.0, "volume": 0.11}], true).play({"loop": true, "volume": 0.0})
		wheels.volume = 0.018 if JS.truthy(s.get("airLength")) or JS.truthy(s.get("bail")) else (0.08 if JS.truthy(s.get("grind")) else 0.34 + 0.06 * absf(s.get("lean")))
		wheels.rate = s.get("speed") / 7.0 * (1.0 + 0.012 * sin(s.get("distance") * 7.0))
		air.volume = 0.14 + 0.045 * s.get("jump")
		steel.volume = 0.49 if JS.truthy(s.get("grind")) else 0.0
		if s.get("eventId") == seq:
			return
		seq = s.get("eventId")
		if s.get("event") == "seam":
			hit("expansion joint", [{"wave": "noise", "seed": 8.0, "time": 0.045, "attack": 0.001, "release": 0.043, "filter": 1400.0, "volume": 0.49}, {"wave": "noise", "seed": 6.0, "at": 0.048, "time": 0.042, "release": 0.04, "filter": 1100.0, "volume": 0.36}], 0.36)
		if s.get("event") == "pop":
			hit("tail snap", [{"wave": "noise", "seed": 36.0, "time": 0.083, "highpass": 790.0, "filter": 5500.0, "release": 0.078, "volume": 0.68}, {"wave": "triangle", "freq": [710.0, 188.0], "time": 0.072, "release": 0.064, "volume": 0.59}], 0.66)
		if s.get("event") == "land" or s.get("event") == "rail" or s.get("event") == "miss":
			hit("truck impact", [{"wave": "noise", "seed": 31.0, "time": 0.12, "filter": 2700.0, "release": 0.11, "volume": 0.63}, {"wave": "sine", "freq": [172.0, 61.0], "time": 0.12, "release": 0.108, "volume": 0.65}, {"wave": "noise", "seed": 99.0, "at": 0.043, "time": 0.062, "filter": 3400.0, "release": 0.059, "volume": 0.3}], 0.74 if s.get("event") == "miss" else 0.6)
	
	func set_(value):
		on = value
		if not JS.truthy(on):
			quiet()
			return
	
	func silence():
		quiet()
	
	func dispose():
		dead = true
		on = false
		quiet()
		clips.clear()
	
static func makeSkateSound():
	return MakeSkateSound.new()
