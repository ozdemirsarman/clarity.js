class_name SkateRider
extends RefCounted
## Carried over from src/skate/rider.js by the Clarity → Godot exporter (js2gd), rule by rule.
## Kept: what createRider().root / update / dispose needs. The code that builds meshes and shader text stayed behind: the exporter carried those as data.
## A function that makes things is a class here; the drawing objects are the stand-ins of clarity.gd. Yours to change from here.

static var TAU_ = PI * 2.0
static var PI_ = PI
static var joint = {"torso": 0.0, "pelvis": 1.0, "head": 2.0, "upperArm": [3.0, 6.0], "foreArm": [4.0, 7.0], "hand": [5.0, 8.0], "thigh": [9.0, 12.0], "shin": [10.0, 13.0], "shoe": [11.0, 14.0], "board": 15.0}
static var partCount = 16.0
static var deckHalfLength = 0.53
static var truckOffset = 0.28

static func clamp_(n, lo = 0.0, hi = 1.0):
	return minf(hi, maxf(lo, n))

static func add(a, b):
	return JS.map(a, func(v, i): return v + b[int(i)])

static func sub(a, b):
	return JS.map(a, func(v, i): return v - b[int(i)])

static func mul(a, k):
	return a.map(func(v): return v * k)

static func dot(a, b):
	return JS.reduce(a, func(v, x, i): return v + x * b[int(i)], 0.0)

static func cross(a, b):
	return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

static func unit(a):
	return SkateRider.mul(a, 1.0 / JS.or_(JS.hypot(a), 1.0))

static func uniform(value):
	return {"value": value}

