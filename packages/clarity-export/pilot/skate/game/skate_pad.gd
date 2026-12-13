extends Node
## A gamepad, and the Steam Deck's own controls, said to the page as the keys it knows. Experience.clarity listens for
## keys and touches and has no gamepad of its own, so this is the one part of the game written by hand for the
## platform: each button is a key of the page, pressed and let go with the button; the stick and the d-pad hold ← or →
## while they are pushed. Select presses the page's "Ride the line" button.
##   A: Space (ollie)   X: X (kickflip)   Y: C (camera)   Start: P (pause)   Select: ride it yourself / watch the line

const DEAD := 0.35       # how far the stick goes before it counts
const KEYS := {JOY_BUTTON_A: " ", JOY_BUTTON_X: "x", JOY_BUTTON_Y: "c", JOY_BUTTON_START: "p"}

var page: ClarityPage
var stick := ""          # the arrow the stick holds now
var pad := ""            # and the d-pad

func _init(running: ClarityPage) -> void:
	page = running

func _input(event: InputEvent) -> void:
	if event is InputEventJoypadButton:
		if KEYS.has(event.button_index):
			page.key("keydown" if event.pressed else "keyup", KEYS[event.button_index])
		elif event.button_index == JOY_BUTTON_BACK and event.pressed:
			page.press("as/foot/console/actions/drive", "click")
		elif event.button_index in [JOY_BUTTON_DPAD_LEFT, JOY_BUTTON_DPAD_RIGHT]:
			pad = hold(pad, ("ArrowLeft" if event.button_index == JOY_BUTTON_DPAD_LEFT else "ArrowRight") if event.pressed else "")
	elif event is InputEventJoypadMotion and event.axis == JOY_AXIS_LEFT_X:
		stick = hold(stick, "ArrowLeft" if event.axis_value < -DEAD else "ArrowRight" if event.axis_value > DEAD else "")

## let go of the arrow held before, hold the new one
func hold(was: String, now: String) -> String:
	if now == was:
		return was
	if was != "":
		page.key("keyup", was)
	if now != "":
		page.key("keydown", now)
	return now
