// xrcheck.js — what a browser and a headset make of a scene in WebXR: the work behind
// XrCheck.clarity. It asks the browser what it can do, watches a visit to the headset (how many
// pictures a second, how large they are, which hands were seen and whether their joints were,
// what was pointed at, pressed and pinched, what surface was found and what was planted on it)
// and writes it all as plain text to copy and send.

import { frame } from '@ozsarman/clarityjs/game-loop'
import { Node, Geometry, standard, sphere, normals, createLens, createQuality } from '@clarity-js/gl'

/** The page's lens: lit lanterns glow. The dial has two rows: drawn plain, or through the lens. */
export const makeLens = createLens({ bloom: 0.7, threshold: 0.9 })
const ROW = { scale: 1, shadows: true, shadowMapSize: 2048, steps: 1 }
export const dial = createQuality({ levels: { plain: { ...ROW, effects: false }, glow: { ...ROW, effects: true } }, start: 'plain', auto: false })

/** A small lantern on a place the headset found, held there by an anchor. */
export function plant(api, held) {
  const tris = new Float32Array(sphere(0.06, 2))
  const lamp = new Node(new Geometry({ attributes: { position: { data: tris }, normal: { data: normals(tris, 60) } } }), standard(api.lights, { color: '#ffd27a', emissive: '#ffb347', emissiveIntensity: 2.2 }))
  lamp.name = 'planted'; lamp.position[1] = 0.06; lamp.pickable = false
  held.node.add(lamp)
  api.invalidate('a lantern was planted')
}

/** Eight lanterns in a ring around where the player stands, at heights a hand reaches. */
export const LANTERNS = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2
  return { id: i, p: [Math.sin(a) * 1.5, 1.05 + (i % 3) * 0.3, -Math.cos(a) * 1.5], lit: false }
})

/** What this browser says it can do. */
export async function ask() {
  const x = globalThis.navigator && navigator.xr
  const can = async (mode) => { try { return !!(x && await x.isSessionSupported(mode)) } catch (e) { return false } }
  return { asked: true, xr: !!x, vr: await can('immersive-vr'), ar: await can('immersive-ar'), agent: navigator.userAgent, secure: globalThis.isSecureContext !== false }
}

/**
 * Watch a visit to the headset, from the moment the scene is in. `done(facts)` is called when
 * the session ends, by exit() or by the headset's own button.
 * → { pointed(id), clicked(id) }: the page says what the hands did.
 */
export function watch(api, done) {
  const xr = api.xr, session = xr.session, started = performance.now()
  const facts = { mode: xr.mode, blend: xr.blend, frames: 0, seconds: 0, slowest: 0, width: 0, height: 0, hands: [], pointed: [], clicks: 0, problems: [],
    lens: dial.level.peek() === 'glow', backend: api.backend, joints: [], pinches: 0, surface: false, planted: 0, anchored: 0, features: [] }
  const seen = new Map()
  try { facts.features = [...(session.enabledFeatures || [])] } catch (e) { /* an older browser does not say */ }
  const stop = frame((dt) => {
    facts.frames++
    if (dt > facts.slowest) facts.slowest = dt
    const layer = session.renderState && session.renderState.baseLayer, more = session.renderState && session.renderState.layers
    if (layer) { facts.width = layer.framebufferWidth; facts.height = layer.framebufferHeight }
    else if (more && more[0]) { facts.width = more[0].textureWidth || 0; facts.height = more[0].textureHeight || 0 }
    for (const side of ['left', 'right']) if (!facts.joints.includes(side) && xr.controller(side).tracked.peek()) facts.joints.push(side)
    for (const s of session.inputSources || []) if (!seen.has(s.handedness)) seen.set(s.handedness, s.handedness + ' (' + (s.targetRayMode || '?') + (s.hand ? ', a hand' : '') + (s.profiles && s.profiles[0] ? ', ' + s.profiles[0] : '') + ')')
  })
  const failed = (e) => { facts.problems.push(String((e && (e.message || e.reason)) || e).slice(0, 160)) }
  addEventListener('error', failed); addEventListener('unhandledrejection', failed)
  session.addEventListener('end', () => {
    stop(); removeEventListener('error', failed); removeEventListener('unhandledrejection', failed)
    facts.seconds = (performance.now() - started) / 1000
    facts.hands = [...seen.values()]
    done(facts)
  })
  return {
    pointed(id) { if (!facts.pointed.includes(id)) facts.pointed.push(id) },
    clicked() { facts.clicks++ },
    pinched() { facts.pinches++ },
    found() { facts.surface = true },
    planted(anchored) { facts.planted++; if (anchored) facts.anchored++ },
  }
}

