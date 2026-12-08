// @clarity-js/native — the document a phone app's components run against (pilot, not published).
//
// Clarity's compiled components and its runtime use a small part of the DOM: they make elements,
// texts and comments, put them in and take them out, set attributes, classes and styles, and listen
// for events. This file is that part, and nothing behind it draws: every change becomes an operation
// a native host applies to its own views (UIKit, Android Views). The components are not compiled
// again for the phone; the same module runs in a browser and in the app.
//
//   const doc = createNativeDocument({ send: (ops) => host.apply(ops) })
//   installNativeGlobals(doc)            // document, Node, Element, Event … for the runtime
//   mount(App, doc.body)
//   …the host calls doc.dispatch(id, 'click') when a view is tapped
//
// Operations (arrays, sent in batches after each turn of the event loop):
//   ['c', id, kind]              made a node: a tag name, '#text' or '#comment' (a comment is a place, never drawn)
//   ['t', id, text]              a text's content
//   ['a', id, name, value|null]  an attribute (class included)
//   ['s', id, prop, value|null]  one inline style property
//   ['p', id, name, value]       a property the user can change: value, checked
//   ['i', parent, id, before|0]  put in (before a sibling, or last)
//   ['r', parent, id]            taken out
//   ['l', id, type, 1|0]         the host should (1) or need not (0) report this event for the node
//   ['f', id]                    focus
//   ['x', id]                    no longer used anywhere: the host may free it

const ELEMENT = 1, TEXT = 3, COMMENT = 8, DOCUMENT = 9, FRAGMENT = 11

