// The phone pilot: components compiled as they are for a browser, run against the native document
// (packages/clarity-native), with no browser and no DOM library in the process. What reaches the
// host is a list of operations; what the host reports (a tap, a text typed) comes back as events.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createNativeDocument, installNativeGlobals } from '../../packages/clarity-native/document.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const { compile } = await import(pathToFileURL(path.join(ROOT, 'src/index.js')).href)   // the compiler needs no document
const batches = []
const doc = createNativeDocument({ send: (ops) => batches.push(ops) })
installNativeGlobals(doc)
const runtimeUrl = pathToFileURL(path.join(ROOT, 'src/runtime.js')).href
const R = await import(runtimeUrl)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-native-'))
let n = 0
async function app(source) {
  const { code } = compile(source, { filename: `N${n}.clarity`, runtimePath: runtimeUrl })
  const file = path.join(tmp, `n${n++}.mjs`)
  fs.writeFileSync(file, code)
  const mod = await import(pathToFileURL(file).href)
  const root = doc.createElement('div')
  doc.body.appendChild(root)
  const unmount = R.mount(mod.default, root)
  await settle()
  return { root, unmount }
}
const settle = () => new Promise((r) => setTimeout(r, 0))

/** The host's view of the tree, rebuilt from the operations alone: what a phone would show. */
function host() {
  const nodes = new Map([[0, { kind: '#document', children: [] }]])
  const apply = (o) => {
    const [k, id] = o
    if (k === 'c') nodes.set(id, { kind: o[2], children: [], attrs: {}, style: {}, text: '', props: {}, listens: new Set() })
    else if (k === 't') nodes.get(id).text = o[2]
    else if (k === 'a') { if (o[3] === null) delete nodes.get(id).attrs[o[2]]; else nodes.get(id).attrs[o[2]] = o[3] }
    else if (k === 's') { if (o[3] === null) delete nodes.get(id).style[o[2]]; else nodes.get(id).style[o[2]] = o[3] }
    else if (k === 'p') nodes.get(id).props[o[2]] = o[3]
    else if (k === 'l') o[3] ? nodes.get(id).listens.add(o[2]) : nodes.get(id).listens.delete(o[2])
    else if (k === 'i') {
      const p = nodes.get(id), child = o[2], before = o[3]
      for (const x of nodes.values()) { const j = x.children.indexOf(child); if (j >= 0) x.children.splice(j, 1) }
      const at = before ? p.children.indexOf(before) : -1
      if (at >= 0) p.children.splice(at, 0, child); else p.children.push(child)
    } else if (k === 'r') { const p = nodes.get(id); const j = p.children.indexOf(o[2]); if (j >= 0) p.children.splice(j, 1) }
  }
  for (const b of batches) for (const o of b) apply(o)
  const textOf = (id) => { const x = nodes.get(id); return x.kind === '#text' ? x.text : x.kind === '#comment' ? '' : x.children.map(textOf).join('') }
  const findAll = (pred, id = 0, out = []) => { const x = nodes.get(id); if (pred(x, id)) out.push(id); for (const c of x.children) findAll(pred, c, out); return out }
  return { nodes, textOf, findAll }
}

test('a counter: made, drawn and tapped through operations alone', async () => {
  const { root } = await app(`component Counter() { state count = 0
    render { <div class="card"><span id="v">{ count }</span><button on:click={ count++ }>+</button></div> } }`)
  let h = host()
  const [button] = h.findAll((x) => x.kind === 'button')
  assert.ok(button, 'the host was told to make a button')
  assert.ok(h.nodes.get(button).listens.has('click'), 'and that its taps are wanted')
  const [span] = h.findAll((x) => x.attrs?.id === 'v')
  assert.equal(h.textOf(span), '0')
  assert.equal(h.nodes.get(h.findAll((x) => x.kind === 'div' && x.attrs?.class === 'card')[0]).children.length, 2)

  doc.dispatch(button, 'click')          // the phone reports a tap
  doc.dispatch(button, 'click')
  await settle()
  h = host()
  assert.equal(h.textOf(span), '2', 'the host was told the new text')
  assert.equal(root.textContent, '2+')
})

test('a list with a field: text typed on the phone comes back, rows are added and removed', async () => {
  const before = batches.flat().length
  await app(`component Todo() {
    state items = [{ id: 1, text: "bread" }]
    state draft = ""
    state next = 2
    render {
      <section>
        <input id="draft" bind:value={ draft } placeholder="What to buy" />
        <button id="add" on:click={ items = [...items, { id: next, text: draft }], next = next + 1, draft = "" }>Add</button>
        <ul><list items={ items } key="id"><li on:click={ items = items.filter(x => x.id !== item.id) }>{ item.text }</li></list></ul>
        <when test={ items.length === 0 }><p id="empty">Nothing to buy</p></when>
      </section>
    } }`)
  let h = host()
  const [field] = h.findAll((x) => x.attrs?.id === 'draft')
  const [add] = h.findAll((x) => x.attrs?.id === 'add')
  assert.equal(h.nodes.get(field).attrs.placeholder, 'What to buy')
  assert.ok(h.nodes.get(field).listens.has('input'))
  const lis = () => host().findAll((x) => x.kind === 'li')
  assert.deepEqual(lis().map((id) => host().textOf(id)), ['bread'])

  doc.dispatch(field, 'input', { value: 'milk' })   // typed on the phone
  await settle()
  doc.dispatch(add, 'click')
  await settle()
  h = host()
  assert.deepEqual(lis().map((id) => h.textOf(id)), ['bread', 'milk'])
  assert.equal(h.nodes.get(field).props.value, '', 'the app cleared the field, and the host was told')

  for (const id of lis()) doc.dispatch(id, 'click')
  await settle()
  h = host()
  assert.equal(lis().length, 0)
  assert.equal(h.textOf(h.findAll((x) => x.attrs?.id === 'empty')[0]), 'Nothing to buy', 'a <when> branch appears when its test turns true')
  assert.ok(batches.flat().length > before)
})

test('every operation names a node the host was told to make, and nothing asks for HTML', () => {
  const made = new Set([0])
  for (const o of batches.flat()) {
    if (o[0] === 'c') { made.add(o[1]); continue }
    assert.ok(made.has(o[1]), `operation ${JSON.stringify(o)} names a node never made`)
    if (o[0] === 'i' || o[0] === 'r') assert.ok(made.has(o[2]))
  }
  assert.throws(() => { doc.createElement('div').innerHTML = '<b>x</b>' }, /no HTML on a phone/)
})
