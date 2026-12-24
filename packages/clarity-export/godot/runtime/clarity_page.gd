class_name ClarityPage
extends CanvasLayer
## A Clarity page, running in Godot. Three things the exporter made meet here:
##   page.tscn              the page as the browser laid it out (page_import.gd); every node keeps its part name, its
##                          place in the markup (as/foot/console/actions/drive), and the page's other states
##   <page>-bindings.json   what the markup does (component-of.mjs --page): its bindings, its events, its components
##   <page>_auto.gd         the page's script (js2gd): its state and functions, and bind_N / on_N / child_N
## After anything happens (a press, a key, a touch, a frame) the bindings are worked out again and put on their node,
## as Clarity's signals do it in the browser: only those that read a state that changed since they last ran (the table
## says which state each one reads). A table without that list has all of them worked out every time:
## words, whether a part is there (<when>), a button that cannot be pressed, a mark's place (left:…%), the look of a
## part under a class the markup works out (a gauge's bars lit one by one). A class or the
## page's language that brings one of the page's other states (paused, cinema, Turkish …) brings what the dump wrote
## of it: another picture, parts that go or come, parts that sit elsewhere.
## The page's script reaches the page through the statics here, as js2gd writes them: window and document listeners,
## matchMedia, document.querySelector. Keys, touches and focus reach it as the browser's would: as events with the
## browser's fields (key "arrowleft", clientX, isPrimary, preventDefault()).

# ── what the page's script calls ────────────────────────────────────────────────────────────────────────────────────

static var listeners := {}           # "window:keydown" → [Callable]
static var current: ClarityPage      # the page that is running

static func listen(where: String, type: String, f: Callable) -> void:
	var key := where + ":" + type
	if not listeners.has(key):
		listeners[key] = []
	listeners[key].append(f)

static func unlisten(where: String, type: String, f: Callable) -> void:
	var key := where + ":" + type
	if listeners.has(key):
		listeners[key].erase(f)

## matchMedia(query): what a browser would answer. Godot has no such setting of the system (reduced motion): no.
static func media(query_text: String) -> Media:
	return Media.new(query_text)

## document.querySelector(".class"): the part of the running page with that class
static func query(selector: String) -> Variant:
	return current.find(selector) if current else null

class Media:
	extends RefCounted
	var media := ""
	var matches := false
	var heard: Array = []
	func _init(q: String) -> void:
		media = q
	func addEventListener(_type: String, f: Callable) -> void:
		heard.append(f)
	func removeEventListener(_type: String, f: Callable) -> void:
		heard.erase(f)

## location: a page's address. A game has none: nothing comes after a ? (search), and its path is "/".
class Location:
	extends RefCounted
	var search := ""
	var pathname := "/"
	var hash := ""
	var href := "/"
	var origin := ""
	var host := ""
static var location := Location.new()

## new URLSearchParams(text): what comes after the ? of an address, name by name (has, get)
class Query:
	extends RefCounted
	var held := {}
	func _init(text: Variant = "") -> void:
		for pair in str(text).trim_prefix("?").split("&", false):
			var at: int = pair.find("=")
			held[pair.substr(0, at).uri_decode() if at >= 0 else pair.uri_decode()] = pair.substr(at + 1).uri_decode() if at >= 0 else ""
	func has(name: Variant) -> bool:
		return held.has(str(name))
	func get_(name: Variant) -> Variant:
		return held.get(str(name))

## document.activeElement: the part that holds the focus. Nothing does here: keys reach the page whatever was pressed last.
static func focused() -> Variant:
	return null

## An event as the page's functions read it: a browser event's fields, filled from Godot's input.
class PageEvent:
	extends RefCounted
	var type := ""
	var key := ""
	var repeat := false
	var ctrlKey := false
	var altKey := false
	var metaKey := false
	var shiftKey := false
	var clientX := 0.0
	var clientY := 0.0
	var deltaX := 0.0
	var deltaY := 0.0
	var button := 0
	var pointerId := 1
	var isPrimary := true
	var detail := 1
	var matches := false
	var target: Variant = null
	var currentTarget: Variant = null
	var defaultPrevented := false
	func preventDefault() -> void:
		defaultPrevented = true
	func stopPropagation() -> void:
		pass

