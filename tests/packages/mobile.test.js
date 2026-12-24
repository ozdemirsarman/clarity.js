// @clarity-js/mobile: the device behind one provider. The contract is run three times, once for each provider, each
// over a stand-in for its platform set by the same knobs: the browser's own APIs (navigator, document,
// Notification), Capacitor's plugins as their version 9 definitions and README give them (methods, permission
// fields, error codes), and the test provider. What only some platforms can tell apart is held for those alone.
// No device, simulator or store is here: this is what JavaScript can prove.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createMobile, checkLink, CODES, FEATURES } from '../../packages/clarity-mobile/src/index.js'
import { browser } from '../../packages/clarity-mobile/src/browser.js'
import { capacitor } from '../../packages/clarity-mobile/src/capacitor.js'
import { testProvider } from '../../packages/clarity-mobile/src/test.js'

const PKG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../packages/clarity-mobile')
const settle = () => new Promise((r) => setTimeout(r, 8))
const PLACE = { latitude: 40.5, longitude: 30.5, accuracy: 1200 }        // nobody's home: a made-up point
const knobsOf = (k = {}) => ({ location: { permission: 'granted', onRequest: 'granted', error: null, hold: false, ...k.location }, share: k.share ?? 'ok',
  notifications: { permission: 'prompt', onRequest: 'granted', ...k.notifications }, launchUrl: k.launchUrl ?? null })

// ── the three platforms, standing in ──
function browserWorld(given) {
  const k = knobsOf(given), listeners = {}, held = []
  const w = { name: 'browser', gets: 0, asks: 0, shared: [], opened: [], shown: [], left: [], n: 0 }
  let perm = k.location.permission, nperm = k.notifications.permission
  const env = {
    navigator: {
      permissions: { query: async () => ({ state: perm }) },
      geolocation: { getCurrentPosition(success, error, options) {
        w.gets++; w.options = options
        if (k.location.error) return queueMicrotask(() => error({ code: k.location.error === 'timeout' ? 3 : 2 }))
        if (perm === 'prompt') { w.asks++; perm = k.location.onRequest }
        if (perm === 'denied') return queueMicrotask(() => error({ code: 1 }))
        const answer = () => success({ coords: { ...PLACE }, timestamp: 1234 })
        if (k.location.hold) held.push(answer); else queueMicrotask(answer)
      } },
      share: async (data) => { w.shared.push(data); if (k.share === 'cancel') throw Object.assign(new Error('Share canceled'), { name: 'AbortError' }) },
    },
    document: { visibilityState: 'visible',
      addEventListener(type, f) { w.n++; (listeners[type] ??= []).push(f) },
      removeEventListener(type, f) { w.n--; listeners[type].splice(listeners[type].indexOf(f), 1) } },
    open: (url) => { w.opened.push(url) },
    Notification: class {
      static get permission() { return nperm === 'prompt' ? 'default' : nperm }
      static async requestPermission() { w.nasks = (w.nasks ?? 0) + 1; if (nperm === 'prompt') nperm = k.notifications.onRequest; return nperm }
      constructor(title, o) { w.shown.push([title, o.body]) }
    },
  }
  w.provider = browser(env)
  w.release = () => held.splice(0).forEach((f) => f())
  w.emit = (event) => { env.document.visibilityState = event === 'resume' ? 'visible' : 'hidden'; for (const f of [...(listeners.visibilitychange ?? [])]) f() }
  w.listening = () => w.n
  w.env = env
  return w
}

