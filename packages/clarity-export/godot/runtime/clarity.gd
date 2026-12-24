class_name Clarity
extends RefCounted
## The drawing objects of a Clarity scene, as far as its own per-frame code needs them, standing in Godot.
## The scene's code (carried over by js2gd) makes these exactly as it made nodes, materials and textures in the
## browser, and changes them each frame. `bind` ties each to the Godot node of the same name in the scene the
## exporter made; `sync` then puts what the code changed where Godot draws it from: a place, whether it shows,
## the numbers a shader reads, a table of floats, a mesh attribute rewritten every frame.

const CUSTOM_SHIFT := [Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT, Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT, Mesh.ARRAY_FORMAT_CUSTOM2_SHIFT, Mesh.ARRAY_FORMAT_CUSTOM3_SHIFT]

## document.hidden: the page is not seen. Here: the window is minimised (a run without a window, as a test is, has none
## to hide: Godot calls that window minimised, and it is not taken as hidden)
## (a test may say what it is: hidden_now = true / false; null asks the window)
static var hidden_now: Variant = null
static func hidden() -> bool:
	if hidden_now != null:
		return hidden_now
	return DisplayServer.get_name() != "headless" and DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_MINIMIZED

## A node of the scene.
class Thing:
	extends RefCounted
	var name := ""
	var position = [0.0, 0.0, 0.0]
	var scale = [1.0, 1.0, 1.0]
	var visible = true
	var order = 0.0
	var cull = true
	var children := []
	var geometry = null
	var material = null
	var target: Node3D = null

	func add(...items: Array) -> Thing:
		for item in items:
			children.append(item)
		return self

	## the scene's node is freed with the scene; nothing to give back here
	func dispose() -> void:
		pass

## A mesh: only the attributes the scene rewrites while it runs are kept here.
class Shape:
	extends RefCounted
	var attributes := {}
	var bounds = null
	var changed := {}
	var arrays = null
	var mesh: ArrayMesh = null

	func touch(which = null) -> Shape:
		changed[which] = true
		return self

	func dispose() -> void:
		pass

## A table of floats a shader reads as a picture.
class Table:
	extends RefCounted
	var width := 0
	var height := 0
	var data: PackedFloat32Array
	var changed := true
	var texture: ImageTexture = null

	func touch() -> Table:
		changed = true
		return self

	func dispose() -> void:
		pass

	func picture() -> ImageTexture:
		if texture == null:
			texture = ImageTexture.create_from_image(Image.create_from_data(width, height, false, Image.FORMAT_RGBAF, data.to_byte_array()))
			changed = false
		elif changed:
			texture.update(Image.create_from_data(width, height, false, Image.FORMAT_RGBAF, data.to_byte_array()))
			changed = false
		return texture

## A picture from a file: the exporter gave it to the material already.
class Picture:
	extends RefCounted
	var file := ""

	func dispose() -> void:
		pass

## What a shader is given: name → { value }.
class Stuff:
	extends RefCounted
	var uniforms := {}

	func dispose() -> void:
		pass

static func node(geometry = null, material = null) -> Thing:
	var thing := Thing.new()
	thing.geometry = geometry
	thing.material = material
	return thing

static func geometry(rewritten: Dictionary) -> Shape:
	var shape := Shape.new()
	for key in rewritten:
		shape.attributes[key] = {"data": rewritten[key]}
	return shape

static func texture(options: Dictionary) -> Table:
	var table := Table.new()
	table.width = int(options.width)
	table.height = int(options.height)
	table.data = options.data
	return table

static func material(uniforms: Dictionary) -> Stuff:
	var stuff := Stuff.new()
	stuff.uniforms = uniforms
	return stuff

static func picture(file: Variant) -> Picture:
	var p := Picture.new()
	p.file = str(file)
	return p

