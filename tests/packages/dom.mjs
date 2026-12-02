// A jsdom document and a compiler for the packages' tests: compile .clarity source, import it, mount it.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { JSDOM } from 'jsdom'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const TMP = path.join(HERE, '../.tmp-packages')
let n = 0

export function installDOM(url = 'https://example.test/') {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url, pretendToBeVisual: true })
  const keys = ['window', 'document', 'navigator', 'Node', 'Element', 'HTMLElement', 'HTMLInputElement', 'Event', 'KeyboardEvent', 'MouseEvent', 'InputEvent', 'CustomEvent', 'FocusEvent', 'SubmitEvent', 'DocumentFragment', 'Text', 'Comment', 'MutationObserver', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'HTMLFormElement', 'HTMLSelectElement', 'HTMLTextAreaElement', 'SVGElement', 'localStorage']
  for (const k of keys) if (dom.window[k] !== undefined) Object.defineProperty(globalThis, k, { value: dom.window[k], configurable: true, writable: true })
  return dom
}

export async function compileAndLoad(source) {
  const { compile } = await import('@ozsarman/clarityjs')
  const out = compile(source, { runtimePath: '@ozsarman/clarityjs/runtime' })
  fs.mkdirSync(TMP, { recursive: true })
  const file = path.join(TMP, `c${process.pid}-${++n}.js`)
  fs.writeFileSync(file, out.code ?? out)
  return import(pathToFileURL(file).href)
}

export const settle = (ms = 0) => new Promise((r) => setTimeout(r, ms))