export function createNativeDocument({ send = null } = {}) {
  let doc = null
  let nextId = 1
  let queue = []
  let scheduled = false
  const byId = new Map()

  function op(...o) {
    queue.push(o)
    if (send && !scheduled) { scheduled = true; queueMicrotask(flush) }
  }
  function flush() {
    scheduled = false
    const out = queue
    queue = []
    if (send && out.length) send(out)
    return out
  }

  class NNode {
    constructor(type, kind) {
      this.nodeType = type
      this.parentNode = null
      this.childNodes = []
      this.ownerDocument = doc
      this._kind = kind
      if (type !== FRAGMENT && type !== DOCUMENT) {
        this._id = nextId++
        byId.set(this._id, this)
        op('c', this._id, kind)
      } else this._id = 0
    }
    get firstChild() { return this.childNodes[0] ?? null }
    get lastChild() { return this.childNodes[this.childNodes.length - 1] ?? null }
    get nextSibling() { const p = this.parentNode; if (!p) return null; return p.childNodes[p.childNodes.indexOf(this) + 1] ?? null }
    get previousSibling() { const p = this.parentNode; if (!p) return null; return p.childNodes[p.childNodes.indexOf(this) - 1] ?? null }
    get parentElement() { return this.parentNode && this.parentNode.nodeType === ELEMENT ? this.parentNode : null }
    get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === doc }
    get nodeName() { return this._kind.toUpperCase() }
    hasChildNodes() { return this.childNodes.length > 0 }
    contains(other) { for (let n = other; n; n = n.parentNode) if (n === this) return true; return false }

    insertBefore(child, ref) {
      if (ref && ref.parentNode !== this) throw new Error('insertBefore: the reference is not a child of this node')
      if (child.nodeType === FRAGMENT) {
        for (const c of [...child.childNodes]) this.insertBefore(c, ref)
        return child
      }
      if (child.contains(this)) throw new Error('insertBefore: a node cannot be put inside itself')
      if (child.parentNode) child.parentNode.removeChild(child)
      const i = ref ? this.childNodes.indexOf(ref) : this.childNodes.length
      this.childNodes.splice(i, 0, child)
      child.parentNode = this
      if (this._id || this === doc) op('i', this._id, child._id, ref ? ref._id : 0)
      return child
    }
    appendChild(child) { return this.insertBefore(child, null) }
    removeChild(child) {
      const i = this.childNodes.indexOf(child)
      if (i < 0) throw new Error('removeChild: not a child of this node')
      this.childNodes.splice(i, 1)
      child.parentNode = null
      if (this._id || this === doc) op('r', this._id, child._id)
      return child
    }
    replaceChild(next, old) { this.insertBefore(next, old); return this.removeChild(old) }
    remove() { if (this.parentNode) this.parentNode.removeChild(this) }
    replaceWith(...nodes) { const p = this.parentNode; if (!p) return; for (const n of nodes) p.insertBefore(typeof n === 'string' ? doc.createTextNode(n) : n, this); this.remove() }
    append(...nodes) { for (const n of nodes) this.appendChild(typeof n === 'string' ? doc.createTextNode(n) : n) }
    get textContent() {
      if (this.nodeType === TEXT || this.nodeType === COMMENT) return this._data
      return this.childNodes.filter((c) => c.nodeType !== COMMENT).map((c) => c.textContent).join('')
    }
    set textContent(v) {
      if (this.nodeType === TEXT || this.nodeType === COMMENT) { this.data = v; return }
      for (const c of [...this.childNodes]) this.removeChild(c)
      if (v !== '' && v != null) this.appendChild(doc.createTextNode(String(v)))
    }
    // events: DOM order — the target, then up through its parents
    addEventListener(type, fn, opts) {
      if (typeof fn !== 'function' && !(fn && typeof fn.handleEvent === 'function')) return
      this._listeners ??= new Map()
      const list = this._listeners.get(type) ?? []
      if (list.some((l) => l.fn === fn)) return
      list.push({ fn, once: !!(opts && typeof opts === 'object' && opts.once) })
      this._listeners.set(type, list)
      if (list.length === 1 && this._id) op('l', this._id, type, 1)
    }
    removeEventListener(type, fn) {
      const list = this._listeners?.get(type)
      if (!list) return
      const i = list.findIndex((l) => l.fn === fn)
      if (i >= 0) list.splice(i, 1)
      if (!list.length && this._id) op('l', this._id, type, 0)
    }
    dispatchEvent(event) {
      event.target ??= this
      const path = []
      for (let n = this; n; n = n.parentNode) path.push(n)
      for (const n of path) {
        if (event._stopped) break
        if (n !== this && event.bubbles === false) break
        const list = n._listeners?.get(event.type)
        if (!list) continue
        event.currentTarget = n
        for (const l of [...list]) {
          if (l.once) n.removeEventListener(event.type, l.fn)
          typeof l.fn === 'function' ? l.fn.call(n, event) : l.fn.handleEvent(event)
          if (event._stoppedNow) break
        }
      }
      return !event.defaultPrevented
    }
  }

  class NText extends NNode {
    constructor(data, type = TEXT) {
      super(type, type === TEXT ? '#text' : '#comment')
      this._data = String(data)
      if (type === TEXT) op('t', this._id, this._data)
    }
    get data() { return this._data }
    set data(v) { this._data = String(v); if (this.nodeType === TEXT) op('t', this._id, this._data) }
    get nodeValue() { return this._data }
    set nodeValue(v) { this.data = v }
    get length() { return this._data.length }
  }

  const toCss = (k) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())
  function styleOf(el) {
    const values = new Map()
    const set = (k, v) => {
      const name = k.startsWith('--') ? k : toCss(k)
      const val = v === null || v === undefined || v === '' ? null : String(v)
      if (val === null) values.delete(name); else values.set(name, val)
      op('s', el._id, name, val)
    }
    const api = {
      setProperty: (k, v) => set(k, v),
      removeProperty: (k) => { const old = values.get(k) ?? ''; set(k, null); return old },
      getPropertyValue: (k) => values.get(k) ?? '',
      get cssText() { return [...values].map(([k, v]) => `${k}: ${v}`).join('; ') },
      set cssText(text) { for (const k of [...values.keys()]) set(k, null); for (const part of String(text).split(';')) { const c = part.indexOf(':'); if (c > 0) set(part.slice(0, c).trim(), part.slice(c + 1).trim()) } },
      get length() { return values.size },
    }
    return new Proxy(api, {
      get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? values.get(toCss(k)) ?? '' : undefined),
      set: (t, k, v) => { if (k === 'cssText') t.cssText = v; else set(String(k), v); return true },
    })
  }

  class NElement extends NNode {
    constructor(tag) {
      super(ELEMENT, tag.toLowerCase())
      this.tagName = tag.toUpperCase()
      this.localName = tag.toLowerCase()
      this._attrs = new Map()
      this.style = styleOf(this)
      this._value = ''
      this._checked = false
    }
    get id() { return this._attrs.get('id') ?? '' }
    set id(v) { this.setAttribute('id', v) }
    get className() { return this._attrs.get('class') ?? '' }
    set className(v) { this.setAttribute('class', v) }
    get classList() {
      const el = this
      const list = () => el.className.split(/\s+/).filter(Boolean)
      const cl = {
        contains: (c) => list().includes(c),
        add: (...cs) => el.setAttribute('class', [...new Set([...list(), ...cs])].join(' ')),
        remove: (...cs) => el.setAttribute('class', list().filter((x) => !cs.includes(x)).join(' ')),
        toggle: (c, force) => { const has = list().includes(c); const want = force ?? !has; if (want !== has) (want ? cl.add(c) : cl.remove(c)); return want },
        get length() { return list().length },
        [Symbol.iterator]: () => list()[Symbol.iterator](),
      }
      return cl
    }
    setAttribute(k, v) {
      const name = String(k).toLowerCase()
      const val = String(v)
      if (name === 'style') { this.style.cssText = val; return }
      this._attrs.set(name, val)
      if (name === 'value') this._value = val
      op('a', this._id, name, val)
    }
    getAttribute(k) { const v = this._attrs.get(String(k).toLowerCase()); return v === undefined ? (k === 'style' ? this.style.cssText || null : null) : v }
    hasAttribute(k) { return this._attrs.has(String(k).toLowerCase()) }
    removeAttribute(k) { const name = String(k).toLowerCase(); if (this._attrs.delete(name)) op('a', this._id, name, null) }
    get attributes() { return [...this._attrs].map(([name, value]) => ({ name, value })) }
    get dataset() {
      return new Proxy({}, {
        get: (_, k) => this.getAttribute('data-' + toCss(String(k))) ?? undefined,
        set: (_, k, v) => { this.setAttribute('data-' + toCss(String(k)), v); return true },
      })
    }
    // what the user changes on the phone, and the app sets back
    get value() { return this._value }
    set value(v) { this._value = String(v ?? ''); op('p', this._id, 'value', this._value) }
    get checked() { return this._checked }
    set checked(v) { this._checked = !!v; op('p', this._id, 'checked', this._checked) }
    get children() { return this.childNodes.filter((c) => c.nodeType === ELEMENT) }
    focus() { doc.activeElement = this; op('f', this._id) }
    blur() { if (doc.activeElement === this) doc.activeElement = doc.body }
    get innerHTML() { return '' }
    set innerHTML(v) { if (v === '' || v == null) this.textContent = ''; else throw new Error('innerHTML is not available in a native app: there is no HTML on a phone') }
    matches(sel) { return matches(this, sel) }
    closest(sel) { for (let n = this; n && n.nodeType === ELEMENT; n = n.parentNode) if (matches(n, sel)) return n; return null }
    querySelector(sel) { return find(this, sel, true)[0] ?? null }
    querySelectorAll(sel) { return find(this, sel, false) }
    getBoundingClientRect() { const b = doc.boxes.get(this._id) ?? { x: 0, y: 0, width: 0, height: 0 }; return { ...b, left: b.x, top: b.y, right: b.x + b.width, bottom: b.y + b.height } }
  }

  /** Simple selectors only — tag, #id, .class, [attr], [attr=value], and lists of them separated by commas. */
  function matches(el, sel) {
    return String(sel).split(',').some((one) => {
      const s = one.trim()
      if (s === '*') return true
      const re = /([a-z][\w-]*)|#([\w-]+)|\.([\w-]+)|\[([\w:-]+)(?:=["']?([^\]"']*)["']?)?\]/gi
      let m, used = 0
      while ((m = re.exec(s))) {
        used += m[0].length
        if (m[1] && el.localName !== m[1].toLowerCase()) return false
        if (m[2] && el.id !== m[2]) return false
        if (m[3] && !el.className.split(/\s+/).includes(m[3])) return false
        if (m[4] && (!el.hasAttribute(m[4]) || (m[5] !== undefined && el.getAttribute(m[4]) !== m[5]))) return false
      }
      if (used !== s.length) throw new Error(`the native document takes simple selectors only: "${s}"`)
      return used > 0
    })
  }
  function find(root, sel, first) {
    const out = []
    const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType === ELEMENT) { if (matches(c, sel)) { out.push(c); if (first) return true } if (walk(c)) return true } } return false }
    walk(root)
    return out
  }

  class NFragment extends NNode { constructor() { super(FRAGMENT, '#fragment') } }

  class NDocument extends NNode {
    constructor() { super(DOCUMENT, '#document') }
  }

  doc = new NDocument()
  doc.boxes = new Map()
  doc.createElement = (tag) => new NElement(String(tag))
  doc.createElementNS = (_ns, tag) => new NElement(String(tag))
  doc.createTextNode = (t) => new NText(t, TEXT)
  doc.createComment = (t) => new NText(t, COMMENT)
  doc.createDocumentFragment = () => new NFragment()
  doc.documentElement = doc.createElement('html')
  doc.appendChild(doc.documentElement)
  doc.head = doc.createElement('head')
  doc.body = doc.createElement('body')
  doc.documentElement.appendChild(doc.head)
  doc.documentElement.appendChild(doc.body)
  doc.activeElement = doc.body
  doc.adoptedStyleSheets = []
  doc.getElementById = (id) => find(doc, `#${id}`, true)[0] ?? null
  doc.querySelector = (sel) => find(doc, sel, true)[0] ?? null
  doc.querySelectorAll = (sel) => find(doc, sel, false)
  doc.addEventListener = NNode.prototype.addEventListener
  doc.flush = flush
  doc.node = (id) => byId.get(id) ?? null
  /**
   * What the host reports: a tap, a change of text, a toggle. For `input` and `change` give the new
   * value or checked state in `detail`; it is set on the node before the app hears the event.
   */
  doc.dispatch = (id, type, detail = {}) => {
    const n = byId.get(id)
    if (!n) return false
    if ('value' in detail) n._value = String(detail.value)
    if ('checked' in detail) n._checked = !!detail.checked
    const ev = new NEvent(type, { bubbles: detail.bubbles ?? true, cancelable: true })
    Object.assign(ev, detail)
    return n.dispatchEvent(ev)
  }
  doc.classes = { Node: NNode, Element: NElement, HTMLElement: NElement, Text: NText, Comment: NText, DocumentFragment: NFragment, Document: NDocument, Event: NEvent }
  return doc
}

