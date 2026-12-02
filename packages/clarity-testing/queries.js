// Queries in the manner of Testing Library: find what a person finds — by role and accessible name, by
// label, by text — and fail with a message that shows what was there instead.

const IMPLICIT = {
  a: (el) => (el.hasAttribute('href') ? 'link' : null),
  area: (el) => (el.hasAttribute('href') ? 'link' : null),
  article: () => 'article', aside: () => 'complementary', button: () => 'button', dialog: () => 'dialog',
  details: () => 'group', fieldset: () => 'group', figure: () => 'figure', footer: () => 'contentinfo',
  form: () => 'form', h1: () => 'heading', h2: () => 'heading', h3: () => 'heading', h4: () => 'heading',
  h5: () => 'heading', h6: () => 'heading', header: () => 'banner', hr: () => 'separator', img: (el) => (el.getAttribute('alt') === '' ? 'presentation' : 'img'),
  li: () => 'listitem', main: () => 'main', math: () => 'math', menu: () => 'list', nav: () => 'navigation', ol: () => 'list',
  optgroup: () => 'group', option: () => 'option', output: () => 'status', progress: () => 'progressbar',
  section: (el) => (el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby') ? 'region' : null),
  select: (el) => (el.multiple || Number(el.getAttribute('size')) > 1 ? 'listbox' : 'combobox'),
  summary: () => 'button', table: () => 'table', tbody: () => 'rowgroup', thead: () => 'rowgroup', tfoot: () => 'rowgroup',
  td: () => 'cell', th: (el) => (el.getAttribute('scope') === 'row' ? 'rowheader' : 'columnheader'), tr: () => 'row',
  textarea: () => 'textbox', ul: () => 'list', meter: () => 'meter',
  input: (el) => {
    const type = (el.getAttribute('type') || 'text').toLowerCase()
    if (type === 'checkbox') return 'checkbox'
    if (type === 'radio') return 'radio'
    if (type === 'range') return 'slider'
    if (type === 'number') return 'spinbutton'
    if (type === 'search') return el.hasAttribute('list') ? 'combobox' : 'searchbox'
    if (['button', 'submit', 'reset', 'image'].includes(type)) return 'button'
    if (type === 'hidden') return null
    return el.hasAttribute('list') ? 'combobox' : 'textbox'
  },
}

/** The element's role: its role attribute, or the one its tag implies. */
export function roleOf(el) {
  const explicit = el.getAttribute?.('role')
  if (explicit) return explicit.trim().split(/\s+/)[0]
  const f = IMPLICIT[el.localName]
  return f ? f(el) : null
}

function isHidden(el) {
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    if (n.hidden || n.getAttribute('aria-hidden') === 'true') return true
    const style = n.ownerDocument?.defaultView?.getComputedStyle?.(n)
    if (style && (style.display === 'none' || style.visibility === 'hidden')) return true
  }
  return false
}

function textOf(el) { return (el.textContent ?? '').replace(/\s+/g, ' ').trim() }

/** The accessible name, by the rules that matter in tests: aria-labelledby, aria-label, label, alt, title, text. */
export function nameOf(el) {
  const doc = el.ownerDocument
  const by = el.getAttribute('aria-labelledby')
  if (by) return by.split(/\s+/).map((id) => doc.getElementById(id)).filter(Boolean).map(textOf).join(' ').trim()
  const label = el.getAttribute('aria-label')
  if (label?.trim()) return label.trim()
  if (['input', 'select', 'textarea', 'meter', 'progress', 'output'].includes(el.localName)) {
    const labels = el.labels ? [...el.labels] : (el.id ? [...doc.querySelectorAll(`label[for="${CSS.escape?.(el.id) ?? el.id}"]`)] : [])
    if (!labels.length) { const wrap = el.closest('label'); if (wrap) labels.push(wrap) }
    if (labels.length) return labels.map((l) => textOf(l)).join(' ').trim()
    const type = (el.getAttribute('type') || '').toLowerCase()
    if (['button', 'submit', 'reset'].includes(type)) return el.value || { submit: 'Submit', reset: 'Reset' }[type] || ''
    if (type === 'image') return el.getAttribute('alt') || ''
    return el.getAttribute('title') || el.getAttribute('placeholder') || ''
  }
  if (el.localName === 'img' || el.localName === 'area') return el.getAttribute('alt') || el.getAttribute('title') || ''
  if (el.localName === 'fieldset') { const legend = el.querySelector(':scope > legend'); if (legend) return textOf(legend) }
  if (el.localName === 'table') { const caption = el.querySelector(':scope > caption'); if (caption) return textOf(caption) }
  const role = roleOf(el)
  const fromContent = ['button', 'link', 'heading', 'tab', 'menuitem', 'option', 'cell', 'columnheader', 'rowheader', 'row', 'listitem', 'checkbox', 'radio', 'switch', 'treeitem', 'tooltip']
  if (fromContent.includes(role) || !role) return textOf(el) || el.getAttribute('title') || ''
  return el.getAttribute('title') || ''
}

