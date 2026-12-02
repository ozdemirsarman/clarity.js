#!/usr/bin/env node
// clarity-secure check <dir|file>…                — the security rules, for CI
// clarity-secure build <dir|file> [--out dir] [--mangle short|opaque] [--runtime path]
// clarity-secure verify <dir> [--manifest file]  — the files against their integrity manifest
import fs from 'node:fs'
import path from 'node:path'
import { checkSource, secureCompile, buildManifest, verifyManifest, SecureBuildError } from './index.js'

const argv = process.argv.slice(2)
const command = argv[0]
const flag = (name, otherwise) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : otherwise }
const flagged = new Set(['--out', '--mangle', '--runtime', '--manifest'].flatMap((f) => { const i = argv.indexOf(f); return i >= 0 ? [i, i + 1] : [] }))
const targets = argv.slice(1).filter((a, i) => !a.startsWith('--') && !flagged.has(i + 1))
const SKIP = new Set(['node_modules', 'dist', '.git'])

function clarityFiles(target) {
  const st = fs.statSync(target)
  if (st.isFile()) return [target]
  const out = []
  for (const e of fs.readdirSync(target, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue
    const p = path.join(target, e.name)
    if (e.isDirectory()) out.push(...clarityFiles(p))
    else if (e.name.endsWith('.clarity')) out.push(p)
  }
  return out
}
function filesUnder(dir, root = dir, out = {}) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) filesUnder(p, root, out)
    else out[path.relative(root, p).split(path.sep).join('/')] = fs.readFileSync(p)
  }
  return out
}

if (command === 'check') {
  const files = (targets.length ? targets : ['src']).flatMap(clarityFiles)
  let bad = 0
  for (const f of files) {
    const issues = checkSource(fs.readFileSync(f, 'utf8'), f)
    for (const i of issues) console.log(`${f}${i.line ? ':' + i.line : ''}  ✗ ${i.message}`)
    if (issues.length) bad++
  }
  console.log(bad ? `\n${bad} of ${files.length} components break a security rule` : `✓ ${files.length} components, no security issues`)
  process.exit(bad ? 1 : 0)
} else if (command === 'build') {
  const target = targets[0] ?? 'src'
  const root = fs.statSync(target).isDirectory() ? target : path.dirname(target)
  const out = flag('out', 'dist/secure')
  const style = flag('mangle', false)
  if (style && !['short', 'opaque'].includes(style)) { console.error('--mangle is short or opaque'); process.exit(1) }
  const written = {}
  let failed = 0, secrets = 0
  for (const f of clarityFiles(target)) {
    try {
      const r = secureCompile(fs.readFileSync(f, 'utf8'), { filename: f, mangle: style, runtimePath: flag('runtime') })
      const rel = path.relative(root, f).replace(/\.clarity$/, '.js').split(path.sep).join('/')
      const code = r.code.replace(/(from\s+['"])([^'"]+)\.clarity(['"])/g, '$1$2.js$3')
      fs.mkdirSync(path.dirname(path.join(out, rel)), { recursive: true })
      fs.writeFileSync(path.join(out, rel), code)
      written[rel] = code
      secrets += r.redacted.length
      console.log(`✓ ${rel}${r.redacted.length ? `  (${r.redacted.map((x) => x.field).join(', ')} redacted)` : ''}${r.renamed ? `  ${r.renamed} names mangled` : ''}`)
    } catch (err) {
      failed++
      console.log(err instanceof SecureBuildError ? `✗ ${err.message}` : `✗ ${f}: ${err.message}`)
    }
  }
  const manifest = buildManifest(written)
  fs.mkdirSync(out, { recursive: true })
  fs.writeFileSync(path.join(out, 'integrity.json'), JSON.stringify(manifest, null, 2) + '\n')
  console.log(`\n${Object.keys(written).length} built, ${failed} blocked · ${secrets} forbidden values kept out · integrity.json written`)
  process.exit(failed ? 1 : 0)
} else if (command === 'verify') {
  const dir = targets[0] ?? 'dist/secure'
  const manifestFile = flag('manifest', path.join(dir, 'integrity.json'))
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'))
  const files = filesUnder(dir)
  delete files[path.relative(dir, manifestFile).split(path.sep).join('/')]
  const r = verifyManifest(manifest, files)
  for (const p of r.changed) console.log(`✗ changed: ${p}`)
  for (const p of r.missing) console.log(`✗ missing: ${p}`)
  for (const p of r.added) console.log(`· not in the manifest: ${p}`)
  console.log(r.ok ? `✓ ${Object.keys(manifest.files).length} files match their integrity values` : '')
  process.exit(r.ok ? 0 : 1)
} else {
  console.log(`clarity-secure — security passes over the Clarity compiler

  check  <dir|file>…   ai:forbidden leaks into render(), forbidden+readable, dangerous DOM sinks (exit 1 if any)
  build  <dir|file>    compile with the rules; forbidden initial values become "[[REDACTED]]"
         --out <dir>          (default dist/secure)   --mangle short|opaque   --runtime <import path>
         writes integrity.json: a SHA-256 Subresource Integrity value per file
  verify <dir>         the files against integrity.json (--manifest <file> for another)`)
  process.exit(command ? 1 : 0)
}
