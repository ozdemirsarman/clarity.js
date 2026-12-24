class_name BorealSound
extends RefCounted
## Carried over from src/exhibit/sound.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what makeSound().set / cue / update / quiet / dispose needs. The code that makes a clip's samples stayed behind: the exporter wrote the clips as files.
## A function that makes things is a class here; audio is the stand-in of clarity_audio.gd. Yours to change from here.

static var recipes = {"bestiary": [71.0, 390.0, 1450.0, 0.19], "boreal": [89.0, 880.0, 3850.0, 0.25], "ember": [110.0, 215.0, 1080.0, 0.12], "bellwater": [130.81, 460.0, 1950.0, 0.16], "sounding": [55.0, 610.0, 3000.0, 0.46], "orchard": [174.61, 620.0, 2500.0, 0.18], "orrery": [98.0, 320.0, 1200.0, 0.19], "pixel": [146.83, 450.0, 1540.0, 0.13]}

class MakeSound:
	extends RefCounted
	var id
	var f
	var lo
	var hi
	var air
	var cache
	var beds
	var voices
	var rate
	var enabled
	var paused
	var dead
	var epoch
	var lastBeat
	var printAction
	var printStart
	
	func _init(id):
		self.id = id
		var t0_ = BorealSound.recipes.get(id)
		f = t0_[0]
		lo = t0_[1]
		hi = t0_[2]
		air = t0_[3]
		cache = {}
		beds = []
		voices = {}
		rate = 22050.0
		enabled = false
		paused = false
		dead = false
		epoch = 0.0
		lastBeat = -1.0
		printAction = 0.0
		printStart = -INF
	
	func clip(key, layers, loop = false):
		if cache.has(key):
			return cache.get(key)
		var value = ClarityAudio.sound(null, {"name": JS.str_(id) + " / " + JS.str_(key), "sampleRate": rate})
		JS.put(cache, key, value)
		return value
	
	func quiet():
		for v in JS.splice(beds, 0.0):
			JS.invoke(v, "stop", [0.1])
		for v in voices:
			JS.invoke(v, "stop", [0.1])
		voices.clear()
		lastBeat = -1.0
	
	func start():
		if dead or not enabled or paused or JS.truthy(Clarity.hidden()) or ClarityAudio.state != "running" or beds.size() != 0.0:
			return
		beds.append(clip("air", [{"wave": "noise", "seed": 178.0, "time": 4.9, "filter": hi, "highpass": lo, "volume": air}, {"wave": "noise", "seed": 88.0, "time": 4.9, "filter": lo, "volume": 0.32}], true).play({"loop": true, "volume": 0.31, "pan": -0.2, "fadeIn": 0.42}))
		beds.append(clip("resonance", [{"wave": "sine", "freq": f * 0.5, "time": 4.55, "volume": 0.2}, {"wave": "sine", "freq": f * 0.75, "time": 4.55, "volume": 0.069}], true).play({"loop": true, "volume": 0.19, "pan": 0.2, "fadeIn": 0.65}))
	
	func note(key, layers, vol, pan = 0.0):
		if not enabled or paused or dead or ClarityAudio.state != "running":
			return
		var v = clip(key, layers).play({"volume": vol, "pan": pan})
		JS.put(voices, v, true)
		JS.then_(v.ended, func(): return voices.erase(v))
	
	func cue(p):
		var base = f * [1.0, 1.25, 1.5][int(fmod(p, 3.0))]
		var physical = id == "pixel" or id == "ember" or id == "bellwater"
		note("cue" + JS.str_(p), [{"wave": "triangle" if physical else "sine", "freq": [base * 2.02, base * 2.0], "time": 1.22, "attack": 0.012, "release": 1.05, "volume": 0.41}, {"wave": "sine", "freq": base * 3.0, "time": 1.8, "at": 0.09, "attack": 0.06, "release": 1.5, "volume": 0.17}, {"wave": "noise", "seed": 25.0, "filter": 1450.0, "time": 0.19, "attack": 0.006, "release": 0.17, "volume": 0.43 if physical else 0.15}], 0.53)
	
	func update(s):
		if dead:
			return
		paused = JS.or_(s.get("paused"), Clarity.hidden())
		if JS.truthy(paused) or not enabled:
			if beds.size() != 0.0 or JS.truthy(voices.size()):
				quiet()
			return
		start()
		if beds.size() != 0.0:
			beds[0].volume = 0.17 + s.get("level") * 0.33
			beds[1].volume = 0.13 + s.get("level") * 0.065
		if id == "pixel" and s.get("action") != printAction:
			printAction = s.get("action")
			printStart = s.get("time")
		var pulse = id == "ember" and fmod(s.get("action"), 2.0) == 1.0
		var printer = id == "pixel" and s.get("time") - printStart < 8.2
		if pulse or printer:
			var beat = floorf(s.get("time") / (0.48 if pulse else 0.73))
			if beat != lastBeat:
				lastBeat = beat
				var j = fmod(beat, 8.0)
				var mul = [1.0, 1.5, 1.25, 1.875, 1.0, 1.25, 1.5, 1.125][int(j)]
				note("phrase" + JS.str_(j), [{"wave": "triangle" if pulse else "sine", "freq": f * 2.0 * mul, "time": 0.52, "attack": 0.015, "release": 0.45, "volume": 0.4}, {"wave": "noise", "seed": j + 80.0, "time": 0.036, "filter": 1100.0, "volume": 0.26, "release": 0.034}], 0.41, (fmod(j, 3.0) - 1.0) * 0.23)
	
	func set_(v):
		enabled = v
		epoch += 1.0
		var version = epoch
		if not JS.truthy(v):
			quiet()
			return
		if version == epoch:
			start()
	
	func dispose():
		dead = true
		enabled = false
		epoch += 1.0
		quiet()
		cache.clear()
	
static func makeSound(id):
	return MakeSound.new(id)
