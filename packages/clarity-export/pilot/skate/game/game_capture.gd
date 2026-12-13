extends SceneTree
## Plays the game to a moment and saves what is on the screen:
##   godot --path <project> --script res://skate/game/game_capture.gd -- <seconds of the demonstration> <picture.png> [moves]
## moves, for a ride by hand: e.g. "0.5:right,2.2:left,2.9:kickflip" (seconds: what happens then).

func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	var game = load("res://skate/game/game.tscn").instantiate()
	root.add_child(game)
	await process_frame
	game.set_process(false)
	game.page.visible = args.size() < 4
	var seconds := float(args[0])
	var moves := []
	if args.size() > 2 and args[2] != "":
		game.reset(false)
		for m in args[2].split(","):
			moves.append([float(m.split(":")[0]), m.split(":")[1]])
	var steps := int(round(seconds * 120.0))
	for i in steps:
		var now := float(i) / 120.0
		while moves.size() > 0 and moves[0][0] <= now:
			var what: String = moves.pop_front()[1]
			match what:
				"left": game.steering = -1.0
				"right": game.steering = 1.0
				"straight": game.steering = 0.0
				_: game.rules.pop(game.ride, what)
		if not game.ride.auto:
			game.ride.steer = game.steering
		game.rules.tickRide(game.ride, 1.0 / 120.0)
		if i % 2 == 1:
			game.camera_code.camera(game.ride, {"angle": float(game.angle), "soft": false, "paused": false}, 1.6, 1.0 / 60.0, game.memory)
	game.paused = true
	game.draw(0.0)
	game.paused = false
	game.show_page()
	if args.size() > 3 and args[3] == "notes":
		game.page.visible = true
		game.ask("help")
	for i in 6:
		await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(args[1])
	print("the game at %.3f s: distance %.2f m, score %d, trick '%s', grind %s → %s" % [game.ride.time, game.ride.distance, int(game.ride.score), game.ride.trick, str(game.ride.grind), args[1]])
	quit(0)