function capacitorWorld(given, leaveOut = []) {
  const k = knobsOf(given), listeners = {}, held = []
  const w = { name: 'capacitor', gets: 0, asks: 0, shared: [], opened: [], shown: [], left: [], n: 0 }
  let perm = k.location.permission, nperm = k.notifications.permission
  const err = (code, message) => Object.assign(new Error(message), { code })
  const status = () => ({ location: perm, coarseLocation: perm })
  const off = () => err('OS-PLUG-GLOC-0007', 'Location services are not enabled.')
  const plugins = {
    Capacitor: { getPlatform: () => 'android' },
    Geolocation: {
      async checkPermissions() { if (k.location.error === 'services') throw off(); return status() },
      async requestPermissions(o) { if (k.location.error === 'services') throw off(); w.asks++; w.asked = o?.permissions; if (perm === 'prompt') perm = k.location.onRequest; return status() },
      async getCurrentPosition(options) {
        w.gets++; w.options = options
        if (k.location.error === 'services') throw off()
        if (k.location.error === 'timeout') throw err('OS-PLUG-GLOC-0010', 'Could not obtain location in time. Try with a higher timeout.')
        if (k.location.error) throw err('OS-PLUG-GLOC-0002', 'There was en error trying to obtain the location.')
        if (perm === 'prompt') { w.asks++; perm = k.location.onRequest }
        if (perm === 'denied') throw err('OS-PLUG-GLOC-0003', 'Location permission request was denied.')
        const position = { coords: { ...PLACE }, timestamp: 1234 }
        return k.location.hold ? new Promise((resolve) => held.push(() => resolve(position))) : position
      },
    },
    Share: { async share(data) { w.shared.push(data); if (k.share === 'cancel') throw new Error('Share canceled'); return { activityType: '' } } },
    AppLauncher: { async openUrl({ url }) { w.opened.push(url); return { completed: true } } },
    LocalNotifications: {
      checkPermissions: async () => ({ display: nperm }),
      requestPermissions: async () => { w.nasks = (w.nasks ?? 0) + 1; if (nperm === 'prompt') nperm = k.notifications.onRequest; return { display: nperm } },
      // as on Android 12+: one that asks for an exact alarm (the plugin's default) opens the system's settings and does not come back
      schedule: async ({ notifications }) => { if (notifications.some((n) => n.isExactNotification !== false)) { w.settings = (w.settings ?? 0) + 1; return new Promise(() => {}) } for (const n of notifications) w.shown.push([n.title, n.body]); return { notifications } },
    },
    App: {
      async addListener(name, fn) { await null; w.n++; (listeners[name] ??= []).push(fn); return { remove: async () => { w.n--; listeners[name].splice(listeners[name].indexOf(fn), 1) } } },
      getLaunchUrl: async () => (k.launchUrl ? { url: k.launchUrl } : undefined),
      exitApp: async () => { w.left.push('exit') }, minimizeApp: async () => { w.left.push('minimize') },
    },
  }
  for (const name of leaveOut) delete plugins[name]
  const NAMES = { resume: 'resume', pause: 'pause', back: 'backButton', url: 'appUrlOpen' }
  w.provider = capacitor(plugins, {})
  w.release = () => held.splice(0).forEach((f) => f())
  w.emit = (event, payload) => { for (const f of [...(listeners[NAMES[event]] ?? [])]) f(event === 'url' ? { url: payload } : event === 'back' ? { canGoBack: false } : undefined) }
  w.listening = () => w.n
  return w
}

function testWorld(given) {
  const k = knobsOf(given)
  const provider = testProvider({ slow: true, launchUrl: k.launchUrl, notifications: k.notifications, share: { fault: k.share === 'cancel' ? 'cancelled' : null },
    location: { permission: k.location.permission, onRequest: k.location.onRequest, hold: k.location.hold, position: { ...PLACE, timestamp: 1234 },
      fault: k.location.error === 'services' ? 'services-disabled' : k.location.error } })
  const c = provider.control, of = (name) => c.calls.filter((x) => x[0] === name)
  return { name: 'test', provider, release: () => c.release(), emit: (event, payload) => c.emit(event, payload),
    listening: () => ['resume', 'pause', 'back', 'url'].reduce((n, e) => n + c.listening(e), 0),
    get gets() { return of('location.get').length }, get asks() { return of('location.ask').length + of('location.request').length },
    get nasks() { return of('notifications.request').length },
    get shared() { return of('share').map((x) => x[1]) }, get opened() { return of('open').map((x) => x[1]) },
    get shown() { return of('notifications.show').map((x) => [x[1].title, x[1].body]) }, get left() { return of('leave').map((x) => x[1]) },
    get options() { return of('location.get').at(-1)?.[1] } }
}
const WORLDS = [browserWorld, capacitorWorld, testWorld]
const NATIVE = [capacitorWorld, testWorld]                // the ones with a back button and links that open the app
const each = (worlds, name, fn) => { for (const make of worlds) test(`${make({}).name}: ${name}`, () => fn(make)) }

