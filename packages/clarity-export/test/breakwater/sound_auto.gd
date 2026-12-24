class_name BreakwaterSound
extends RefCounted
## Carried over from src/breakwater/sound.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what makeAudio().toggle / update / dispose needs. The code that makes a clip's samples stayed behind: the exporter wrote the clips as files.
## A function that makes things is a class here; audio is the stand-in of clarity_audio.gd. Yours to change from here.

static var _race_auto = preload("res://breakwater/game/race_auto.gd").new()


class MakeAudio:
	extends RefCounted
	var allowed
	var closed
	var motor
	var wind
	var lastGear
	var lastCue
	var clips
	var voices
	
	func _init():
		allowed = false
		closed = false
		lastGear = 1.0
		lastCue = ""
		clips = {}
		voices = {}
	
	func clip(name, layers, loop = false):
		if not clips.has(name):
			var rate = 22050.0
			JS.put(clips, name, ClarityAudio.sound(null, {"name": name, "sampleRate": rate}))
		return clips.get(name)
	
	func stop():
		JS.call_opt(motor, "stop", [0.08])
		JS.call_opt(wind, "stop", [0.12])
		wind = null
		motor = wind
		for v in voices:
			JS.invoke(v, "stop", [0.07])
		voices.clear()
	
	func hit(name, layers, v):
		var x = clip(name, layers).play({"volume": v})
		JS.put(voices, x, true)
		JS.then_(x.ended, func(): return voices.erase(x))
	
	func toggle(v):
		allowed = v
		if JS.truthy(v):
			pass
		else:
			stop()
	
	func update(s, paused):
		if not JS.truthy(allowed) or closed or JS.truthy(Clarity.hidden()) or JS.truthy(paused):
			if JS.truthy(motor):
				stop()
			return
		if ClarityAudio.state != "running":
			return
		if not JS.truthy(motor):
			motor = clip("Coupe engine", [{"wave": "saw", "freq": 42.0, "time": 2.0, "filter": 430.0, "volume": 0.19}, {"wave": "triangle", "freq": 63.0, "time": 2.0, "volume": 0.38}, {"wave": "sine", "freq": 84.0, "time": 2.0, "volume": 0.39}, {"wave": "saw", "freq": 126.0, "time": 2.0, "filter": 580.0, "volume": 0.075}, {"wave": "noise", "seed": 58.0, "filter": 430.0, "time": 2.0, "volume": 0.12}], true).play({"loop": true, "volume": 0.0})
		if not JS.truthy(wind):
			wind = clip("Rain on wet tarmac", [{"wave": "noise", "seed": 25.0, "filter": 3000.0, "highpass": 490.0, "time": 2.8, "volume": 0.29}], true).play({"loop": true, "volume": 0.0})
		var rev = 0.28 if s.get("phase") == "finish" else BreakwaterSound._race_auto.rpm(s)
		motor.rate = 0.67 + 2.8 * rev
		motor.volume = 0.25 + 0.28 * rev
		wind.volume = 0.09 + s.get("speed") * 0.0011
		if lastGear != s.get("gear") and s.get("phase") == "run":
			hit("Transmission", [{"wave": "noise", "seed": 8.0, "filter": 1300.0, "time": 0.12, "attack": 0.004, "release": 0.09, "volume": 0.45}, {"wave": "sine", "freq": [170.0, 51.0], "time": 0.14, "release": 0.12, "volume": 0.62}], 0.38)
		var cue = JS.str_(ceilf(s.get("countdown"))) if s.get("phase") == "countdown" else s.get("phase")
		if cue != lastCue and (s.get("phase") == "countdown" or s.get("phase") == "run"):
			var f = 880.0 if s.get("phase") == "run" else 440.0
			hit("Timing lamp " + JS.str_(f), [{"wave": "sine", "freq": f, "time": 0.12, "release": 0.08, "volume": 0.4}], 0.35)
		lastGear = s.get("gear")
		lastCue = cue
	
	func dispose():
		closed = true
		stop()
		clips.clear()
	
static func makeAudio():
	return MakeAudio.new()