class MakePose:
	extends RefCounted
	var numbers
	var texture
	var right
	var back
	var mats
	
	func _init():
		numbers = JS.floats(SkateRider.partCount * 16.0)
		texture = Clarity.texture({"width": 4.0, "height": SkateRider.partCount, "data": numbers, "format": "rgba32f", "filter": "nearest"})
		right = func(yaw): return [cos(yaw), 0.0, -sin(yaw)]
		back = func(yaw): return [sin(yaw), 0.0, cos(yaw)]
		mats = []
	
	func frame(id, point, x, y, z):
		var at = id * 16.0
		JS.set_at(numbers, x + [0.0] + y + [0.0] + z + [0.0] + point + [1.0], at)
		JS.put(mats, id, {"p": point, "x": x, "y": y, "z": z})
	
	func oriented(id, base, yaw, pitch = 0.0, roll = 0.0):
		var X = right.call(yaw)
		var Z = back.call(yaw)
		var Y = [0.0, 1.0, 0.0]
		var x = SkateRider.add(SkateRider.mul(X, cos(roll)), SkateRider.mul(Y, sin(roll)))
		var up = SkateRider.sub(SkateRider.mul(Y, cos(roll)), SkateRider.mul(X, sin(roll)))
		var y = SkateRider.add(SkateRider.mul(up, cos(pitch)), SkateRider.mul(Z, sin(pitch)))
		var z = SkateRider.sub(SkateRider.mul(Z, cos(pitch)), SkateRider.mul(up, sin(pitch)))
		frame(id, base, x, y, z)
	
	func from(id, p):
		var m = mats[int(id)]
		return SkateRider.add(m.p, SkateRider.add(SkateRider.mul(m.x, p[0]), SkateRider.add(SkateRider.mul(m.y, p[1]), SkateRider.mul(m.z, p[2]))))
	
	func align(id, a, b, hint, length):
		var ay = SkateRider.unit(SkateRider.sub(b, a))
		var az = SkateRider.unit(SkateRider.cross(hint, ay))
		var ax = SkateRider.unit(SkateRider.cross(ay, az))
		frame(id, a, ax, SkateRider.mul(ay, JS.hypot(SkateRider.sub(b, a)) / length), az)
	
	func elbow(orHip, target, l0, l1, pole):
		var d = SkateRider.sub(target, orHip)
		var l = maxf(0.001, JS.hypot(d))
		var axis = SkateRider.mul(d, 1.0 / l)
		var toward = SkateRider.unit(SkateRider.sub(pole, SkateRider.mul(axis, SkateRider.dot(axis, pole))))
		var along = SkateRider.clamp_((l * l + l0 * l0 - l1 * l1) / (2.0 * l), 0.003, l0)
		var bend = sqrt(maxf(0.0001, l0 * l0 - along * along))
		return SkateRider.add(orHip, SkateRider.add(SkateRider.mul(axis, along), SkateRider.mul(toward, bend)))
	
	func solve(s):
		var t = JS.or_(s.get("time"), 0.0)
		var steer = SkateRider.clamp_(JS.or_(s.get("lean"), 0.0), -1.0, 1.0)
		var air = SkateRider.clamp_(JS.or_(s.get("air"), 0.0))
		var loft = JS.or_(s.get("jump"), 0.0) > 0.014 or s.get("trick") == "ollie" or s.get("trick") == "kickflip"
		var tuck = sin(SkateRider.PI_ * air) if loft else 0.0
		var land = SkateRider.clamp_(JS.or_(s.get("land"), 0.0))
		var grind = SkateRider.clamp_(JS.or_(s.get("grind"), 0.0))
		var push = SkateRider.clamp_(JS.or_(s.get("push"), 0.0))
		var pedal = sin(SkateRider.PI_ * push)
		var breath = sin(t * 2.75) * 0.004
		var ankleRock = sin(t * 3.1) * 0.01
		var shoulderYaw = 1.0 + 0.1 * sin(t * 1.6) + 0.19 * steer + (0.58 * sin(SkateRider.TAU_ * (air - 0.02)) - 0.65) * tuck - 0.76 * grind + 0.14 * pedal
		var pelvisYaw = 1.15 + 0.075 * steer - 0.1 * tuck
		var hips = [0.014 + steer * 0.08 - pedal * 0.042, 0.798 - 0.105 * tuck - 0.154 * land - 0.047 * pedal - 0.052 * grind + breath, 0.004 + pedal * 0.045]
		oriented(SkateRider.joint.pelvis, hips, pelvisYaw, 0.02, 0.015 + steer * 0.07)
		var waist = SkateRider.add(hips, [0.003, 0.016, -0.016])
		oriented(SkateRider.joint.torso, waist, shoulderYaw, -0.295 - 0.21 * tuck - 0.155 * land + 0.028 * sin(t * 2.0), steer * 0.16 - 0.06 + 0.055 * pedal + 0.26 * tuck + 0.19 * grind)
		var neck = from(SkateRider.joint.torso, [0.0, 0.44, -0.005])
		oriented(SkateRider.joint.head, neck, 0.06 + 0.19 * sin(t * 0.62) + 0.17 * steer - 0.13 * tuck - 0.26 * grind, -0.06 - 0.05 * tuck + 0.08 * land, steer * 0.13 + 0.06 * tuck)
		var tailPop = sin(air * 2.0 * SkateRider.PI_) * exp(-air * 2.4) if loft else 0.0
		var spin = SkateRider.TAU_ * (0.0 if air < 0.12 else (1.0 if air > 0.87 else (air - 0.12) / 0.75)) if s.get("trick") == "kickflip" else 0.0
		var pitch = 0.052 * grind + 0.365 * tailPop + (0.082 * tuck if loft and s.get("trick") == "kickflip" else 0.0)
		var boardLift = tuck * 0.032
		oriented(SkateRider.joint.board, [0.0, boardLift, 0.0], steer * 0.056 + grind * 0.11, pitch, steer * 0.11 + spin)
		var facing = SkateRider.mul(back.call(pelvisYaw), -1.0)
		for side in [0.0, 1.0]:
			var sign_ = 1.0 if JS.truthy(side) else -1.0
			var lead = side == 1.0
			var hip = from(SkateRider.joint.pelvis, [sign_ * 0.103, -0.029, 0.0])
			var basic = [0.008 if lead else -0.018, 0.0, -0.235 if lead else 0.234]
			var sweep = 0.0 if lead else pedal
			var footClearance = (0.16 if lead else 0.115) if s.get("trick") == "kickflip" else (0.011 if lead else 0.02)
			var feet = [basic[0] + steer * 0.005 + sweep * 0.183 + (0.027 if lead else -0.058) * tuck, 0.101 + footClearance * tuck + sweep * (0.04 + 0.085 * maxf(0.0, cos(SkateRider.TAU_ * (push - 0.78)))) + boardLift + (1.0 if lead else -1.0) * pitch * 0.22, basic[2] + (-0.047 if lead else 0.046) * tuck + sweep * (0.016 + 0.64 * (push - 0.21)) + ankleRock * 0.26]
			oriented(SkateRider.joint.shoe[int(side)], feet, (0.9 if lead else 1.36) + steer * 0.044 - sweep * 0.95, -0.021 + 0.29 * sweep * (push - 0.35) - 0.06 * tuck, steer * 0.065 + (-0.1 if lead else 0.05) * tuck)
			var ankle = from(SkateRider.joint.shoe[int(side)], [0.0, 0.072, 0.016])
			var kneePole = SkateRider.unit(SkateRider.add(facing, [0.0, 0.0, -0.34 if lead else 0.18]))
			var knee = elbow(hip, ankle, 0.377, 0.35, kneePole)
			align(SkateRider.joint.thigh[int(side)], hip, knee, right.call(pelvisYaw), 0.377)
			align(SkateRider.joint.shin[int(side)], knee, ankle, right.call(pelvisYaw), 0.35)
			var shoulder = from(SkateRider.joint.torso, [sign_ * 0.169, 0.352, -0.003])
			var wide = 0.174 + (0.115 if lead else 0.035) * tuck + (0.105 if lead else -0.075) * grind
			var armSide = right.call(shoulderYaw)
			var wrist = SkateRider.add(shoulder, SkateRider.add(SkateRider.mul(armSide, sign_ * (wide + 0.029 * sin(t * 2.1 + sign_) + 0.05 * absf(steer))), [-0.031 - (0.082 if lead else 0.025) * tuck + 0.072 * steer + (-0.06 if lead else 0.06) * pedal, -0.355 + (0.372 if lead else 0.11) * tuck + (0.385 if lead else 0.06) * grind + 0.046 * float(lead) + 0.089 * land + (-0.13 if lead else 0.11) * steer, (-0.085 if lead else 0.135) + (-0.142 if lead else 0.151) * tuck + (-0.074 if lead else 0.086) * grind + (-0.19 if lead else 0.18) * pedal]))
			var pole = SkateRider.unit(SkateRider.add(SkateRider.mul(back.call(shoulderYaw), 0.37 if lead else 1.0), SkateRider.add(SkateRider.mul(armSide, sign_ * (0.88 if lead else 0.62)), [0.0, -0.21 if lead else 0.28, 0.0])))
			var armJoint = elbow(shoulder, wrist, 0.249, 0.22, pole)
			align(SkateRider.joint.upperArm[int(side)], shoulder, armJoint, armSide, 0.249)
			align(SkateRider.joint.foreArm[int(side)], armJoint, wrist, armSide, 0.22)
			var fingerDir = SkateRider.unit(SkateRider.add(SkateRider.mul(SkateRider.unit(SkateRider.sub(wrist, armJoint)), 0.78 if lead else 0.5), [0.04 * sign_, -0.47 + 0.28 * float(lead) * (tuck + grind), -0.04 - 0.13 * float(lead) * (tuck + grind)]))
			align(SkateRider.joint.hand[int(side)], wrist, SkateRider.add(wrist, SkateRider.mul(fingerDir, 0.11)), SkateRider.unit(SkateRider.add(SkateRider.mul(armSide, sign_), SkateRider.mul(back.call(shoulderYaw), 0.5 if lead else -0.79))), 0.11)
		texture.touch()
	