// ── the contract, the same for every provider ──
each(WORLDS, 'a position, asked for once: latitude, longitude, how far off, when; approximate unless asked', async (make) => {
  const w = make({ location: { permission: 'granted' } }), mobile = createMobile({ provider: w.provider })
  assert.equal(mobile.supports('location'), 'yes')
  const r = await mobile.location.current({ timeoutMs: 14_000, maximumAgeMs: 60_000 })
  assert.deepEqual(r, { ok: true, value: { latitude: 40.5, longitude: 30.5, accuracyM: 1200, timestamp: 1234 } })
  assert.equal(w.gets, 1)
  assert.equal(w.options.precise ?? w.options.enableHighAccuracy, false)
  assert.equal(w.options.timeoutMs ?? w.options.timeout, 14_000)
  assert.equal(w.options.maximumAgeMs ?? w.options.maximumAge, 60_000)
  await mobile.location.current({ accuracy: 'precise' })
  assert.equal(w.options.precise ?? w.options.enableHighAccuracy, true)
  assert.deepEqual(await mobile.location.current({ accuracy: 'exact' }), { ok: false, code: 'invalid', reason: 'accuracy' })
  assert.deepEqual(await mobile.location.current({ timeoutMs: 0 }), { ok: false, code: 'invalid', reason: 'timeoutMs, maximumAgeMs' })
})

each(WORLDS, 'a person who said no: permission-denied, and nobody is asked again', async (make) => {
  const w = make({ location: { permission: 'denied' } }), mobile = createMobile({ provider: w.provider })
  assert.deepEqual(await mobile.location.permission(), { ok: true, value: 'denied' })
  for (let i = 0; i < 3; i++) assert.deepEqual(await mobile.location.current(), { ok: false, code: 'permission-denied' })
  assert.equal(w.asks, 0)
})

each(WORLDS, 'asking is its own call: permission() asks nobody, request() asks once', async (make) => {
  const w = make({ location: { permission: 'prompt', onRequest: 'granted' } }), mobile = createMobile({ provider: w.provider })
  assert.deepEqual(await mobile.location.permission(), { ok: true, value: 'prompt' })
  assert.equal(w.asks, 0)
  assert.deepEqual(await mobile.location.request(), { ok: true, value: 'granted' })
  assert.equal(w.asks, 1)
  assert.deepEqual(await mobile.location.permission(), { ok: true, value: 'granted' })
  const no = make({ location: { permission: 'prompt', onRequest: 'denied' } })
  assert.deepEqual(await createMobile({ provider: no.provider }).location.request(), { ok: true, value: 'denied' })
})

each(WORLDS, 'the platform ran out of time, or never answers: timeout', async (make) => {
  const late = make({ location: { error: 'timeout' } })
  assert.deepEqual(await createMobile({ provider: late.provider }).location.current(), { ok: false, code: 'timeout' })
  const never = make({ location: { hold: true } })
  assert.deepEqual(await createMobile({ provider: never.provider }).location.current({ timeoutMs: 30 }), { ok: false, code: 'timeout' })
  assert.deepEqual(await createMobile({ provider: make({ location: { error: 'unavailable' } }).provider }).location.current(), { ok: false, code: 'unavailable' })
})

each(WORLDS, 'a position that comes late does not overwrite what the person chose meanwhile: cancelled', async (make) => {
  const w = make({ location: { hold: true } }), mobile = createMobile({ provider: w.provider })
  const gone = new AbortController()
  const asked = mobile.location.current({ signal: gone.signal })
  await settle()
  gone.abort()                                           // the person picked a start by hand, or left the screen
  assert.deepEqual(await asked, { ok: false, code: 'cancelled' })
  w.release()                                            // the device answers after all: nobody is told
  await settle()
  const before = w.gets
  assert.deepEqual(await mobile.location.current({ signal: gone.signal }), { ok: false, code: 'cancelled' })
  assert.equal(w.gets, before)                           // already given up: the device is not even asked
})

