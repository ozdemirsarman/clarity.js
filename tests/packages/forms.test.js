import test from 'node:test'
import assert from 'node:assert/strict'
import { createForm, createFormArray, required, email, minLength, matches, asyncRule, custom, url, validateSchema } from '@clarity-js/forms'

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms))

test('fields hold values, errors are kept quiet until touched, and valid is true only when it is', () => {
  const form = createForm({ fields: { email: { initial: '', rules: [required(), email()] }, name: { initial: 'Ada' } } })
  assert.equal(form.valid.get(), false, 'an empty required field makes the form invalid from the start')
  assert.equal(form.fields.email.error.get(), 'This field is required')
  assert.equal(form.fields.email.shownError.get(), null, 'not shown before the field is touched')
  form.fields.email.value.set('ada@')
  assert.equal(form.fields.email.shownError.get(), null)
  form.fields.email.touch()
  assert.equal(form.fields.email.shownError.get(), 'Enter a valid email address')
  form.fields.email.value.set('ada@example.com')
  assert.equal(form.fields.email.shownError.get(), null)
  assert.equal(form.valid.get(), true)
  assert.deepEqual(form.values.get(), { email: 'ada@example.com', name: 'Ada' })
  assert.equal(form.dirty.get(), true)
})

test('submit touches every field, refuses an invalid form and passes the values of a valid one', async () => {
  let sent = null
  const form = createForm({
    fields: { password: { initial: '', rules: [required(), minLength(8)] }, again: { initial: '', rules: [matches('password')] } },
    onSubmit: async (values) => { await tick(1); sent = values },
  })
  assert.equal(await form.submit({ preventDefault() {} }), false)
  assert.equal(form.fields.password.shownError.get(), 'This field is required', 'shown after a submit')
  assert.equal(form.submitCount.get(), 1)
  form.setValues({ password: 'correct horse', again: 'correct hose' })
  assert.equal(await form.submit(), false)
  assert.equal(form.fields.again.shownError.get(), 'The two values do not match')
  form.fields.again.value.set('correct horse')
  const pending = form.submit()
  assert.equal(form.submitting.get(), false, 'validation runs first')
  assert.equal(await pending, true)
  assert.deepEqual(sent, { password: 'correct horse', again: 'correct horse' })
  assert.equal(form.submitting.get(), false)
})

test('a failing submit keeps its message, and a server answer with errors lands on the fields', async () => {
  const form = createForm({ fields: { user: { initial: 'ada' } }, onSubmit: async () => { throw new Error('Offline') } })
  assert.equal(await form.submit(), false)
  assert.equal(form.submitError.get(), 'Offline')
  const second = createForm({ fields: { user: { initial: 'ada' } }, onSubmit: async () => ({ errors: { user: 'This name is taken' } }) })
  assert.equal(await second.submit(), false)
  assert.equal(second.fields.user.shownError.get(), 'This name is taken')
  assert.equal(second.valid.get(), false)
})

test('async rules wait for their turn, and a late answer for an old value is thrown away', async () => {
  const taken = new Set(['ada'])
  let calls = 0
  const free = asyncRule(async (v) => { calls++; await tick(v === 'ad' ? 30 : 5); return !taken.has(v) }, 'This name is taken', { debounce: 0 })
  const form = createForm({ fields: { user: { initial: '', rules: [required(), free] } }, validateOn: 'input' })
  form.fields.user.value.set('ad')
  await tick(1)
  form.fields.user.value.set('ada')
  assert.equal(form.fields.user.pending.get(), true)
  await tick(50)
  assert.equal(form.fields.user.error.get(), 'This name is taken', 'the answer for "ada", not the slower one for "ad"')
  assert.equal(form.fields.user.pending.get(), false)
  assert.equal(calls, 2)
  form.fields.user.value.set('grace')
  await tick(20)
  assert.equal(form.fields.user.error.get(), null)
  assert.equal(form.valid.get(), true)
})

test('reset brings back the first values (or new ones); setErrors shows at once; rules see the other values', () => {
  const form = createForm({ fields: { a: { initial: 1, rules: [custom((v, all) => v < all.b, 'a must be below b')] }, b: { initial: 5 } } })
  form.setValues({ a: 9 })
  form.fields.a.touch()
  assert.equal(form.fields.a.shownError.get(), 'a must be below b')
  form.reset()
  assert.equal(form.fields.a.value.get(), 1)
  assert.equal(form.fields.a.shownError.get(), null)
  assert.equal(form.dirty.get(), false)
  form.reset({ a: 3 })
  assert.equal(form.fields.a.value.get(), 3)
  assert.equal(form.dirty.get(), false, 'the new values are the new start')
  form.setErrors({ b: 'Server says no' })
  assert.equal(form.fields.b.shownError.get(), 'Server says no')
  assert.deepEqual(form.attrs('b'), { id: 'b', name: 'b', 'aria-invalid': form.fields.b.invalid, 'aria-describedby': 'b-error' })
  assert.equal(form.fields.b.invalid.get(), true)
})

test('schemas: Standard Schema, Zod-like and Yup-like', async () => {
  const standard = { '~standard': { version: 1, vendor: 'test', validate: (v) => (v.age >= 18 ? { value: v } : { issues: [{ message: 'Adults only', path: [{ key: 'age' }] }] }) } }
  assert.deepEqual(await validateSchema(standard, { age: 12 }), { age: 'Adults only' })
  assert.deepEqual(await validateSchema(standard, { age: 30 }), {})
  const zodLike = { safeParseAsync: async (v) => (v.code ? { success: true, data: v } : { success: false, error: { issues: [{ path: ['code'], message: 'Required' }] } }) }
  assert.deepEqual(await validateSchema(zodLike, {}), { code: 'Required' })
  const yupLike = { validate: async (v) => { if (!v.name) { const e = new Error('x'); e.inner = [{ path: 'name', message: 'Name is required' }]; throw e } } }
  assert.deepEqual(await validateSchema(yupLike, {}), { name: 'Name is required' })
  const form = createForm({ fields: { age: { initial: 12 } }, schema: standard })
  assert.equal(await form.validate(), false)
  assert.equal(form.fields.age.error.get(), 'Adults only')
  await assert.rejects(validateSchema({}, {}), /Standard Schema/)
})

test('validateOn submit stays quiet until a submit; url and the built-in rules leave empty optional fields alone', async () => {
  const form = createForm({ fields: { site: { initial: '', rules: [url()] }, mail: { initial: '', rules: [email()] } }, validateOn: 'submit' })
  assert.equal(form.valid.get(), true, 'empty optional fields are fine')
  form.fields.site.value.set('ftp://x')
  form.fields.site.touch()
  assert.equal(form.fields.site.shownError.get(), 'Enter a valid web address', 'the plain rules still keep `valid` honest')
  form.fields.site.value.set('https://clarity-js.com')
  assert.equal(await form.validate(), true)
})

test('form arrays add, move, remove and add up their rows', async () => {
  const rows = createFormArray({ factory: () => createForm({ fields: { item: { initial: '', rules: [required()] } } }), initial: 1 })
  rows.append({ item: 'Tea' })
  assert.equal(rows.forms.get().length, 2)
  assert.equal(rows.valid.get(), false)
  rows.move(1, 0)
  assert.deepEqual(rows.values.get(), [{ item: 'Tea' }, { item: '' }])
  rows.remove(1)
  assert.equal(rows.valid.get(), true)
  assert.equal(await rows.validate(), true)
  assert.throws(() => createFormArray({}), /factory/)
})
