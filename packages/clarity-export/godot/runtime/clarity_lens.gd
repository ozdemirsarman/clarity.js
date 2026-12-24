class_name ClarityLens
extends Node
## The lens a Clarity scene is drawn through (<Scene effects={createLens({…})}>), in Godot, as packages/clarity-gl/src/fx.js
## draws it: the scene is drawn as light, with range to spare, into a picture of its own; what is brighter than white
## glows (a chain of smaller and smaller pictures, then back up, each adding what it has); and one last step over the
## whole picture takes the exposure, the film curve and the screen's colours. The importer puts this node in the scene,
## beside its World and its Camera, with the numbers found in the source; they may be changed here, also while it runs.
##
## Nothing of the scene is moved: the picture of light is a SubViewport that looks at the same world through the same
## camera (use_hdr_2d: in the Compatibility renderer such a viewport holds light as it is, over 1 and added up), and
## the window itself draws no 3D while the lens is there. The scene's shaders write light when `clarity_light` is on,
## which this node switches on; without it (the scene open in the editor) each takes the film curve of its own pixels.

@export var exposure := 1.0
@export var bloom := 0.5         ## how much of the glow is added; 0: no glow
@export var threshold := 1.0     ## what is brighter than this glows (1: paper white)
@export var knee := 0.5
@export_range(1, 8) var levels := 5   ## how wide the glow reaches: each level doubles it
@export var spread := 1.0
@export_range(0, 8) var samples := 4  ## smooth edges; 0: as drawn
@export var vignette := 0.0
@export var grain := 0.0
@export var dpr := 2.0           ## the scene's own dpr: how many pixels a page's pixel is at most, as the glow counts them
@export var down: Shader         ## lens/down.gdshader
@export var up: Shader           ## lens/up.gdshader
@export var film: Shader         ## lens/film.gdshader

var light: SubViewport           # the scene, as light
var downs: Array[SubViewport] = []
var ups: Array[SubViewport] = []
var last: ShaderMaterial         # exposure, glow, film curve, over the window
var _over: CanvasLayer
var _time := 0.0
var _was_off := false

func _ready() -> void:
	var window := get_viewport()
	var camera := get_node_or_null("../Camera") as Camera3D
	if camera == null or film == null:
		push_warning("clarity: a lens without its camera or its film: the scene is drawn without it")
		return
	light = _picture("Light")
	# a browser gives at least as many samples as are asked for: one asked for is drawn with two
	light.msaa_3d = Viewport.MSAA_DISABLED if samples < 1 else Viewport.MSAA_2X if samples <= 2 else Viewport.MSAA_4X if samples <= 4 else Viewport.MSAA_8X
	light.disable_3d = false
	RenderingServer.viewport_attach_camera(light.get_viewport_rid(), camera.get_camera_rid())
	_was_off = window.disable_3d
	window.disable_3d = true
	_as_light(true)
	# the glow: down the chain, each picture half of the one before it, and up again
	if bloom > 0.0 and down and up:
		for i in levels:
			downs.append(_pass("Down%d" % i, down, {"picture": (light if i == 0 else downs[i - 1]).get_texture(), "first": i == 0}))
		var low := downs[-1]
		for i in range(levels - 2, -1, -1):
			low = _pass("Up%d" % i, up, {"low": low.get_texture(), "high": downs[i].get_texture()})
			ups.append(low)
	# the last step, under the page
	_over = CanvasLayer.new()
	_over.name = "Film"
	_over.layer = -128
	add_child(_over)
	last = _sheet(_over, film)
	last.set_shader_parameter("picture", light.get_texture())
	if downs.size():
		last.set_shader_parameter("glow", (ups[-1] if ups.size() else downs[-1]).get_texture())
	window.size_changed.connect(_fit)
	_fit()
	_say()

func _exit_tree() -> void:
	if light == null:
		return
	var window := get_viewport()
	window.disable_3d = _was_off
	if window.size_changed.is_connected(_fit):
		window.size_changed.disconnect(_fit)
	_as_light(false)

func _process(delta: float) -> void:
	if last == null:
		return
	_time = fmod(_time + delta, 64.0)
	_say()

## The numbers, given to the shaders.
func _say() -> void:
	last.set_shader_parameter("exposure", exposure)
	last.set_shader_parameter("bloom", bloom if downs.size() else 0.0)
	last.set_shader_parameter("vignette", vignette)
	last.set_shader_parameter("grain", grain)
	last.set_shader_parameter("time", _time)
	if downs.size():
		var first := _material(downs[0])
		first.set_shader_parameter("threshold", threshold)
		first.set_shader_parameter("knee", knee)
	for u in ups:
		_material(u).set_shader_parameter("spread", spread)

## The pictures made as large as the window is now. The light has the window's own pixels. The glow counts in the
## page's: its reach is a number of halvings, so it is as wide here as in a browser whose screen has as many pixels to
## a page's pixel as this window has, and no more of them than the scene's dpr.
func _fit() -> void:
	var window := get_viewport()
	var real := Vector2(window.size)
	light.size = _size(real)
	var page := window.get_visible_rect().size
	var ratio := minf(real.y / maxf(page.y, 1.0), dpr)
	var whole := _size(page * ratio)
	var from := Vector2(whole)
	for i in downs.size():
		downs[i].size = _size(Vector2(whole.x >> (i + 1), whole.y >> (i + 1)))
		_material(downs[i]).set_shader_parameter("texel", Vector2.ONE / from)
		from = Vector2(downs[i].size)
	for k in ups.size():
		var i := downs.size() - 2 - k
		var low := downs[-1] if k == 0 else ups[k - 1]
		ups[k].size = downs[i].size
		_material(ups[k]).set_shader_parameter("texel", Vector2.ONE / Vector2(low.size))

func _size(v: Vector2) -> Vector2i:
	return Vector2i(maxi(2, roundi(v.x)), maxi(2, roundi(v.y)))

## Whether the scene's shaders write light (for the lens) or the screen's colours (as they do without it). The colour
## behind the scene is a colour as written; in a picture of light it is that colour's light.
func _as_light(on: bool) -> void:
	for n in get_parent().find_children("*", "MeshInstance3D", true, false):
		var m := (n as MeshInstance3D).material_override as ShaderMaterial
		if m:
			m.set_shader_parameter("clarity_light", on)
	var sky := get_node_or_null("../Environment") as WorldEnvironment
	if sky and sky.environment and RenderingServer.get_current_rendering_method() == "gl_compatibility":
		var c := sky.environment.background_color
		sky.environment.background_color = c.srgb_to_linear() if on else c.linear_to_srgb()

## A picture that holds light. They are drawn in the order they are made, before the window is.
func _picture(called: String) -> SubViewport:
	var v := SubViewport.new()
	v.name = called
	v.use_hdr_2d = true
	v.disable_3d = true
	v.gui_disable_input = true
	v.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(v)
	return v

func _pass(called: String, shader: Shader, given: Dictionary) -> SubViewport:
	var v := _picture(called)
	var m := _sheet(v, shader)
	for k in given:
		m.set_shader_parameter(k, given[k])
	return v

func _sheet(parent: Node, shader: Shader) -> ShaderMaterial:
	var sheet := ColorRect.new()
	sheet.name = "Sheet"
	sheet.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sheet.set_anchors_preset(Control.PRESET_FULL_RECT)
	var m := ShaderMaterial.new()
	m.shader = shader
	sheet.material = m
	parent.add_child(sheet)
	return m

func _material(v: SubViewport) -> ShaderMaterial:
	return (v.get_node("Sheet") as ColorRect).material as ShaderMaterial