static func makePose():
	return MakePose.new()

class MakeShadow:
	extends RefCounted
	var pieces
	var texture
	var course
	var shape
	var root
	var pose
	var base
	var x
	var i
	
	func _init():
		pieces = JS.floats(4.0 * 2.0 * 20.0)
		texture = Clarity.texture({"width": 2.0, "height": 20.0, "data": pieces, "format": "rgba32f", "filter": "nearest"})
		course = SkateRider.uniform(0.0)
		shape = Clarity.geometry({})
		root = Clarity.node(shape, Clarity.material({"strokes": SkateRider.uniform(texture), "course": course}))
		root.name = "Afterglow · articulated sunset shadow"
		root.order = 8.0
		root.cull = false
	
	func update(s, pose):
		self.pose = pose
		base = JS.or_(s.get("ground"), 0.0) + JS.or_(s.get("jump"), 0.0)
		x = JS.or_(s.get("x"), 0.0)
		i = 0.0
		segment(SkateRider.joint.torso, [0.0, 0.03, 0.0], [0.0, 0.33, 0.0], 0.144, 0.194)
		segment(SkateRider.joint.torso, [0.0, 0.33, 0.0], [0.0, 0.433, 0.0], 0.19, 0.065)
		segment(SkateRider.joint.pelvis, [0.0, -0.08, 0.0], [0.0, 0.02, 0.0], 0.124, 0.155)
		segment(SkateRider.joint.head, [0.0, 0.02, 0.0], [0.0, 0.15, 0.013], 0.054, 0.092)
		segment(SkateRider.joint.head, [0.0, 0.15, 0.0], [0.0, 0.239, 0.0], 0.088, 0.064)
		segment(SkateRider.joint.head, [0.0, 0.155, -0.141], [0.0, 0.159, -0.043], 0.074, 0.091)
		segment(SkateRider.joint.board, [0.0, 0.091, 0.1 - SkateRider.deckHalfLength], [0.0, 0.091, SkateRider.deckHalfLength - 0.1], 0.1)
		segment(SkateRider.joint.board, [0.0, 0.141, 0.035 - SkateRider.deckHalfLength], [0.0, 0.141, SkateRider.deckHalfLength - 0.035], 0.046)
		for k in [0.0, 1.0]:
			segment(SkateRider.joint.upperArm[int(k)], [0.0, 0.0, 0.0], [0.0, 0.24, 0.0], 0.073, 0.056)
			segment(SkateRider.joint.foreArm[int(k)], [0.0, 0.0, 0.0], [0.0, 0.217, 0.0], 0.062, 0.041)
			segment(SkateRider.joint.hand[int(k)], [0.0, 0.0, 0.0], [0.0, 0.118, 0.0], 0.032, 0.019)
			segment(SkateRider.joint.thigh[int(k)], [0.0, 0.0, 0.0], [0.0, 0.379, 0.0], 0.1, 0.078)
			segment(SkateRider.joint.shin[int(k)], [0.0, 0.0, 0.0], [0.0, 0.35, 0.0], 0.08, 0.062)
			segment(SkateRider.joint.shoe[int(k)], [0.0, 0.04, -0.129], [0.0, 0.053, 0.077], 0.054, 0.045)
		course.value = JS.or_(s.get("distance"), 0.0)
		root.position = [0.0, 0.007 - base, 0.0]
		texture.touch()
	
	func point(p, w):
		var h = maxf(0.0, p[1] + base)
		return [x + p[0] + h * 0.55, p[2] + h * 2.8, w, h]
	
	func segment(id, a, b, ra, rb = null):
		if rb == null:
			rb = ra
		JS.set_at(pieces, point(pose.from(id, a), ra), i * 4.0)
		i += 1.0
		JS.set_at(pieces, point(pose.from(id, b), rb), i * 4.0)
		i += 1.0
	
	func dispose():
		texture.dispose()
		shape.dispose()
	