## What an event's target is asked: is it inside a button or a link (closest), keep the pointer (setPointerCapture: a
## Godot button keeps it while it is held already).
class Target:
	extends RefCounted
	var part := ""
	var tag := ""
	var value: Variant = ""             # what an <input> holds now
	var box := Rect2()                  # where it is on the screen (a layer over the scene: the whole window)
	var clientWidth: float:
		get: return box.size.x
	var clientHeight: float:
		get: return box.size.y
	func getBoundingClientRect() -> Dictionary:
		return {"left": box.position.x, "top": box.position.y, "x": box.position.x, "y": box.position.y, "width": box.size.x, "height": box.size.y, "right": box.end.x, "bottom": box.end.y}
	func closest(selector: String) -> Variant:
		for one in selector.split(","):
			if one.strip_edges() == tag:
				return self
		return null
	func setPointerCapture(_id: Variant) -> void:
		pass
	func releasePointerCapture(_id: Variant) -> void:
		pass

## A part as querySelector gives it. A <dialog>: showModal(), close(), open.
class Part:
	extends RefCounted
	var part := ""
	var page: ClarityPage
	var open := false
	func showModal() -> void:
		page.open_dialog(self)
	func show() -> void:
		page.open_dialog(self)
	func close() -> void:
		page.close_dialog(self)
	## a part asked to take the focus: keys reach the page whatever holds it, so nothing to do
	func focus(_how: Variant = null) -> void:
		pass
	func blur() -> void:
		pass

# ── the running page ────────────────────────────────────────────────────────────────────────────────────────────────

var page: Control                    # page.tscn
var component                        # the page's script, as js2gd carried it
var table := {}                      # <page>-bindings.json
var nodes := {}                      # part → its node
var rows := {}                       # a part there is several of (the rows of a <list>) → its nodes, in their order
var children := {}                   # part → the component made there (<World …/>)
var attrs := {}                      # part → {attribute: value}, as the bindings left them
var shown := {}                      # part → whether its <when> lets it be there
var states: Array = []
var active := {}                     # state → is it on
var values := {}                     # bind_N → its value the last time (for a test)
var watched: Array = []              # [state name, its name in the script]: the page's state (table.state)
var seen := {}                       # state → its value when the bindings last looked
var looked := false                  # the bindings have run once
var parts := {}                      # querySelector's
var surface: Array = []              # [event, handler]: the parts with no node (a layer over the scene) take what the screen is given
var closers := {}                    # part → its on:close
var dialogs := {}                    # part → Part, while open
var placed := {}                     # node → the layout it has now (state name)
var widths := {}                     # label → how wide its words are now
var pictured := {}                   # node → the picture it shows now
var laid: Array = []                 # nodes that sit elsewhere in some state
var drawn: Array = []                # nodes with a picture of some state
var controlled := {}                 # parts whose being there is decided here
var was_hidden := false
var held_pointer := false
var silent_links := false            # a test: links are not opened

