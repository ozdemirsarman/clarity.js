extends SceneTree
# Opens a scene in a window, draws a few frames and saves what the viewport shows:
#   godot --path <project> --script res://addons/clarity_import/capture.gd -- <scene.tscn> <picture.png>

func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	var packed: PackedScene = load(args[0])
	root.add_child(packed.instantiate())
	for i in 12:
		await process_frame
	await RenderingServer.frame_post_draw
	var image := root.get_texture().get_image()
	image.save_png(args[1])
	print("captured %dx%d → %s" % [image.get_width(), image.get_height(), args[1]])
	quit(0)
