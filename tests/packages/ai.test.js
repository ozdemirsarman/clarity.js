import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { ClarityAI, withAI, getAIAuditLog, clearAIAuditLog, attachSignedAudit, buildChain, verifyChain, appendEntry, setHasher, canonical, sha256, hmacSha256 } from '@clarity-js/ai'
import { verifyChain as serverVerify } from '@clarity-js/ai/verify'
import { _aiAuditRecord } from '@ozsarman/clarityjs/runtime'
import { installDOM, compileAndLoad, settle } from './dom.mjs'

test('ClarityAI reads the runtime audit log, forwards events, groups a batch, and stops after destroy', () => {
  clearAIAuditLog()
  _aiAuditRecord({ type: 'read', component: 'Test', field: 'z' })
  const ai = new ClarityAI()
  for (const m of ['discover', 'query', 'find', 'batch', 'onAction', 'getLog', 'clearLog', 'stream', 'connect', 'destroy']) assert.equal(typeof ai[m], 'function', m)
  assert.ok(ai.getLog().length >= 1)
  const events = []
  const unsub = ai.onAction((e) => events.push(e))
  _aiAuditRecord({ type: 'act', component: 'Shop', action: 'buy' })
  assert.equal(events.length, 1)
  unsub()
  _aiAuditRecord({ type: 'act', component: 'Shop', action: 'refund' })
  assert.equal(events.length, 1)
  const batches = []
  ai.onAction((e) => { if (e.type === 'batch') batches.push(e) })
  ai.batch(() => { _aiAuditRecord({ type: 'read', component: 'X', field: 'a' }); _aiAuditRecord({ type: 'act', component: 'X', action: 'doIt' }) })
  assert.equal(batches.length, 1)
  assert.equal(batches[0].children.length, 2)
  ai.destroy()
  const after = []
  ai.onAction((e) => after.push(e))
  _aiAuditRecord({ type: 'read', component: 'Ghost', field: 'x' })
  assert.equal(after.length, 0)
  assert.equal(withAI(() => 'done'), 'done')
})

test('ClarityAI.stream() bridges the audit feed', () => {
  clearAIAuditLog()
  const ai = new ClarityAI()
  const got = []
  const h = ai.stream((e) => got.push(e))
  _aiAuditRecord({ type: 'read', component: 'Q', field: 'q' })
  assert.equal(got.length, 1)
  h.close(); ai.destroy()
})

test('sha256 and hmacSha256 match node:crypto, on edge lengths and Unicode', () => {
  const inputs = ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'a'.repeat(1000), 'Çağrı ışık 🌙 ü', crypto.randomBytes(777).toString('base64')]
  for (const s of inputs) {
    assert.equal(sha256(s), crypto.createHash('sha256').update(s, 'utf8').digest('hex'), `sha256 of ${s.length} chars`)
    for (const key of ['k', 'x'.repeat(64), 'y'.repeat(100)]) assert.equal(hmacSha256(key, s), crypto.createHmac('sha256', key).update(s, 'utf8').digest('hex'))
  }
  const bytes = crypto.randomBytes(300)
  assert.equal(sha256(new Uint8Array(bytes)), crypto.createHash('sha256').update(bytes).digest('hex'))
})

test('the chain catches an edited value, a deleted entry, a reordering and an entry added at the end', () => {
  const entries = [
    { type: 'read', component: 'Cart', field: 'items', value: [{ sku: 1 }], timestamp: 1 },
    { type: 'act', component: 'Cart', action: 'addItem', args: ['tea', 2], timestamp: 2 },
    { type: 'forbidden_write', component: 'Cart', field: 'total', timestamp: 3 },
    { type: 'act', component: 'Cart', action: 'clearCart', args: [], timestamp: 4 },
  ]
  const chain = buildChain(entries)
  assert.equal(verifyChain(chain).ok, true)
  assert.match(chain[0].h, /^[0-9a-f]{64}$/)
  const edited = structuredClone(chain); edited[1].args[1] = 200
  assert.deepEqual(verifyChain(edited), { ok: false, brokenAt: 1, length: 4 }, 'arguments are hashed too')
  const hidden = chain.filter((e) => e.type !== 'forbidden_write')
  assert.equal(verifyChain(hidden).brokenAt, 2, 'removing the forbidden attempt breaks the chain')
  const swapped = [chain[0], chain[2], chain[1], chain[3]]
  assert.equal(verifyChain(swapped).ok, false)
  const exported = { version: 'clarity-audit/1', algorithm: 'SHA-256', head: chain[3].h, entries: chain.slice(0, 3) }
  assert.equal(verifyChain(exported).ok, false, 'a cut-off tail is caught by the head')
  assert.equal(canonical({ b: 1, a: [undefined, NaN, 'x'], h: 'no', prevH: 'no' }), '{"a":[null,null,"x"],"b":1}')
})

