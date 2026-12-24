class_name Clarity
extends RefCounted
## The drawing objects of a Clarity scene, as far as its own per-frame code needs them, standing in Godot.
## The scene's code (carried over by js2gd) makes these exactly as it made nodes, materials and textures in the
## browser, and changes them each frame. `bind` ties each to the Godot node of the same name in the scene the
## exporter made; `sync` then puts what the code changed where Godot draws it from: a place, whether it shows,
## the numbers a shader reads, a table of floats, a mesh attribute rewritten every frame.

const CUSTOM_SHIFT := [Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT, Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT, Mesh.ARRAY_FORMAT_CUSTOM2_SHIFT, Mesh.ARRAY_FORMAT_CUSTOM3_SHIFT]
const PLAIN_TURN := [0.0, 0.0, 0.0]
const PLAIN_SIZE := [1.0, 1.0, 1.0]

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
	var rotation = [0.0, 0.0, 0.0]     # heading, pitch, roll as Clarity's: applied y, then x, then z (Godot's own order)
	var quaternion = null              # [x, y, z, w]: it turns by this instead, when it has one
	var scale = [1.0, 1.0, 1.0]
	var visible = true
	var order = 0.0
	var cull = true
	var children := []
	var geometry = null
	var material = null
	var target: Node3D = null
	var path = null                    # a thing the play wrote down (made.json): its place under what the component draws
	var turned := false                # its turn or its size was ever not the plain one: from then on they are put on the node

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
		# its turn and its size: a thing the play wrote down has its own from there; one the code made has the plain
		# ones until the code gives it others (the node keeps what the exporter gave it until then)
		if thing.turned or thing.rotation != PLAIN_TURN or thing.scale != PLAIN_SIZE or thing.quaternion != null:
			thing.turned = true
			if thing.quaternion != null:
				target.quaternion = Quaternion(thing.quaternion[0], thing.quaternion[1], thing.quaternion[2], thing.quaternion[3])
			else:
				target.rotation = Vector3(thing.rotation[0], thing.rotation[1], thing.rotation[2])
			target.scale = Vector3(thing.scale[0], thing.scale[1], thing.scale[2])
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


# ---- what the scene's making functions made and hold, as the play wrote it down (made.json) ----
# A function that builds part of a scene and hands back {root, update, dispose} holds on to nodes, lists and numbers
# its update() reads every frame. Where the making of those could not be carried (it hangs on what the code that
# builds the meshes worked out), the exporter took the things themselves from the scene as it was played in Node
# (trace-play.mjs) and js2gd wrote the function as a class that starts by asking for them here: Clarity.made(…).
# A drawing object among them is the stand-in at its place under what the component draws, a thing two names hold is
# one thing here too, and a thing another making function made is made by that function's class.

static var _made := {}               # made.json
static var _made_values := {}        # a thing's number there → what it is here
static var _made_things: Array = []  # the nodes among them
static var _made_taken := {}         # which of the made things (its place in the list) → the object that is it here
static var _made_next: Variant = null

## Read what the play wrote down. Before anything of the scene is made; again for a start from the beginning.
static func load_made(file: String) -> void:
	_made = {}
	_made_values = {}
	_made_things = []
	_made_taken = {}
	_made_next = null
	if FileAccess.file_exists(file):
		var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(file))
		if data is Dictionary and data.get("format") == "clarity-made":
			_made = data

## A making function's class starts (`it`): which of the things the play wrote down it is (the next of its kind in
## the order they were made, or the one a name that holds it asked for), and what that one held: closure, a name →
## its value; returned, what it handed back that is not a function.
static func made(maker: String, it: Object) -> Dictionary:
	var list: Array = _made.get("instances", [])
	var index := -1
	if _made_next != null:
		index = int(_made_next)
		_made_next = null
	else:
		for i in list.size():
			if list[i].maker == maker and not _made_taken.has(i):
				index = i
				break
	if index < 0 or index >= list.size() or list[index].maker != maker:
		push_error("clarity: the play wrote down no %s that is not made here already" % maker)
		return {"closure": {}, "returned": {}}
	_made_taken[index] = it
	var one: Dictionary = list[index]
	if one.self is Dictionary and one.self.has("$"):
		_made_values[int(one.self["$"])] = it
	var closure := {}
	for k in one.closure:
		closure[k] = _made_value(one.closure[k])
	var returned := {}
	for k in one.returned:
		returned[k] = _made_value(one.returned[k])
	return {"closure": closure, "returned": returned}