## Tie a tree of stand-ins to the Godot nodes of the same names under `scene`. Gives back how many were tied.
static func bind(thing: Thing, scene: Node, inside: Node = null) -> int:
	var count := 0
	var found: Node = null
	if thing.name != "":
		found = (inside if inside else scene).find_child(String(thing.name).validate_node_name(), true, false)
	if found is Node3D:
		thing.target = found
		count += 1
	var index := 0
	for child in thing.children:
		count += bind(child, scene, thing.target)
		# a part without a name of its own is the child in the same place
		if child.target == null and thing.target != null and child.name == "" and index < thing.target.get_child_count() and thing.target.get_child(index) is Node3D:
			child.target = thing.target.get_child(index)
			count += 1
		index += 1
	return count

## Put what the scene's code changed where Godot draws it from.
static func sync(thing: Thing) -> void:
	var target := thing.target
	if target != null:
		target.position = Vector3(thing.position[0], thing.position[1], thing.position[2])
		target.visible = JS.truthy(thing.visible)
		var drawn := target as MeshInstance3D
		if drawn != null:
			if thing.material != null and target.visible:
				var shader := drawn.material_override as ShaderMaterial
				for key in thing.material.uniforms:
					var given: Variant = _given(thing.material.uniforms[key].value)
					if given != null:
						shader.set_shader_parameter(key, given)
			if thing.geometry != null and not thing.geometry.changed.is_empty():
				_reshape(drawn, thing.geometry)
	for child in thing.children:
		sync(child)

static func _given(value: Variant) -> Variant:
	if value is Table:
		return value.picture()
	if value is float or value is int or value is bool:
		return value
	if value is Array or value is PackedFloat32Array:
		match value.size():
			2: return Vector2(value[0], value[1])
			3: return Vector3(value[0], value[1], value[2])
			4: return Vector4(value[0], value[1], value[2], value[3])
	return null

## Write the rewritten attributes back into the mesh, the way the exporter laid it out: every attribute in its own
## channel of four floats, and a mesh that was drawn in copies written out copy by copy.
static func _reshape(drawn: MeshInstance3D, shape: Shape) -> void:
	var layout: Variant = drawn.get_meta("clarity_layout", null)
	if layout == null:
		shape.changed.clear()
		return
	if shape.arrays == null:
		shape.arrays = drawn.mesh.surface_get_arrays(0)
		shape.mesh = ArrayMesh.new()
		drawn.mesh = shape.mesh
	var copies := int(layout.copies)
	var corners := int(layout.corners)
	var flags := 0
	for c in layout.channels.size():
		flags |= Mesh.ARRAY_CUSTOM_RGBA_FLOAT << CUSTOM_SHIFT[c]
		var channel: Dictionary = layout.channels[c]
		if not shape.attributes.has(channel.name) or not (shape.changed.has(channel.name) or shape.changed.has(null)):
			continue
		var from: PackedFloat32Array = shape.attributes[channel.name].data
		var to: PackedFloat32Array = shape.arrays[Mesh.ARRAY_CUSTOM0 + c]
		var size := int(channel.size)
		for copy in copies:
			for corner in corners:
				var at := (copy * corners + corner) * 4
				var source := (copy if channel.instanced else corner) * size
				for k in size:
					to[at + k] = from[source + k]
		shape.arrays[Mesh.ARRAY_CUSTOM0 + c] = to
	shape.changed.clear()
	shape.mesh.clear_surfaces()
	shape.mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, shape.arrays, [], {}, flags)
	shape.mesh.custom_aabb = AABB(Vector3(-4000, -4000, -4000), Vector3(8000, 8000, 8000))


# ---- what a component's own script asks of the page, standing in Godot ----

## frame(fn) of @ozsarman/clarityjs/game-loop: fn(dt, elapsed) every frame, dt held under 0.1 s as there (a stalled
## frame must not throw the game forward); the host calls Clarity.tick(delta) once a frame, from its _process
static var _frames: Array = []
static var _elapsed := 0.0

static func frame(fn: Callable) -> Callable:
	var sub := {"fn": fn, "dead": false}
	_frames.append(sub)
	return func() -> void:
		sub.dead = true
		_frames.erase(sub)