## Make the page: the scene of its nodes, its bindings, its script, and how to make the components in it
## (tag → a function of the props, in the order their file names them).
func setup(scene: PackedScene, bindings_path: String, script_instance, makers: Dictionary) -> void:
	current = self
	listeners.clear()
	page = scene.instantiate()
	add_child(page)
	table = JSON.parse_string(FileAccess.get_file_as_string(bindings_path))
	component = script_instance
	watched = []
	for n in table.get("state", []):
		watched.append([n, n if n in component else n + "_"])   # js2gd puts a _ after a name GDScript owns
	seen = {}
	looked = false
	for n in page.find_children("*", "Control", true, false):
		if n.has_meta("part"):
			var named := String(n.get_meta("part"))
			nodes[named] = n
			if n.has_meta("row"):
				if not rows.has(named):
					rows[named] = []
				rows[named].append(n)
	for named in rows:
		rows[named].sort_custom(func(a, b): return int(a.get_meta("row")) < int(b.get_meta("row")))
	states = page.get_meta("states", [])
	for n in page.find_children("*", "Control", true, false):
		for k in n.get_meta_list():
			if String(k).begins_with("layout_") and String(k) != "layout_":
				laid.append(n)
				break
		for c in n.get_children():
			if String(c.name).begins_with("Picture_"):
				drawn.append(n)
				break
	for b in table.bindings:
		if b.kind == "when":
			controlled[b.part] = true
	for s in states:
		for p in s.hide + s.show:
			controlled[p] = true
	for p in table.parts:
		if table.parts[p].tag == "dialog":
			controlled[p] = true
	for c in table.children:
		var given: Dictionary = component.call(c.fn)
		var args := []
		for p in c.params:
			args.append(given.get(p))
		children[c.part] = makers[c.tag].callv(args)
	for ev in table.events:
		wire(ev)
	for p in table.parts:
		if table.parts[p].has("href") and nodes.has(p) and nodes[p].has_node("Press"):
			var href := String(table.parts[p].href)
			nodes[p].get_node("Press").pressed.connect(func() -> void:
				if not silent_links:
					OS.shell_open(href))
	refresh()

## The page's script and the components in it start (onMount).
func mount() -> void:
	for c in children.values():
		c.mount()
	component.mount()
	refresh()

func unmount() -> void:
	component.cleanup()
	for c in children.values():
		c.cleanup()
	if current == self:
		current = null

func _exit_tree() -> void:
	if current == self:
		current = null

## An on:event of the markup, tied to what Godot gives the part's node.
func wire(ev: Dictionary) -> void:
	var part := String(ev.part)
	var node: Control = nodes.get(part)
	var press: Button = node.get_node_or_null("Press") if node else null
	var type := String(ev.event)
	if type == "close":
		closers[part] = ev.fn
		return
	# on a row of a <list>: each row's own button, which says which row it is
	if ev.get("rows", false):
		var each: Array = rows.get(part, [node] if node else [])
		for i in each.size():
			var row_press: Button = each[i].get_node_or_null("Press")
			if row_press == null:
				continue
			match type:
				"click": row_press.pressed.connect(func() -> void: fire(ev.fn, event_of("click", part), i))
				"pointerdown": row_press.button_down.connect(func() -> void: fire(ev.fn, event_of("pointerdown", part), i))
				"pointerup", "lostpointercapture": row_press.button_up.connect(func() -> void: fire(ev.fn, event_of(type, part), i))
		return
	# an <input> a person slides (page_import.gd made it a slider): its value, as the browser says it (a word)
	var slide: Range = node.get_node_or_null("Slide") if node else null
	if slide != null and type in ["input", "change"]:
		slide.value_changed.connect(func(v: float) -> void: fire(ev.fn, event_of(type, part, {"value": JS.str_(v)})))
		return
	if press == null:
		# a part with no node that takes pointers and is not a button: a layer over the scene (it was left out of the
		# dump for that), which takes what the screen behind the interface is given. A button with no node is not on
		# this screen (the page shows it on a touch screen only, say).
		var tag := String(table.parts[part].tag) if table.parts.has(part) else ""
		if (type.begins_with("pointer") or type == "wheel") and node == null and not tag in ["button", "a"]:
			surface.append([type, ev.fn, part])
		return
	match type:
		"click": press.pressed.connect(func() -> void: fire(ev.fn, event_of("click", part)))
		"pointerdown": press.button_down.connect(func() -> void: fire(ev.fn, event_of("pointerdown", part)))
		"pointerup", "lostpointercapture": press.button_up.connect(func() -> void: fire(ev.fn, event_of(type, part)))
		# a Godot button takes no focus here, and a press is not taken from it: no blur, no pointercancel