each(WORLDS, 'the share sheet: shared, or closed by the person (cancelled, which is not an error)', async (make) => {
  const w = make({}), mobile = createMobile({ provider: w.provider })
  assert.deepEqual(await mobile.share({ title: 'List', text: '2 items', url: 'https://example.test/list/3' }), { ok: true, value: { shared: true } })
  assert.deepEqual(w.shared, [{ title: 'List', text: '2 items', url: 'https://example.test/list/3' }])
  assert.deepEqual(await createMobile({ provider: make({ share: 'cancel' }).provider }).share({ text: 'x' }), { ok: false, code: 'cancelled' })
  assert.equal((await mobile.share({})).code, 'invalid')
  assert.equal((await mobile.share({ url: 'javascript:alert(1)' })).code, 'invalid')
  assert.equal(w.shared.length, 1)
})

each(WORLDS, 'an https link opened outside the app; anything else is refused before the platform hears of it', async (make) => {
  const w = make({}), mobile = createMobile({ provider: w.provider, external: { hosts: ['maps.example.test'] } })
  assert.deepEqual(await mobile.openExternal('https://maps.example.test/route?to=1'), { ok: true, value: { opened: true } })
  for (const [url, code] of [['http://maps.example.test/', 'not-allowed'], ['https://user:pw@maps.example.test/', 'not-allowed'], ['https://evil.example.test/', 'not-allowed'],
    ['https://maps.example.test.evil.test/', 'not-allowed'], ['javascript:alert(1)', 'not-allowed'], ['not a link', 'invalid']]) assert.equal((await mobile.openExternal(url)).code, code, url)
  assert.deepEqual(w.opened, ['https://maps.example.test/route?to=1'])
})

each(WORLDS, 'a notification: not shown without permission, never asked for by itself, and one event is one notification', async (make) => {
  const w = make({ notifications: { permission: 'prompt', onRequest: 'granted' } }), mobile = createMobile({ provider: w.provider })
  assert.deepEqual(await mobile.notifications.show({ title: 'Price fell', body: 'Milk', once: 'milk-1' }), { ok: false, code: 'permission-denied' })
  assert.equal(w.nasks ?? 0, 0)
  assert.deepEqual(await mobile.notifications.permission(), { ok: true, value: 'prompt' })
  assert.deepEqual(await mobile.notifications.request(), { ok: true, value: 'granted' })
  const both = await Promise.all([mobile.notifications.show({ title: 'Price fell', body: 'Milk', once: 'milk-1' }), mobile.notifications.show({ title: 'Price fell', body: 'Milk', once: 'milk-1' })])
  assert.deepEqual(both.map((r) => r.value.shown).sort(), [false, true])
  assert.deepEqual(await mobile.notifications.show({ title: 'Price fell', body: 'Milk', once: 'milk-1' }), { ok: true, value: { shown: false } })
  assert.deepEqual(w.shown, [['Price fell', 'Milk']])
  assert.equal((await mobile.notifications.show({ body: 'no title' })).code, 'invalid')
})

each(WORLDS, 'the app coming back: each handler once an event, one listener at the platform, and none left behind', async (make) => {
  const w = make({}), mobile = createMobile({ provider: w.provider })
  const heard = []
  const stopA = mobile.app.onResume(() => heard.push('a')), stopB = mobile.app.onResume(() => heard.push('b')), stopP = mobile.app.onPause(() => heard.push('pause'))
  await settle()
  assert.equal(w.listening(), 2)                         // one for resume, one for pause, however many handlers
  w.emit('resume')
  assert.deepEqual(heard, ['a', 'b'])
  w.emit('pause')
  assert.deepEqual(heard, ['a', 'b', 'pause'])
  stopA(); stopA()
  w.emit('resume')
  assert.deepEqual(heard, ['a', 'b', 'pause', 'b'])
  stopB(); stopP()
  await settle()
  assert.equal(w.listening(), 0)
  // a component that goes before the platform has finished subscribing leaves nothing behind either
  mobile.app.onResume(() => heard.push('late'))()
  await settle()
  assert.equal(w.listening(), 0)
  // and one mounted again hears an event once
  const again = mobile.app.onResume(() => heard.push('again'))
  await settle()
  w.emit('resume')
  assert.deepEqual(heard.slice(4), ['again'])
  again()
})

each(WORLDS, 'a handler that throws does not stop the others', async (make) => {
  const w = make({}), errors = [], heard = []
  const mobile = createMobile({ provider: w.provider, onError: (e) => errors.push(e.message) })
  mobile.app.onResume(() => { throw new Error('mine') }); mobile.app.onResume(() => heard.push('next'))
  await settle()
  w.emit('resume')
  assert.deepEqual([errors, heard], [['mine'], ['next']])
})