export class NEvent {
  constructor(type, { bubbles = false, cancelable = false } = {}) {
    this.type = type
    this.bubbles = bubbles
    this.cancelable = cancelable
    this.defaultPrevented = false
    this.target = null
    this.currentTarget = null
    this.timeStamp = Date.now()
  }
  preventDefault() { if (this.cancelable) this.defaultPrevented = true }
  stopPropagation() { this._stopped = true }
  stopImmediatePropagation() { this._stopped = true; this._stoppedNow = true }
}

/** Put the document and its classes where the runtime looks for them (a JS engine on a phone has none of its own). */
export function installNativeGlobals(doc, g = globalThis) {
  g.document = doc
  for (const [k, v] of Object.entries(doc.classes)) g[k] = v
  g.MouseEvent = g.KeyboardEvent = g.InputEvent = g.CustomEvent = NEvent
  g.window ??= g
  // a phone app has no address bar: the router starts at '/' and moves within the app
  g.location ??= { pathname: '/', search: '', hash: '', href: 'app://local/', origin: 'app://local', host: 'local', protocol: 'app:' }
  g.history ??= { state: null, pushState(s, _t, url) { this.state = s; g.location.pathname = String(url ?? '/').split(/[?#]/)[0] }, replaceState(s, _t, url) { this.pushState(s, _t, url) }, back() {}, forward() {} }
  g.addEventListener ??= () => {}
  g.removeEventListener ??= () => {}
  g.requestAnimationFrame ??= (fn) => setTimeout(() => fn(Date.now()), 16)
  g.cancelAnimationFrame ??= (id) => clearTimeout(id)
  return g
}
