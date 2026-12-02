import test from 'node:test'
import assert from 'node:assert/strict'
import { installDOM, compileAndLoad, settle } from './dom.mjs'

test('in a compiled component: bind:value, touch on blur, the error shown, a submit', async () => {
  installDOM()
  const { mount } = await import('@ozsarman/clarityjs/runtime')
  globalThis.__sent = null
  const { SignIn } = await compileAndLoad(`
import { createForm, required, email } from '@clarity-js/forms'
component SignIn() {
  const form = createForm({ fields: { email: { initial: '', rules: [required(), email()] } }, onSubmit: (v) => { globalThis.__sent = v } })
  const mail = form.fields.email
  render {
    <form on:submit={ form.submit }>
      <input id="email" bind:value={ mail.value } on:blur={ mail.touch() } aria-invalid={ mail.invalid.get() ? 'true' : 'false' } />
      <when test={ mail.shownError.get() }><p id="email-error">{ mail.shownError.get() }</p></when>
      <button>Send</button>
    </form>
  }
}`)
  const host = document.createElement('div'); document.body.append(host)
  mount(SignIn, host)
  const input = host.querySelector('#email')
  assert.equal(host.querySelector('#email-error'), null)
  input.value = 'ada@'; input.dispatchEvent(new window.Event('input'))
  input.dispatchEvent(new window.FocusEvent('blur'))
  await settle()
  assert.equal(host.querySelector('#email-error')?.textContent, 'Enter a valid email address')
  assert.equal(input.getAttribute('aria-invalid'), 'true')
  input.value = 'ada@example.com'; input.dispatchEvent(new window.Event('input'))
  await settle()
  assert.equal(host.querySelector('#email-error'), null)
  host.querySelector('form').dispatchEvent(new window.Event('submit', { cancelable: true }))
  await settle(5)
  assert.deepEqual(globalThis.__sent, { email: 'ada@example.com' })
})
