#!/usr/bin/env node
// clarity-ai verify <audit.json> [--key-env NAME] — check an exported audit chain.
import fs from 'node:fs'
import { verifyChain } from './verify.js'

const [command, file, ...rest] = process.argv.slice(2)
const flag = (name) => { const i = rest.indexOf('--' + name); return i >= 0 ? rest[i + 1] : undefined }
if (command !== 'verify' || !file) {
  console.log(`clarity-ai verify <audit.json> [--key-env NAME]

Checks an audit chain exported by attachSignedAudit().export(): every entry's hash against the one before it.
For an HMAC chain, give the name of the environment variable that holds the key (the key itself never goes on
the command line). Exits with 1 when the chain is broken, and says at which entry.`)
  process.exit(command ? 1 : 0)
}
const chain = JSON.parse(fs.readFileSync(file, 'utf8'))
const keyEnv = flag('key-env')
const key = keyEnv ? process.env[keyEnv] : undefined
if (keyEnv && !key) { console.error(`✗ ${keyEnv} is not set`); process.exit(1) }
if (!Array.isArray(chain) && chain.algorithm === 'HMAC-SHA256' && !key) { console.error('✗ this chain is HMAC-SHA256: pass --key-env with the variable that holds its key'); process.exit(1) }
const r = verifyChain(chain, { key })
const n = r.length
if (r.ok) { console.log(`✓ ${n} entries, unbroken${key ? ' (HMAC-SHA256)' : ' (SHA-256)'}`); process.exit(0) }
const at = (Array.isArray(chain) ? chain : chain.entries)[r.brokenAt]
console.log(`✗ broken at entry ${r.brokenAt} of ${n}${at ? `: ${at.type ?? '?'} ${at.component ?? ''} ${at.action ?? at.field ?? ''}`.trimEnd() : ' (entries after the last were removed)'}`)
process.exit(1)
