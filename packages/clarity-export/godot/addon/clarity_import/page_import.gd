extends SceneTree
# Clarity → Godot, the page around the scene: what the exporter measured in the browser (res://<name>/page/page.json,
# pictures and fonts) as a tree of Godot's own interface nodes: Label, Panel, TextureRect, Button. Run once:
#   godot --headless --path <project> --script res://addons/clarity_import/page_import.gd -- <name>
# It writes <name>/page.tscn, which is then yours to open and change. Every node keeps the name of the part of the
# page it came from. A part sticks to the side of its parent it was nearest to, so the page holds on a wider screen.
#
# A page from an export build names every part by its place in the markup (as/foot/console/actions/drive): the node
# keeps that name in its metadata ("part"), and its runs of words are Words, Words2, … by their place among the
# element's words. The page's other states (paused, cinema, Turkish …) are written into the scene as well: a picture
# that looks different then (Picture_<state>, hidden), where a part or its words sit then (metadata "layout_<state>"),
# and on the page's root what brings each state about and what goes and comes with it (metadata "states"). The page's
# runtime (game/clarity_page.gd) puts them on when the page's bindings say so.

var dir := ""
var page := {}
var fonts := {}
var nodes := {}
var boxes := {}
var by_part := {}
var top: Control

func _init() -> void:
	var args := OS.get_cmdline_user_args()
	quit(build(args[0] if args.size() > 0 else "scene"))

func build(scene_name: String) -> int:
	dir = "res://%s/page/" % scene_name
	page = JSON.parse_string(FileAccess.get_file_as_string(dir + "page.json"))
	if page == null or page.get("format") != "clarity-page-dump":
		push_error("no page.json in " + dir)
		return 1
	top = Control.new()
	top.name = "Page"
	top.set_anchors_preset(Control.PRESET_FULL_RECT)
	top.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var view: Array = page.view
	boxes[-1] = [0.0, 0.0, float(view[0]), float(view[1])]
	nodes[-1] = top
	var count := 0
	for e in page.elements:
		var parent_id := int(e.parent)
		# the first part is the page itself: its colour is what lies behind the scene, not something to draw over it
		make(e, nodes[parent_id], boxes[parent_id], parent_id == -1, lean_of(e, page.elements))
		count += 1
	for e in page.sometimes:
		var parent: Control = null
		if e.get("parentPart") != null and by_part.has(String(e.parentPart)):
			parent = by_part[String(e.parentPart)]
		elif e.get("parentName") != null:
			parent = top.find_child(String(e.parentName), true, false)
		if parent == null:
			parent = top
		var parent_box: Array = parent.get_meta("box", boxes[-1])
		var made := make(e, parent, parent_box, false, 0.0)
		# hidden until the game shows it; what is inside it comes and goes with it
		made.visible = parent.has_meta("sometimes")
		made.set_meta("sometimes", true)
		count += 1
	var states := []
	for s in page.states:
		if s.has("when"):
			states.append(state(s))
		else:
			old_state(s)
	top.set_meta("states", states)
	for n in top.find_children("*", "", true, false):
		n.remove_meta("box")
		n.remove_meta("sometimes")
		n.remove_meta("parent_part")
	var packed := PackedScene.new()
	packed.pack(top)
	var result := ResourceSaver.save(packed, "res://%s/page.tscn" % scene_name)
	print("clarity page: res://%s/page.tscn — %d parts, %d fonts, %d other states" % [scene_name, count, fonts.size(), page.states.size()])
	top.free()
	return 0 if result == OK else 1

