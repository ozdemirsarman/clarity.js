class_name BorealPage
extends RefCounted
## Carried over from src/boreal/Experience.clarity by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what Experience().* needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.

static var _works_auto = preload("res://boreal/game/works_auto.gd").new()

static var poster = "poster.webp"

class Experience_:
	extends RefCounted
	var design
	var factory
	var reduce
	var sound
	var tr
	var settings
	var mode
	var audible
	var cinema
	var message
	var bridge
	var drag
	var pinch
	var dialog
	var oldPause
	var chosen
	var dead
	var fingers
	
	func _init():
		design = JS.find(BorealPage._works_auto.works, func(w): return w.get("id") == "boreal")
		factory = BorealStage.createStage
		reduce = ClarityPage.media("(prefers-reduced-motion: reduce)")
		sound = BorealSound.makeSound(design.get("id"))
		tr = false
		settings = {"preset": 0.0, "level": JS.or_null(design.get("level"), 0.64), "yaw": 0.0, "pitch": 0.0, "zoom": 1.0, "action": 0.0, "paused": reduce.matches, "soft": reduce.matches, "tr": false}
		mode = "loading"
		audible = false
		cinema = false
		message = ""
		drag = null
		pinch = null
		oldPause = false
		chosen = false
		dead = false
		fingers = {}
	
	func set_(v):
		settings = JS.merged(JS.merged({}, settings), v)
		sound.update(JS.merged(settings, {"time": JS.or_(JS.call_opt(bridge, "time", []), 0.0)}))
	
	func load_(v):
		if not dead:
			mode = v
	
	func status(s):
		message = s
	
	func connect_(v):
		bridge = v
	
	func txt(dual):
		return dual[int(1.0 if tr else 0.0)]
	
	func change(i):
		if mode != "live":
			return
		set_({"preset": i})
		sound.cue(i)
	
	func primary():
		if mode != "live":
			return
		if not audible and not chosen:
			audible = true
			sound.set_(true)
		set_({"action": settings.action + 1.0, "paused": false})
		sound.cue(settings.preset)
	
	func togglePause():
		if mode == "live":
			set_({"paused": not JS.truthy(settings.paused)})
	
	func toggleSound():
		chosen = true
		audible = not audible
		sound.set_(audible)
		sound.update(JS.merged(settings, {"time": JS.or_(JS.call_opt(bridge, "time", []), 0.0)}))
	
	func locale():
		tr = not tr
		pass  # document.documentElement.lang = …: what the script sets on the page's document (its language) is left out: the page's words carry it here
		set_({"tr": tr})
	
	func help():
		if JS.truthy(JS.dot(dialog, "open")):
			return
		oldPause = settings.paused
		set_({"paused": true})
		dialog = ClarityPage.query(".pv-notes")
		JS.invoke(dialog, "showModal", [])
	
	func dismissed():
		set_({"paused": oldPause})
		dialog = null
	
	func hide():
		sound.update(JS.merged(settings, {"time": JS.or_(JS.call_opt(bridge, "time", []), 0.0)}))
	
	func reduced(e):
		set_({"soft": e.get("matches"), "paused": JS.or_(e.get("matches"), settings.paused)})
	
	func clamp_(n, a, b):
		return maxf(a, minf(b, n))
	
	func gap():
		var t0_ = fingers.values()
		var a = t0_[0]
		var b = t0_[1]
		return maxf(1.0, JS.hypot([a[0] - b[0], a[1] - b[1]]))
	
	func down(e):
		if mode != "live" or e.get("button") != 0.0:
			return
		e.get("currentTarget").setPointerCapture(e.get("pointerId"))
		JS.put(fingers, e.get("pointerId"), [e.get("clientX"), e.get("clientY")])
		if fingers.size() == 2.0:
			pinch = {"d": gap(), "z": settings.zoom}
			drag = null
			return
		drag = {"id": e.get("pointerId"), "x": e.get("clientX"), "y": e.get("clientY"), "yaw": settings.yaw, "pitch": settings.pitch, "moved": false}
	
	func move(e):
		if not fingers.has(e.get("pointerId")):
			return
		JS.put(fingers, e.get("pointerId"), [e.get("clientX"), e.get("clientY")])
		if JS.truthy(pinch) and fingers.size() == 2.0:
			set_({"zoom": clamp_(pinch.z * gap() / pinch.d, 0.78, 1.42)})
			return
		if not JS.truthy(drag) or drag.id != e.get("pointerId"):
			return
		var dx = e.get("clientX") - drag.x
		var dy = e.get("clientY") - drag.y
		if absf(dx) + absf(dy) > 4.0:
			drag.moved = true
		if drag.moved:
			set_({"yaw": clamp_(drag.yaw - dx / e.get("currentTarget").clientWidth * 2.3, -1.0, 1.0), "pitch": clamp_(drag.pitch + dy / e.get("currentTarget").clientHeight * 2.0, -1.0, 1.0)})
	
	func up(e, cancel = false):
		fingers.erase(e.get("pointerId"))
		if fingers.size() < 2.0:
			pinch = null
		if JS.dot(drag, "id") != e.get("pointerId"):
			return
		var tap = not drag.moved and not cancel
		drag = null
		if tap:
			var r = e.get("currentTarget").getBoundingClientRect()
			if JS.truthy(JS.call_opt(bridge, "tap", [(e.get("clientX") - r.left) / r.width, (e.get("clientY") - r.top) / r.height])):
				primary()
	
	func wheel(e):
		e.preventDefault()
		set_({"zoom": clamp_(settings.zoom - signf(e.get("deltaY")) * 0.055, 0.78, 1.42)})
	
	func keys(e):
		if JS.truthy(e.get("ctrlKey")) or JS.truthy(e.get("metaKey")) or JS.truthy(e.get("altKey")) or JS.truthy(JS.dot(dialog, "open")) or JS.truthy(e.get("repeat")):
			return
		var k = JS.str_(e.get("key")).to_lower()
		if k == "escape":
			cinema = false
			return
		if k == "m":
			toggleSound()
			return
		if k == "i":
			help()
			return
		if k == "f":
			cinema = not cinema
			return
		if mode != "live" or JS.truthy(JS.call_opt(JS.dot(e, "target"), "closest", ["input"])):
			return
		if JS.truthy(JS.regex_test("^[1-3]$", "", k)):
			change(JS.num(k) - 1.0)
			return
		if k == "p":
			togglePause()
			return
		if k == " " and not JS.truthy(JS.call_opt(JS.dot(e, "target"), "closest", ["button,a"])):
			e.preventDefault()
			primary()
			return
		if k == "home":
			set_({"yaw": 0.0, "pitch": 0.0, "zoom": 1.0})
			return
		if JS.truthy(JS.str_(k).begins_with("arrow")):
			e.preventDefault()
			if k == "arrowleft" or k == "arrowright":
				set_({"yaw": clamp_(settings.yaw + (0.18 if k == "arrowright" else -0.18), -1.0, 1.0)})
			else:
				set_({"pitch": clamp_(settings.pitch + (0.16 if k == "arrowup" else -0.16), -1.0, 1.0)})
	
	func mount():
		ClarityPage.listen("window", "keydown", keys)
		ClarityPage.listen("document", "visibilitychange", hide)
		reduce.addEventListener("change", reduced)
	
	func cleanup():
		dead = true
		sound.dispose()
		ClarityPage.unlisten("window", "keydown", keys)
		ClarityPage.unlisten("document", "visibilitychange", hide)
		reduce.removeEventListener("change", reduced)
	
	func props(given):
		pass
	
	func bind_0():
		return "pv pv-" + JS.str_(design.get("id")) + (" pv-cinema" if cinema else "")
	
	func bind_1():
		return "tr" if tr else "en"
	
	func bind_2():
		return mode
	
	func bind_3():
		return settings.preset
	
	func bind_4():
		return settings.action
	
	func bind_5():
		return settings.level
	
	func bind_6():
		return "yes" if JS.truthy(settings.paused) else "no"
	
	func child_0():
		return {"factory": factory, "title": design.get("title"), "settings": settings, "onMode": load_, "onStatus": status, "onBridge": connect_, "audio": sound}
	
	func bind_7():
		return mode != "live"
	
	func bind_8():
		return "background-image:url(" + BorealPage.poster + ")"
	
	func on_0(e):
		down(e)
	
	func on_1(e):
		move(e)
	
	func on_2(e):
		up(e)
	
	func on_3(e):
		up(e, true)
	
	func on_4(e):
		wheel(e)
	
	func bind_9():
		return "Sahne kontrolleri" if tr else "Scene controls"
	
	func bind_10():
		return "Ses" if tr else "Sound"
	
	func bind_11():
		return "true" if audible else "false"
	
	func on_5(e):
		toggleSound()
	
	func bind_12():
		return "pv-bars" + (" on" if audible else "")
	
	func bind_13():
		return mode != "live"
	
	func bind_14():
		return ("Sürdür" if tr else "Resume") if JS.truthy(settings.paused) else ("Duraklat" if tr else "Pause")
	
	func on_6(e):
		togglePause()
	
	func bind_15():
		return "pv-play" if JS.truthy(settings.paused) else "pv-stop"
	
	func bind_16():
		return "English" if tr else "Türkçe"
	
	func on_7(e):
		locale()
	
	func bind_17():
		return "EN" if tr else "TR"
	
	func bind_18():
		return "Sinema görünümü" if tr else "Cinema view"
	
	func on_8(e):
		cinema = true
	
	func bind_19():
		return "Kontrolleri göster" if tr else "Show controls"
	
	func on_9(e):
		cinema = false
	
	func bind_20():
		return design.get("title")
	
	func bind_21():
		return ("Sahne açılıyor…" if tr else "Opening scene…") if mode == "loading" else (("Canlı sahne için grafik hızlandırmayı aç." if tr else "Enable graphics acceleration for the live scene.") if mode != "live" else txt(design.get("line")))
	
	func bind_22():
		return txt(design.get("instrument"))
	
	func bind_23():
		return JS.map(design.get("presets"), func(item, i): return mode != "live")
	
	func bind_24():
		return JS.map(design.get("presets"), func(item, i): return i)
	
	func bind_25():
		return JS.map(design.get("presets"), func(item, i): return "true" if i == settings.preset else "false")
	
	func count_0():
		return design.get("presets").size()
	
	func on_10(e, row_):
		var i = row_
		change(i)
	
	func bind_26():
		return JS.map(design.get("presets"), func(item, i): return txt(item))
	
	func bind_27():
		return txt(design.get("slider"))
	
	func bind_28():
		return floorf(settings.level * 100.0 + 0.5)
	
	func bind_29():
		return mode != "live"
	
	func on_11(e):
		set_({"level": JS.num(e.get("target").value) / 100.0})
	
	func bind_30():
		return floorf(settings.level * 100.0 + 0.5)
	
	func bind_31():
		return mode != "live"
	
	func on_12(e):
		primary()
	
	func bind_32():
		return txt(design.get("toggle")) if JS.truthy(design.get("toggle")) and fmod(settings.action, 2.0) != 0.0 else txt(design.get("primary"))
	
	func on_13(e):
		help()
	
	func bind_33():
		return "Notlar" if tr else "Notes"
	
	func bind_34():
		return message
	
	func bind_35():
		return message
	
	func on_14(e):
		dismissed()
	
	func bind_36():
		return design.get("title")
	
	func bind_37():
		return "Kapat" if tr else "Close"
	
	func on_15(e):
		JS.invoke(dialog, "close", [])
	
	func bind_38():
		return txt(design.get("notes"))
	
	func bind_39():
		return "Bakış açısını sürükleyerek, yakınlığı tekerlek veya iki parmakla değiştir. 1–3 seçim, P duraklatma, F sinema." if tr else "Drag to change the view. Scroll or pinch to zoom. Use 1–3 to switch, P to pause and F for cinema."
	
	func bind_40():
		return design.get("source")
	
	func bind_41():
		return "Görsel esin kaynağı" if tr else "Visual inspiration"
	
static func Experience():
	return Experience_.new()
