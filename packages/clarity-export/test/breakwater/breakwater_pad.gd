extends Node
## Breakwater Run: a gamepad, and the Steam Deck's own controls, said to the page as the keys it knows. The page listens
## for keys and touches and has no gamepad of its own: each button is a key of the page, pressed and let go with the
## button, or a click on one of its parts; the stick and the d-pad hold an arrow while they are pushed. Written by
## `clarity export godot`, again on every export. The buttons (A, stick as the page's keys suggest, Start from clarity.export.json):
##   A: Space
##   Start: p
##   the stick and the d-pad: ArrowLeft ArrowRight ArrowUp ArrowDown
## The page's keys no button reaches: Enter, Escape, r, w, s, a, d

const DEAD := 0.35       # how far the stick goes before it counts
const KEYS := {JOY_BUTTON_A: " ", JOY_BUTTON_START: "p"}
const CLICKS := {}
const ACROSS := ["ArrowLeft", "ArrowRight"]   # what the stick and the d-pad hold: left, right
const UPDOWN := ["ArrowUp", "ArrowDown"]   # and up, down ("" holds nothing)

var page: ClarityPage
var stick := ""          # the arrow the stick holds now, across
var stick_y := ""        # and up or down
var pad := ""            # the d-pad, across
var pad_y := ""          # and up or down

func _init(running: ClarityPage) -> void:
	page = running

func _input(event: InputEvent) -> void:
	if event is InputEventJoypadButton:
		if KEYS.has(event.button_index):
			page.key("keydown" if event.pressed else "keyup", KEYS[event.button_index])
		elif CLICKS.has(event.button_index) and event.pressed:
			page.press(CLICKS[event.button_index], "click")
		elif event.button_index in [JOY_BUTTON_DPAD_LEFT, JOY_BUTTON_DPAD_RIGHT]:
			pad = hold(pad, ACROSS[0 if event.button_index == JOY_BUTTON_DPAD_LEFT else 1] if event.pressed else "")
		elif event.button_index in [JOY_BUTTON_DPAD_UP, JOY_BUTTON_DPAD_DOWN]:
			pad_y = hold(pad_y, UPDOWN[0 if event.button_index == JOY_BUTTON_DPAD_UP else 1] if event.pressed else "")
	elif event is InputEventJoypadMotion and event.axis == JOY_AXIS_LEFT_X:
		stick = hold(stick, ACROSS[0] if event.axis_value < -DEAD else ACROSS[1] if event.axis_value > DEAD else "")
	elif event is InputEventJoypadMotion and event.axis == JOY_AXIS_LEFT_Y:
		stick_y = hold(stick_y, UPDOWN[0] if event.axis_value < -DEAD else UPDOWN[1] if event.axis_value > DEAD else "")

## let go of the arrow held before, hold the new one
func hold(was: String, now: String) -> String:
	if now == was:
		return was
	if was != "":
		page.key("keyup", was)
	if now != "":
		page.key("keydown", now)
	return now
