// What the WebGPU check page does, apart from showing it (GpuCheck.clarity).
//
//   describeBrowser()            what this browser says about its WebGPU
//   runWorld(name, host)         one world of the showcase, opened with ?gpu in a frame: which
//                                renderer it ended on, what it complained of, a picture of it
//   checkShaders(url, progress)  every shader program the tests know, translated to WGSL here and
//                                handed to this browser's compiler
//   report(...)                  all of it as plain text, to copy and send
//
// The worlds are the pages people see; the shader list is the rest of the package (voxels, volumes,
// splats, text, the upscaler, compute), which no page of the site draws.

import { translate } from '@clarity-js/gl/webgpu'
import { DEMOS } from '../../src/demos.js'

/** Worlds of the showcase that draw without the renderer, so WebGPU has nothing to say about them. */
export const NOT_RENDERER = { MorningCatch: 'pixel art drawn on a 2D canvas', Yelkovan: 'a flight game painted on a 2D canvas' }
/**
 * Every world of the showcase that draws with the renderer, in the showcase's order: read from the list
 * the home page and the showcase are made from, so a new world is checked the day it is listed.
 */
export const WORLDS = DEMOS.filter((d) => !NOT_RENDERER[d.id]).map((d) => [d.id, d.name])

const LIMITS = ['maxVertexBuffers', 'maxVertexAttributes', 'maxTextureDimension2D', 'maxSampledTexturesPerShaderStage', 'maxUniformBufferBindingSize', 'maxStorageBuffersPerShaderStage', 'maxColorAttachments']
const said = (e) => String((e && e.message) || e).replace(/\s+/g, ' ').trim()
const wait = (ms) => new Promise((done) => setTimeout(done, ms))

/** What this browser says about its WebGPU. `why` is set when there is none to be had. */
export async function describeBrowser() {
  const out = { agent: navigator.userAgent, screen: `${screen.width}x${screen.height} at ${window.devicePixelRatio || 1}x`, gpu: !!navigator.gpu, adapter: '', format: '', features: [], limits: {}, why: '' }
  if (!navigator.gpu) { out.why = 'this browser has no WebGPU (navigator.gpu is not there)'; return out }
  try {
    const adapter = await navigator.gpu.requestAdapter()
    if (!adapter) { out.gpu = false; out.why = 'WebGPU gives no adapter here'; return out }
    const info = adapter.info || {}
    out.adapter = [...new Set([info.vendor, info.architecture, info.device, info.description].filter(Boolean))].join(', ') || 'an adapter with no name'
    out.format = navigator.gpu.getPreferredCanvasFormat()
    out.features = [...adapter.features].sort()
    for (const k of LIMITS) out.limits[k] = adapter.limits[k]
  } catch (e) { out.gpu = false; out.why = 'WebGPU did not start: ' + said(e) }
  return out
}

// A picture is something drawn when its pixels are not all one colour.
function looksDrawn(context, w, h) {
  const d = context.getImageData(0, 0, w, h).data
  let lo = 255, hi = 0
  for (let i = 0; i < d.length; i += 16) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; if (v < lo) lo = v; if (v > hi) hi = v }
  return hi - lo > 12
}

// the page is on the screen: a browser stops a page's frames while it is behind another app or tab
const shown = () => document.visibilityState !== 'hidden'
const untilShown = async () => { while (!shown()) await wait(300) }

/**
 * One world, opened with ?gpu in a frame inside `host`, left to draw for a while, then looked at.
 * Resolves to { id, name, backend, drawn, picture, problems, frames, seconds, note, unseen }: `frames`
 * are the pictures the world drew by itself, and `unseen` says the page was not on the screen for it
 * (behind another app or tab), so that nothing can be said of how it runs. watchWorld() tries again then.
 */