const one = (n, word) => n + ' ' + word + (n === 1 ? '' : 's')

/** A visit to the headset, in a line or two. */
export function visitLine(f) {
  const fps = f.seconds > 0 ? Math.round(f.frames / f.seconds) : 0
  return (f.mode === 'immersive-ar' ? 'AR' : 'VR') + ' (' + (f.backend || 'webgl2') + '): ' + one(f.frames, 'picture') + ' in ' + f.seconds.toFixed(1) + ' s (' + fps + ' a second, the slowest took ' + Math.round(f.slowest * 1000) + ' ms), each ' + f.width + '×' + f.height +
    ', blend ' + (f.blend || '?') + '; hands: ' + (f.hands.length ? f.hands.join(', ') : 'none seen') + '; pointed at ' + one(f.pointed.length, 'lantern') + ', ' + one(f.clicks, 'press') + ' heard' +
    '; joints: ' + (f.joints.length ? f.joints.join(' and ') + ', ' + one(f.pinches, 'pinch') : 'none seen') +
    (f.mode === 'immersive-ar' ? '; surface: ' + (f.surface ? 'found, ' + one(f.planted, 'lantern') + ' planted, ' + f.anchored + ' anchored' : 'none found') : '') +
    '; lens: ' + (f.mode === 'immersive-ar' ? 'not in AR' : f.lens ? 'on' : 'off') + (f.features.length ? '; granted: ' + f.features.join(' ') : '') + '; ' + one(f.problems.length, 'complaint')
}

/** What the page says at the top. */
export function verdict(can, visits, inside) {
  if (!can.asked) return ['Asking this browser what it can do…', null]
  if (inside) return ['The scene is in the headset. Point at the lanterns and press; leave with the headset\'s own button.', null]
  if (!can.xr) return [can.secure ? 'This browser has no WebXR. In a headset\'s own browser (the Quest browser, for one) this page has buttons to go in.' : 'WebXR needs a page served over https.', false]
  if (!can.vr && !can.ar) return ['This browser has WebXR but no headset to show a scene in. Open the page in the headset\'s browser.', false]
  if (!visits.length) return ['This device can go in. Press a button below, look around, point at the lanterns and press; then come back for the report.', null]
  const last = visits[visits.length - 1], fps = last.seconds > 0 ? last.frames / last.seconds : 0
  if (last.problems.length) return ['The scene went in, and something complained. The report below says what.', false]
  if (last.frames < 30) return ['The scene went in but drew only ' + one(last.frames, 'picture') + '. Stay a few seconds next time.', false]
  if (!last.hands.length) return ['The scene was drawn in the headset, ' + Math.round(fps) + ' pictures a second. No hand or controller was seen: pick one up and go in again.', null]
  if (!last.clicks) return ['The scene was drawn in the headset and a hand was seen, but no press reached a lantern. Point at one and pull the trigger (or pinch).', null]
  return ['All is well: the scene was drawn in the headset, ' + Math.round(fps) + ' pictures a second, and the lanterns heard your hands.', true]
}

/** All of it as plain text. */
export function report(version, can, visits) {
  const lines = ['Clarity.js ' + version + ': WebXR check', new Date().toISOString(), '', 'Browser: ' + (can.agent || navigator.userAgent),
    'WebXR: ' + (can.xr ? 'yes' : 'no') + '; VR: ' + (can.vr ? 'yes' : 'no') + '; AR: ' + (can.ar ? 'yes' : 'no'), '']
  if (!visits.length) lines.push('No visit to the headset yet.')
  visits.forEach((f, i) => { lines.push('Visit ' + (i + 1) + '. ' + visitLine(f)); for (const p of f.problems) lines.push('  ' + p) })
  return lines.join('\n')
}

export async function copyText(text, field) {
  try { await navigator.clipboard.writeText(text); return true } catch (e) { /* an old browser, or no permission: select it instead */ }
  try { field.focus(); field.select(); return document.execCommand('copy') } catch (e) { return false }
}
