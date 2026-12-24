extends RefCounted
## Carried over from src/breakwater/race.js by the Clarity → Godot exporter (js2gd), rule by rule.
## The names are the JavaScript's own, so the two files read side by side. Yours to change from here.

var length = 1000.0
var spacing = 3.45
var sections = ["Dockyards", "Signal Bridge", "Outer Light"]
var services = [{"start": 108.0, "lane": -1.0, "speed": 12.4}, {"start": 505.0, "lane": 0.0, "speed": 10.3}]
var caps = [0.0, 62.0, 104.0, 148.0, 191.0, 232.0, 266.0]
var pull = [0.0, 24.0, 22.0, 18.0, 13.0, 10.0, 7.5]

func center(d):
	return 7.0 * sin(d / 105.0) + 13.0 * sin(d / 270.0)

func heading(d):
	return atan(7.0 / 105.0 * cos(d / 105.0) + 13.0 / 270.0 * cos(d / 270.0))

func sector(d):
	return 0.0 if d < 350.0 else (1.0 if d < 690.0 else 2.0)

func approaching(s):
	var cars = s.traffic.filter(func(v): return v.d > s.distance - 1.0 and v.d - s.distance < 100.0)
	return JS.or_(JS.find(cars, func(v): return v.lane == s.lane), JS.at(cars, 0.0))

func rpm(s):
	return 0.19 + 0.014 * sin(s.time * 7.0) if s.phase == "ready" or s.phase == "countdown" else minf(1.0, 0.25 + 0.75 * s.speed / caps[int(s.gear)])

func band(r):
	return "perfect" if r >= 0.875 and r <= 0.958 else ("late" if r > 0.958 else "early")

func clockText(t):
	return JS.str_(floorf(t / 60.0)) + ":" + JS.str_(JS.pad_start(JS.fixed(fmod(t, 60.0), 2.0), 5.0, "0")) if JS.finite(t) else "—"

func newRun(best = null, soft = false):
	return {"phase": "ready", "time": 0.0, "elapsed": 0.0, "countdown": 0.0, "gear": 1.0, "speed": 0.0, "distance": 0.0, "foe": 2.4, "foeTime": null, "lane": 0.0, "x": 0.0, "foeLane": 1.0, "traffic": services.map(func(v): return {"d": v.start, "lane": v.lane}), "flash": 0.0, "lock": 0.0, "contact": 0.0, "perfect": 0.0, "draft": 0.0, "shifts": 0.0, "feedback": "", "feedbackLeft": 0.0, "best": best, "won": false, "soft": soft}

func ignite(s):
	if s.phase != "ready" and s.phase != "finish":
		return s
	return JS.merged(newRun(s.best, s.soft), {"phase": "countdown", "countdown": 2.7})

func steer(s, dx):
	if s.phase != "run":
		return s
	return JS.merged(s, {"lane": minf(1.0, maxf(-1.0, s.lane + signf(dx)))})

func shift(s, dir = 1.0):
	if s.phase != "run" or s.lock > 0.0 or s.gear + dir < 1.0 or s.gear + dir > 6.0:
		return s
	if dir < 0.0 and s.speed > caps[int(s.gear - 1.0)] * 0.97:
		return JS.merged(s, {"feedback": "Too fast to downshift", "feedbackLeft": 1.1})
	var quality = band(rpm(s)) if dir > 0.0 else "down"
	var perfect = quality == "perfect"
	return JS.merged(s, {"gear": s.gear + dir, "shifts": s.shifts + 1.0, "perfect": s.perfect + float(perfect), "flash": 0.48 if perfect else 0.15, "speed": s.speed + (5.0 if perfect else (-minf(s.speed * 0.11, 6.0) if quality == "early" else 0.0)), "lock": 0.12 if perfect else (0.53 if quality == "early" else 0.27), "feedback": {"perfect": "Perfect shift", "early": "Early shift", "late": "Late shift", "down": "Downshift"}[quality], "feedbackLeft": 1.12})

func simulate(s, dt):
	s.time += dt
	if s.phase == "countdown":
		s.countdown -= dt
		if s.countdown <= 0.0:
			s.phase = "run"
			s.feedback = "Go"
			s.feedbackLeft = 0.84
		return
	if s.phase != "run":
		return
	var previous = s.distance
	s.elapsed += dt
	for i in range(0, s.traffic.size()):
		s.traffic[i].d = services[i].start + services[i].speed * s.elapsed
	s.lock = maxf(0.0, s.lock - dt)
	s.flash = maxf(0.0, s.flash - dt)
	s.contact = maxf(0.0, s.contact - dt)
	s.feedbackLeft -= dt
	s.x += (s.lane * spacing - s.x) * (1.0 - exp(-dt * 5.7))
	var gap = s.foe - s.distance
	var lateral = absf(s.foeLane * spacing - s.x)
	var inWake = gap > 4.0 and gap < 35.0 and lateral < 1.55
	s.draft += (float(inWake) - s.draft) * (1.0 - exp(-dt * 2.8))
	var torque = 0.78 + 0.22 * sin(PI * minf(1.0, s.speed / caps[int(s.gear)]))
	if s.lock == 0.0:
		s.speed = minf(caps[int(s.gear)], s.speed + (pull[int(s.gear)] * torque + 5.2 * s.draft) * dt)
	s.distance += s.speed / 3.6 * dt
	var vFoe = 58.4 * (1.0 - exp(-s.elapsed / 6.15)) + 0.22 * sin(s.elapsed * 0.9)
	s.foe += vFoe * dt
	if s.foe >= length and s.foeTime == null:
		s.foeTime = s.elapsed - (s.foe - length) / vFoe
	if s.contact == 0.0 and s.distance < s.foe and gap < 4.1 and gap > 1.0 and lateral < 1.4:
		s.speed = maxf(0.0, minf(s.speed * 0.91, vFoe * 3.6 - 3.0))
		s.distance = minf(s.distance, s.foe - 3.85)
		s.feedback = "Pull out to pass"
		s.feedbackLeft = 1.15
		s.contact = 0.75
	for i in range(0, s.traffic.size()):
		var car = s.traffic[i]
		var clearance = car.d - s.distance
		if absf(s.x - spacing * car.lane) >= 1.65 or clearance < 0.0 or clearance > 4.85:
			continue
		s.distance = minf(s.distance, car.d - 4.85)
		s.speed = minf(s.speed, services[i].speed * 3.6)
		if s.contact <= 0.0:
			s.contact = 0.86
			s.feedback = "Service vehicle · change lane"
			s.feedbackLeft = 1.25
	if s.distance >= length:
		s.elapsed -= dt * (s.distance - length) / maxf(0.0001, s.distance - previous)
		s.won = s.foeTime == null or s.elapsed < s.foeTime
		s.phase = "finish"
		s.distance = length
		s.best = s.elapsed if s.best == null else minf(s.elapsed, s.best)

func tick(prev, delta):
	var s = JS.merged(prev, {"traffic": prev.traffic.map(func(car): return JS.merged(car, {}))})
	var remaining = minf(0.25, maxf(0.0, delta))
	while remaining > 1e-8:
		var dt = minf(remaining, 1.0 / 90.0)
		simulate(s, dt)
		remaining -= dt
	return s