## A state of the page (version 2 of the dump): its pictures go beside the parts' own, where things sit then goes
## into the parts' metadata, and what brings it about stays on the root for the runtime.
func state(s: Dictionary) -> Dictionary:
	var name := String(s.name)
	var moved: Dictionary = s.get("boxes", {})
	var box_then := func(part: String, fallback: Array) -> Array:
		return moved[part] if moved.has(part) else fallback
	for part in moved:
		if not by_part.has(part):
			continue
		var node: Control = by_part[part]
		var parent_part := String(node.get_meta("parent_part", ""))
		var parent_box: Array = box_then.call(parent_part, by_part[parent_part].get_meta("box")) if by_part.has(parent_part) else boxes[-1]
		node.set_meta("layout_" + name, layout(moved[part], parent_box))
	var words: Dictionary = s.get("words", {})
	for part in words:
		if not by_part.has(part):
			continue
		var node: Control = by_part[part]
		var element_box: Array = box_then.call(part, node.get_meta("box"))
		for slot in words[part]:
			var label: Control = node.get_node_or_null(label_name(int(slot)))
			if label:
				label.set_meta("layout_" + name, layout(words[part][slot], element_box))
	var pictures: Dictionary = s.get("pictures", {})
	for part in pictures:
		if not by_part.has(part) or pictures[part] == null:
			continue
		var node: Control = by_part[part]
		var other := picture(pictures[part], box_then.call(part, node.get_meta("box")))
		other.name = "Picture_%s" % name
		other.visible = false
		node.add_child(other)
		# beside the part's own picture, under its words and the parts inside it
		node.move_child(other, 1 if node.has_node("Picture") else 0)
		other.owner = top
	return {"name": name, "when": s.when, "hide": s.get("hide", []), "show": s.get("show", [])}

## A state of the first dump's kind: one picture of one part.
func old_state(s: Dictionary) -> void:
	var of: Control = top.find_child(String(s.of), true, false)
	if of == null or s.picture == null:
		return
	var other := picture(s.picture, of.get_meta("box", boxes[-1]))
	other.name = "Picture_%s" % s.name
	other.visible = false
	of.add_child(other)
	other.owner = top

func label_name(slot: int) -> String:
	return "Words" if slot == 0 else "Words%d" % (slot + 1)

## How far an element's words lean because of the elements it sits in.
func lean_of(e: Dictionary, all: Array) -> float:
	var lean := 0.0
	var at: Variant = e
	while at != null:
		lean += float(at.get("lean", 0.0))
		at = all[int(at.parent)] if int(at.parent) >= 0 else null
	return lean

func colour(c: Array) -> Color:
	return Color(c[0], c[1], c[2], c[3])

## Where `box` is inside `inside`, held to the nearer side (or to both, if it spans it): anchors and offsets.
func layout(box: Array, inside: Array) -> Dictionary:
	var o := {}
	var x: float = box[0] - inside[0]
	var y: float = box[1] - inside[1]
	var w: float = box[2]
	var h: float = box[3]
	var right_gap: float = inside[2] - (x + w)
	var bottom_gap: float = inside[3] - (y + h)
	if inside[2] > 0.0 and w >= inside[2] * 0.95:
		o.anchor_left = 0.0; o.anchor_right = 1.0
		o.offset_left = x; o.offset_right = -right_gap
	elif inside[2] > w * 2.0 and absf(x - right_gap) < 1.5:
		o.anchor_left = 0.5; o.anchor_right = 0.5
		o.offset_left = -w * 0.5; o.offset_right = w * 0.5
	elif x <= right_gap:
		o.anchor_left = 0.0; o.anchor_right = 0.0
		o.offset_left = x; o.offset_right = x + w
	else:
		o.anchor_left = 1.0; o.anchor_right = 1.0
		o.offset_left = -right_gap - w; o.offset_right = -right_gap
	if inside[3] > 0.0 and h >= inside[3] * 0.95:
		o.anchor_top = 0.0; o.anchor_bottom = 1.0
		o.offset_top = y; o.offset_bottom = -bottom_gap
	elif inside[3] > h * 2.0 and absf(y - bottom_gap) < 1.5:
		o.anchor_top = 0.5; o.anchor_bottom = 0.5
		o.offset_top = -h * 0.5; o.offset_bottom = h * 0.5
	elif y <= bottom_gap:
		o.anchor_top = 0.0; o.anchor_bottom = 0.0
		o.offset_top = y; o.offset_bottom = y + h
	else:
		o.anchor_top = 1.0; o.anchor_bottom = 1.0
		o.offset_top = -bottom_gap - h; o.offset_bottom = -bottom_gap
	return o

## Put `node` where `box` is inside `inside`; the layout is kept (metadata "layout_") to come back to from a state.
func place(node: Control, box: Array, inside: Array) -> void:
	var o := layout(box, inside)
	for k in o:
		node.set(k, o[k])
	node.set_meta("layout_", o)

func picture(p: Dictionary, inside: Array) -> TextureRect:
	var rect := TextureRect.new()
	rect.texture = load(dir + String(p.file).get_file())
	rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	rect.stretch_mode = TextureRect.STRETCH_SCALE
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	place(rect, p.box, inside)
	return rect

