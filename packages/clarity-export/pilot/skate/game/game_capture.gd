extends SceneTree
## Plays the demonstration to a moment and saves what is on the screen, the page included:
##   godot --path <project> --script res://skate/game/game_capture.gd -- <seconds of the demonstration> <picture.png>
## The ride is stepped by the rules the component holds (world_auto.gd) and drawn by the component itself, the camera
## included. The host's own check (--shot, --at) does the same on the page's own clock.

func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	var game = load("res://skate/game/game.tscn").instantiate()
	root.add_child(game)
	await process_frame
	game.set_process(false)
	var world = game.world
	var rules = SkateWorld._ride_auto
	world.ride = rules.newRide(true)
	for i in int(round(float(args[0]) * 120.0)):
		rules.tickRide(world.ride, 1.0 / 120.0)
	game.experience.set_({"paused": true})
	game.page.refresh()
	world.draw(0.0)
	game.experience.set_({"paused": false})
	game.experience.tick(JS.invoke(game.experience.controller, "read", []))
	game.page.refresh()
	for i in 8:
		await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(args[1])
	print("the game at %.3f s: distance %.2f m, score %d, trick '%s' → %s" % [world.ride.time, world.ride.distance, int(world.ride.score), world.ride.trick, args[1]])
	quit(0)
