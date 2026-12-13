class_name SkatePage
extends RefCounted
## Carried over from src/skate/Experience.clarity by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what Experience().* needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.

static var poster = "poster.webp"

class Experience_:
	extends RefCounted
	var motion
	var audio
	var held
	var settings
	var run
	var mode
	var tr
	var audible
	var cinema
	var controller
	var dialog
	var wasPaused
	var audioChosen
	var closed
	var swipe
	var nudgeTimer
	var words
	var turkish
	
	func _init():
		motion = ClarityPage.media("(prefers-reduced-motion: reduce)")
		audio = SkateSound.makeSkateSound()
		held = {}
		settings = {"paused": motion.matches, "soft": motion.matches, "angle": 0.0}
		run = {"distance": 5.0, "lap": 1.0, "score": 0.0, "auto": true, "trick": "", "label": "", "next": "gap", "meters": 16.0, "bail": false, "grind": false}
		mode = "loading"
		tr = false
		audible = false
		cinema = false
		wasPaused = false
		audioChosen = false
		closed = false
		swipe = null
		words = {"ollie": "Ollie", "kickflip": "Kickflip", "rail": "50–50 grind", "railout": "Grind out", "miss": "Try the gap again", "railmiss": "Pop onto the rail", "flipland": "Kickflip landed", "ollieland": "Ollie landed"}
		turkish = {"ollie": "Ollie", "kickflip": "Kickflip", "rail": "50–50 grind", "railout": "Grind tamam", "miss": "Boşluğu tekrar dene", "railmiss": "Korkuluğa zıpla", "flipland": "Kickflip inişi", "ollieland": "Ollie inişi"}
	
	func connect_(c):
		controller = c
	
	func loaded(v):
		if not closed:
			mode = v
	
	func tick(v):
		run = v
	
	func set_(v):
		settings = JS.merged(JS.merged({}, settings), v)
	
	func locale():
		tr = not tr
		pass  # document.documentElement.lang = …: what the script sets on the page's document (its language) is left out: the page's words carry it here
	
	func sound():
		audioChosen = true
		audible = not audible
		audio.set_(audible)
	
	func wake():
		if not audioChosen and not audible:
			audible = true
			audio.set_(true)
		if JS.truthy(settings.paused):
			set_({"paused": false})
	
	func ride():
		if mode != "live":
			return
		wake()
		held.clear()
		JS.invoke(controller, "reset", [not run.auto])
	
	func trick(name):
		if mode != "live":
			return
		wake()
		JS.invoke(controller, "trick", [name])
	
	func direction(value):
		if mode != "live":
			return
		wake()
		JS.invoke(controller, "steer", [value])
	
	func release():
		JS.clear_timeout(nudgeTimer)
		JS.call_opt(controller, "release", [])
		held.clear()
	
	func nudge(e, v):
		if e.get("detail") == 0.0:
			direction(v)
			JS.clear_timeout(nudgeTimer)
			nudgeTimer = JS.set_timeout(release, 220.0)
	
	func pause():
		if mode != "live":
			return
		set_({"paused": not JS.truthy(settings.paused)})
		release()
		if JS.truthy(settings.paused):
			audio.silence()
	
	func camera():
		set_({"angle": fmod(settings.angle + 1.0, 3.0)})
	
	func blur():
		release()
		if JS.truthy(Clarity.hidden()):
			audio.silence()
	
	func instructions():
		if JS.truthy(JS.dot(dialog, "open")):
			return
		wasPaused = settings.paused
		release()
		set_({"paused": true})
		audio.silence()
		dialog = ClarityPage.query(".as-notes")
		JS.invoke(dialog, "showModal", [])
	
	func done():
		set_({"paused": wasPaused})
		dialog = null
	
	func reduced(e):
		set_({"soft": e.get("matches"), "paused": JS.or_(e.get("matches"), settings.paused)})
		if JS.truthy(e.get("matches")):
			audio.silence()
	
	func key(e):
		if JS.truthy(e.get("ctrlKey")) or JS.truthy(e.get("altKey")) or JS.truthy(e.get("metaKey")) or JS.truthy(JS.dot(dialog, "open")) or JS.truthy(e.get("repeat")):
			return
		var k = JS.str_(e.get("key")).to_lower()
		if k == "escape":
			cinema = false
			return
		if k == "f":
			cinema = not cinema
			return
		if k == "i" or k == "?":
			instructions()
			return
		if k == "m":
			sound()
			return
		if mode != "live":
			return
		if k == "c":
			camera()
			return
		if k == "p":
			pause()
			return
		if k == "r":
			e.preventDefault()
			release()
			wake()
			JS.invoke(controller, "reset", [false])
			return
		if k == " " or k == "arrowup" or k == "x":
			if k == " " and JS.truthy(JS.call_opt(JS.dot(e, "target"), "closest", ["button,a"])):
				return
			e.preventDefault()
			trick("kickflip" if k == "x" else "ollie")
			return
		if k == "arrowleft" or k == "arrowright" or k == "a" or k == "d":
			e.preventDefault()
			JS.put(held, k, true)
			direction(-1.0 if k == "arrowleft" or k == "a" else 1.0)
	
	func keyup(e):
		var k = JS.str_(e.get("key")).to_lower()
		if not JS.truthy(held.erase(k)):
			return
		if not JS.truthy(held.size()):
			JS.call_opt(controller, "release", [])
			return
		var last = (held.keys())[int(-1.0)]
		JS.call_opt(controller, "steer", [-1.0 if last == "a" or last == "arrowleft" else 1.0])
	
	func hold(e, v):
		e.preventDefault()
		e.get("currentTarget").setPointerCapture(e.get("pointerId"))
		direction(v)
	
	func touchStart(e):
		if not JS.truthy(e.get("isPrimary")) or e.get("button") != 0.0:
			return
		e.get("currentTarget").setPointerCapture(e.get("pointerId"))
		swipe = {"x": e.get("clientX"), "y": e.get("clientY"), "handled": false}
	
	func touchMove(e):
		if not JS.truthy(swipe) or not JS.truthy(e.get("isPrimary")) or swipe.handled:
			return
		var dx = e.get("clientX") - swipe.x
		var dy = e.get("clientY") - swipe.y
		if absf(dx) > 24.0 and absf(dx) > absf(dy):
			direction(signf(dx))
			return
		if dy < -32.0:
			swipe.handled = true
			trick("kickflip")
	
	func touchEnd(e, cancel = false):
		if not JS.truthy(swipe) or not JS.truthy(e.get("isPrimary")):
			return
		var tap = not cancel and not swipe.handled and JS.hypot([e.get("clientX") - swipe.x, e.get("clientY") - swipe.y]) < 14.0
		swipe = null
		JS.call_opt(controller, "release", [])
		if tap:
			trick("ollie")
	
	func mount():
		ClarityPage.listen("window", "keydown", key)
		ClarityPage.listen("window", "keyup", keyup)
		ClarityPage.listen("window", "blur", blur)
		ClarityPage.listen("document", "visibilitychange", blur)
		motion.addEventListener("change", reduced)
	
	func cleanup():
		closed = true
		JS.clear_timeout(nudgeTimer)
		audio.dispose()
		ClarityPage.unlisten("window", "keydown", key)
		ClarityPage.unlisten("window", "keyup", keyup)
		ClarityPage.unlisten("window", "blur", blur)
		ClarityPage.unlisten("document", "visibilitychange", blur)
		motion.removeEventListener("change", reduced)
	
	func props(given):
		pass
	
	func bind_0():
		return "as" + (" as-cinema" if cinema else "")
	
	func bind_1():
		return "tr" if tr else "en"
	
	func bind_2():
		return mode
	
	func bind_3():
		return settings.angle
	
	func bind_4():
		return "yes" if run.auto else "no"
	
	func bind_5():
		return "yes" if JS.truthy(settings.paused) else "no"
	
	func bind_6():
		return run.distance
	
	func bind_7():
		return run.score
	
	func bind_8():
		return run.trick
	
	func bind_9():
		return "yes" if run.grind else "no"
	
	func bind_10():
		return "yes" if run.bail else "no"
	
	func child_0():
		return {"settings": settings, "onLoad": loaded, "onConnect": connect_, "onStatus": tick, "sound": audio}
	
	func bind_11():
		return mode != "live"
	
	func bind_12():
		return "background-image:url(" + SkatePage.poster + ")"
	
	func on_0(e):
		touchStart(e)
	
	func on_1(e):
		touchMove(e)
	
	func on_2(e):
		touchEnd(e)
	
	func on_3(e):
		touchEnd(e, true)
	
	func bind_13():
		return "Görünüm ve ses" if tr else "View and audio"
	
	func on_4(e):
		sound()
	
	func bind_14():
		return "true" if audible else "false"
	
	func bind_15():
		return "Ses" if tr else "Sound"
	
	func bind_16():
		return "as-audio" + (" on" if audible else "")
	
	func on_5(e):
		camera()
	
	func bind_17():
		return "Kamerayı değiştir" if tr else "Switch camera"
	
	func bind_18():
		return ("Yan kamera (C)" if tr else "Side camera (C)") if settings.angle == 1.0 else (("Uzak kamera (C)" if tr else "Wide camera (C)") if settings.angle == 2.0 else ("Takip kamerası (C)" if tr else "Chase camera (C)"))
	
	func bind_19():
		return mode != "live"
	
	func on_6(e):
		pause()
	
	func bind_20():
		return ("Oynat" if tr else "Play") if JS.truthy(settings.paused) else ("Duraklat" if tr else "Pause")
	
	func bind_21():
		return mode != "live"
	
	func bind_22():
		return "as-play" if JS.truthy(settings.paused) else "as-bars"
	
	func on_7(e):
		locale()
	
	func bind_23():
		return "English" if tr else "Türkçe"
	
	func bind_24():
		return "EN" if tr else "TR"
	
	func on_8(e):
		cinema = false
	
	func bind_25():
		return "Arayüzü göster" if tr else "Show controls"
	
	func bind_26():
		return JS.and_(run.label, mode == "live")
	
	func bind_27():
		return (turkish if tr else words).get(run.label)
	
	func bind_28():
		return ("Yükleniyor" if tr else "Loading") if mode == "loading" else (("Grafik hızlandırma gerekli" if tr else "Graphics acceleration required") if mode != "live" else (("Duraklatıldı" if tr else "Paused") if JS.truthy(settings.paused) else (("Otomatik sürüş" if tr else "Auto ride") if run.auto else ("Serbest sürüş" if tr else "Free skate"))))
	
	func bind_29():
		return (("KORKULUK" if tr else "RAIL") if run.next == "rail" else ("BOŞLUK" if tr else "GAP")) + " " + JS.str_(run.meters) + " m"
	
	func bind_30():
		return "left:" + JS.str_(fmod(run.distance, 72.0) / 72.0 * 100.0) + "%"
	
	func bind_31():
		return JS.str_(JS.pad_start(JS.str_(run.score), 4.0, "0")) + " " + ("PN" if tr else "PTS")
	
	func bind_32():
		return mode != "live"
	
	func on_9(e):
		ride()
	
	func bind_33():
		return ("Sürüşe geç" if tr else "Ride the line") if run.auto else ("Otomatik sürüş" if tr else "Watch line")
	
	func bind_34():
		return "Sola yönel" if tr else "Carve left"
	
	func bind_35():
		return mode != "live"
	
	func on_10(e):
		hold(e, -1.0)
	
	func on_11(e):
		release()
	
	func on_12(e):
		release()
	
	func on_13(e):
		release()
	
	func on_14(e):
		nudge(e, -1.0)
	
	func on_15(e):
		release()
	
	func bind_36():
		return "Sağa yönel" if tr else "Carve right"
	
	func bind_37():
		return mode != "live"
	
	func on_16(e):
		hold(e, 1.0)
	
	func on_17(e):
		release()
	
	func on_18(e):
		release()
	
	func on_19(e):
		release()
	
	func on_20(e):
		nudge(e, 1.0)
	
	func on_21(e):
		release()
	
	func bind_38():
		return mode != "live"
	
	func on_22(e):
		trick("ollie")
	
	func bind_39():
		return mode != "live"
	
	func on_23(e):
		trick("kickflip")
	
	func on_24(e):
		instructions()
	
	func bind_40():
		return "Kontroller" if tr else "Controls"
	
	func on_25(e):
		cinema = true
	
	func bind_41():
		return "Sinema" if tr else "Cinema"
	
	func on_26(e):
		done()
	
	func bind_42():
		return "Kontroller" if tr else "Controls"
	
	func bind_43():
		return "Çatı hattı" if tr else "The rooftop line"
	
	func on_27(e):
		JS.invoke(dialog, "close", [])
	
	func bind_44():
		return "Kapat" if tr else "Close"
	
	func bind_45():
		return "İki boşluğu aş. Sağdaki çelik korkuluğa zıpla ve inişte iki dingili de korkuluğa oturt." if tr else "Clear the two gaps. Approach the steel rail on the right and land both trucks on it for a 50–50 grind."
	
	func bind_46():
		return "Yön ver" if tr else "Carve"
	
	func bind_47():
		return "Kamera / Sinema" if tr else "Camera / Cinema"
	
	func bind_48():
		return "Duraklat / Yeniden başlat" if tr else "Pause / Restart"
	
	func bind_49():
		return "Dokunarak ollie, yukarı kaydırarak kickflip yap. Yanlara sürükleyerek yön ver." if tr else "Tap the scene to ollie, swipe up to kickflip, or drag sideways to carve."
	
static func Experience():
	return Experience_.new()
