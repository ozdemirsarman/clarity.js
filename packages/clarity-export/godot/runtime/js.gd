class_name JS
extends RefCounted
## The few habits of JavaScript that code carried over by js2gd leans on.

## /pattern/flags.test(text): does the pattern match somewhere in the text (i: whatever the case)?
static var _regexes := {}
static func regex_test(pattern: String, flags: String, text: Variant) -> bool:
	var key := flags + "/" + pattern
	if not _regexes.has(key):
		_regexes[key] = RegEx.create_from_string(("(?i)" if "i" in flags else "") + pattern)
	return _regexes[key].search(str_(text)) != null

## JavaScript's "is it truthy?": false for false, 0, NaN, "", null.
static func truthy(x: Variant) -> bool:
	match typeof(x):
		TYPE_NIL: return false
		TYPE_BOOL: return x
		TYPE_INT: return x != 0
		TYPE_FLOAT: return x != 0.0 and not is_nan(x)
		TYPE_STRING, TYPE_STRING_NAME: return x != ""
	return true

## a || b as a value. Both sides are worked out before the choice is made.
static func or_(a: Variant, b: Variant) -> Variant:
	return a if truthy(a) else b

## a && b as a value.
static func and_(a: Variant, b: Variant) -> Variant:
	return b if truthy(a) else a

## a ?? b
static func or_null(a: Variant, b: Variant) -> Variant:
	return b if a == null else a

## What a page shows for a value written in its words ({value}): nothing for null, else the value as a string.
static func text(x: Variant) -> String:
	return "" if x == null else str_(x)

## s.padStart(n, with)
static func pad_start(x: Variant, n: Variant, with: Variant = " ") -> String:
	var s := str_(x)
	var fill := str_(with)
	var need := int(n) - s.length()
	if need <= 0 or fill == "":
		return s
	var pad := ""
	while pad.length() < need:
		pad += fill
	return pad.substr(0, need) + s

## o.m(…) for a thing handed in later: an object's method, or a function in a table (what a component hands its page)
static func invoke(target: Variant, method: String, arguments: Array) -> Variant:
	if target is Object:
		return target.callv(method, arguments)
	if target is Dictionary and target.get(method) is Callable:
		return target[method].callv(arguments)
	push_error("JS.invoke: %s has no %s" % [typeof(target), method])
	return null

## A number as JavaScript writes it into a string: 3, not 3.0.
static func str_(x: Variant) -> String:
	if typeof(x) == TYPE_FLOAT and x == floorf(x) and absf(x) < 1.0e15:
		return str(int(x))
	# and as few digits as give the same number back (6.944444444444445), as JavaScript writes it
	if typeof(x) == TYPE_FLOAT and not is_nan(x) and not is_inf(x) and absf(x) >= 1.0e-6 and absf(x) < 1.0e21:
		for places in range(1, 18):
			var s := String.num(x, places)
			if s.to_float() == x:
				return s
	if typeof(x) == TYPE_BOOL:
		return "true" if x else "false"
	return str(x)

static func hypot(v: Array) -> float:
	var sum := 0.0
	for x in v:
		sum += float(x) * float(x)
	return sqrt(sum)

static func trunc(x: float) -> float:
	return floorf(x) if x >= 0.0 else ceilf(x)

static func min_of(v: Array) -> float:
	var out := INF
	for x in v:
		out = minf(out, x)
	return out

static func max_of(v: Array) -> float:
	var out := -INF
	for x in v:
		out = maxf(out, x)
	return out

## { ...a, ...b }
static func merged(a: Dictionary, b: Dictionary) -> Dictionary:
	var out := a.duplicate()
	out.merge(b, true)
	return out

## array.map((value, index) => …) and its kin, where the function wants the index too
static func map(a: Array, f: Callable) -> Array:
	var out := []
	for i in a.size():
		out.append(f.call(a[i], float(i)))
	return out

static func some(a: Array, f: Callable) -> bool:
	for i in a.size():
		if truthy(f.call(a[i], float(i))):
			return true
	return false

static func every(a: Array, f: Callable) -> bool:
	for i in a.size():
		if not truthy(f.call(a[i], float(i))):
			return false
	return true

static func reduce(a: Array, f: Callable, start: Variant) -> Variant:
	var out: Variant = start
	for i in a.size():
		out = f.call(out, a[i], float(i))
	return out

static func join(a: Array, between: String) -> String:
	var parts := PackedStringArray()
	for x in a:
		parts.append(str_(x))
	return between.join(parts)

static func fixed(x: float, places: float) -> String:
	return String.num(x, int(places)).pad_decimals(int(places))

## typedArray.set(values, at)
static func set_at(target: Variant, values: Variant, at: Variant = 0) -> void:
	var start := int(at)
	for i in values.size():
		target[start + i] = values[i]

## new Float32Array(n)
static func floats(n: Variant) -> PackedFloat32Array:
	var out := PackedFloat32Array()
	out.resize(int(n))
	return out

## list[index] = value, where the list grows to fit, as JavaScript's does; table[key] = value
static func put(target: Variant, key: Variant, value: Variant) -> void:
	if target is Array:
		var at := int(key)
		if at >= target.size():
			target.resize(at + 1)
		target[at] = value
	elif target is Dictionary:
		target[key] = value
	else:
		target[int(key)] = value

## a?.b : nothing there gives nothing
static func dot(target: Variant, field: String) -> Variant:
	if target == null:
		return null
	if target is Dictionary:
		return target.get(field)
	if target is Object:
		return target.get(field)
	return null

## a?.b(...) and a.b?.(...)
static func call_opt(target: Variant, method: String, arguments: Array) -> Variant:
	if target == null:
		return null
	if target is Object and target.has_method(method):
		return target.callv(method, arguments)
	if target is Dictionary and target.get(method) is Callable:
		return target[method].callv(arguments)
	return null