func event_of(type: String, part: String, fields := {}) -> PageEvent:
	var e := PageEvent.new()
	e.type = type
	# an event with no part of its own (a key the window hears) has the page's body as its target, as in a browser
	var t := Target.new()
	t.part = part
	t.tag = (String(table.parts[part].tag) if table.parts.has(part) else "") if part != "" else "body"
	# a part with a node is where its node is; a layer over the scene (no node) is as large as the window
	var node: Control = nodes.get(part)
	t.box = node.get_global_rect() if node != null else Rect2(Vector2.ZERO, Clarity.window_size())
	e.target = t
	e.currentTarget = t
	for k in fields:
		if k == "value":
			t.value = fields[k]         # what an <input> holds is its own, not the event's
		elif k != "row":
			e.set(k, fields[k])
	return e

## An on:event's function called; on a row of a <list> it is told which row (`row`: its place among the rows).
func fire(fn: String, e: PageEvent, row := -1) -> void:
	if row >= 0:
		component.call(fn, e, float(row))
	else:
		component.call(fn, e)
	refresh()

# ── what the page is given: the same entry points for a person's input and for a test ──────────────────────────────

## An event on a part, as its markup's on:<type> takes it.
func press(part: String, type := "click", fields := {}) -> void:
	for ev in table.events:
		if ev.part == part and ev.event == type:
			fire(ev.fn, event_of(type, part, fields), int(fields.get("row", 0)) if ev.get("rows", false) else -1)

## A key, as the window hears it (keydown / keyup). A modal dialog closes on Escape, as a browser's does.
func key(type: String, name: String, fields := {}) -> void:
	var e := event_of(type, "", fields)
	e.key = name
	for f in listeners.get("window:" + type, []).duplicate():
		hand(f, e)
	if type == "keydown" and name == "Escape" and not e.defaultPrevented:
		for p in dialogs.values():
			close_dialog(p)
	refresh()

## A pointer on the screen behind the interface (the layer over the scene).
func screen(type: String, x: float, y: float, fields := {}) -> void:
	if not dialogs.is_empty():
		return          # a modal dialog leaves the rest of the page out of reach
	var f := {"clientX": x, "clientY": y}
	f.merge(fields, true)
	for p in surface:
		if p[0] == type:
			fire(p[1], event_of(type, p[2], f))

## The window loses the focus, or is put away.
func window_event(where: String, type: String) -> void:
	for f in listeners.get(where + ":" + type, []).duplicate():
		hand(f, event_of(type, ""))
	refresh()

## a listener is given the event if it takes one (JavaScript hands it over either way)
static func hand(f: Callable, e: PageEvent) -> void:
	if f.get_argument_count() == 0:
		f.call()
	else:
		f.call(e)

func _input(event: InputEvent) -> void:
	if event is InputEventKey:
		var name := dom_key(event)
		if name != "":
			key("keydown" if event.pressed else "keyup", name, {"repeat": event.echo, "ctrlKey": event.ctrl_pressed, "altKey": event.alt_pressed, "metaKey": event.meta_pressed, "shiftKey": event.shift_pressed})

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		held_pointer = event.pressed
		screen("pointerdown" if event.pressed else "pointerup", event.position.x, event.position.y)
	elif event is InputEventMouseButton and event.pressed and event.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]:
		# a notch of the wheel, as a browser says it (down is more)
		screen("wheel", event.position.x, event.position.y, {"deltaY": 100.0 if event.button_index == MOUSE_BUTTON_WHEEL_DOWN else -100.0})
	elif event is InputEventMouseMotion:
		screen("pointermove", event.position.x, event.position.y)
	elif event is InputEventScreenTouch:
		# each finger is a pointer of its own (the first is the primary one)
		screen("pointerdown" if event.pressed else "pointerup", event.position.x, event.position.y, {} if event.index == 0 else {"pointerId": event.index + 1, "isPrimary": false})
	elif event is InputEventScreenDrag:
		screen("pointermove", event.position.x, event.position.y, {} if event.index == 0 else {"pointerId": event.index + 1, "isPrimary": false})

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT and component != null:
		window_event("window", "blur")

