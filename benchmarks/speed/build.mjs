#!/usr/bin/env node
// Build the six apps the same way: Vite's production build, one file each, with each framework's own
// compiler (Clarity's Vite plugin, babel-preset-solid, svelte/compiler, Vue's SFC compiler).
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import clarity from '@ozsarman/clarityjs/vite'
import babel from '@babel/core'
import { compile as svelte } from 'svelte/compiler'
import { parse as parseSFC, compileScript } from 'vue/compiler-sfc'

const HERE = path.dirname(fileURLToPath(import.meta.url))
export const APPS = { clarity: 'clarity.js', solid: 'solid.jsx', svelte: 'svelte.js', vue: 'vue.js', preact: 'preact.js', react: 'react.js' }

const compilers = {
  name: 'their-own-compilers',
  enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('.jsx')) return babel.transformSync(code, { presets: ['babel-preset-solid'], filename: id, babelrc: false, configFile: false }).code
    if (id.endsWith('.svelte')) return svelte(code, { generate: 'client', filename: id, dev: false }).js.code
    if (id.endsWith('.vue')) {
      const { descriptor } = parseSFC(code, { filename: id })
      return compileScript(descriptor, { id: 'table', inlineTemplate: true, isProd: true }).content
    }
    return null
  },
}

const out = path.join(HERE, 'dist')
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })
const template = fs.readFileSync(path.join(HERE, 'index.html'), 'utf8')
const sizes = {}
for (const [name, entry] of Object.entries(APPS)) {
  const result = await build({
    root: HERE, logLevel: 'error', configFile: false, mode: 'production',
    plugins: [clarity(), compilers],
    define: { 'process.env.NODE_ENV': '"production"', __VUE_OPTIONS_API__: 'false', __VUE_PROD_DEVTOOLS__: 'false', __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false' },
    resolve: { conditions: ['browser', 'production'], dedupe: ['@ozsarman/clarityjs'] },
    build: { write: false, minify: 'esbuild', modulePreload: false, rollupOptions: { input: path.join(HERE, 'apps', entry), output: { format: 'es', inlineDynamicImports: true } } },
  })
  const code = (Array.isArray(result) ? result : [result]).flatMap((r) => r.output).filter((o) => o.type === 'chunk').map((o) => o.code).join('')
  fs.writeFileSync(path.join(out, `${name}.js`), code)
  fs.writeFileSync(path.join(out, `${name}.html`), template.replace('./APP.js', `./${name}.js`))
  sizes[name] = { min: Buffer.byteLength(code), gz: zlib.gzipSync(code, { level: 9 }).length }
  console.log(`${name.padEnd(8)} ${(sizes[name].gz / 1024).toFixed(1)} KB gzip`)
}
fs.writeFileSync(path.join(out, 'sizes.json'), JSON.stringify(sizes, null, 2))