## promise.then(f) for a promise that comes true later (a sound's `ended`): f is handed to it and runs after the code that
## made it true has finished, as JavaScript runs it; something that is not such a promise is handed to f at once
static func then_(promise: Variant, f: Callable) -> void:
	if promise is Object and promise.has_method("then_"):
		promise.then_(f)
	elif f.get_argument_count() > 0:
		f.call(promise)
	else:
		f.call()

## A clock of one's own for setTimeout, for a test that has to be the same every time: JS.manual = true, then
## JS.advance(ms) runs what has come due, in the order it was asked for
static var manual := false
static var now_ms := 0.0
static var waiting: Array = []

static func advance(ms: float) -> void:
	var until := now_ms + ms
	while true:
		var next: Variant = null
		for w in waiting:
			if not w.handle.cleared and w.at <= until and (next == null or w.at < next.at):
				next = w
		if next == null:
			break
		now_ms = next.at
		waiting.erase(next)
		next.handle.cleared = true
		next.f.call()
	now_ms = until
	waiting = waiting.filter(func(w): return not w.handle.cleared)

## setTimeout(f, ms) / clearTimeout(handle): f after ms milliseconds, unless cleared first
static func set_timeout(f: Callable, ms: float = 0.0) -> Dictionary:
	var handle := {"cleared": false}
	if manual:
		waiting.append({"at": now_ms + maxf(ms, 0.0), "f": f, "handle": handle})
		return handle
	var tree := Engine.get_main_loop() as SceneTree
	if tree == null:
		return handle
	tree.create_timer(maxf(ms, 0.0) / 1000.0).timeout.connect(func() -> void:
		if not handle.cleared:
			handle.cleared = true
			f.call())
	return handle

static func clear_timeout(handle: Variant) -> void:
	if handle is Dictionary:
		handle.cleared = true

## f?.(…): call f if there is one
static func call_value(f: Variant, arguments: Array = []) -> Variant:
	if f is Callable and f.is_valid():
		return f.callv(arguments)
	return null

## list.find(f): the first item f says yes to, or nothing
static func find(list: Variant, f: Callable) -> Variant:
	for item in list:
		if truthy(f.call(item)):
			return item
	return null

## Number.isFinite(x), Number.isNaN(x), Number.isInteger(x): only a number can be
static func finite(x: Variant) -> bool:
	return (x is float or x is int) and is_finite(float(x))

static func nan(x: Variant) -> bool:
	return x is float and is_nan(x)

static func whole(x: Variant) -> bool:
	return (x is float or x is int) and is_finite(float(x)) and floorf(float(x)) == float(x)

## Number(x) as JavaScript reads anything: nothing is 0, a yes is 1, words are the number they spell or NaN
static func num(x: Variant) -> float:
	if x == null:
		return 0.0
	if x is float or x is int:
		return float(x)
	if x is bool:
		return 1.0 if x else 0.0
	if x is String:
		var s: String = x.strip_edges()
		if s == "":
			return 0.0
		return s.to_float() if s.is_valid_float() else NAN
	return NAN

## Array.from({length: n}, f): n things, each what f(nothing, i) gives
static func times(n: Variant, f: Callable) -> Array:
	var out: Array = []
	for i in int(n):
		match f.get_argument_count():
			0: out.append(f.call())
			1: out.append(f.call(null))
			_: out.append(f.call(null, float(i)))
	return out

## Array.from(x): a list of what x holds (a Set's or a Map's things are a table's keys here)
static func list(x: Variant) -> Array:
	if x is Dictionary:
		return x.keys()
	if x == null:
		return []
	return Array(x)

## localStorage: what a page keeps between visits (a best time), in a file of the game's own. Kept as words, as there.
## A test gives it a file of its own (store_file) so that it starts with nothing and leaves the player's alone.
static var store_file := "user://clarity-storage.json"
static var _store: Variant = null

static func _stored() -> Dictionary:
	if _store == null:
		_store = {}
		if FileAccess.file_exists(store_file):
			var read: Variant = JSON.parse_string(FileAccess.get_file_as_string(store_file))
			if read is Dictionary:
				_store = read
	return _store

static func store_get(key: Variant) -> Variant:
	return _stored().get(str(key))

static func store_set(key: Variant, value: Variant) -> void:
	_stored()[str(key)] = value if value is String else str_(value)
	_store_write()

static func store_remove(key: Variant) -> void:
	_stored().erase(str(key))
	_store_write()

static func _store_write() -> void:
	var f := FileAccess.open(store_file, FileAccess.WRITE)
	if f != null:
		f.store_string(JSON.stringify(_store))
		f.close()

## Forget what was read (the file stays): the next reading is from the file again, as when the game starts.
static func store_forget() -> void:
	_store = null

## list.splice(start[, count[, items]]): `count` items taken out of the list from `start` (to its end, if not said),
## `items` put in their place; what was taken out is handed back
static func splice(list: Array, start: Variant, count: Variant = null, items: Array = []) -> Array:
	var n := list.size()
	var at := int(start)
	at = maxi(0, n + at) if at < 0 else mini(at, n)
	var many := n - at if count == null else clampi(int(count), 0, n - at)
	var out := list.slice(at, at + many)
	for i in many:
		list.remove_at(at)
	for i in items.size():
		list.insert(at + i, items[i])
	return out

## list[i] where there may be nothing there: past the end (or of nothing) gives nothing, as JavaScript's does
static func at(list: Variant, index: Variant) -> Variant:
	if list is Dictionary:
		return list.get(index)
	if list is Array or list is PackedFloat32Array:
		var i := int(index)
		return list[i] if i >= 0 and i < list.size() and float(i) == float(index) else null
	return null
