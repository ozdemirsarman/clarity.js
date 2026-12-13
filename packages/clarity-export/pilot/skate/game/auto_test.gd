extends SceneTree
## Holds the rules as js2gd carried them (ride_auto.gd, written by the tool, not by hand) to the JavaScript:
## the same inputs as rules-trace.json, every sampled value compared by its JavaScript name.
##   godot --headless --path <project> --script res://skate/game/auto_test.gd

const TOLERANCE := 1.0e-6

func _init() -> void:
	var rules = load("res://skate/game/ride_auto.gd").new()
	var trace = JSON.parse_string(FileAccess.get_file_as_string("res://skate/game/rules-trace.json"))
	var failures := 0
	var total := 0
	for scenario in trace.scenarios:
		var s = rules.newRide(scenario.auto)
		var next_event := 0
		var next_sample := 0
		var worst := 0.0
		var wrong := 0
		var compared := 0
		var first := ""
		for t in range(1, int(scenario.ticks) + 1):
			while next_event < scenario.events.size() and int(scenario.events[next_event].t) == t:
				var e: Dictionary = scenario.events[next_event]
				if e.has("steer"):
					s.steer = float(e.steer)
				elif rules.pop(s, e.pop) != bool(e.did):
					wrong += 1
					if first == "": first = "pop at tick %d" % t
				next_event += 1
			rules.tickRide(s, 1.0 / 120.0)
			if next_sample < scenario.samples.size() and int(scenario.samples[next_sample].t) == t:
				var want: Dictionary = scenario.samples[next_sample]
				for i in trace.fields.numbers.size():
					var got := float(s[trace.fields.numbers[i]])
					var d: float = absf(got - float(want.n[i])) / maxf(1.0, absf(float(want.n[i])))
					compared += 1
					worst = maxf(worst, d)
					if d > TOLERANCE:
						wrong += 1
						if first == "": first = "%s at tick %d: %s here, %s there" % [trace.fields.numbers[i], t, str(got), str(want.n[i])]
				for i in trace.fields.strings.size():
					compared += 1
					if String(s[trace.fields.strings[i]]) != String(want.s[i]):
						wrong += 1
						if first == "": first = "%s at tick %d: '%s' here, '%s' there" % [trace.fields.strings[i], t, s[trace.fields.strings[i]], want.s[i]]
				var feature = rules.nextFeature(s.distance)
				if feature.kind != want.next[0] or absf(feature.meters - float(want.next[1])) > TOLERANCE:
					wrong += 1
				next_sample += 1
		total += compared
		print("%s: %d values compared, %d differ; the largest gap is %s%s" % [scenario.name, compared, wrong, String.num_scientific(worst), ("" if wrong == 0 else " — first: " + first)])
		if wrong > 0 or next_sample != scenario.samples.size():
			failures += 1
	print("AUTO: " + ("the rules as the tool carried them do what the JavaScript does (%d values)" % total if failures == 0 else "%d of %d rides differ" % [failures, trace.scenarios.size()]))
	quit(0 if failures == 0 else 1)