func _process(_delta: float) -> void:
	if component == null:
		return
	var hidden := Clarity.hidden()
	if hidden != was_hidden:
		was_hidden = hidden
		window_event("document", "visibilitychange")
	refresh()

## Godot's key as the browser names it (KeyboardEvent.key)
static func dom_key(e: InputEventKey) -> String:
	match e.keycode:
		KEY_LEFT: return "ArrowLeft"
		KEY_RIGHT: return "ArrowRight"
		KEY_UP: return "ArrowUp"
		KEY_DOWN: return "ArrowDown"
		KEY_SPACE: return " "
		KEY_ESCAPE: return "Escape"
		KEY_ENTER, KEY_KP_ENTER: return "Enter"
		KEY_TAB: return "Tab"
		KEY_BACKSPACE: return "Backspace"
		KEY_SHIFT: return "Shift"
		KEY_CTRL: return "Control"
		KEY_ALT: return "Alt"
		KEY_META: return "Meta"
	if e.keycode >= KEY_A and e.keycode <= KEY_Z:
		var letter := char(e.keycode).to_lower()
		return letter.to_upper() if e.shift_pressed else letter
	if e.unicode > 0:
		return char(e.unicode)
	return OS.get_keycode_string(e.keycode)

# ── a dialog ────────────────────────────────────────────────────────────────────────────────────────────────────────

func find(selector: String) -> Variant:
	# .class, or .class[open]: the part only while it is open (a dialog)
	selector = selector.strip_edges()
	if not selector.begins_with("."):
		return null
	var only_open := selector.ends_with("[open]")
	var cls := selector.substr(1).trim_suffix("[open]")
	for p in table.parts:
		if cls in table.parts[p].classes:
			if not parts.has(p):
				var made := Part.new()
				made.part = p
				made.page = self
				parts[p] = made
			return null if only_open and not parts[p].open else parts[p]
	return null

func open_dialog(p: Part) -> void:
	p.open = true
	dialogs[p.part] = p
	refresh()

func close_dialog(p: Part) -> void:
	if not p.open:
		return
	p.open = false
	dialogs.erase(p.part)
	if closers.has(p.part):
		component.call(closers[p.part], event_of("close", p.part))
	refresh()

# ── the bindings, put on the nodes ──────────────────────────────────────────────────────────────────────────────────

func refresh() -> void:
	var changed := changed_states()
	var all := not looked or not table.has("state")
	looked = true
	var any := all
	var back := {}       # parts whose <when> has just let them be there again: what is bound on them is worked out anew
	for b in table.bindings:
		var part := String(b.part)
		# a binding on a part that is not there (its <when> says no) is not worked out, as Clarity does not: it has
		# no value until the part is there again (the table lists a part's <when> before what else is bound on it)
		if b.kind != "when" and not shown.get(part, true):
			if values.get(b.fn) != null:
				values[b.fn] = null
			continue
		if not all and not reads_changed(b, changed) and not back.has(part):
			continue
		any = true
		var v = component.call(b.fn)
		values[b.fn] = v
		if b.kind == "when" and JS.truthy(v) and not shown.get(part, true):
			back[part] = true
		# a binding on the rows of a <list> gives a value for each row, in their order
		var each: Array = rows.get(part, []) if b.get("rows", false) and v is Array else []
		match String(b.kind):
			"text":
				if b.get("rows", false):
					for i in mini(each.size(), v.size()):
						put_words_on(each[i], int(b.slot), JS.text(v[i]))
				else:
					put_words(part, int(b.slot), JS.text(v))
			"when": shown[part] = JS.truthy(v)
			"attr":
				if not attrs.has(part):
					attrs[part] = {}
				attrs[part][String(b.name)] = v
				if b.get("rows", false):
					for i in mini(each.size(), v.size()):
						put_attribute_on(each[i], String(b.name), v[i])
				else:
					put_attribute(part, String(b.name), v)
	for c in table.children:
		if not all and not reads_changed(c, changed):
			continue
		any = true
		children[c.part].props(component.call(c.fn))
	if any:
		put_states()

