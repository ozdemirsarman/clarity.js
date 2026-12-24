// The offline worker of @clarity-js/mobile's example (packages/clarity-mobile/example/offline/): the page's side
// (task.js) and the worker's own code (worker.js, run here in a context of its own over the real sum.wasm and
// model.bin). What a phone adds, the first opening after an install with no network, was measured on an emulator
// (docs in the package's README); what is held here is the order of things and what is said when one goes wrong.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { createTask } from '../../packages/clarity-mobile/example/offline/task.js'

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../packages/clarity-mobile/example/offline')
const SUM = fs.readFileSync(path.join(DIR, 'model.bin')).reduce((n, b) => (n + b) >>> 0, 0)

/** A Worker as a page has one, running worker.js; `files` answers its fetch (a name → bytes, null: 404, 'offline': it throws). */
function workers(files = {}, { slow = 0 } = {}) {
  const made = []
  const make = () => {
    const page = { onmessage: null, onerror: null, terminated: false, posted: [], terminate() { this.terminated = true } }
    const say = (data) => setTimeout(() => { if (!page.terminated) page.onmessage?.({ data: structuredClone(data) }) }, 0)
    const inside = { performance, URL, WebAssembly, Uint8Array, Promise, Math, Error, String, postMessage: say, location: { href: 'https://localhost/offline/worker.js' },
      fetch: async (url) => {
        const name = String(url).split('/').pop(); page.posted.push('fetch ' + name)
        if (slow) await new Promise((r) => setTimeout(r, slow))
        const f = name in files ? files[name] : fs.readFileSync(path.join(DIR, name))
        if (f === 'offline') throw new TypeError('Failed to fetch')
        return { ok: f !== null, status: f === null ? 404 : 200, arrayBuffer: async () => { const b = Buffer.from(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) } }
      } }
    inside.self = inside
    vm.runInNewContext(fs.readFileSync(path.join(DIR, 'worker.js'), 'utf8'), inside)
    page.postMessage = (data) => { page.posted.push(data.start ? 'start' : 'work'); setTimeout(() => { if (!page.terminated) inside.onmessage({ data }) }, 0) }
    made.push(page)
    return page
  }
  return Object.assign(make, { made })
}

test('the first piece of work starts the worker, reads its files, compiles and answers; the next one starts nothing', async () => {
  const w = workers(), task = createTask({ worker: w })
  const first = await task.run(1)
  assert.deepEqual([first.ok, first.value, first.attempt], [true, SUM + 1, 1])
  for (const t of ['start', 'read', 'compile', 'work', 'readAt', 'compileAt']) assert.equal(typeof first.times[t], 'number', t)
  const second = await task.run(2)
  assert.deepEqual([second.value, second.attempt, w.made.length], [SUM + 2, 1, 1])
  assert.deepEqual(w.made[0].posted, ['start', 'fetch sum.wasm', 'fetch model.bin', 'work', 'work'])
})

test('two pieces of work asked for at once: one worker, one start, each its own answer', async () => {
  const w = workers({}, { slow: 5 }), task = createTask({ worker: w })
  const both = await Promise.all([task.run(3), task.run(4)])
  assert.deepEqual(both.map((r) => r.value), [SUM + 3, SUM + 4])
  assert.equal(w.made.length, 1)
  assert.equal(w.made[0].posted.filter((p) => p === 'start').length, 1)
})

test('started while the person is still choosing: the work finds it ready', async () => {
  const w = workers(), task = createTask({ worker: w })
  assert.equal((await task.ready()).ok, true)
  assert.equal((await task.run(1)).value, SUM + 1)
  assert.equal(w.made.length, 1)
})

for (const [what, file, detail] of [['a file that is not in the package', { 'model.bin': null }, 'model.bin could not be read (404)'],
  ['no answer at all', { 'sum.wasm': 'offline' }, 'sum.wasm could not be read'],
  ['the shell\'s index.html in a file\'s place', { 'model.bin': '<!doctype html><title>x</title>' }, 'model.bin is not the file it should be']]) {
  test(`${what}: said by name and by phase, and the next piece of work starts anew`, async () => {
    const files = { ...file }, w = workers(files), task = createTask({ worker: w })
    const r = await task.run(1)
    assert.deepEqual([r.ok, r.code, r.phase, r.detail, r.attempt], [false, 'failed', 'read', detail, 1])
    assert.equal(w.made[0].terminated, true)
    for (const k of Object.keys(files)) delete files[k]
    const again = await task.run(1)
    assert.deepEqual([again.ok, again.attempt, w.made.length], [true, 2, 2])       // a second start says it is the second
  })
}

test('too slow a start is a timeout of the start, not of the work; the limits are two', async () => {
  const w = workers({}, { slow: 60 })
  const r = await createTask({ worker: w, startMs: 15 }).run(1)
  assert.deepEqual([r.ok, r.code, r.phase], [false, 'timeout', 'read'])
  assert.equal(w.made[0].terminated, true)
  const ok = await createTask({ worker: workers({}, { slow: 60 }), workMs: 15 }).run(1)      // a slow start does not eat the work's time
  assert.equal(ok.ok, true)
})

test('given up during the start: answered at once, and the start is not lost to the next one', async () => {
  const w = workers({}, { slow: 30 }), task = createTask({ worker: w }), c = new AbortController()
  const asked = task.run(1, { signal: c.signal })
  setTimeout(() => c.abort(), 5)
  const r = await asked
  assert.deepEqual([r.ok, r.code], [false, 'cancelled'])
  assert.equal((await task.run(2)).value, SUM + 2)
  assert.equal(w.made.length, 1)
  const before = new AbortController(); before.abort()
  assert.equal((await task.run(3, { signal: before.signal })).code, 'cancelled')
})

test('a script that does not load, a worker that cannot be made: failures of the start; nothing hangs', async () => {
  const dead = () => { const p = { postMessage() {}, terminate() {} }; setTimeout(() => p.onerror?.({}), 0); return p }
  const r = await createTask({ worker: dead }).run(1)
  assert.deepEqual([r.code, r.phase, r.detail], ['failed', 'start', "the worker's script did not load"])
  assert.equal((await createTask({ worker: () => { throw new Error('blocked') } }).run(1)).code, 'failed')
})

test('what comes back says how long, never what: no input, no answer, no device in the times', async () => {
  const r = await createTask({ worker: workers() }).run(987654321)
  assert.deepEqual(Object.keys(r.times).sort(), ['compile', 'compileAt', 'read', 'readAt', 'start', 'work'])
  assert.doesNotMatch(JSON.stringify(r.times), /987654321/)
  for (const f of ['task.js', 'worker.js']) assert.doesNotMatch(fs.readFileSync(path.join(DIR, f), 'utf8'), /console\.|navigator|userAgent/)
})