// ── what only some platforms have, or can tell apart ──
test('location services switched off: Capacitor and the test provider say so; a browser cannot tell, and nothing is made up', async () => {
  for (const make of NATIVE) {
    const mobile = createMobile({ provider: make({ location: { error: 'services' } }).provider })
    assert.deepEqual(await mobile.location.current(), { ok: false, code: 'services-disabled' })
    assert.deepEqual(await mobile.location.permission(), { ok: false, code: 'services-disabled' })
  }
  assert.deepEqual(await createMobile({ provider: browserWorld({ location: { error: 'services' } }).provider }).location.current(), { ok: false, code: 'unavailable' })
})

test('not there is three different things: unsupported, plugin-missing, permission-denied', async () => {
  const bare = createMobile({ provider: browser({}) })                      // a page rendered on a server: nothing at all
  for (const f of FEATURES) assert.equal(bare.supports(f), 'no', f)
  assert.deepEqual(await bare.location.current(), { ok: false, code: 'unsupported' })
  assert.deepEqual(await bare.share({ text: 'x' }), { ok: false, code: 'unsupported' })
  assert.equal(bare.app.onResume(() => {})(), undefined)
  const web = createMobile({ provider: browserWorld({}).provider })
  assert.deepEqual(['back', 'links'].map((f) => web.supports(f)), ['no', 'no'])
  const none = createMobile({ provider: capacitor({}, {}) })                  // Capacitor, and no plugin handed over
  for (const f of FEATURES) assert.equal(none.supports(f), 'plugin-missing', f)
  assert.deepEqual(await none.location.current(), { ok: false, code: 'plugin-missing' })
  assert.deepEqual(await none.notifications.show({ title: 'x' }), { ok: false, code: 'plugin-missing' })
  const some = capacitorWorld({}, ['Geolocation', 'AppLauncher'])
  const mobile = createMobile({ provider: some.provider })
  assert.deepEqual(['location', 'share', 'external', 'lifecycle'].map((f) => mobile.supports(f)), ['plugin-missing', 'yes', 'plugin-missing', 'yes'])
  assert.equal(mobile.platform, 'android')
  // a plugin that is there in JavaScript but not built into the app
  const half = capacitor({ Share: { share: async () => { throw Object.assign(new Error('not implemented'), { code: 'UNIMPLEMENTED' }) } } }, {})
  assert.deepEqual(await createMobile({ provider: half }).share({ text: 'x' }), { ok: false, code: 'plugin-missing' })
  const t = createMobile({ provider: testProvider({ features: { share: false, location: 'plugin-missing' } }) })
  assert.deepEqual([t.supports('share'), t.supports('location'), t.supports('back')], ['no', 'plugin-missing', 'yes'])
  assert.throws(() => t.supports('camera'), /no feature "camera"/)
  assert.throws(() => createMobile({}), /give it a provider/)
})

test('Capacitor: approximate asks for the coarse permission only; Browser stands in for AppLauncher', async () => {
  const w = capacitorWorld({ location: { permission: 'prompt' } }), mobile = createMobile({ provider: w.provider })
  await mobile.location.request()
  assert.deepEqual(w.asked, ['coarseLocation'])
  await mobile.location.request({ accuracy: 'precise' })
  assert.deepEqual(w.asked, ['location', 'coarseLocation'])
  const opened = []
  const sheet = createMobile({ provider: capacitor({ Browser: { open: async ({ url }) => { opened.push(url) } } }, {}) })
  assert.deepEqual(await sheet.openExternal('https://example.test/a'), { ok: true, value: { opened: true } })
  assert.deepEqual(opened, ['https://example.test/a'])
})

