/**
 * @clarity-js/secure — security passes over the Clarity compiler, for builds and CI.
 *
 *   - check: an ai:forbidden field used in render() (the secret would reach the DOM), a field both forbidden
 *     and readable, and dangerous DOM sinks (innerHTML/outerHTML assignment, insertAdjacentHTML,
 *     document.write, eval, new Function, javascript: URLs) — the core's `compile({ secure: true })` rules;
 *   - build: compile with those rules, with ai:forbidden initial values replaced by "[[REDACTED]]" so secrets
 *     never reach the bundle, then optionally mangle the generated names (public API and strings kept);
 *   - integrity: SHA-256 Subresource Integrity values for the output, as a manifest, and a check of a folder
 *     against it — the browser itself refuses a changed script given `integrity`.
 */
import { compile, tokenize, parse } from '@ozsarman/clarityjs'
import { createHash } from 'node:crypto'
import { mangle } from './mangle.js'

export { mangle, available } from './mangle.js'

/** The ai:forbidden state of every component in a source: [{ component, field }]. */
export function forbiddenFields(source, filename = 'input.clarity') {
  const ast = parse(tokenize(source, filename), source)
  const out = []
  for (const comp of ast.components ?? []) {
    const forb = comp.body.filter((n) => n.type === 'AIDecl' && n.capability === 'forbidden').flatMap((n) => n.targets)
    for (const n of comp.body) if (n.type === 'StateDecl' && forb.includes(n.name)) out.push({ component: comp.name, field: n.name })
  }
  return out
}

function lineOf(source, issue) {
  const m = /'([^']+)'/.exec(issue)
  if (/DOM sink/.test(issue)) {
    const pattern = { 'innerHTML': /\.innerHTML\s*=/, 'outerHTML': /\.outerHTML\s*=/, 'insertAdjacentHTML': /insertAdjacentHTML/, 'document.write': /document\.write/, 'eval()': /\beval\s*\(/, 'new Function': /\bnew\s+Function\s*\(/, 'javascript:': /["'`]\s*javascript:/i }
    for (const [word, re] of Object.entries(pattern)) if (issue.includes(word)) { const i = source.split('\n').findIndex((l) => re.test(l)); return i >= 0 ? i + 1 : null }
    return null
  }
  if (m) { const i = source.split('\n').findIndex((l) => new RegExp(`\\b${m[1]}\\b`).test(l) && /\{|render|readable/.test(l) && !/^\s*state\b/.test(l) && !/ai:forbidden/.test(l)); return i >= 0 ? i + 1 : null }
  return null
}

/**
 * The blocking issues of a source: [{ message, line }]. A source that does not compile is one issue, with the
 * compiler's message.
 */
export function checkSource(source, filename = 'input.clarity') {
  try {
    compile(source, { filename, secure: true })
    return []
  } catch (err) {
    const m = /\[Clarity secure\] build blocked:\n([\s\S]*)$/.exec(err.message)
    if (!m) return [{ message: err.message, line: err.loc?.line ?? null, compile: true }]
    return m[1].split('\n').map((l) => l.replace(/^\s*-\s*/, '')).filter(Boolean).map((message) => ({ message, line: lineOf(source, message) }))
  }
}

/** Subresource Integrity value of some bytes: 'sha256-…' (or sha384 / sha512). */
export function integrityOf(content, algorithm = 'sha256') {
  return `${algorithm}-${createHash(algorithm).update(content).digest('base64')}`
}

/**
 * Compile a component securely.
 * @param {string} source
 * @param {{ filename?: string, runtimePath?: string, mangle?: false | 'short' | 'opaque' }} [options]
 * @returns {{ code: string, redacted: { component, field }[], integrity: string, renamed: number }}
 * @throws {SecureBuildError} with .issues when the source breaks a rule
 */
export function secureCompile(source, { filename = 'input.clarity', runtimePath, mangle: style = false, ...rest } = {}) {
  const issues = checkSource(source, filename)
  if (issues.length) throw new SecureBuildError(filename, issues)
  const redacted = forbiddenFields(source, filename)
  let { code } = compile(source, { filename, secure: true, ...(runtimePath ? { runtimePath } : {}), ...rest })
  let renamed = 0
  if (style) ({ code, renamed } = mangle(code, { style }))
  return { code, redacted, integrity: integrityOf(code), renamed }
}

export class SecureBuildError extends Error {
  constructor(filename, issues) {
    super(`${filename}: ${issues.length} security issue${issues.length === 1 ? '' : 's'}\n` + issues.map((i) => `  ${i.line ? `line ${i.line}: ` : ''}${i.message}`).join('\n'))
    this.name = 'SecureBuildError'
    this.filename = filename
    this.issues = issues
  }
}

/** A manifest of files: { algorithm, files: { 'path': 'sha256-…' } }. `files` is { path: content }. */
export function buildManifest(files, algorithm = 'sha256') {
  const out = {}
  for (const [p, content] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) out[p] = integrityOf(content, algorithm)
  return { version: 1, algorithm, files: out }
}

/**
 * Compare files with a manifest. `files` is { path: content } of what is there now.
 * @returns {{ ok, changed: string[], missing: string[], added: string[] }}
 */
export function verifyManifest(manifest, files) {
  const changed = [], missing = [], added = []
  const algorithm = manifest.algorithm ?? 'sha256'
  for (const [p, want] of Object.entries(manifest.files ?? {})) {
    if (!(p in files)) missing.push(p)
    else if (integrityOf(files[p], algorithm) !== want) changed.push(p)
  }
  for (const p of Object.keys(files)) if (!(p in (manifest.files ?? {}))) added.push(p)
  return { ok: !changed.length && !missing.length, changed, missing, added }
}
