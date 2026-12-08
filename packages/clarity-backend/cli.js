#!/usr/bin/env node
// clarity-backend — write the client of an AIPL service as a module of your app.
//
//   npx clarity-backend aipl users.aipl --out src/api.js           runs `aipl api users.aipl --json`
//   npx clarity-backend aipl users.api.json --out src/api.js       a description written before
//   npx clarity-backend aipl http://127.0.0.1:8080 --out src/api.js   a running server's /openapi.json
//     --url http://127.0.0.1:8080    the address the client calls (default: the service's own port)
//
// It writes src/api.js (the description and one function per route) and src/api.d.ts (the
// service's types and each route's inputs and answer). AIPL_BIN picks the aipl to run.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { clientModule, clientTypes, fromOpenAPI, routesOf } from './aipl.js'

const [cmd, source, ...rest] = process.argv.slice(2)
const opt = (name) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : null }
const usage = 'usage: clarity-backend aipl <file.aipl | description.json | http://host:port> [--out src/api.js] [--url http://host:port]'

if (cmd !== 'aipl' || !source) { console.error(usage); process.exit(cmd === '--help' || cmd === '-h' ? 0 : 2) }

async function read() {
  if (/^https?:\/\//.test(source)) {
    const res = await fetch(source.replace(/\/+$/, '') + '/openapi.json')
    if (!res.ok) throw new Error(`${source}/openapi.json answered ${res.status}`)
    return fromOpenAPI(await res.json())
  }
  if (source.endsWith('.json')) return JSON.parse(fs.readFileSync(source, 'utf8'))
  const bin = process.env.AIPL_BIN || 'aipl'
  try {
    return JSON.parse(execFileSync(bin, ['api', source, '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }))
  } catch (e) {
    throw new Error(e.code === 'ENOENT' ? `${bin} is not installed here (AIPL_BIN picks another, or pass the JSON \`aipl api ${source} --json\` prints)` : String(e.stderr || e.message).trim())
  }
}

try {
  const description = await read()
  const out = opt('--out') ?? 'src/api.js'
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true })
  fs.writeFileSync(out, clientModule(description, { url: opt('--url') }))
  fs.writeFileSync(out.replace(/\.m?js$/, '') + '.d.ts', clientTypes(description))
  const routes = routesOf(description)
  console.log(`✓ ${out}: ${routes.length} route(s) of "${description.service ?? 'service'}" — ${routes.map((r) => r.name).join(', ')}`)
} catch (e) {
  console.error(`clarity-backend: ${e.message}`)
  process.exit(1)
}
