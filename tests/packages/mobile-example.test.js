// The example of @clarity-js/mobile (packages/clarity-mobile/example/): a market list that needs no network and no
// permission. Its rules run here under the test provider, each test one line of the mobile note's acceptance table;
// its one screen is compiled by Clarity's own check. No device or simulator is here.
import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createMobile } from '../../packages/clarity-mobile/src/index.js'
import { testProvider } from '../../packages/clarity-mobile/src/test.js'
import { createMarket, memory, PLACES } from '../../packages/clarity-mobile/example/market.js'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const settle = () => new Promise((r) => setTimeout(r, 8))
const app = (setup = {}, more = {}) => {
  const provider = testProvider(setup)
  const mobile = createMobile({ provider, links: { hosts: ['market.example.test'], paths: ['/list', '/product'] }, external: { hosts: ['maps.example.test'] } })
  const store = more.store ?? memory()
  return { provider, mobile, store, c: provider.control, market: createMarket({ mobile, store, ...more }) }
}
const of = (c, name) => c.calls.filter((x) => x[0] === name)

test('first opening: no network, no permission, nothing asked of the device; the list can be made, and it is still there offline', async () => {
  const { market, c, store } = app()
  const stop = market.mount()
  assert.equal(await market.refreshPrices(), false)               // no network at all
  assert.equal(market.add('Milk', 95, 120), true)
  assert.equal(market.add('Coffee', 145, 180), true)
  assert.equal(market.add('', 10), false)
  // 95 and 145 TL: 240 TL to pay of 300 TL without the offers, 60 TL saved
  assert.deepEqual(market.totals(), { spent: 240, normal: 300, saved: 60 })
  assert.deepEqual(c.calls.filter((x) => !['listen', 'launchUrl'].includes(x[0])), [])      // no permission looked at, none asked for, no position
  stop()
  // the app opened again with no network: the same list, from what was kept
  const again = createMarket({ mobile: createMobile({ provider: testProvider() }), store, fetchPrices: async () => { throw new Error('offline') } })
  assert.equal(await again.refreshPrices(), false)
  assert.deepEqual(again.view().items.map((i) => [i.name, i.price]), [['Milk', 95], ['Coffee', 145]])
  assert.deepEqual(again.totals(), { spent: 240, normal: 300, saved: 60 })
})

test('prices from before say how old they are', async () => {
  let clock = 1_000_000, online = true
  const { market } = app({}, { now: () => clock, fetchPrices: async () => { if (!online) throw new Error('offline'); return {} } })
  assert.equal(market.view().pricesAge, null)
  await market.refreshPrices()
  assert.equal(market.view().pricesAge, 0)
  online = false; clock += 42 * 60000
  assert.equal(await market.refreshPrices(), false)
  assert.equal(market.view().pricesAge, 42)                        // still the old prices, and it says so
})

test('a position that comes late does not overwrite the start the person picked by hand; where the device is, is never kept', async () => {
  const { market, c, store } = app({ location: { permission: 'granted', hold: true } })
  const asking = market.useDeviceLocation()
  await settle()
  assert.equal(market.view().locating, true)
  market.pickStart('station')                                     // tired of waiting: a start by hand
  c.release()                                                     // and now the device answers
  assert.equal((await asking).code, 'cancelled')
  await settle()
  assert.deepEqual([market.view().start.kind, market.view().start.name, market.view().locating], ['manual', 'Station', false])
  // asked again and answered in time: used, shown, and not written down
  c.state.location.hold = false
  await market.useDeviceLocation()
  assert.deepEqual([market.view().start.kind, market.view().start.latitude], ['device', 40.5])
  assert.equal(JSON.parse(store.get('market.start')).kind, 'manual')
  assert.doesNotMatch(JSON.stringify([store.get('market.items'), store.get('market.prices')]), /40\.5|latitude/)
  assert.deepEqual(of(c, 'location.get').at(-1)[1], { precise: false, timeoutMs: 14000, maximumAgeMs: 60000 })
})

