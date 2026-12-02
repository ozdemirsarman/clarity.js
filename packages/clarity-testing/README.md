# @clarity-js/testing

Test [Clarity.js](https://clarity-js.com) components the way people use them: render a component into a
document, find things by role and name, by label, by text; click and type the way a person does; wait for what
comes later. Built on Clarity's own test kit, `@ozsarman/clarityjs/test`.

```sh
npm install --save-dev @clarity-js/testing jsdom
```

```js
// counter.test.js — node --import @clarity-js/testing/register --test
import test from 'node:test'
import assert from 'node:assert/strict'
import { render, screen, user } from '@clarity-js/testing'
import { Counter } from './Counter.clarity'

test('counts', async () => {
  render(Counter, { start: 2 })
  await user.click(screen.getByRole('button', { name: 'Add one' }))
  assert.equal(screen.getByRole('status').textContent, '3')
})
```

- **`.clarity` files in Node.** `node --import @clarity-js/testing/register` compiles them as they are
  imported (stylesheets and pictures they import become empty modules), installs jsdom when there is no
  document yet, and cleans up after each test. Vitest with Clarity's Vite plugin needs no register:
  `import '@clarity-js/testing/setup'` there gives the document and the cleanup. `compileComponent(source)`
  compiles a small component inside the test.
- **Queries** in the manner of Testing Library, on `screen`, on what `render` returns, or `within(element)`:
  `getBy`, `queryBy`, `getAllBy`, `queryAllBy`, `findBy`, `findAllBy` × `Role` (with `name`, `level`,
  `checked`, `pressed`, `expanded`), `Text`, `LabelText`, `PlaceholderText`, `DisplayValue`, `AltText`,
  `Title`, `TestId`. A query that finds nothing lists what has a role on the page.
- **`user`**: `click`, `dblClick`, `hover`, `type` (with `{Enter}`, `{Backspace}`, `{Tab}`…), `clear`,
  `selectOptions`, `keyboard`, `tab`, `upload`. Each step lets the signals settle. Enter in a field presses
  the form's submit button, Space on a button clicks it, disabled controls ignore a click.
- **`fireEvent`** for single low-level events, `waitFor`, `waitForElementToBeRemoved`, `prettyDOM`, and the
  core kit's `act`, `spySignal`, `mockSignal`, `mockComponent`, snapshots.

Docs: <https://clarity-js.com/docs/packages#testing>. MIT.