static func tick(delta: float) -> void:
	var dt := minf(maxf(delta, 0.0), 0.1)
	_elapsed += dt
	for sub in _frames.duplicate():
		if sub.dead:
			continue
		var fn: Callable = sub.fn
		match fn.get_argument_count():
			0: fn.call()
			1: fn.call(dt)
			_: fn.call(dt, _elapsed)

## A size of the window given by hand, for a run with no window of its own (a test): every canvas has it, and
## Clarity.resized() tells what observes the window that it changed. ZERO: the window's own size.
static var view := Vector2.ZERO
static var _resizers: Array = []

static func resized() -> void:
	for r in _resizers.duplicate():
		r.fire()

## new ResizeObserver(fn): fn when the window's size changes; observe() a canvas, disconnect_() to stop
class Resize:
	extends RefCounted
	var fn: Callable
	var _on := false

	func _init(f: Callable) -> void:
		fn = f

	func observe(_canvas: Variant = null) -> void:
		if not Clarity._resizers.has(self):
			Clarity._resizers.append(self)
		var tree := Engine.get_main_loop() as SceneTree
		if _on or tree == null or tree.root == null:
			return
		_on = true
		var view := tree.root
		if not view.size_changed.is_connected(fire):
			view.size_changed.connect(fire)

	func disconnect_() -> void:
		_on = false
		Clarity._resizers.erase(self)
		var tree := Engine.get_main_loop() as SceneTree
		if tree == null or tree.root == null:
			return
		var view := tree.root
		if view.size_changed.is_connected(fire):
			view.size_changed.disconnect(fire)

	func fire() -> void:
		if fn.get_argument_count() > 0:
			fn.call([])
		else:
			fn.call()

## What <Scene onCreated={…}> hands a component: its canvas, its camera, and invalidate()/render() to draw again.
## Here: the window, a Camera3D, and putting what the code changed on the scene's nodes (Clarity.sync).
class Canvas:
	extends RefCounted
	var fixed := Vector2.ZERO         # a size given by hand (a test), for this canvas or for all (Clarity.view); otherwise the window's
	var clientWidth: float:
		get:
			return fixed.x if fixed != Vector2.ZERO else Clarity.view.x if Clarity.view != Vector2.ZERO else (Engine.get_main_loop() as SceneTree).root.get_visible_rect().size.x
	var clientHeight: float:
		get:
			return fixed.y if fixed != Vector2.ZERO else Clarity.view.y if Clarity.view != Vector2.ZERO else (Engine.get_main_loop() as SceneTree).root.get_visible_rect().size.y

class Lens:
	extends RefCounted
	var camera: Camera3D = null
	var aspect := 1.0
	var fov := 50.0
	var near := 0.1
	var far := 1000.0
	var eye = [0.0, 0.0, 0.0]
	var look = [0.0, 0.0, -1.0]
	var calls: Array = []             # a test reads what the component asked of the camera

	func perspective(f: float, a: float, n: float, z: float) -> void:
		fov = f
		aspect = a
		near = n
		far = z
		calls.append(["perspective", f, a, n, z])
		if camera:
			camera.fov = f
			camera.near = n
			camera.far = z

	func place(from: Variant, to: Variant) -> void:
		eye = from
		look = to
		calls.append(["place", from, to])
		if camera:
			camera.look_at_from_position(Vector3(from[0], from[1], from[2]), Vector3(to[0], to[1], to[2]), Vector3.UP)

class SceneApi:
	extends RefCounted
	var canvas := Canvas.new()
	var camera := Lens.new()
	var root: Thing = null            # what the component put in the scene (<Primitive object={…}>), tied to its nodes
	var drawn := 0

	func _init(cam: Camera3D = null) -> void:
		camera.camera = cam
		if cam:
			camera.fov = cam.fov
			camera.near = cam.near
			camera.far = cam.far

	func invalidate(_why: Variant = null) -> void:
		drawn += 1
		if root:
			Clarity.sync(root)

	func render() -> void:
		invalidate()
