// import '@clarity-js/testing/setup' — a document for the tests (jsdom, if there is none yet), and cleanup
// after each test: with the runner's global afterEach (Vitest with globals, Jest), or node:test's under
// `node --test`.
import { setupDOM, cleanup } from './index.js'

if (typeof document === 'undefined') await setupDOM()
if (typeof globalThis.afterEach === 'function') globalThis.afterEach(cleanup)
else if (typeof process !== 'undefined' && process.env?.NODE_TEST_CONTEXT) {
  const { afterEach } = await import('node:test')
  afterEach(cleanup)
}