export async function runWorld([id, name], host, { seconds = 4, patience = 25, width = 320, height = 200 } = {}) {
  const result = { id, name, backend: '', drawn: false, picture: '', problems: [], frames: 0, seconds: 0, note: '', unseen: false }
  await untilShown()
  let away = false
  const went = () => { if (!shown()) away = true }
  document.addEventListener('visibilitychange', went)
  const frame = document.createElement('iframe')
  frame.className = 'gc-frame'; frame.width = width; frame.height = height; frame.title = name
  const started = performance.now()
  const complain = (text) => { if (result.problems.length < 12 && !result.problems.includes(text)) result.problems.push(text) }
  // the frame's window is a new one once the page is on its way: listen from then on, before its scripts run
  let heard = null
  const listen = () => {
    let w = null
    try { w = frame.contentWindow; if (!w || w === heard || !/\.html/.test(w.location.pathname)) return } catch (e) { return }
    heard = w
    for (const kind of ['error', 'warn']) {
      const was = w.console[kind].bind(w.console)
      w.console[kind] = (...a) => { const t = a.map((x) => (typeof x === 'string' ? x : said(x))).join(' '); if (kind === 'error' || /clarity/i.test(t)) complain(t.slice(0, 600)); was(...a) }
    }
    w.addEventListener('error', (e) => complain('page error: ' + said(e.error || e.message)))
    w.addEventListener('unhandledrejection', (e) => complain('rejected: ' + said(e.reason)))
  }
  const watch = setInterval(listen, 1)
  frame.src = `./${id}.html?gpu`
  host.replaceChildren(frame)
  try {
    // until the scene has a renderer
    let scene = null
    for (const until = started + patience * 1000; performance.now() < until && !(scene && scene.backend); await wait(100)) {
      listen()
      try { const el = frame.contentDocument && frame.contentDocument.querySelector('.clarity-scene'); scene = el && el.__glscene } catch (e) { scene = null }
    }
    if (!scene || !scene.backend) { result.note = 'no scene started in ' + patience + ' s'; return result }
    result.backend = scene.backend
    await wait(seconds * 1000)
    result.frames = scene.renders
    result.unseen = away || result.frames === 0          // behind another app, or its frames were held back: it was not seen running
    // a frame drawn now and copied in the same breath, before the browser lets go of it
    const shot = document.createElement('canvas'); shot.width = width; shot.height = height
    const two = shot.getContext('2d')
    try {
      // a world may open on black and fade in: one that shows nothing yet is given a little longer, three times
      for (let tries = 0; tries < 4 && !result.drawn; tries++) {
        if (tries) await wait(1500)
        scene.render()
        two.drawImage(scene.canvas, 0, 0, width, height)
        result.drawn = looksDrawn(two, width, height)
      }
      result.picture = shot.toDataURL('image/jpeg', 0.72)
    } catch (e) { complain('the picture could not be read: ' + said(e)) }
    await wait(150)                                    // what the last frame had to say arrives a moment later
  } finally {
    clearInterval(watch)
    document.removeEventListener('visibilitychange', went)
    result.seconds = Math.round((performance.now() - started) / 100) / 10
    frame.remove()
  }
  if (result.unseen) result.note = 'the page was not on the screen while it ran'
  return result
}

/** runWorld(), and again (twice at most) when the page was not on the screen for it. */
export async function watchWorld(world, host, options) {
  let result = await runWorld(world, host, options), tries = 1
  for (; tries < 3 && result.unseen; tries++) result = await runWorld(world, host, options)
  return { ...result, tries }
}

/**
 * Every program in the list at `url` ({ from, vertex, fragment, feedback }), translated to WGSL in this
 * browser and handed to its compiler. Resolves to { total, accepted, failed: [{ number, from, kind, errors }], why }.
 */