test('with a key, the chain cannot be rebuilt without it', () => {
  const entries = [{ type: 'act', component: 'Bank', action: 'transfer', args: [10] }, { type: 'read', component: 'Bank', field: 'balance' }]
  const signed = buildChain(entries, { key: 'server-secret' })
  assert.equal(verifyChain(signed, { key: 'server-secret' }).ok, true)
  assert.equal(verifyChain(signed).ok, false, 'not a plain SHA-256 chain')
  assert.equal(verifyChain(signed, { key: 'guess' }).ok, false)
  const forged = buildChain([{ ...entries[0], args: [10000] }, entries[1]])
  assert.equal(verifyChain(forged, { key: 'server-secret' }).ok, false, 'rebuilding with SHA-256 does not pass')
  setHasher((prev, e) => 'custom:' + prev.length + ':' + e.type)
  try { assert.equal(verifyChain(appendEntry([], { type: 'x' })).ok, true) } finally { setHasher(null) }
})

test('a real component: an agent acts through the contract, a forbidden write is refused, and the signed audit holds', async () => {
  installDOM()
  const mod = await compileAndLoad(`component Till() {
  state items = []
  state total = 0
  ai:readable = [items]
  ai:forbidden = [total]
  ai:actionable = [addItem, cheat]
  action addItem(name) { items.set([...items, name]) }
  action ring(price) { total.set(total + price) }
  action cheat() { total.set(0) }
  render { <div class="till"><span>{ items.length }</span><b>{ total }</b><button on:click={ ring(3) }>Ring</button></div> }
}`)
  const { mount } = await import('@ozsarman/clarityjs')
  const host = document.createElement('div')
  document.body.append(host)
  mount(mod.Till ?? mod.default, host)
  await settle()
  clearAIAuditLog()
  const audit = attachSignedAudit({ key: 'k1' })
  const ai = new ClarityAI()
  const till = ai.find('Till')
  assert.ok(till, 'discovered')
  assert.equal(till.forbidden.includes('total'), true)
  till.act('addItem', 'tea')
  await settle()
  assert.deepEqual(till.snapshot().items, ['tea'])
  assert.equal(host.querySelector('span').textContent, '1')
  host.querySelector('button').click()
  await settle()
  assert.equal(host.querySelector('b').textContent, '3', 'the app itself may change total')
  assert.throws(() => till.act('cheat'), /forbidden/i, 'an agent action that writes a forbidden field is refused')
  assert.equal(host.querySelector('b').textContent, '3')
  assert.throws(() => till.act('deleteEverything'), /Unknown action 'deleteEverything'/)
  const types = audit.get().map((e) => e.type)
  assert.ok(types.includes('act') && types.some((t) => t.startsWith('forbidden')) && types.includes('unknown_action'), types.join(','))
  assert.deepEqual(audit.verify().ok, true)
  const sent = JSON.parse(JSON.stringify(audit.export()))
  assert.equal(serverVerify(sent, { key: 'k1' }).ok, true, 'the server verifies what the page sent')
  sent.entries = sent.entries.filter((e) => !e.type.startsWith('forbidden'))
  assert.equal(serverVerify(sent, { key: 'k1' }).ok, false)
  audit.stop()
  ai.destroy()
  assert.equal(getAIAuditLog().length > 0, true)
})

test('clarity-ai verify checks an exported chain and says where it breaks', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-ai-'))
  const chain = buildChain([{ type: 'act', component: 'A', action: 'go' }, { type: 'read', component: 'A', field: 'x' }], { key: 'secret' })
  const file = path.join(dir, 'audit.json')
  fs.writeFileSync(file, JSON.stringify({ version: 'clarity-audit/1', algorithm: 'HMAC-SHA256', head: chain[1].h, entries: chain }))
  const cli = path.resolve('packages/clarity-ai/cli.js')
  const run = (args, env = {}) => { try { return { code: 0, out: execFileSync(process.execPath, ['--import', pathToFileURL(path.resolve('tests/packages/register.mjs')).href, cli, ...args], { encoding: 'utf8', env: { ...process.env, ...env } }) } } catch (e) { return { code: e.status, out: e.stdout + e.stderr } } }
  assert.match(run(['verify', file, '--key-env', 'AUDIT_KEY'], { AUDIT_KEY: 'secret' }).out, /✓ 2 entries, unbroken \(HMAC-SHA256\)/)
  const noKey = run(['verify', file])
  assert.equal(noKey.code, 1)
  assert.match(noKey.out, /pass --key-env/)
  const bad = JSON.parse(fs.readFileSync(file, 'utf8')); bad.entries[0].action = 'stop'
  fs.writeFileSync(file, JSON.stringify(bad))
  const broken = run(['verify', file, '--key-env', 'AUDIT_KEY'], { AUDIT_KEY: 'secret' })
  assert.equal(broken.code, 1)
  assert.match(broken.out, /broken at entry 0 of 2: act A stop/)
  fs.rmSync(dir, { recursive: true })
})