for (const [why, setup, code] of [['the person said no', { location: { permission: 'denied' } }, 'permission-denied'],
  ['location is switched off', { location: { fault: 'services-disabled' } }, 'services-disabled'],
  ['the plugin is not there', { features: { location: 'plugin-missing' } }, 'plugin-missing'],
  ['the device does not answer', { location: { fault: 'timeout' } }, 'timeout']]) {
  test(`${why}: the page says ${code}, a start by hand works, and nobody is asked in a loop`, async () => {
    const { market, c } = app(setup)
    assert.equal((await market.useDeviceLocation()).code, code)
    assert.deepEqual([market.view().notice, market.view().start], [code, null])
    market.pickStart(PLACES[0].id)
    assert.deepEqual([market.view().notice, market.view().start.name], ['', 'Town centre'])
    assert.deepEqual([of(c, 'location.request').length, of(c, 'location.ask').length], [0, 0])
    assert.deepEqual(await market.openRoute(), { ok: true, value: { opened: true } })
    assert.deepEqual(of(c, 'open').map((x) => x[1]), ['https://maps.example.test/route?from=40.5,30.5'])
  })
}

test('coming back to the app: one refresh an event, also after the screen was mounted again; one fall of a price, one notification', async () => {
  let milk = 95
  const { market, c } = app({ notifications: { permission: 'granted' } }, { fetchPrices: async () => ({ 1: milk }) })
  market.add('Milk', 95, 120)
  let stop = market.mount()
  await settle()
  stop(); stop = market.mount(); stop(); stop = market.mount()      // the screen left and came back, twice
  await settle()
  assert.equal(c.listening('resume'), 1)
  const before = market.view().refreshes
  milk = 80
  c.emit('resume')
  await settle()
  assert.equal(market.view().refreshes, before + 1)
  assert.deepEqual([market.view().items[0].price, market.totals()], [80, { spent: 80, normal: 120, saved: 40 }])
  c.emit('resume'); c.emit('resume')                               // the same price, seen again and again
  await settle()
  assert.deepEqual(of(c, 'notifications.show').map((x) => [x[1].title, x[1].body]), [['Price fell', 'Milk: 80 TL']])
  stop()
  await settle()
  assert.equal(c.listening('resume'), 0)
})

test('notifications are asked for from their button only, and a person who said no gets none', async () => {
  const { market, c } = app({ notifications: { permission: 'prompt', onRequest: 'denied' } }, { fetchPrices: async () => ({ 1: 50 }) })
  market.add('Milk', 95, 120)
  await market.refreshPrices()
  assert.deepEqual([of(c, 'notifications.request').length, of(c, 'notifications.show').length], [0, 0])
  assert.deepEqual(await market.askNotifications(), { ok: true, value: 'denied' })
  await market.refreshPrices()
  assert.equal(of(c, 'notifications.show').length, 0)
})

test('Android back closes the open dialog first; a link opens its screen once, and one outside the rules does not', async () => {
  const { market, c } = app({ launchUrl: 'https://market.example.test/list/3' })
  const stop = market.mount()
  await settle()
  assert.equal(market.view().opened, '/list/3')
  market.openDialog()
  c.emit('back')
  assert.equal(market.view().dialog, false)
  for (const bad of ['https://evil.example.test/list/9', 'https://user:pw@market.example.test/list/9', 'https://market.example.test/admin']) c.emit('url', bad)
  assert.equal(market.view().opened, '/list/3')
  c.emit('url', 'https://market.example.test/product/12')
  assert.equal(market.view().opened, '/product/12')
  stop()
})

test('sharing the list: a person closing the sheet is not an error', async () => {
  const { market, c } = app({ share: { fault: 'cancelled' } })
  market.add('Milk', 95, 120)
  assert.deepEqual(await market.share(), { ok: false, code: 'cancelled' })
  assert.deepEqual(of(c, 'share')[0][1], { title: 'Market list', text: 'Milk — 95 TL' })
})

test('the example\'s screen compiles, labels what a finger presses, and says what it is made with', () => {
  const r = spawnSync(process.execPath, [path.join(REPO, 'src/cli.js'), 'check', 'packages/clarity-mobile/example/Market.clarity'], { cwd: REPO, encoding: 'utf8' })
  assert.match(r.stdout + r.stderr, /No errors found/)
  assert.match(r.stdout + r.stderr, /1 component/)
  const src = spawnSync('cat', [path.join(REPO, 'packages/clarity-mobile/example/Market.clarity')], { encoding: 'utf8' }).stdout
  assert.match(src, /<a href="https:\/\/clarity-js\.com"[^>]*>Made with clarity\.js<\/a>/)
  assert.doesNotMatch(src, /capacitor|navigator\.|@clarity-js\/mobile\/(browser|capacitor)/i)        // the screen knows no platform
  for (const label of ['Share the list', "'Remove ' + item.name", 'Add an item', 'Your list', 'Where you start']) assert.ok(src.includes(label), label)
})
