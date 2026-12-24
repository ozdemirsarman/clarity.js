class_name ClarityAudio
extends RefCounted
## @clarity-js/audio, as far as a scene's own sound code needs it, standing in Godot. The scene's sound code (carried
## over by js2gd) asks this for sounds and plays them exactly as it asked `audio` in the browser.
##
## What is kept from audio.js: a sound plays as voices, at most 8 at once (the oldest is stopped for a new one); a sound
## that is not looping is not started again within 0.03 s; a voice has a volume, a rate and a pan that can be changed
## while it plays; stop(fade) fades it out over `fade` seconds (the same curve: down by e every fade/4 seconds, about
## 35 dB, then cut); a voice's `ended` comes true when it stops or runs out, and what waits on it runs after the code
## that made it true, as JavaScript runs it.
## What is not: the samples are not made here. A clip made from numbers in the browser is a file the exporter wrote
## (trace-play.mjs, as the scene is played), found by the clip's name. Changes of volume and rate are not eased over 20 ms as in the browser.
## Sounds from files, music, buses, positions in space and `detune` are not carried yet.

## where the exporter put the clips: <dir><name>.wav
static var dir := "res://sound/"
static var state := "running"
## for a test: nothing is heard, a clock the test moves stands for time, and what the code asks for is written down
static var recording := false
static var clock := 0.0
static var lengths := {}
static var calls: Array = []
static var tick := 0
static var live: Array = []

static var _pending: Array = []
static var _flush_asked := false
static var _buses := 0

static func unlock() -> void:
	pass

static func now() -> float:
	return clock if recording else Time.get_ticks_usec() / 1.0e6

## audio.sound(samples, options): the samples are the file the exporter wrote for this name
static func sound(_samples: Variant, options: Dictionary = {}) -> Sound:
	return Sound.new(options)

## the file a clip of this name was written to: "Afterglow / roof wind" → roof-wind
static func slug(name: String) -> String:
	var tail := name.get_slice("/", name.count("/")).strip_edges().to_lower()
	var out := ""
	var dash := false
	for ch in tail:
		var ok := (ch >= "a" and ch <= "z") or (ch >= "0" and ch <= "9")
		if ok:
			out += ch
			dash = false
		elif not dash:
			out += "-"
			dash = true
	return out

## for a test: the clock moves to `t`; a voice that has run out ends, and what waited on it runs
static func advance(t: float) -> void:
	clock = t
	for v in live.duplicate():
		if not v.loop and v.started + float(lengths.get(v.sound.name, INF)) <= clock + 1.0e-9:
			v._end("end")
	flush()

## run what waited on a promise that came true (JavaScript's microtasks)
static func flush() -> void:
	_flush_asked = false
	while _pending.size():
		var now_ := _pending.duplicate()
		_pending.clear()
		for f in now_:
			if f.get_argument_count() > 0:
				f.call(null)
			else:
				f.call()

static func _later(f: Callable) -> void:
	_pending.append(f)
	if not recording and not _flush_asked:
		_flush_asked = true
		flush.call_deferred()

static func _root() -> Node:
	return (Engine.get_main_loop() as SceneTree).root

static func _note(entry: Array) -> void:
	if recording:
		calls.append([tick] + entry)


## A promise that comes true later: a voice's `ended`.
class Ended:
	extends RefCounted
	var done := false
	var waiting: Array = []

	func then_(f: Callable) -> void:
		if done:
			ClarityAudio._later(f)
		else:
			waiting.append(f)

	func resolve() -> void:
		if done:
			return
		done = true
		for f in waiting:
			ClarityAudio._later(f)
		waiting.clear()


## A sound: what audio.sound() gives. play() makes a voice of it.
class Sound:
	extends RefCounted
	var name := ""
	var volume := 1.0
	var voices := 8
	var gap := 0.03
	var file := ""
	var stream: AudioStreamWAV = null
	var _voices: Array = []
	var _last := -INF

	func _init(o: Dictionary) -> void:
		name = str(o.get("name", ""))
		volume = float(o.get("volume", 1.0))
		voices = maxi(1, int(o.get("voices", 8)))
		gap = float(o.get("gap", 0.03))
		file = ClarityAudio.dir + ClarityAudio.slug(name) + ".wav"
		if not ClarityAudio.recording:
			stream = load(file)
			if stream == null:
				push_error("clarity audio: no clip at %s for the sound \"%s\"" % [file, name])

	var playing: bool:
		get:
			return _voices.size() > 0

	func play(o: Dictionary = {}) -> Voice:
		var t := ClarityAudio.now()
		if not bool(o.get("loop", false)) and t - _last < gap:
			return Voice.new(self, o, true)
		_last = t
		if _voices.size() >= voices:
			_voices[0].stop(0.01)
		var v := Voice.new(self, o, false)
		_voices.append(v)
		return v

	func stop(fade: float = 0.02) -> void:
		for v in _voices.duplicate():
			v.stop(fade)


