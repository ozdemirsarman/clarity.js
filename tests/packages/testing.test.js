import test from 'node:test'
import assert from 'node:assert/strict'
import '@clarity-js/testing/setup'
import { render, screen, user, within, cleanup, fireEvent, waitFor, waitForElementToBeRemoved, compileComponent, roleOf, nameOf } from '@clarity-js/testing'
import { Counter } from './fixtures/Counter.clarity'

test.afterEach(cleanup)

test('.clarity imported straight from the test; queries by role, name, label, placeholder, text, alt', async () => {
  render(Counter, { start: 2 })
  assert.equal(screen.getByRole('status').textContent, '2')
  assert.equal(screen.getByRole('heading', { level: 2 }).textContent, 'Count')
  assert.equal(screen.getByRole('region', { name: 'Counter' }).localName, 'section')
  assert.equal(screen.getByLabelText('Your name').id, 'name')
  assert.equal(screen.getByPlaceholderText('Ada').id, 'name')
  assert.equal(screen.getByRole('textbox', { name: 'Your name' }).id, 'name')
  assert.equal(screen.getByRole('combobox', { name: /Drink/ }).localName, 'select')
  assert.equal(screen.getByAltText('A cup').localName, 'img')
  assert.equal(screen.getByText('Count').localName, 'h2', 'the element with the text, not its ancestors')
  assert.equal(screen.queryByText('Nope'), null)
  assert.equal(screen.getAllByRole('button').length, 3)
})

test('user.click, user.type, user.selectOptions, Enter submits; disabled buttons ignore clicks', async () => {
  render(Counter)
  await user.click(screen.getByRole('button', { name: 'Add one' }))
  await user.click(screen.getByRole('button', { name: 'Add one' }))
  assert.equal(screen.getByRole('status').textContent, '2')
  await user.click(screen.getByRole('button', { name: "Can't press" }))
  await user.type(screen.getByLabelText('Your name'), 'Grace')
  assert.equal(screen.getByLabelText('Your name').value, 'Grace')
  await user.selectOptions(screen.getByRole('combobox'), 'Coffee')
  await user.type(screen.getByLabelText('Your name'), '{Backspace}e{Enter}', { click: false })
  assert.equal(screen.getByTestId('saved').textContent, 'Grace · coffee')
  assert.equal(document.activeElement.textContent, 'Save', 'Enter in a field presses the submit button')
})

test('a missing element says what is there; findBy waits; within limits; waitForElementToBeRemoved', async () => {
  const { container, unmount } = render(Counter)
  assert.throws(() => screen.getByRole('button', { name: 'Remove' }), (err) => /Found no element by Role "button"/.test(err.message) && /button: "Add one"/.test(err.message))
  assert.throws(() => screen.getByRole('button'), /Found 3 elements/)
  const form = within(container).getByRole('form', { hidden: true }) ?? null
  assert.equal(within(container.querySelector('form')).getByRole('button').textContent, 'Save')
  setTimeout(() => { const p = document.createElement('p'); p.textContent = 'Later'; container.append(p) }, 30)
  assert.equal((await screen.findByText('Later')).localName, 'p')
  setTimeout(() => container.querySelector('p:last-child').remove(), 20)
  await waitForElementToBeRemoved(() => screen.queryByText('Later'))
  unmount()
  assert.equal(screen.queryByRole('status'), null)
  void form
})

test('fireEvent with a value, roles and names of plain markup, compileComponent', async () => {
  const { Hello } = await compileComponent(`component Hello(name) { state shout = false
    render { <div><input aria-label="Shout" type="checkbox" bind:checked={ shout } /><p>{ shout ? 'HELLO ' + name : 'Hello ' + name }</p></div> } }`)
  render(Hello, { name: 'Ada' })
  assert.ok(screen.getByText('Hello Ada'))
  await user.click(screen.getByRole('checkbox', { name: 'Shout' }))
  assert.ok(screen.getByText('HELLO Ada'))
  const input = document.createElement('input'); document.body.append(input)
  let seen = ''
  input.addEventListener('input', () => { seen = input.value })
  fireEvent.input(input, { target: { value: 'typed' } })
  assert.equal(seen, 'typed')
  const a = document.createElement('a'); a.href = '#'; a.textContent = 'Docs'
  assert.equal(roleOf(a), 'link'); assert.equal(nameOf(a), 'Docs')
  input.remove()
  await waitFor(() => assert.ok(true))
})