export async function checkShaders(url, progress = () => {}) {
  const out = { total: 0, accepted: 0, failed: [], why: '' }
  let list = []
  try { list = await (await fetch(url)).json() } catch (e) { out.why = 'the list of shaders could not be fetched: ' + said(e); return out }
  out.total = list.length
  let device = null
  try { device = await (await navigator.gpu.requestAdapter()).requestDevice() } catch (e) { out.why = 'no WebGPU device: ' + said(e); return out }
  const compile = async (code, stage, errors) => {
    device.pushErrorScope('validation')
    const module = device.createShaderModule({ code })
    const info = module.getCompilationInfo ? await module.getCompilationInfo() : { messages: [] }
    const refused = await device.popErrorScope()
    const lines = code.split('\n')
    for (const m of info.messages) if (m.type === 'error') errors.push(`${stage}, line ${m.lineNum}: ${said(m.message)} | ${(lines[m.lineNum - 1] || '').trim().slice(0, 160)}`)
    if (refused && !errors.length) errors.push(`${stage}: ${said(refused).slice(0, 400)}`)
  }
  for (let i = 0; i < list.length; i++) {
    const p = list[i], errors = []
    try {
      const feedback = p.feedback ? Object.fromEntries(p.feedback.map((n) => [n, n])) : null
      const made = [translate({ vertex: p.vertex, fragment: p.fragment, feedback })]
      if (!feedback && /gl_PointSize/.test(p.vertex)) made.push(translate({ vertex: p.vertex, fragment: p.fragment, points: true }))
      for (const t of made) for (const stage of ['vertex', 'fragment', 'compute']) if (t[stage]) await compile(t[stage], stage, errors)
    } catch (e) { errors.push('not translated: ' + said(e).slice(0, 400)) }
    if (errors.length) out.failed.push({ number: i + 1, from: p.from, kind: p.feedback ? 'a step kept on the GPU' : 'a draw', errors: errors.slice(0, 4) })
    else out.accepted++
    if (i % 8 === 7 || i === list.length - 1) { progress(i + 1, list.length); await wait(0) }
  }
  device.destroy()
  return out
}

/** All of it as plain text. */
export function report(version, browser, worlds, shaders) {
  const lines = [`Clarity.js ${version}: WebGPU check`, new Date().toISOString(), '', 'Browser: ' + browser.agent, 'Screen: ' + browser.screen]
  lines.push(browser.gpu ? `WebGPU: yes. ${browser.adapter}; canvas format ${browser.format}` : 'WebGPU: no. ' + browser.why)
  if (browser.gpu) {
    lines.push('Features: ' + (browser.features.join(' ') || 'none'))
    lines.push('Limits: ' + Object.entries(browser.limits).map(([k, v]) => `${k} ${v}`).join(', '))
  }
  lines.push('', 'Worlds:')
  for (const w of worlds) {
    lines.push(`  ${w.name}: ${w.backend ? 'drawn with ' + w.backend : 'not started'}${w.backend ? (w.drawn ? ', a picture' : ', NO picture') : ''}, ${w.frames} frames of its own in ${w.seconds} s, ${w.problems.length} complaint${w.problems.length === 1 ? '' : 's'}${w.note ? ' (' + w.note + ')' : ''}${w.tries > 1 && !w.unseen ? ` (seen at try ${w.tries}: the page was away before)` : ''}`)
    for (const p of w.problems) lines.push('    - ' + p.replace(/\n/g, '\n      '))
  }
  if (shaders) {
    lines.push('', shaders.why ? 'Shaders: ' + shaders.why : `Shaders: ${shaders.accepted} of ${shaders.total} programs accepted by this browser's WGSL compiler`)
    for (const f of shaders.failed) { lines.push(`  #${f.number} (${f.from}, ${f.kind})`); for (const e of f.errors) lines.push('    - ' + e) }
  }
  return lines.join('\n')
}

const worldLine = (w) => {
  if (w.state === 'waiting') return 'waiting'
  if (w.state === 'running') return 'drawing now…'
  if (!w.backend) return 'did not start: ' + (w.note || 'no scene')
  const how = w.backend === 'webgpu' ? 'drawn with WebGPU' : 'drawn with WebGL2: WebGPU did not start here'
  if (w.unseen) return `${how}, but the page was not on the screen while it ran: nothing can be said of how it runs. Open this page again and keep it in front.`
  return `${how}${w.drawn ? '' : ', but the picture is blank'}; ${w.frames} frames in ${w.seconds} s${w.problems.length ? `; ${w.problems.length} complaint${w.problems.length === 1 ? '' : 's'}` : ''}`
}