## A voice: one sound playing.
class Voice:
	extends RefCounted
	var sound: Sound
	var ended := Ended.new()
	var playing := true
	var loop := false
	var started := 0.0
	var player: AudioStreamPlayer = null
	var _vol := 1.0
	var _rate := 1.0
	var _pan := 0.0
	var _bus := ""
	var _finished := Callable()

	func _init(s: Sound, o: Dictionary, silent: bool) -> void:
		sound = s
		if silent:          # too soon after the last one: nothing plays, and it has ended already
			playing = false
			ended.resolve()
			return
		_vol = float(o.get("volume", 1.0))
		_rate = float(o.get("rate", 1.0))
		_pan = clampf(float(o.get("pan", 0.0)), -1.0, 1.0)
		loop = bool(o.get("loop", false))
		started = ClarityAudio.now()
		ClarityAudio._note(["play", s.name, _vol, loop, _pan])
		ClarityAudio.live.append(self)
		if ClarityAudio.recording or s.stream == null:
			return
		var stream: AudioStreamWAV = s.stream
		if loop:
			stream = stream.duplicate()
			stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
			stream.loop_begin = 0
			stream.loop_end = int(round(stream.get_length() * stream.mix_rate))
		player = AudioStreamPlayer.new()
		player.stream = stream
		if _pan != 0.0:
			_bus = _panned(_pan)
			player.bus = _bus
		_level()
		player.pitch_scale = maxf(0.01, _rate)
		ClarityAudio._root().add_child(player)
		_finished = _end.bind("end")
		player.finished.connect(_finished)
		player.play()

	var volume: float:
		get:
			return _vol
		set(x):
			_vol = float(x)
			_level()

	var rate: float:
		get:
			return _rate
		set(x):
			_rate = float(x)
			if player:
				player.pitch_scale = maxf(0.01, _rate)

	var pan: float:
		get:
			return _pan
		set(x):
			_pan = clampf(float(x), -1.0, 1.0)
			if _bus != "":
				var at := AudioServer.get_bus_index(_bus)
				if at >= 0:
					(AudioServer.get_bus_effect(at, 0) as AudioEffectPanner).pan = _pan

	## stop, fading over `fade` seconds (a hard cut clicks)
	func stop(fade: float = 0.02) -> void:
		if not playing:
			return
		ClarityAudio._note(["stop", sound.name, fade])
		if player:
			player.finished.disconnect(_finished)
			var p := player
			player = null
			if fade > 0.0:
				var tween := p.create_tween()
				tween.tween_property(p, "volume_db", p.volume_db - 34.74, fade)
				tween.tween_callback(_gone.bind(p))
			else:
				_gone(p)
		_end("stopped")

	func _level() -> void:
		if player:
			player.volume_db = linear_to_db(maxf(_vol * sound.volume, 0.00001))

	func _end(why: String) -> void:
		if not playing:
			return
		playing = false
		if why == "end":
			ClarityAudio._note(["end", sound.name])
			if player:
				_gone(player)
				player = null
		sound._voices.erase(self)
		ClarityAudio.live.erase(self)
		ended.resolve()

	func _gone(p: AudioStreamPlayer) -> void:
		p.stop()
		p.queue_free()
		if _bus != "":
			var at := AudioServer.get_bus_index(_bus)
			if at >= 0:
				AudioServer.remove_bus(at)
			_bus = ""

	## a bus of its own that places the voice left or right
	static func _panned(side: float) -> String:
		ClarityAudio._buses += 1
		var name := "clarity-pan-%d" % ClarityAudio._buses
		AudioServer.add_bus()
		var at := AudioServer.bus_count - 1
		AudioServer.set_bus_name(at, name)
		AudioServer.set_bus_send(at, "Master")
		var panner := AudioEffectPanner.new()
		panner.pan = side
		AudioServer.add_bus_effect(at, panner)
		return name