func make(e: Dictionary, parent: Control, inside: Array, is_page: bool, lean: float) -> Control:
	var node: Control
	var box: Array = e.box
	var has_picture: bool = e.get("picture") != null
	var bg: Variant = e.get("bg")
	var border: Variant = e.get("border")
	if not is_page and not has_picture and ((bg != null and bg[3] > 0.0) or border != null):
		var panel := Panel.new()
		var style := StyleBoxFlat.new()
		style.bg_color = colour(bg) if bg != null else Color(0, 0, 0, 0)
		if border != null:
			var w: Array = border.widths
			style.border_width_top = int(round(w[0])); style.border_width_right = int(round(w[1]))
			style.border_width_bottom = int(round(w[2])); style.border_width_left = int(round(w[3]))
			style.border_color = colour(border.colour)
		var r: Array = e.get("radii", [0, 0, 0, 0])
		style.corner_radius_top_left = int(round(r[0])); style.corner_radius_top_right = int(round(r[1]))
		style.corner_radius_bottom_right = int(round(r[2])); style.corner_radius_bottom_left = int(round(r[3]))
		style.anti_aliasing = true
		panel.add_theme_stylebox_override("panel", style)
		node = panel
	else:
		node = Control.new()
	node.name = String(e.name)
	node.mouse_filter = Control.MOUSE_FILTER_IGNORE
	place(node, box, inside)
	node.set_meta("box", box)
	if e.get("part") != null:
		var part := String(e.part)
		node.set_meta("part", part)
		node.set_meta("parent_part", part.get_base_dir())
		# a part there is several of (the rows of a <list>): its place among them
		if e.get("row") != null:
			node.set_meta("row", int(e.row))
		by_part[part] = node
	# how far the part's own transform moves it (translateX(-50%)): a `left:` worked out later is measured from there
	if e.get("shift") != null:
		node.set_meta("shift", e.shift)
	if float(e.get("opacity", 1.0)) < 1.0:
		node.modulate.a = float(e.opacity)
	# a dialog's backdrop: the colour over the page behind it, while it is open
	if e.get("backdrop") != null:
		var dim := ColorRect.new()
		dim.name = String(e.name) + "_backdrop"
		dim.color = colour(e.backdrop)
		# backdrop-filter: blur(…): what is behind, blurred (a smaller copy of the screen), under the colour
		if float(e.get("backdropBlur", 0.0)) > 0.0:
			var shader := Shader.new()
			shader.code = "shader_type canvas_item;\nuniform sampler2D behind : hint_screen_texture, filter_linear_mipmap;\nuniform float lod = 2.0;\nuniform vec4 tint : source_color;\nvoid fragment() {\n\tvec3 under = textureLod(behind, SCREEN_UV, lod).rgb;\n\tCOLOR = vec4(mix(under, tint.rgb, tint.a), 1.0);\n}\n"
			var blurred := ShaderMaterial.new()
			blurred.shader = shader
			blurred.set_shader_parameter("lod", log(maxf(1.0, float(e.backdropBlur) * 1.5)) / log(2.0))
			blurred.set_shader_parameter("tint", colour(e.backdrop))
			dim.material = blurred
		var o := layout(boxes[-1], inside)
		for k in o:
			dim.set(k, o[k])
		dim.visible = false
		dim.set_meta("backdrop_of", String(e.get("part", e.name)))
		parent.add_child(dim)
		dim.owner = top
	parent.add_child(node)
	node.owner = top
	nodes[int(e.id)] = node
	boxes[int(e.id)] = box
	if has_picture:
		var photo := picture(e.picture, box)
		photo.name = "Picture"
		node.add_child(photo)
		photo.owner = top
	# a class the markup works out (class={…}): how the part looks under each value the play gave it (dump-ui.mjs). A
	# look that is a picture lies beside the part's own (Class_0, Class_1 …, hidden); one that is colours is kept as
	# numbers. The page's runtime puts on the one its binding says (metadata "classes": the class → its look).
	if e.get("classes") != null:
		var looks := {}
		var made := {}
		for value in e.classes:
			var c: Dictionary = e.classes[value]
			var look := {"opacity": float(c.get("opacity", 1.0))}
			if c.get("picture") != null:
				var key := "%s|%s" % [c.picture.file, c.picture.box]
				if not made.has(key):
					var other := picture(c.picture, box)
					other.name = "Class_%d" % made.size()
					other.visible = false
					node.add_child(other)
					other.owner = top
					made[key] = String(other.name)
				look["picture"] = made[key]
			if c.get("bg") != null:
				look["bg"] = c.bg
			if c.get("border") != null:
				look["border"] = c.border.colour
			if c.get("colour") != null:
				look["colour"] = c.colour
			looks[String(value)] = look
		node.set_meta("classes", looks)
	var index := 0
	for t in e.texts:
		if t.get("baked", false):
			index += 1
			continue
		var label := Label.new()
		label.name = label_name(int(t.slot)) if t.has("slot") else ("Words" if index == 0 else "Words%d" % (index + 1))
		index += 1
		label.text = String(t.text)
		var settings := LabelSettings.new()
		settings.font = font(t, lean)
		settings.font_size = int(round(float(t.size)))
		settings.font_color = colour(t.colour)
		if t.get("shadow") != null:
			# a soft shadow on the page is a hard-edged one here: thinner and fainter says the same
			var soft := float(t.shadow.blur)
			settings.shadow_color = colour(t.shadow.colour) * Color(1, 1, 1, 0.5 if soft > 2.0 else 1.0)
			settings.shadow_offset = Vector2(t.shadow.x, t.shadow.y)
			settings.shadow_size = int(round(soft * 0.25))
		label.label_settings = settings
		label.mouse_filter = Control.MOUSE_FILTER_IGNORE
		label.uppercase = String(t.get("transform", "")) == "uppercase"
		# how the page made room when these words grew (dump-ui.mjs): the runtime does the same with the words it puts
		if t.get("reflow") != null:
			label.set_meta("reflow", t.reflow)
		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT if String(t.align) in ["right", "end"] else (HORIZONTAL_ALIGNMENT_CENTER if String(t.align) == "center" else HORIZONTAL_ALIGNMENT_LEFT)
		if int(t.get("lines", 1)) > 1:
			label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		else:
			label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		place(label, t.box, box)
		node.add_child(label)
		label.owner = top
	if bool(e.get("button", false)):
		var press := Button.new()
		press.name = "Press"
		press.flat = true
		press.focus_mode = Control.FOCUS_NONE
		for s in ["normal", "hover", "pressed", "focus", "disabled"]:
			press.add_theme_stylebox_override(s, StyleBoxEmpty.new())
		press.set_anchors_preset(Control.PRESET_FULL_RECT)
		press.tooltip_text = String(e.get("label", ""))
		press.disabled = bool(e.get("disabled", false))
		node.add_child(press)
		press.owner = top
	# an <input type="range">: a slider a person moves, between the page's ends and in its steps. It is Godot's own
	# slider in the page's place; how the page drew its own is not carried
	if e.get("input") != null and String(e.input.get("type", "")) == "range":
		var said := func(k: String, otherwise: float) -> float: return String(e.input.get(k, "")).to_float() if String(e.input.get(k, "")).is_valid_float() else otherwise
		var slide := HSlider.new()
		slide.name = "Slide"
		slide.min_value = said.call("min", 0.0)
		slide.max_value = said.call("max", 100.0)
		slide.step = said.call("step", 1.0)
		slide.value = said.call("value", slide.min_value)
		slide.editable = not bool(e.get("disabled", false))
		slide.focus_mode = Control.FOCUS_NONE
		slide.set_anchors_preset(Control.PRESET_FULL_RECT)
		node.add_child(slide)
		slide.owner = top
	return node

## The page's font file with the weight, lean and letter spacing the words had.
func font(t: Dictionary, lean: float) -> Font:
	var f: Dictionary = t.font
	var slant := lean + (0.25 if bool(f.get("slanted", false)) else 0.0)
	var spacing := int(round(float(t.spacing)))
	var key := "%s/%d/%.3f/%d" % [f.file, int(f.weight), slant, spacing]
	if fonts.has(key):
		return fonts[key]
	var file: FontFile = load(dir + String(f.file).get_file())
	var made := FontVariation.new()
	made.base_font = file
	var axes := {}
	for axis in file.get_supported_variation_list():
		if axis == TextServerManager.get_primary_interface().name_to_tag("wght"):
			axes[axis] = float(f.weight)
	made.variation_opentype = axes
	if slant != 0.0:
		made.variation_transform = Transform2D(Vector2(1.0, slant), Vector2(0.0, 1.0), Vector2.ZERO)
	made.spacing_glyph = spacing
	fonts[key] = made
	return made