## The states whose value is not what the bindings saw last time (by value: a table of the same contents has not
## changed, and one changed in place has).
func changed_states() -> Dictionary:
	var out := {}
	for w in watched:
		var v = component.get(w[1])
		if looked and seen.has(w[0]) and same_state(v, seen[w[0]]):
			continue
		out[w[0]] = true
		seen[w[0]] = v.duplicate(true) if (v is Dictionary or v is Array) else v
	return out

static func same_state(a: Variant, b: Variant) -> bool:
	return typeof(a) == typeof(b) and a == b

static func reads_changed(entry: Dictionary, changed: Dictionary) -> bool:
	if not entry.has("reads"):
		return true
	for n in entry.reads:
		if changed.has(n):
			return true
	return false

func put_words(part: String, slot: int, text: String) -> void:
	var node: Control = nodes.get(part)
	if node != null:
		put_words_on(node, slot, text)

func put_words_on(node: Control, slot: int, text: String) -> void:
	var label := node.get_node_or_null("Words" if slot == 0 else "Words%d" % (slot + 1)) as Label
	if label and label.text != text:
		var room: Variant = label.get_meta("reflow") if label.has_meta("reflow") else null
		if room != null:
			var before: float = widths.get(label, width_of(label, label.text))
			var after := width_of(label, text)
			if absf(after - before) > 0.01:
				make_room(label, room, after - before)
			widths[label] = after
		label.text = text

func width_of(label: Label, text: String) -> float:
	var settings := label.label_settings
	return settings.font.get_string_size(text.to_upper() if label.uppercase else text, HORIZONTAL_ALIGNMENT_LEFT, -1, settings.font_size).x

## The words grew by `d`: every part that moved when they grew in the browser moves as much here (its edges, so many
## pixels for each pixel of words), each told as a change of its offsets from what it is held to.
func make_room(label: Label, room: Dictionary, d: float) -> void:
	var moved := {}
	for e in room.parts:
		moved[String(e[0])] = [float(e[1]) * d, float(e[2]) * d]
	for part in moved:
		if nodes.has(part):
			shift(nodes[part], moved[part], moved.get(part.get_base_dir(), [0.0, 0.0]))
	var own := String(label.get_parent().get_meta("part", ""))
	shift(label, [float(room.self[0]) * d, float(room.self[1]) * d], moved.get(own, [0.0, 0.0]))

static func shift(node: Control, edges: Array, parent: Array) -> void:
	node.offset_left += edges[0] - (parent[0] + node.anchor_left * (parent[1] - parent[0]))
	node.offset_right += edges[1] - (parent[0] + node.anchor_right * (parent[1] - parent[0]))

func put_attribute(part: String, name: String, v: Variant) -> void:
	var node: Control = nodes.get(part)
	if node != null:
		put_attribute_on(node, name, v)