function matcher(expected, { exact = true, normalize = true } = {}) {
  const norm = (s) => (normalize ? String(s ?? '').replace(/\s+/g, ' ').trim() : String(s ?? ''))
  if (expected instanceof RegExp) return (s) => expected.test(norm(s))
  if (typeof expected === 'function') return (s, el) => expected(norm(s), el)
  const want = norm(expected)
  return exact ? (s) => norm(s) === want : (s) => norm(s).toLowerCase().includes(want.toLowerCase())
}

const all = (root) => [...root.querySelectorAll('*')]

const FINDERS = {
  Role(root, role, { name, hidden = false, level, checked, selected, pressed, expanded, ...rest } = {}) {
    const nameOk = name === undefined ? () => true : matcher(name, rest)
    return all(root).filter((el) => {
      if (roleOf(el) !== role) return false
      if (!hidden && isHidden(el)) return false
      if (level !== undefined && Number(el.getAttribute('aria-level') ?? el.localName.slice(1)) !== level) return false
      if (checked !== undefined && (el.checked ?? el.getAttribute('aria-checked') === 'true') !== checked) return false
      if (selected !== undefined && (el.selected ?? el.getAttribute('aria-selected') === 'true') !== selected) return false
      if (pressed !== undefined && (el.getAttribute('aria-pressed') === 'true') !== pressed) return false
      if (expanded !== undefined && (el.getAttribute('aria-expanded') === 'true') !== expanded) return false
      return nameOk(nameOf(el), el)
    })
  },
  Text(root, text, { selector = '*', ignore = 'script, style', ...rest } = {}) {
    const ok = matcher(text, rest)
    // the elements whose own text (their text nodes) matches — not every ancestor of them
    return all(root).filter((el) => el.matches(selector) && !el.matches(ignore) &&
      ok([...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(''), el))
  },
  LabelText(root, text, opts = {}) {
    const ok = matcher(text, opts)
    const found = new Set()
    for (const label of root.querySelectorAll('label')) {
      if (!ok(textOf(label), label)) continue
      const control = label.control ?? (label.htmlFor ? label.ownerDocument.getElementById(label.htmlFor) : label.querySelector('input, select, textarea, button, meter, output, progress'))
      if (control) found.add(control)
    }
    for (const el of root.querySelectorAll('[aria-label], [aria-labelledby]')) if (ok(nameOf(el), el)) found.add(el)
    return [...found]
  },
  PlaceholderText(root, text, opts) { const ok = matcher(text, opts); return [...root.querySelectorAll('[placeholder]')].filter((el) => ok(el.getAttribute('placeholder'), el)) },
  DisplayValue(root, value, opts) {
    const ok = matcher(value, opts)
    return [...root.querySelectorAll('input, select, textarea')].filter((el) =>
      el.localName === 'select' ? [...el.selectedOptions].some((o) => ok(o.textContent, el)) : ok(el.value, el))
  },
  AltText(root, text, opts) { const ok = matcher(text, opts); return [...root.querySelectorAll('[alt]')].filter((el) => ok(el.getAttribute('alt'), el)) },
  Title(root, text, opts) { const ok = matcher(text, opts); return [...root.querySelectorAll('[title], svg > title')].filter((el) => ok(el.localName === 'title' ? el.textContent : el.getAttribute('title'), el)) },
  TestId(root, id, opts) { const ok = matcher(id, opts); return [...root.querySelectorAll('[data-testid]')].filter((el) => ok(el.getAttribute('data-testid'), el)) },
}

let config = { asyncTimeout: 1000, interval: 20 }
/** configure({ asyncTimeout, interval }) for the findBy* queries and waitFor. */
export function configure(next) { config = { ...config, ...next } }
export function getConfig() { return config }

function describeWhatIsThere(root) {
  const roles = new Map()
  for (const el of all(root)) {
    if (isHidden(el)) continue
    const role = roleOf(el)
    if (!role || ['generic', 'presentation', 'none'].includes(role)) continue
    if (!roles.has(role)) roles.set(role, [])
    roles.get(role).push(nameOf(el))
  }
  if (!roles.size) return '  (nothing with a role)'
  return [...roles].map(([role, names]) => `  ${role}: ${names.slice(0, 6).map((n) => JSON.stringify(n)).join(', ')}${names.length > 6 ? ', …' : ''}`).join('\n')
}

function failure(kind, what, opts, root, many) {
  const options = opts && Object.keys(opts).length ? ' ' + JSON.stringify(opts, (k, v) => (v instanceof RegExp ? String(v) : v)) : ''
  const message = many
    ? `Found ${many} elements by ${kind} ${JSON.stringify(String(what))}${options}, expected one. Use getAllBy${kind} for many.`
    : `Found no element by ${kind} ${JSON.stringify(String(what))}${options}.\nThis is what has a role here:\n${describeWhatIsThere(root)}`
  const err = new Error(message)
  err.name = 'TestingError'
  return err
}

export async function waitFor(callback, { timeout = config.asyncTimeout, interval = config.interval } = {}) {
  const start = Date.now()
  let last
  for (;;) {
    try { return await callback() } catch (err) { last = err }
    if (Date.now() - start >= timeout) {
      last.message = `waitFor gave up after ${timeout} ms.\n${last.message}`
      throw last
    }
    await new Promise((r) => setTimeout(r, interval))
  }
}

/** Resolves once `callback` throws or finds nothing: the element has gone. */
export async function waitForElementToBeRemoved(callback, options) {
  const present = () => { try { const r = callback(); return Array.isArray(r) ? r.length > 0 : !!r } catch { return false } }
  if (!present()) throw new Error('waitForElementToBeRemoved: the element is not there to begin with')
  return waitFor(() => { if (present()) throw new Error('The element is still there') }, options)
}

/** Every query, bound to a root element: getBy*, queryBy*, getAllBy*, queryAllBy*, findBy*, findAllBy*. */
export function queriesFor(root) {
  const q = {}
  for (const [kind, find] of Object.entries(FINDERS)) {
    q['queryAllBy' + kind] = (what, opts) => find(root, what, opts)
    q['getAllBy' + kind] = (what, opts) => { const r = find(root, what, opts); if (!r.length) throw failure(kind, what, opts, root); return r }
    q['queryBy' + kind] = (what, opts) => { const r = find(root, what, opts); if (r.length > 1) throw failure(kind, what, opts, root, r.length); return r[0] ?? null }
    q['getBy' + kind] = (what, opts) => { const r = find(root, what, opts); if (r.length !== 1) throw failure(kind, what, opts, root, r.length > 1 ? r.length : 0); return r[0] }
    q['findBy' + kind] = (what, opts, waitOpts) => waitFor(() => q['getBy' + kind](what, opts), waitOpts)
    q['findAllBy' + kind] = (what, opts, waitOpts) => waitFor(() => q['getAllBy' + kind](what, opts), waitOpts)
  }
  q.getByPlaceholder = q.getByPlaceholderText   // 0.x name
  q.queryByPlaceholder = q.queryByPlaceholderText
  return q
}

/** Queries limited to one element: within(dialog).getByRole('button', { name: 'Close' }). */
export const within = (el) => queriesFor(el)

/** Queries on the whole document. */
export const screen = new Proxy({}, {
  get(_, key) {
    if (key === 'debug') return (el = document.body) => console.log(prettyDOM(el))
    const q = queriesFor(document.body)
    if (key in q) return q[key]
    return undefined
  },
})

/** The element's markup, indented, for a failing test's log. */
export function prettyDOM(el = document.body, max = 7000) {
  const lines = []
  const walk = (n, depth) => {
    const pad = '  '.repeat(depth)
    if (n.nodeType === 3) { const t = n.textContent.trim(); if (t) lines.push(pad + t); return }
    if (n.nodeType !== 1) return
    const attrs = [...n.attributes].map((a) => ` ${a.name}="${a.value}"`).join('')
    if (!n.childNodes.length) { lines.push(`${pad}<${n.localName}${attrs} />`); return }
    lines.push(`${pad}<${n.localName}${attrs}>`)
    for (const c of n.childNodes) walk(c, depth + 1)
    lines.push(`${pad}</${n.localName}>`)
  }
  walk(el, 0)
  const out = lines.join('\n')
  return out.length > max ? out.slice(0, max) + '\n…' : out
}
