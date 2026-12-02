/**
 * @clarity-js/testing — test Clarity components the way people use them.
 *
 * Built on Clarity's own test kit (`@ozsarman/clarityjs/test`): render a component into a document, find
 * things by role and name, by label, by text, act the way a person does (`user.click`, `user.type`), and wait
 * for what comes later. In Node, `import '@clarity-js/testing/setup'` gives the tests a document (jsdom) and
 * `node --import @clarity-js/testing/register` lets them import `.clarity` files directly.
 *
 *   import '@clarity-js/testing/setup'
 *   import { render, screen, user } from '@clarity-js/testing'
 *   import { Counter } from './Counter.clarity'
 *
 *   test('counts', async () => {
 *     render(Counter)
 *     await user.click(screen.getByRole('button', { name: 'Add one' }))
 *     assert.equal(screen.getByRole('status').textContent, '1')
 *   })
 */

import * as kit from '@ozsarman/clarityjs/test'
import { queriesFor, prettyDOM } from './queries.js'

export { queriesFor, within, screen, waitFor, waitForElementToBeRemoved, configure, getConfig, prettyDOM, roleOf, nameOf } from './queries.js'
export { user, fireEvent } from './user.js'
export { user as userEvent } from './user.js'
export const { setupDOM, act, spySignal, mockSignal, mockComponent, getMockedComponent, clearComponentMocks, toMatchSnapshot, updateSnapshot, pruneSnapshots, toHTML, getText } = kit

const mounted = new Set()

/**
 * Render a component into the document and return the queries for it.
 * @returns the queries (getByRole, …) bound to its container, plus container, element, unmount, rerender, debug
 */
export function render(Component, props = {}, options = {}) {
  if (typeof document === 'undefined') {
    throw new Error("[testing] there is no document: import '@clarity-js/testing/setup' first (or run in a browser, happy-dom or jsdom)")
  }
  const result = kit.render(Component, props, options)
  const entry = { unmount: result.unmount }
  mounted.add(entry)
  const unmount = () => { if (mounted.delete(entry)) result.unmount() }
  return {
    container: result.container,
    element: result.element,
    unmount,
    rerender(nextProps = props) {
      unmount()
      return render(Component, nextProps, { ...options, container: undefined })
    },
    debug(el = result.container) { console.log(prettyDOM(el)) },
    ...queriesFor(result.container),
  }
}

/** Unmount everything rendered (afterEach). */
export function cleanup() {
  for (const entry of [...mounted]) { mounted.delete(entry); try { entry.unmount() } catch { /* already gone */ } }
  kit.cleanup()
}

/**
 * Compile `.clarity` source in the test itself and import it — for a test of one small component.
 *   const { Hello } = await compileComponent(`component Hello(name) { render { <p>Hello { name }</p> } }`)
 */
export async function compileComponent(source, { filename = 'inline.clarity' } = {}) {
  const { compile } = await import('@ozsarman/clarityjs')
  const out = compile(source, { filename, runtimePath: '@ozsarman/clarityjs/runtime' })
  const code = out.code ?? out
  const url = 'data:text/javascript;base64,' + Buffer.from(rewriteForData(code)).toString('base64')
  return import(url)
}

// A data: module cannot resolve bare names; point them at the packages this one can see.
function rewriteForData(code) {
  return code.replace(/from\s+(['"])(@[^'"]+|[^./'"][^'"]*)\1/g, (m, q, spec) => {
    try { return `from ${q}${import.meta.resolve(spec)}${q}` } catch { return m }
  })
}
