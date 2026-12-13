extends SceneTree
## Holds the sound code as js2gd carried it (sound_auto.gd, written by the tool, not by hand) to the JavaScript: the
## same rides and the same switching on, pausing, off and on again and silencing as sound-trace.json, with the audio
## stand-in recording. Every play, stop and end must come at the same tick for the same clip with the same numbers,
## and every 10 ticks each voice must have the same volume, rate and pan.
##   godot --headless --path <project> --script res://skate/game/sound_test.gd

const TOLERANCE := 1.0e-9

func _init() -> void:
	var rules = load("res://skate/game/ride_auto.gd").new()
	var trace = JSON.parse_string(FileAccess.get_file_as_string("res://skate/game/sound-trace.json"))
	ClarityAudio.recording = true
	ClarityAudio.lengths = trace.lengths
	var failures := 0
	var total := 0
	for scenario in trace.scenarios:
		ClarityAudio.calls = []
		ClarityAudio.live = []
		ClarityAudio.clock = 0.0
		var sound = SkateSound.makeSkateSound()
		var s = rules.newRide(scenario.auto)
		var paused := false
		var next_event := 0
		var next_sample := 0
		var wrong := 0
		var compared := 0
		var worst := 0.0
		var first := ""
		for t in range(1, int(scenario.ticks) + 1):
			ClarityAudio.tick = t
			ClarityAudio.advance(t / 120.0)
			while next_event < scenario.events.size() and int(scenario.events[next_event].t) == t:
				var e: Dictionary = scenario.events[next_event]
				if e.has("steer"):
					s.steer = float(e.steer)
				elif rules.pop(s, e.pop) != bool(e.did):
					wrong += 1
					if first == "": first = "pop at tick %d" % t
				next_event += 1
			rules.tickRide(s, 1.0 / 120.0)
			for g in trace.toggles:
				if int(g.t) != t:
					continue
				match String(g["do"]):
					"on": sound.set_(true)
					"off": sound.set_(false)
					"pause": paused = true
					"resume": paused = false
					"silence": sound.silence()
			ClarityAudio.flush()
			sound.update(s, paused)
			ClarityAudio.flush()
			if t % 10 == 0 and next_sample < scenario.samples.size():
				var want: Array = scenario.samples[next_sample]
				next_sample += 1
				var voices: Array = want[1]
				compared += 1
				if voices.size() != ClarityAudio.live.size():
					wrong += 1
					if first == "": first = "tick %d: %d voices here, %d there" % [t, ClarityAudio.live.size(), voices.size()]
					continue
				for i in voices.size():
					var v = ClarityAudio.live[i]
					var w: Array = voices[i]
					var got := [v.volume, v.rate, v.pan]
					if v.sound.name != String(w[0]):
						wrong += 1
						if first == "": first = "tick %d: voice %d is \"%s\" here, \"%s\" there" % [t, i, v.sound.name, w[0]]
					for k in 3:
						var d: float = absf(float(got[k]) - float(w[k + 1])) / maxf(1.0, absf(float(w[k + 1])))
						compared += 1
						worst = maxf(worst, d)
						if d > TOLERANCE:
							wrong += 1
							if first == "": first = "tick %d: %s's %s is %s here, %s there" % [t, w[0], ["volume", "rate", "pan"][k], str(got[k]), str(w[k + 1])]
		sound.dispose()
		ClarityAudio.flush()
		# what it asked of audio, in order
		var mine: Array = ClarityAudio.calls
		var theirs: Array = scenario.calls
		if mine.size() != theirs.size():
			wrong += 1
			if first == "": first = "%d calls here, %d there" % [mine.size(), theirs.size()]
		for i in mini(mine.size(), theirs.size()):
			var a: Array = mine[i]
			var b: Array = theirs[i]
			compared += 1
			var same: bool = a.size() == b.size() and int(a[0]) == int(b[0]) and String(a[1]) == String(b[1]) and String(a[2]) == String(b[2])
			if same:
				for k in range(3, a.size()):
					if typeof(a[k]) == TYPE_BOOL or typeof(b[k]) == TYPE_BOOL:
						same = same and bool(a[k]) == bool(b[k])
					else:
						var d: float = absf(float(a[k]) - float(b[k]))
						worst = maxf(worst, d)
						same = same and d <= TOLERANCE
			if not same:
				wrong += 1
				if first == "": first = "call %d: %s here, %s there" % [i, str(a), str(b)]
		total += compared
		var plays := theirs.filter(func(c): return c[1] == "play").size()
		print("%s: %d plays, %d values and calls compared, %d differ; the largest gap is %s%s" % [scenario.name, plays, compared, wrong, String.num_scientific(worst), ("" if wrong == 0 else " — first: " + first)])
		if wrong > 0 or next_event != scenario.events.size():
			failures += 1
	print("SOUND: " + ("the sound code as the tool carried it asks of audio what the JavaScript asks (%d values and calls)" % total if failures == 0 else "%d of %d rides differ" % [failures, trace.scenarios.size()]))
	quit(0 if failures == 0 else 1)