func put_attribute_on(node: Control, name: String, v: Variant) -> void:
	match name:
		"disabled":
			var press := node.get_node_or_null("Press") as Button
			if press:
				press.disabled = JS.truthy(v)
			var slide_ := node.get_node_or_null("Slide") as Slider
			if slide_:
				slide_.editable = not JS.truthy(v)
		"value":
			# what an <input> holds, put there by the page: it is shown, not said back as a change
			var slide := node.get_node_or_null("Slide") as Range
			if slide:
				slide.set_value_no_signal(JS.num(v))
		"aria-label":
			var press := node.get_node_or_null("Press") as Button
			if press:
				press.tooltip_text = JS.text(v)
		"class":
			# a class the markup works out: the look the dump measured under it (page_import.gd, metadata "classes"): its
			# picture in place of the part's own, or its colours. A class the play never gave leaves the part as it is.
			var looks: Dictionary = node.get_meta("classes", {})
			var look: Variant = looks.get(" ".join(JS.text(v).split(" ", false)))
			if look == null:
				return
			var own := String(look.get("picture", ""))
			var has_own := own != "" and node.has_node(own)
			for c in node.get_children():
				var named := String(c.name)
				if named == "Picture" or named.begins_with("Class_"):
					c.visible = named == own if has_own else named == "Picture"
			node.modulate.a = float(look.get("opacity", 1.0))
			if node is Panel and (look.has("bg") or look.has("border")):
				var style := node.get_theme_stylebox("panel") as StyleBoxFlat
				if style:
					if look.has("bg"):
						style.bg_color = Color(look.bg[0], look.bg[1], look.bg[2], look.bg[3])
					if look.has("border"):
						style.border_color = Color(look.border[0], look.border[1], look.border[2], look.border[3])
			if look.has("colour"):
				for c in node.get_children():
					if c is Label and c.label_settings != null:
						c.label_settings.font_color = Color(look.colour[0], look.colour[1], look.colour[2], look.colour[3])
		"style":
			# left: n% — the part's place across what it sits in, less its own shift (translateX(-50%))
			for rule in JS.text(v).split(";"):
				var pair := rule.split(":")
				# width: n% — the part as wide as that share of what it sits in, from the edge it is held to (a bar that fills)
				if pair.size() == 2 and pair[0].strip_edges() == "width" and pair[1].strip_edges().ends_with("%"):
					var within := node.get_parent() as Control
					var wide := pair[1].strip_edges().trim_suffix("%").to_float() / 100.0 * within.size.x
					if node.anchor_left == node.anchor_right:
						if node.anchor_left >= 1.0:
							node.offset_left = node.offset_right - wide
						else:
							node.offset_right = node.offset_left + wide
					else:
						node.anchor_right = node.anchor_left
						node.offset_right = node.offset_left + wide
				if pair.size() == 2 and pair[0].strip_edges() == "left" and pair[1].strip_edges().ends_with("%"):
					var parent := node.get_parent() as Control
					var width := node.offset_right - node.offset_left
					var x := pair[1].strip_edges().trim_suffix("%").to_float() / 100.0 * parent.size.x + float(node.get_meta("shift", [0.0, 0.0])[0])
					node.anchor_left = 0.0
					node.anchor_right = 0.0
					node.offset_left = x
					node.offset_right = x + width

## The page's other states: on when what brought each about in the browser (a class, the page's language) is so now.
func put_states() -> void:
	for s in states:
		var on := true
		for w in s.when:
			var have: Variant = attrs.get(w.part, {}).get(w.attr)
			if w.attr == "class":
				var tokens := JS.text(have).split(" ", false)
				for c in w.add:
					on = on and c in tokens
				for c in w.remove:
					on = on and not (c in tokens)
			else:
				on = on and (JS.text(have) == JS.text(w.value) if w.value != null else have == null)
		active[s.name] = on
	# which parts are there
	for part in controlled:
		var node: Control = nodes.get(part)
		if node == null:
			continue
		var there: bool = shown.get(part, true)
		for s in states:
			if part in s.hide and active[s.name]:
				there = false
			if part in s.show and not active[s.name]:
				there = false
		if table.parts.has(part) and table.parts[part].tag == "dialog":
			there = there and dialogs.has(part)
			var backdrop := node.get_parent().get_node_or_null(String(node.name) + "_backdrop") as Control
			if backdrop:
				backdrop.visible = there
		if node.visible != there:
			node.visible = there
	# where parts sit, and which picture they show
	for node in laid:
		var which := ""
		for s in states:
			if active[s.name] and node.has_meta("layout_" + s.name):
				which = s.name
		if placed.get(node, "") != which:
			placed[node] = which
			var o: Dictionary = node.get_meta("layout_" + which, node.get_meta("layout_", {}))
			for k in o:
				node.set(k, o[k])
	for node in drawn:
		var which := ""
		for s in states:
			if active[s.name] and node.has_node("Picture_" + s.name):
				which = s.name
		if pictured.get(node, "?") != which:
			pictured[node] = which
			for c in node.get_children():
				if String(c.name) == "Picture" or String(c.name).begins_with("Picture_"):
					c.visible = String(c.name) == ("Picture" if which == "" else "Picture_" + which)
