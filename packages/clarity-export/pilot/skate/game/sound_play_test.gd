extends SceneTree
## The carried sound code playing for real (no recording): the demonstration rides for a few seconds of wall time while
## sound_auto.gd plays the clips the exporter wrote, through Godot's players. It checks what can be checked without
## ears: the three loops play from the files, the ride's knocks start and run out by themselves (their voices end and
## leave the code's list), the left/right bus of the wind is made and taken away, and silencing stops everything.
##   godot --headless --path <project> --script res://skate/game/sound_play_test.gd

var rules
var sound
var ride
var elapsed := 0.0
var started_buses := 0
var most_hits := 0
var ended_hits := 0
var seen_hits := 0
var phase := 0
var waited := 0.0
var problems: Array = []

func _initialize() -> void:
	Engine.max_fps = 120
	rules = load("res://skate/game/ride_auto.gd").new()
	ClarityAudio.dir = "res://skate/sound/"
	started_buses = AudioServer.bus_count
	sound = SkateSound.makeSkateSound()
	ride = rules.newRide(true)
	sound.set_(true)

func _process(delta: float) -> bool:
	if phase == 0:
		elapsed += delta
		var steps := int(round(delta * 120.0))
		for i in maxi(1, steps):
			rules.tickRide(ride, 1.0 / 120.0)
		var before: int = sound.hits.size()
		sound.update(ride, false)
		if sound.hits.size() > before:
			seen_hits += sound.hits.size() - before
		most_hits = maxi(most_hits, sound.hits.size())
		if elapsed > 0.5:
			for name in ["wheels", "air", "steel"]:
				var v = sound.get(name)
				if v == null or not v.playing or v.player == null or not v.player.playing:
					if not problems.has(name): problems.append(name + " is not playing")
		if elapsed > 6.0:
			ended_hits = seen_hits - sound.hits.size()
			if AudioServer.bus_count != started_buses + 1:
				problems.append("%d buses, the wind's own expected" % (AudioServer.bus_count - started_buses))
			sound.silence()
			phase = 1
		return false
	waited += delta
	if waited < 0.4:
		return false
	var players := root.get_children().filter(func(n): return n is AudioStreamPlayer).size()
	if players != 0: problems.append("%d players left after silencing" % players)
	if AudioServer.bus_count != started_buses: problems.append("the wind's bus is still there")
	if sound.wheels != null: problems.append("the loops are still held")
	if seen_hits == 0: problems.append("no knock was played")
	if ended_hits == 0: problems.append("no knock ran out by itself")
	print("PLAY: %.1f s of the ride with the clips the exporter wrote: 3 loops, %d knocks (%d ran out by themselves, at most %d at once); silenced: %d players left, %d extra buses%s" % [elapsed, seen_hits, ended_hits, most_hits, players, AudioServer.bus_count - started_buses, "" if problems.is_empty() else " — " + "; ".join(problems)])
	quit(0 if problems.is_empty() else 1)
	return true