static func makeShadow():
	return MakeShadow.new()

class Sparks:
	extends RefCounted
	var shape
	var info
	var frontContact
	var rearContact
	var node
	
	func _init():
		shape = Clarity.geometry({})
		info = SkateRider.uniform([0.0, 0.0, 0.0, 0.0])
		frontContact = SkateRider.uniform([0.0, 0.0, 0.0])
		rearContact = SkateRider.uniform([0.0, 0.0, 0.0])
		node = Clarity.node(shape, Clarity.material({"emission": info, "frontContact": frontContact, "rearContact": rearContact}))
		node.order = 11.0
		node.cull = false
		node.name = "Afterglow · hot truck filings"
	
	func update(s, pose):
		node.visible = JS.truthy(s.get("grind"))
		if not node.visible:
			return
		var base = [JS.or_(s.get("x"), 0.0), JS.or_(s.get("ground"), 0.0) + JS.or_(s.get("jump"), 0.0), 0.0]
		frontContact.value = SkateRider.add(base, pose.from(SkateRider.joint.board, [0.0, 0.03, -SkateRider.truckOffset]))
		rearContact.value = SkateRider.add(base, pose.from(SkateRider.joint.board, [0.0, 0.03, SkateRider.truckOffset]))
		info.value = [JS.or_(s.get("time"), 0.0), 0.0, s.get("grind"), 0.0]
	
	func dispose():
		shape.dispose()
	
static func sparks():
	return Sparks.new()

class CreateRider:
	extends RefCounted
	var root
	var pose
	var shadow
	var filings
	var wheelTurn
	
	func _init():
		root = Clarity.node()
		pose = SkateRider.makePose()
		shadow = SkateRider.makeShadow()
		filings = SkateRider.sparks()
		wheelTurn = SkateRider.uniform(0.0)
		var model = Clarity.node(null, Clarity.material({"tPose": SkateRider.uniform(pose.texture), "wheelTurn": wheelTurn}))
		model.cull = false
		model.name = "Afterglow · stitched jacket, rider and maple deck"
		model.order = 2.0
		root.name = "Afterglow rider"
		root.add(shadow.root, model, filings.node)
		update({})
	
	func update(s):
		pose.solve(s)
		root.position = [JS.or_(s.get("x"), 0.0), JS.or_(s.get("ground"), 0.0) + JS.or_(s.get("jump"), 0.0), 0.0]
		wheelTurn.value = fmod(JS.or_(s.get("distance"), 0.0) / 0.029, SkateRider.TAU_)
		shadow.update(s, pose)
		filings.update(s, pose)
	
	func dispose():
		pose.texture.dispose()
		shadow.dispose()
		filings.dispose()
	
static func createRider():
	return CreateRider.new()
