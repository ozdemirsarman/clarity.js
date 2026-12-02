// Events the way a person makes them: a click is a pointer down, a focus, a pointer up and a click; typing
// is a key down, an input and a key up for every character. After each step the signals settle.

const settle = () => new Promise((r) => setTimeout(r, 0))
const win = (el) => el.ownerDocument.defaultView

function fire(el, type, Ctor = 'Event', init = {}) {
  const C = win(el)[Ctor] ?? win(el).Event
  const event = new C(type, { bubbles: true, cancelable: true, composed: true, ...init })
  return el.dispatchEvent(event)
}

const FOCUSABLE = 'a[href], area[href], button, input:not([type=hidden]), select, textarea, summary, iframe, [tabindex], [contenteditable=""], [contenteditable=true]'
function isDisabled(el) { return !!el.closest?.('[disabled], fieldset[disabled]') && el.matches?.('button, input, select, textarea, fieldset *') }
function focusable(el) { return el.matches?.(FOCUSABLE) && !isDisabled(el) && el.getAttribute('tabindex') !== '-1' }

function focus(el) {
  const doc = el.ownerDocument
  const target = focusable(el) ? el : el.closest?.(FOCUSABLE)
  if (!target || doc.activeElement === target) return
  const previous = doc.activeElement
  if (previous && previous !== doc.body) { previous.blur?.(); }
  target.focus?.()
}

function setValue(el, value) {
  // bypass a framework's own setter, the way a browser does when a person types
  const proto = Object.getPrototypeOf(el)
  const desc = Object.getOwnPropertyDescriptor(proto, 'value')
  if (desc?.set) desc.set.call(el, value); else el.value = value
}

const KEYS = { Enter: '\n', Tab: '\t', Space: ' ', Escape: '', Backspace: '', Delete: '', ArrowLeft: '', ArrowRight: '', ArrowUp: '', ArrowDown: '', Home: '', End: '', PageUp: '', PageDown: '' }

function parseKeys(text) {
  const out = []
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{' && text[i + 1] !== '{') {
      const end = text.indexOf('}', i)
      if (end > i) { out.push({ key: text.slice(i + 1, end) }); i = end; continue }
    }
    if (text[i] === '{' && text[i + 1] === '{') i++
    out.push({ key: text[i], char: text[i] })
  }
  return out
}