function verdict(view) {
  if (view.phase !== 'done') return ['Working… keep this page in front until the report appears: another app or tab stops it.', false]
  const n = view.worlds.length, gpu = view.worlds.filter((w) => w.backend === 'webgpu' && w.drawn && !w.problems.length).length, unseen = view.worlds.filter((w) => w.unseen).length
  if (!view.browser.gpu) {
    const drew = view.worlds.filter((w) => w.backend && w.drawn).length
    if (unseen) return [`This browser has no WebGPU. ${unseen} of ${n} worlds ran while this page was not on the screen, so how they run with WebGL2 was not seen. Open the page again and keep it in front.`, false]
    return [`This browser has no WebGPU. ${drew} of ${n} worlds were drawn with WebGL2 instead, which is what a visitor gets.`, drew === n]
  }
  const s = view.shaders, shadersFine = !s || (!s.why && !s.failed.length)
  if (gpu === n && shadersFine && unseen) return [`Nothing was refused, but ${unseen} of ${n} worlds ran while this page was not on the screen, so how they run was not seen. Open the page again and keep it in front.`, false]
  if (gpu === n && shadersFine) return [`All ${n} worlds were drawn with WebGPU${s ? `, and all ${s.total} shader programs were accepted` : ''}. Nothing to fix here.`, true]
  const parts = []
  if (gpu < n) parts.push(`${n - gpu} of ${n} worlds had trouble`)
  if (s && s.why) parts.push('the shaders could not be checked')
  else if (s && s.failed.length) parts.push(`${s.failed.length} of ${s.total} shader programs were refused`)
  return [`Something is not right: ${parts.join(', and ')}. The report below says what.`, false]
}

/**
 * The whole check, start to end. `show(view)` is called whenever there is more to show; the last view
 * is also left in window.__gpucheck. The address takes ?only=OrbRun,Dustup, ?seconds=2 and ?shaders=0.
 */
export async function runAll(host, show, version) {
  const q = new URLSearchParams(location.search), only = (q.get('only') || '').split(',').filter(Boolean)
  const worlds = WORLDS.filter(([id]) => !only.length || only.includes(id)), seconds = Number(q.get('seconds')) || 4
  const view = { phase: 'browser', browser: null, worlds: worlds.map(([id, name]) => ({ id, name, state: 'waiting', backend: '', drawn: false, picture: '', problems: [], frames: 0, seconds: 0, note: '' })), shaders: null, progress: '', text: '' }
  const push = () => {
    const [words, ok] = verdict(view)
    show({ ...view, verdict: words, ok, worlds: view.worlds.map((w) => ({ ...w, line: worldLine(w), bad: w.state === 'done' && (!w.backend || !w.drawn || w.unseen || w.problems.length > 0 || (view.browser.gpu && w.backend !== 'webgpu')) })) })
  }
  push()
  view.browser = await describeBrowser(); view.phase = 'worlds'; push()
  for (let i = 0; i < worlds.length; i++) {
    view.worlds[i].state = 'running'; push()
    const r = await watchWorld(worlds[i], host, { seconds })
    // where there is no WebGPU, a world that says so and draws with WebGL2 has done what it should
    if (!view.browser.gpu) r.problems = r.problems.filter((p) => !/WebGPU gave no adapter|backend could not start|no WebGPU/i.test(p))
    view.worlds[i] = { ...r, state: 'done' }; push()
  }
  host.replaceChildren()
  if (view.browser.gpu && q.get('shaders') !== '0') {
    view.phase = 'shaders'; push()
    view.shaders = await checkShaders(new URL('../gpu-check/shaders.json', location.href).href, (n, of) => { view.progress = `${n} of ${of}`; push() })
  }
  view.phase = 'done'
  view.text = report(version, view.browser, view.worlds, view.shaders)
  push()
  window.__gpucheck = view
}

/** Put text on the clipboard; true when it got there. */
export async function copyText(text, field) {
  try { await navigator.clipboard.writeText(text); return true } catch (e) { /* an old browser, or no permission: select it instead */ }
  try { field.focus(); field.select(); return document.execCommand('copy') } catch (e) { return false }
}
