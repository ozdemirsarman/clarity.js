extends SceneTree
# Clarity → Godot, step 4: what the exporter wrote (res://<name>/clarity.json + clarity.bin, shaders, pictures)
# as a Godot scene: meshes, shader materials, a tree of nodes, a camera. Run once:
#   godot --headless --path <project> --script res://addons/clarity_import/import.gd -- <name>
# It writes <name>/<name>.tscn, meshes/*.res and materials/*.tres, which are then yours to open and change.
# Exit code 3: a picture's import settings were changed (smaller copies on); import again and run this again.

const CUSTOM_SHIFT := [Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT, Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT, Mesh.ARRAY_FORMAT_CUSTOM2_SHIFT, Mesh.ARRAY_FORMAT_CUSTOM3_SHIFT]

var dir := ""
var bin := PackedByteArray()
var scene := {}
var textures := {}
var meshes := {}
var materials := {}
var layouts := {}
var priorities := {}     # a node's order → the render priority its material gets

func _init() -> void:
	var args := OS.get_cmdline_user_args()
	var scene_name: String = args[0] if args.size() > 0 else "scene"
	quit(build(scene_name))

func part(ref: Dictionary) -> PackedByteArray:
	return bin.slice(int(ref.offset), int(ref.offset) + int(ref.bytes))

func build(scene_name: String) -> int:
	dir = "res://%s/" % scene_name
	scene = JSON.parse_string(FileAccess.get_file_as_string(dir + "clarity.json"))
	if scene == null or scene.get("format") != "clarity-for-godot":
		push_error("no clarity.json in " + dir)
		return 1
	bin = FileAccess.get_file_as_bytes(dir + "clarity.bin")
	for d in ["meshes", "materials", "textures"]:
		DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(dir + d))

	# pictures
	var again := false
	for t in scene.textures:
		if t.has("file"):
			var path: String = dir + t.file
			var settings := ConfigFile.new()
			if settings.load(path + ".import") != OK:
				push_error("not imported yet: " + path + " (run godot --import first)")
				return 1
			if bool(t.mipmap) and not settings.get_value("params", "mipmaps/generate", false):
				settings.set_value("params", "mipmaps/generate", true)
				settings.save(path + ".import")
				again = true
			else:
				textures[int(t.id)] = load(path)
		else:
			# made in code: a table of floats a shader reads, or bytes painted there (four a pixel)
			var floats := String(t.get("format", "rgba32f")) == "rgba32f"
			var image := Image.create_from_data(int(t.width), int(t.height), false, Image.FORMAT_RGBAF if floats else Image.FORMAT_RGBA8, part(t.data))
			if bool(t.get("mipmap", false)):
				image.generate_mipmaps()
			var made := ImageTexture.create_from_image(image)
			var to := dir + "textures/table_%d.res" % int(t.id)
			ResourceSaver.save(made, to, ResourceSaver.FLAG_CHANGE_PATH)
			textures[int(t.id)] = made
	if again:
		print("clarity import: picture settings changed, import again")
		return 3

	# meshes
	for g in scene.geometries:
		var floats := part(g.vertices).to_float32_array()
		var corners := PackedVector3Array()
		corners.resize(int(g.vertex_count))
		for i in int(g.vertex_count):
			corners[i] = Vector3(floats[i * 3], floats[i * 3 + 1], floats[i * 3 + 2])
		var arrays := []
		arrays.resize(Mesh.ARRAY_MAX)
		arrays[Mesh.ARRAY_VERTEX] = corners
		arrays[Mesh.ARRAY_INDEX] = part(g.indices).to_int32_array()
		var flags := 0
		for c in g.customs.size():
			arrays[Mesh.ARRAY_CUSTOM0 + c] = part(g.customs[c]).to_float32_array()
			flags |= Mesh.ARRAY_CUSTOM_RGBA_FLOAT << CUSTOM_SHIFT[c]
		var mesh := ArrayMesh.new()
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays, [], {}, flags)
		# a Clarity shader moves corners itself: Godot must not decide from the stored box that the mesh is out of sight
		mesh.custom_aabb = AABB(Vector3(-4000, -4000, -4000), Vector3(8000, 8000, 8000))
		ResourceSaver.save(mesh, dir + "meshes/%s.res" % g.name, ResourceSaver.FLAG_CHANGE_PATH)
		meshes[int(g.id)] = mesh
		layouts[int(g.id)] = g.get("layout")

	# materials
	for m in scene.materials:
		var material := ShaderMaterial.new()
		material.shader = load(dir + m.shader)
		for key in m.uniforms:
			var u: Dictionary = m.uniforms[key]
			if u.has("texture"):
				material.set_shader_parameter(key, textures[int(u.texture)])
			else:
				material.set_shader_parameter(key, value_of(u.type, u.value))
		ResourceSaver.save(material, dir + "materials/%s.tres" % m.name, ResourceSaver.FLAG_CHANGE_PATH)
		materials[int(m.id)] = material

	# the tree
	var top := Node3D.new()
	top.name = scene_name.capitalize()
	rank_orders()
	var world := make(scene.root, top, top)
	world.name = "World"

	var camera := Camera3D.new()
	camera.name = "Camera"
	var v: Array = scene.camera.view
	var view := Transform3D(Basis(Vector3(v[0], v[1], v[2]), Vector3(v[4], v[5], v[6]), Vector3(v[8], v[9], v[10])), Vector3(v[12], v[13], v[14]))
	camera.transform = view.affine_inverse()
	camera.fov = scene.camera.fov
	camera.near = scene.camera.near
	camera.far = scene.camera.far
	camera.current = true
	top.add_child(camera)
	camera.owner = top

	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color(String(scene.background))
	var sky := WorldEnvironment.new()
	sky.name = "Environment"
	sky.environment = environment
	top.add_child(sky)
	sky.owner = top

	# the lens the scene is drawn through: a node that draws the scene as light and brings the picture to the screen
	if scene.get("lens") != null:
		var lens := Node.new()
		lens.name = "Lens"
		lens.set_script(load(dir + "game/clarity_lens.gd"))
		for k in scene.lens:
			lens.set(k, scene.lens[k])
		for k in ["down", "up", "film"]:
			lens.set(k, load(dir + "lens/%s.gdshader" % k))
		top.add_child(lens)
		lens.owner = top

	var packed := PackedScene.new()
	packed.pack(top)
	var result := ResourceSaver.save(packed, dir + scene_name + ".tscn")
	print("clarity import: %s%s.tscn — %d meshes, %d materials, %d pictures" % [dir, scene_name, meshes.size(), materials.size(), textures.size()])
	top.free()
	return 0 if result == OK else 1