for (const make of NATIVE) test(`${make({}).name}: Android's back button: an open dialog first, then the router, then the app; taken once`, async () => {
  const w = make({}), mobile = createMobile({ provider: w.provider, back: 'minimize' }), heard = []
  let dialog = true, history = 1
  mobile.app.onBack(() => { heard.push('app') })
  mobile.app.onBack(() => { heard.push('router'); if (history > 0) { history--; return true } }, { order: 'router' })
  mobile.app.onBack(() => { heard.push('dialog'); if (dialog) { dialog = false; return true } }, { order: 'dialog' })
  await settle()
  assert.equal(w.listening(), 1)                         // three handlers, one listener: nothing runs twice
  w.emit('back'); assert.deepEqual(heard, ['dialog'])
  w.emit('back'); assert.deepEqual(heard.slice(1), ['dialog', 'router'])
  w.emit('back'); assert.deepEqual(heard.slice(3), ['dialog', 'router', 'app'])
  assert.deepEqual(w.left, ['minimize'])                 // nobody took it: what the app chose
  assert.throws(() => mobile.app.onBack(() => {}, { order: 'first' }), /"dialog", "router" or "app"/)
})

test('Android\'s back button says whether the page has somewhere to go back to: a page opened by a link has not, and the app is put away', async () => {
  let heard = null
  const left = [], App = { addListener: async (name, f) => { heard = f; return { remove() {} } }, minimizeApp() { left.push('minimize') } }
  const mobile = createMobile({ provider: capacitor({ App }), back: 'minimize' }), went = []
  mobile.app.onBack(({ canGoBack }) => { went.push(canGoBack); return canGoBack }, { order: 'router' })
  await settle()
  heard({ canGoBack: true }); assert.deepEqual([went, left], [[true], []])
  heard({ canGoBack: false }); assert.deepEqual([went, left], [[true, false], ['minimize']])
  heard(undefined); assert.deepEqual(went.at(-1), false)
})

for (const make of NATIVE) test(`${make({}).name}: a link that opens the app: by scheme, exact host and path, once`, async () => {
  let clock = 1000
  const rejected = [], opened = []
  const w = make({ launchUrl: 'https://example.test/product/12?from=push' })
  const mobile = createMobile({ provider: w.provider, now: () => clock,
    links: { schemes: ['https', 'tilki'], hosts: ['example.test'], paths: ['/list', '/product'], onReject: (code, url) => rejected.push([code, url]) } })
  const stop = mobile.app.onOpenURL((link) => opened.push([link.path, link.params]))
  await settle()
  assert.deepEqual(opened, [['/product/12', { from: 'push' }]])                 // the link the app was started with
  w.emit('url', 'https://example.test/product/12?from=push')                   // the platform says it again: the same link
  assert.equal(opened.length, 1)
  w.emit('url', 'https://example.test/list/3'); w.emit('url', 'https://example.test/list/3')
  assert.deepEqual(opened.slice(1), [['/list/3', {}]])
  clock += 5000
  w.emit('url', 'https://example.test/list/3')                                 // tapped again later: a new opening
  w.emit('url', 'tilki://list/4')
  assert.deepEqual(opened.slice(2), [['/list/3', {}], ['/list/4', {}]])
  for (const bad of ['https://evil.test/list/3', 'https://example.test.evil.test/list/3', 'https://user:pw@example.test/list/3', 'https://example.test/admin',
    'https://example.test/listing', 'https://example.test/list/%2e%2e/admin', 'http://example.test/list/3', 'javascript:alert(1)', 'not a link']) w.emit('url', bad)
  assert.equal(opened.length, 4)
  assert.deepEqual(rejected.map((r) => r[0]), ['not-allowed', 'not-allowed', 'not-allowed', 'not-allowed', 'not-allowed', 'not-allowed', 'not-allowed', 'not-allowed', 'invalid'])
  stop()
  await settle()
  assert.equal(w.listening(), 0)
  const again = mobile.app.onOpenURL((link) => opened.push([link.path, 'again']))
  await settle()
  assert.equal(opened.length, 4)                                               // mounted again: the first link is not opened twice
  again()
})

for (const make of NATIVE) test(`${make({}).name}: started by a link to a screen still loading: a handler that says "not mine" leaves it for the one that comes later, once`, async () => {
  const w = make({ launchUrl: 'https://example.test/product/12' }), seen = []
  const mobile = createMobile({ provider: w.provider, links: { hosts: ['example.test'] } })
  mobile.app.onOpenURL((link) => { seen.push(['router', link.path]); return link.path === '/about' })
  await settle()
  assert.deepEqual(seen, [['router', '/product/12']])
  const gone = mobile.app.onOpenURL((link) => { seen.push(['gone', link.path]) }); gone()      // a screen that came and went before it was told
  const off = mobile.app.onOpenURL((link) => { seen.push(['screen', link.path]) })             // the screen it was for
  await settle()
  assert.deepEqual(seen.slice(1), [['screen', '/product/12']])
  off(); mobile.app.onOpenURL((link) => { seen.push(['again', link.path]) })
  await settle()
  assert.equal(seen.length, 2)                                                                 // taken: not opened a second time
  w.emit('url', 'https://example.test/about')
  assert.deepEqual(seen.slice(2), [['router', '/about'], ['again', '/about']])
})

