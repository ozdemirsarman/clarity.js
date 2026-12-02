// Module hooks for Node: .clarity files are compiled as they are imported; stylesheets and pictures that a
// component imports become empty modules (there is nothing to paint in a test).
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

let compile
const ASSET = /\.(css|scss|sass|less|png|jpe?g|gif|webp|avif|svg|woff2?|ttf|otf|mp3|wav|ogg|glb|gltf|hdr|ktx2)(\?.*)?$/i

export async function load(url, context, next) {
  if (url.endsWith('.clarity')) {
    compile ??= (await import('@ozsarman/clarityjs')).compile
    const source = await readFile(fileURLToPath(url), 'utf8')
    const out = compile(source, { filename: fileURLToPath(url), runtimePath: '@ozsarman/clarityjs/runtime' })
    return { format: 'module', source: out.code ?? out, shortCircuit: true }
  }
  if (ASSET.test(url) && url.startsWith('file:')) {
    return { format: 'module', source: 'export default ' + JSON.stringify(url) + ';', shortCircuit: true }
  }
  return next(url, context)
}