## Godot's render priority runs from -128 to 127; a scene's orders need not (a sky at -5000, its glow at -4950, its
## curtains at -4900). Where they all fit they are kept as they are. Where they do not, they keep their order among
## each other and not their numbers: cut off at -128 those three would be one, and which is drawn over which would
## be left to how far each is (a sky that does not write depth is drawn among the see-through things in Godot, so
## it would cover the light added before it).
func rank_orders() -> void:
	var orders: Array = []
	var walk := func(n: Dictionary, again: Callable) -> void:
		if n.geometry != null and n.material != null and not orders.has(int(n.order)):
			orders.append(int(n.order))
		for child in n.children:
			again.call(child, again)
	walk.call(scene.root, walk)
	orders.sort()
	var fits: bool = orders.is_empty() or (orders[0] >= -128 and orders[-1] <= 127)
	var below := orders.filter(func(o): return o < 0)
	var above := orders.filter(func(o): return o > 0)
	for o in orders:
		priorities[o] = o if fits else (0 if o == 0 else (maxi(-128, below.find(o) - below.size()) if o < 0 else mini(127, above.find(o) + 1)))

func value_of(type: String, value: Variant) -> Variant:
	match type:
		"float": return float(value)
		"int": return int(value)
		"bool": return bool(value)
		"vec2": return Vector2(value[0], value[1])
		"vec3": return Vector3(value[0], value[1], value[2])
		"vec4": return Vector4(value[0], value[1], value[2], value[3])
	return value

func make(n: Dictionary, parent: Node, owner: Node) -> Node3D:
	var node: Node3D
	if n.geometry != null and n.material != null:
		var drawn := MeshInstance3D.new()
		drawn.mesh = meshes[int(n.geometry)]
		var material: ShaderMaterial = materials[int(n.material)]
		material.render_priority = priorities.get(int(n.order), clampi(int(n.order), -128, 127))
		drawn.material_override = material
		# how the mesh was laid out (which channel holds which attribute, how many copies were written out):
		# what the scene's own per-frame code needs to rewrite it (clarity.gd)
		if layouts.get(int(n.geometry)) != null:
			drawn.set_meta("clarity_layout", layouts[int(n.geometry)])
		node = drawn
	else:
		node = Node3D.new()
	var label := String(n.name).validate_node_name()
	if label != "":
		node.name = label
	node.position = Vector3(n.position[0], n.position[1], n.position[2])
	if n.quaternion != null:
		node.quaternion = Quaternion(n.quaternion[0], n.quaternion[1], n.quaternion[2], n.quaternion[3])
	else:
		node.rotation = Vector3(n.rotation[0], n.rotation[1], n.rotation[2])
	node.scale = Vector3(n.scale[0], n.scale[1], n.scale[2])
	node.visible = bool(n.visible)
	parent.add_child(node, true)
	node.owner = owner
	for child in n.children:
		make(child, node, owner)
	return node
