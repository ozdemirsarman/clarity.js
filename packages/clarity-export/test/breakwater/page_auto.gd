class_name BreakwaterPage
extends RefCounted
## Carried over from src/breakwater/Experience.clarity by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what Experience().* needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.

static var _race_auto = preload("res://breakwater/game/race_auto.gd").new()


class Experience_:
	extends RefCounted
	var sound
	var motion
	var slots
	var s
	var muted
	var paused
	var graphics
	var cover
	var gpu
	var stop
	var previousFocus
	
	func _init():
		sound = BreakwaterSound.makeAudio()
		motion = ClarityPage.media("(prefers-reduced-motion: reduce)")
		slots = JS.times(20.0, func(unused_, i): return i)
		s = BreakwaterPage._race_auto.newRun(readBest(), motion.matches)
		muted = true
		paused = false
		graphics = "loading"
		cover = JS.str_(BreakwaterExhibits.BASE) + "covers/breakwater-run.webp"
		gpu = ClarityPage.Query.new(ClarityPage.location.search).has("gpu")
	
	func readBest():
		var t = JS.num(JS.store_get("clarity.breakwater.pb.1"))
		return t if JS.finite(t) and t > 0.0 else null
	
	func stage():
		return BreakwaterPage._race_auto.sector(s.distance)
	
	func rev():
		return BreakwaterPage._race_auto.rpm(s)
	
	func service():
		return BreakwaterPage._race_auto.approaching(s)
	
	func shiftNow():
		return s.phase == "run" and s.gear < 6.0 and rev() >= 0.875 and rev() <= 0.958
	
	func running():
		return s.phase == "run" or s.phase == "countdown"
	
	func start():
		if graphics != "ready":
			return
		s = BreakwaterPage._race_auto.ignite(s)
		paused = false
		JS.call_opt(ClarityPage.query(".bw"), "focus", [{"preventScroll": true}])
	
	func change(dir):
		if not paused:
			s = BreakwaterPage._race_auto.shift(s, dir)
	
	func lane(dir):
		if not paused:
			s = BreakwaterPage._race_auto.steer(s, dir)
	
	func freeze():
		if JS.truthy(running()):
			paused = not paused
	
	func mute():
		muted = not muted
		sound.toggle(not muted)
	
	func notes():
		var dialog = ClarityPage.query(".bw-notes")
		previousFocus = ClarityPage.focused()
		if JS.truthy(running()):
			paused = true
		JS.call_opt(dialog, "showModal", [])
	
	func closeNotes():
		JS.call_opt(ClarityPage.query(".bw-notes"), "close", [])
		JS.call_opt(previousFocus, "focus", [])
	
	func keys(e):
		if JS.truthy(e.get("metaKey")) or JS.truthy(e.get("altKey")) or JS.truthy(e.get("ctrlKey")) or JS.truthy(ClarityPage.query(".bw-notes[open]")):
			return
		var k = JS.str_(e.get("key")).to_lower()
		if (k == " " or k == "enter") and JS.truthy(e.get("target").closest("button")):
			return
		if not [" ", "enter", "arrowup", "arrowdown", "arrowleft", "arrowright", "a", "d", "w", "s", "p", "r", "escape"].has(k):
			return
		e.preventDefault()
		if JS.truthy(e.get("repeat")):
			return
		if k == "p" or k == "escape":
			freeze()
		elif paused:
			if k == "enter":
				freeze()
		elif not JS.truthy(running()):
			if k == " " or k == "enter" or k == "r":
				start()
		elif k == " " or k == "arrowup" or k == "w":
			change(1.0)
		elif k == "arrowdown" or k == "s":
			change(-1.0)
		elif k == "arrowleft" or k == "a":
			lane(-1.0)
		elif k == "arrowright" or k == "d":
			lane(1.0)
	
	func visibility():
		if JS.truthy(Clarity.hidden()) and JS.truthy(running()):
			paused = true
	
	func preference(e):
		s = JS.merged(s, {"soft": e.get("matches")})
	
	func step_(dt):
		if not paused and not JS.truthy(Clarity.hidden()):
			var p = s.phase
			s = BreakwaterPage._race_auto.tick(s, dt)
			if p == "run" and s.phase == "finish":
				JS.store_set("clarity.breakwater.pb.1", JS.str_(s.best))
		sound.update(s, paused)
	
	func mount():
		stop = Clarity.frame(step_)
		ClarityPage.listen("window", "keydown", keys)
		ClarityPage.listen("document", "visibilitychange", visibility)
		motion.addEventListener("change", preference)
	
	func cleanup():
		JS.call_value(stop, [])
		sound.dispose()
		ClarityPage.unlisten("window", "keydown", keys)
		ClarityPage.unlisten("document", "visibilitychange", visibility)
		motion.removeEventListener("change", preference)
	
	func props(given):
		pass
	
	func bind_0():
		return s.phase
	
	func bind_1():
		return floorf(s.distance + 0.5)
	
	func bind_2():
		return s.gear
	
	func bind_3():
		return s.lane
	
	func bind_4():
		return JS.fixed(rev(), 3.0)
	
	func bind_5():
		return "yes" if paused else "no"
	
	func given_0_onGraphics(value):
		graphics = "ready" if JS.truthy(value) else "unavailable"
	
	func child_0():
		return {"picture": s, "onGraphics": given_0_onGraphics}
	
	func bind_6():
		return graphics != "ready"
	
	func bind_7():
		return cover
	
	func on_0(e):
		notes()
	
	func bind_8():
		return BreakwaterPage._race_auto.sections[int(stage())]
	
	func bind_9():
		return floorf(s.distance + 0.5)
	
	func bind_10():
		return "width:" + JS.str_(minf(100.0, s.distance / 10.0)) + "%"
	
	func bind_11():
		return floorf(s.distance + 0.5)
	
	func bind_12():
		return "false" if muted else "true"
	
	func on_1(e):
		mute()
	
	func bind_13():
		return "Sound off" if muted else "Sound on"
	
	func bind_14():
		return running()
	
	func on_2(e):
		freeze()
	
	func bind_15():
		return "Resume" if paused else "Pause"
	
	func bind_16():
		return s.phase == "ready"
	
	func bind_17():
		return s.phase == "ready"
	
	func bind_18():
		return s.phase == "ready"
	
	func bind_19():
		return s.phase == "ready"
	
	func bind_20():
		return s.phase == "ready"
	
	func bind_21():
		return s.phase == "ready"
	
	func bind_22():
		return s.phase == "ready"
	
	func bind_23():
		return s.phase == "ready"
	
	func bind_24():
		return s.phase == "ready" and graphics == "unavailable"
	
	func bind_25():
		return s.phase == "ready" and graphics != "unavailable"
	
	func bind_26():
		return graphics != "ready"
	
	func on_3(e):
		start()
	
	func bind_27():
		return "Start sprint" if graphics == "ready" else "Loading course"
	
	func bind_28():
		return s.phase == "ready" and graphics != "unavailable"
	
	func bind_29():
		return s.phase == "countdown" and not paused
	
	func bind_30():
		return s.phase == "countdown" and not paused
	
	func bind_31():
		return s.phase == "countdown" and not paused
	
	func bind_32():
		return ceilf(s.countdown)
	
	func bind_33():
		return s.phase == "run" and not paused
	
	func bind_34():
		return s.phase == "run" and not paused
	
	func bind_35():
		return BreakwaterPage._race_auto.clockText(s.elapsed)
	
	func bind_36():
		return s.phase == "run" and not paused
	
	func bind_37():
		return "Leading by " if s.distance > s.foe else "Rival ahead · "
	
	func bind_38():
		return absf(floorf(s.foe - s.distance + 0.5))
	
	func bind_39():
		return s.phase == "run" and not paused and JS.truthy(service())
	
	func bind_40():
		return ["left", "centre", "right"][int(service().lane + 1.0)]
	
	func bind_41():
		return s.phase == "run" and s.feedbackLeft > 0.0 and not paused
	
	func bind_42():
		return "bw-feedback " + ("bw-green" if s.feedback == "Perfect shift" else "")
	
	func bind_43():
		return s.feedback
	
	func bind_44():
		return s.phase == "finish"
	
	func bind_45():
		return s.phase == "finish"
	
	func bind_46():
		return s.phase == "finish"
	
	func bind_47():
		return s.phase == "finish"
	
	func bind_48():
		return s.phase == "finish"
	
	func bind_49():
		return "First across" if JS.truthy(s.won) else "Sprint complete"
	
	func bind_50():
		return s.phase == "finish"
	
	func bind_51():
		return BreakwaterPage._race_auto.clockText(s.elapsed)
	
	func bind_52():
		return s.phase == "finish"
	
	func bind_53():
		return "You beat the rival." if JS.truthy(s.won) else "The rival crossed first."
	
	func bind_54():
		return s.perfect
	
	func bind_55():
		return BreakwaterPage._race_auto.clockText(s.best)
	
	func bind_56():
		return s.phase == "finish"
	
	func on_4(e):
		start()
	
	func bind_57():
		return s.phase == "finish"
	
	func bind_58():
		return paused
	
	func bind_59():
		return paused
	
	func bind_60():
		return paused
	
	func on_5(e):
		freeze()
	
	func bind_61():
		return paused
	
	func bind_62():
		return "Slipstream active" if s.phase == "run" and s.draft > 0.5 else ("Personal best " + JS.str_(BreakwaterPage._race_auto.clockText(s.best)) if s.phase == "ready" and JS.truthy(s.best) else "← → Steer　 ·　 Space Shift up")
	
	func bind_63():
		return "Slipstream active" if s.phase == "run" and s.draft > 0.5 else ("Best " + JS.str_(BreakwaterPage._race_auto.clockText(s.best)) if JS.truthy(s.best) else "Tap arrows to steer · Shift + to upshift")
	
	func bind_64():
		return JS.map(slots, func(slot, _i): return ("hot " if slot < floorf(20.0 * rev() + 0.5) else "") + ("window" if slot >= 17.0 and slot <= 18.0 else ("limit" if slot == 19.0 else "")))
	
	func bind_65():
		return s.gear
	
	func bind_66():
		return floorf(s.speed + 0.5)
	
	func bind_67():
		return s.phase == "run" and not paused
	
	func bind_68():
		return s.phase == "run" and not paused
	
	func bind_69():
		return s.phase == "run" and not paused
	
	func on_6(e):
		lane(-1.0)
	
	func bind_70():
		return s.phase == "run" and not paused
	
	func on_7(e):
		lane(1.0)
	
	func bind_71():
		return s.phase == "run" and not paused
	
	func bind_72():
		return s.phase == "run" and not paused
	
	func on_8(e):
		change(-1.0)
	
	func bind_73():
		return s.phase == "run" and not paused
	
	func bind_74():
		return "bw-shift" + (" active" if JS.truthy(shiftNow()) else "")
	
	func on_9(e):
		change(1.0)
	
	func on_10(e):
		closeNotes()
	
	func bind_75():
		return JS.str_(ClarityPage.location.pathname) + ("" if gpu else "?gpu")
	
	func bind_76():
		return "WebGL2" if gpu else "WebGPU"
	
static func Experience():
	return Experience_.new()