test('checkLink: the rules by themselves', () => {
  const rules = { hosts: ['example.test'], paths: ['/list', /^\/p\/\d+$/] }
  assert.deepEqual(checkLink('https://example.test/list/3?x=1#top', rules).value, { url: 'https://example.test/list/3?x=1#top', scheme: 'https', host: 'example.test', path: '/list/3', params: { x: '1' }, hash: 'top' })
  assert.equal(checkLink('https://example.test/p/12', rules).ok, true)
  assert.equal(checkLink('https://example.test/p/12/edit', rules).code, 'not-allowed')
  assert.equal(checkLink('https://example.test/', { hosts: ['example.test'] }).value.path, '/')
  assert.equal(checkLink('https://example.test/x', {}).reason, 'host')            // no host given, no web link passes
  assert.equal(checkLink('app://list', { schemes: ['app'] }).value.path, '/list')
  assert.equal(checkLink('https://example.test/list/a%5Cb', rules).reason, 'path')
  assert.equal(checkLink('https://example.test/list/%E0%A4%A', rules).code, 'invalid')
})

// ── the package ──
test('the package: imported without a window, every export with its types, nothing of Capacitor inside, and only its own files packed', () => {
  // a process with no window and no document (a server rendering the page) imports all four entries
  const bare = spawnSync(process.execPath, ['--input-type=module', '-e', `const all = await Promise.all(['index', 'browser', 'capacitor', 'test'].map((f) => import(${JSON.stringify(path.join(PKG, 'src') + '/')} + f + '.js'))); console.log(typeof window, typeof document, all.length)`], { encoding: 'utf8' })
  assert.equal(bare.stdout.trim(), 'undefined undefined 4', bare.stderr)
  assert.equal(CODES.length, 9)
  const pkg = JSON.parse(fs.readFileSync(path.join(PKG, 'package.json'), 'utf8'))
  for (const [name, target] of Object.entries(pkg.exports)) {
    if (typeof target === 'string') continue
    for (const k of ['types', 'import', 'default']) assert.ok(fs.existsSync(path.join(PKG, target[k])), `${name}: ${target[k]}`)
  }
  assert.deepEqual(Object.keys(pkg.exports), ['.', './browser', './capacitor', './test', './cli', './package.json'])   // ./cli: the `clarity mobile` commands, for Node (mobile-cli.test.js)
  assert.deepEqual([pkg.dependencies, pkg.peerDependencies], [undefined, undefined])          // a web or SSR project gets nothing with it
  for (const f of fs.readdirSync(path.join(PKG, 'src'), { recursive: true }).map(String).filter((f) => f.endsWith('.js'))) {
    const code = fs.readFileSync(path.join(PKG, 'src', f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')       // the comments show how an app imports its plugins
    assert.doesNotMatch(code, /(from|import\()\s*['"]@capacitor\//, `${f} imports a Capacitor package`)
    if (!f.startsWith('cli')) assert.doesNotMatch(code, /console\.(log|info|debug)/, `${f} logs`)       // what a page imports says nothing; the command writes its result
  }
  const packed = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: PKG, encoding: 'utf8' })
  assert.equal(packed.status, 0, packed.stderr)
  const files = JSON.parse(packed.stdout)[0].files.map((f) => f.path).sort()
  assert.deepEqual(files, ['LICENSE', 'MIGRATING.md', 'README.md', 'package.json', 'src/browser.js', 'src/capacitor.js', 'src/cli/build.js', 'src/cli/cli.js', 'src/cli/common.js', 'src/cli/doctor.js', 'src/cli/sync.js', 'src/cli/verify.js', 'src/cli/zip.js', 'src/index.js', 'src/test.js', 'types/browser.d.ts', 'types/capacitor.d.ts', 'types/cli.d.ts', 'types/index.d.ts', 'types/test.d.ts'])
})