function isTextField(el) {
  return el.localName === 'textarea' || (el.localName === 'input' && !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file', 'image'].includes((el.type || 'text').toLowerCase())) || el.isContentEditable
}

async function press(el, { key, char }) {
  const code = key.length === 1 ? (/\d/.test(key) ? 'Digit' + key : /[a-z]/i.test(key) ? 'Key' + key.toUpperCase() : key) : key
  const go = fire(el, 'keydown', 'KeyboardEvent', { key, code })
  if (go && char !== undefined) fire(el, 'keypress', 'KeyboardEvent', { key, code, charCode: char.charCodeAt(0) })
  if (go) {
    if (char !== undefined && isTextField(el) && !el.readOnly) {
      if (el.isContentEditable) el.textContent += char
      else setValue(el, (el.value ?? '') + char)
      fire(el, 'input', 'InputEvent', { data: char, inputType: 'insertText' })
    } else if (key === 'Backspace' && isTextField(el) && !el.readOnly) {
      setValue(el, String(el.value ?? '').slice(0, -1))
      fire(el, 'input', 'InputEvent', { inputType: 'deleteContentBackward' })
    } else if (key === 'Enter') {
      if (el.localName === 'input' && el.form) {
        const submitter = el.form.querySelector('button:not([type]), button[type=submit], input[type=submit]')
        if (submitter && !isDisabled(submitter)) await click(submitter)
        else el.form.requestSubmit?.() ?? fire(el.form, 'submit')
      } else if (el.localName === 'button' || el.localName === 'a') await click(el)
      else if (el.localName === 'textarea') { setValue(el, el.value + '\n'); fire(el, 'input', 'InputEvent', { data: '\n', inputType: 'insertLineBreak' }) }
    } else if (key === ' ' && (el.localName === 'button' || (el.localName === 'input' && ['checkbox', 'radio', 'button', 'submit'].includes(el.type)))) {
      await click(el)
    } else if (key === 'Tab') {
      tab(el.ownerDocument)
    }
  }
  fire(el, 'keyup', 'KeyboardEvent', { key, code })
}

function tabbables(doc) {
  return [...doc.querySelectorAll(FOCUSABLE)].filter((el) => focusable(el) && Number(el.getAttribute('tabindex') ?? 0) >= 0 && !el.closest('[hidden], [inert]'))
}

function tab(doc, { shift = false } = {}) {
  const list = tabbables(doc)
  if (!list.length) return
  const i = list.indexOf(doc.activeElement)
  const next = shift ? list[(i <= 0 ? list.length : i) - 1] : list[(i + 1) % list.length]
  focus(next)
}

async function click(el, { button = 0 } = {}) {
  if (!el) throw new Error('user.click: no element')
  if (isDisabled(el)) return
  fire(el, 'pointerdown', 'PointerEvent', { button, pointerType: 'mouse' })
  fire(el, 'mousedown', 'MouseEvent', { button })
  focus(el)
  fire(el, 'pointerup', 'PointerEvent', { button, pointerType: 'mouse' })
  fire(el, 'mouseup', 'MouseEvent', { button })
  el.click ? el.click() : fire(el, 'click', 'MouseEvent', { button })
  await settle()
}

export const user = {
  click,
  async dblClick(el) { await click(el); await click(el); fire(el, 'dblclick', 'MouseEvent'); await settle() },
  async hover(el) { for (const t of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter']) fire(el, t, t.startsWith('pointer') ? 'PointerEvent' : 'MouseEvent', { bubbles: !t.endsWith('enter') }); await settle() },
  async unhover(el) { for (const t of ['pointerout', 'pointerleave', 'mouseout', 'mouseleave']) fire(el, t, t.startsWith('pointer') ? 'PointerEvent' : 'MouseEvent', { bubbles: !t.endsWith('leave') }); await settle() },
  /** Click into the field, then type: `{Enter}`, `{Backspace}`, `{Tab}` and other keys in braces. */
  async type(el, text, { click: first = true } = {}) {
    if (isDisabled(el)) return
    if (first) await click(el); else focus(el)
    for (const k of parseKeys(String(text))) { await press(el.ownerDocument.activeElement ?? el, k); }
    await settle()
  },
  async clear(el) {
    focus(el)
    setValue(el, '')
    fire(el, 'input', 'InputEvent', { inputType: 'deleteContentBackward' })
    await settle()
  },
  /** Choose options of a select by value or by label. */
  async selectOptions(select, values) {
    const wanted = [].concat(values)
    focus(select)
    for (const option of select.options) {
      const hit = wanted.includes(option.value) || wanted.includes(option.textContent.trim()) || wanted.includes(option)
      if (select.multiple) option.selected = hit ? true : option.selected
      else if (hit) option.selected = true
    }
    fire(select, 'input'); fire(select, 'change')
    await settle()
  },
  /** Keys on the focused element: user.keyboard('{Escape}'). */
  async keyboard(text) {
    const doc = globalThis.document
    for (const k of parseKeys(String(text))) await press(doc.activeElement ?? doc.body, k)
    await settle()
  },
  async tab({ shift = false } = {}) { tab(globalThis.document, { shift }); await settle() },
  async upload(input, files) {
    const list = [].concat(files)
    Object.defineProperty(input, 'files', { value: Object.assign(list, { item: (i) => list[i] }), configurable: true })
    fire(input, 'input'); fire(input, 'change')
    await settle()
  },
}

/** Low-level events: fireEvent.click(el), fireEvent.input(el, { target: { value: 'x' } }), fireEvent(el, event). */
export const fireEvent = Object.assign(
  (el, event) => el.dispatchEvent(event),
  Object.fromEntries([
    ['click', 'MouseEvent'], ['dblClick', 'MouseEvent', 'dblclick'], ['mouseDown', 'MouseEvent', 'mousedown'], ['mouseUp', 'MouseEvent', 'mouseup'],
    ['mouseEnter', 'MouseEvent', 'mouseenter'], ['mouseLeave', 'MouseEvent', 'mouseleave'], ['pointerDown', 'PointerEvent', 'pointerdown'], ['pointerUp', 'PointerEvent', 'pointerup'],
    ['focus', 'FocusEvent'], ['blur', 'FocusEvent'], ['keyDown', 'KeyboardEvent', 'keydown'], ['keyUp', 'KeyboardEvent', 'keyup'],
    ['input', 'InputEvent'], ['change', 'Event'], ['submit', 'Event'], ['reset', 'Event'], ['scroll', 'Event'],
  ].map(([name, Ctor, type = name]) => [name, (el, init = {}) => {
    if (init.target) for (const [k, v] of Object.entries(init.target)) { if (k === 'value') setValue(el, v); else el[k] = v }
    const { target, ...rest } = init
    return fire(el, type, Ctor, rest)
  }])),
)