static func _made_value(v: Variant) -> Variant:
	if not (v is Dictionary):
		return v
	if v.has("$n"):
		return NAN if v["$n"] == "NaN" else (-INF if String(v["$n"]).begins_with("-") else INF)
	if not v.has("$"):
		return null            # what could not be written down: a function, a thing of a class of the scene's own
	var id := int(v["$"])
	if _made_values.has(id):
		return _made_values[id]
	var o: Dictionary = _made.objects[id]
	match String(o.k):
		"array":
			var list: Array = []
			_made_values[id] = list
			for x in o.v:
				list.append(_made_value(x))
			return list
		"object":
			var table := {}
			_made_values[id] = table
			for k in o.v:
				table[k] = _made_value(o.v[k])
			return table
		"map":
			var map := {}
			_made_values[id] = map
			for pair in o.v:
				map[_made_value(pair[0])] = _made_value(pair[1])
			return map
		"set":
			var set_ := {}
			_made_values[id] = set_
			for x in o.v:
				set_[_made_value(x)] = true
			return set_
		"floats":
			var floats := PackedFloat32Array(o.v)
			_made_values[id] = floats
			return floats
		"node":
			var thing := Thing.new()
			_made_values[id] = thing
			_made_things.append(thing)
			thing.name = String(o.name)
			thing.position = o.position.duplicate()
			thing.rotation = o.rotation.duplicate()
			thing.quaternion = o.quaternion.duplicate() if o.quaternion != null else null
			thing.scale = o.scale.duplicate()
			thing.visible = bool(o.visible)
			thing.order = float(o.order)
			thing.cull = o.cull if o.cull != null else true
			thing.path = o.path
			thing.turned = true
			thing.material = _made_value(o.material)
			thing.geometry = _made_value(o.geometry)
			for c in o.children:
				thing.children.append(_made_value(c))
			return thing
		"stuff":
			var stuff := Stuff.new()
			_made_values[id] = stuff
			for k in o.uniforms:
				stuff.uniforms[k] = _made_value(o.uniforms[k])
			return stuff
		"shape":
			var shape := Shape.new()
			_made_values[id] = shape
			for k in o.attributes:
				shape.attributes[k] = {"data": _made_value(o.attributes[k].data)}
			return shape
		"table":
			var grid := Table.new()
			_made_values[id] = grid
			grid.width = int(o.width)
			grid.height = int(o.height)
			grid.data = PackedFloat32Array(o.data)
			return grid
		"picture":
			var picture := Picture.new()
			_made_values[id] = picture
			return picture
		"made":
			var index := int(o.i)
			if _made_taken.has(index):
				return _made_taken[index]
			var maker := String(_made.instances[index].maker)
			var script: Variant = _made.get("classes", {}).get(maker)
			if script == null:
				push_warning("clarity: a name holds a thing %s made, and that function was not carried" % maker)
				_made_values[id] = null
				return null
			_made_next = index
			var it: Variant = load(String(script)).call("made_", maker.get_slice("#", 1))
			_made_next = null
			return it
	_made_values[id] = null
	return null

## Tie the nodes the play wrote down to the Godot nodes at the same places under what the component draws: the one
## node the scene's root holds (<Primitive object={…}>), then child by child. Gives back how many were tied.
static func bind_made(scene: Node) -> int:
	var world := scene.get_node_or_null("World")
	var top: Node = null
	if world != null:
		for c in world.get_children():
			if c is Node3D and not (c is Camera3D):
				if top != null:
					push_warning("clarity: the scene's root holds more than one thing: the things the play wrote down are tied to the first")
					break
				top = c
	if top == null:
		return 0
	var count := 0
	for thing in _made_things:
		if thing.path == null:
			continue
		var node: Node = top
		for i in thing.path:
			node = node.get_child(int(i)) if node != null and int(i) < node.get_child_count() else null
		if node is Node3D:
			thing.target = node
			count += 1
	return count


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

## How large the window is: the size given by hand, or its own.
static func window_size() -> Vector2:
	return view if view != Vector2.ZERO else (Engine.get_main_loop() as SceneTree).root.get_visible_rect().size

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
		# what the code reads of a camera nothing has been asked of yet is the same wherever the scene is played (an
		# angle of 50, a square picture: the play's camera in trace-play.mjs), not what the dump left on the node: a
		# page made again asks its new camera for its own angle again, as it does in a browser
		if cam:
			camera.near = cam.near
			camera.far = cam.far

	func invalidate(_why: Variant = null) -> void:
		drawn += 1
		if root:
			Clarity.sync(root)

	func render() -> void:
		invalidate()
