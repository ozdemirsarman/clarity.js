extends RefCounted
## Carried over from src/skate/ride.js by the Clarity → Godot exporter (js2gd), rule by rule.
## The names are the JavaScript's own, so the two files read side by side. Yours to change from here.

var length = 72.0
var gaps = [[21.0, 23.15], [56.0, 58.5]]
var rail = {"x": 1.42, "start": 37.0, "end": 47.0, "height": 0.42}

func clamp_(value, low, high):
	return maxf(low, minf(high, value))

func wave(phase):
	return 4.0 * phase * (1.0 - phase)

func newRide(auto = true):
	return {"auto": auto, "time": 0.0, "distance": 5.0, "x": 0.0, "lean": 0.0, "speed": 7.1, "ground": 0.0, "jump": 0.0, "air": 0.0, "trick": "", "push": 0.0, "land": 0.0, "grind": 0.0, "airTime": 0.0, "airLength": 0.0, "takeoff": 0.0, "steer": 0.0, "bail": 0.0, "bailAt": 0.0, "railFrom": 0.0, "lastAuto": "", "score": 0.0, "cleared": 0.0, "grinds": 0.0, "event": "", "eventId": 0.0, "eventTime": -10.0, "label": "", "lastSeam": -1.0}

func signal_(s, cue, label):
	s.event = cue
	s.label = label
	s.eventId += 1.0
	s.eventTime = s.time

func pop(s, style):
	if s.airLength != 0.0 or s.bail != 0.0 or s.land > 0.84:
		return false
	s.airTime = 0.0
	s.air = 0.0
	s.airLength = 1.04 if style == "kickflip" else 0.94
	s.takeoff = s.ground
	s.trick = "kickflip" if style == "kickflip" else "ollie"
	s.grind = 0.0
	s.ground = 0.0
	s.push = 0.0
	signal_(s, "pop", s.trick)
	return true

func nextFeature(distance):
	var position = fmod(distance, length)
	if position < 21.0:
		return {"kind": "gap", "meters": 21.0 - position}
	if position < 23.15:
		return {"kind": "gap", "meters": 0.0}
	if position < 37.0:
		return {"kind": "rail", "meters": 37.0 - position}
	if position < 47.0:
		return {"kind": "rail", "meters": 0.0}
	if position < 56.0:
		return {"kind": "gap", "meters": 56.0 - position}
	if position < 58.5:
		return {"kind": "gap", "meters": 0.0}
	return {"kind": "gap", "meters": 93.0 - position}

func pilot(s, p, lap):
	var target = rail.x if p > 25.0 and p < 47.8 else 0.57 * sin(s.distance * 0.13)
	s.steer = clamp_((target - s.x) * 1.95, -1.0, 1.0)
	var which = ""
	var style = "ollie"
	if p > 18.2 and p < 20.8:
		which = "first"
		style = "kickflip"
	if p > 33.1 and p < 36.8:
		which = "rail"
	if p > 53.6 and p < 55.9:
		which = "last"
		style = "kickflip" if fmod(lap, 2.0) != 0.0 else "ollie"
	if which != "" and s.lastAuto != JS.str_(lap) + which and pop(s, style):
		s.lastAuto = JS.str_(lap) + which

func miss(s, label = "miss"):
	s.bail = 0.72
	s.bailAt = s.distance
	s.airLength = 0.0
	s.grind = 0.0
	s.push = 0.0
	s.trick = ""
	s.score = 0.0
	signal_(s, "miss", label)

func tickRide(s, dt):
	s.time += dt
	if s.bail > 0.0:
		s.bail = maxf(0.0, s.bail - dt)
		s.jump = -0.62 * pow(1.0 - s.bail / 0.72, 2.0)
		if s.bail == 0.0:
			s.distance = s.bailAt - 7.0
			s.jump = 0.0
			s.ground = 0.0
			s.x = 0.0
			s.lean = 0.0
			s.land = 0.55
		return
	var p = fmod(s.distance, length)
	var lap = floorf(s.distance / length)
	if JS.truthy(s.auto):
		pilot(s, p, lap)
	var previous = s.distance
	s.speed = 7.15 + 0.3 * sin(s.distance * 0.063)
	s.distance += s.speed * dt
	var track = fmod(s.distance, length)
	var targetLean = 0.0 if s.grind != 0.0 else s.steer
	s.lean += (targetLean - s.lean) * (1.0 - exp(-dt * 8.5))
	s.x = clamp_(s.x + s.lean * 4.3 * dt, -1.93, 1.93)
	s.land = maxf(0.0, s.land - dt * 2.9)
	if s.grind != 0.0:
		s.x += (rail.x - s.x) * minf(1.0, dt * 18.0)
		if track >= rail.end or track < rail.start:
			s.ground = rail.height
			pop(s, "ollie")
			s.score += floorf((s.distance - s.railFrom) * 20.0 + 0.5)
			s.grinds += 1.0
			signal_(s, "railout", "railout")
	if s.airLength != 0.0:
		s.airTime += dt
		s.air = clamp_(s.airTime / s.airLength, 0.0, 1.0)
		var h = (1.08 if s.trick == "kickflip" else 0.92) * wave(s.air) + s.takeoff * (1.0 - s.air)
		s.jump = h
		if s.air > 0.52 and h <= rail.height and track >= rail.start and track < rail.end - 0.35 and absf(s.x - rail.x) < 0.43:
			s.grind = 1.0
			s.airLength = 0.0
			s.air = 0.0
			s.jump = 0.0
			s.ground = rail.height
			s.trick = "grind"
			s.railFrom = s.distance
			signal_(s, "rail", "rail")
		elif s.air >= 1.0:
			if gaps.any(func(p0_): return track >= p0_[0] and track < p0_[1]):
				miss(s)
				return
			var style = s.trick
			s.score += 120.0 if style == "kickflip" else 60.0
			s.trick = ""
			s.air = 0.0
			s.airLength = 0.0
			s.jump = 0.0
			s.ground = 0.0
			s.land = 1.0
			signal_(s, "land", "flipland" if style == "kickflip" else "ollieland")
	if s.grind == 0.0 and s.airLength == 0.0 and track >= rail.start and track < rail.end - 0.2 and absf(s.x - rail.x) < 0.15:
		miss(s, "railmiss")
		return
	for each1_ in gaps:
		var start = each1_[0]
		var end = each1_[1]
		if track >= start and track < end and s.airLength == 0.0:
			miss(s)
			return
		if previous < lap * length + end and s.distance >= lap * length + end:
			s.cleared += 1.0
			s.score += 80.0
	var phase = fmod(s.distance + 3.0, 13.0) / 13.0
	s.push = phase / 0.35 if s.airLength == 0.0 and s.grind == 0.0 and s.land < 0.2 and phase < 0.35 else 0.0
	var seam = floorf(s.distance / 4.8)
	if seam != s.lastSeam:
		s.lastSeam = seam
		if s.airLength == 0.0 and s.grind == 0.0 and s.time - s.eventTime > 0.4:
			s.event = "seam"
			s.eventId += 1.0
