# @clarity-js/backend

A Clarity.js app's server and its back ends — **WizuDB** (SQL) and **AIPL** (an HTTP service
written in AIPL). No dependencies; Node 18+, Deno, Bun and edge runtimes with `fetch`.

```bash
npm i @clarity-js/backend
```

## WizuDB

WizuDB is reached over its HTTP API (`wizudb start my.wdb --http 127.0.0.1:7433 --api-key …`).

```js
import { connectWizuDB, sql } from '@clarity-js/backend/wizudb'

const db = connectWizuDB({ url: 'http://127.0.0.1:7433', key: process.env.WIZUDB_KEY })

const users = await db.sql`SELECT id, name FROM users WHERE age > ${age} ORDER BY id`
users[0].name                 // rows are objects; users.columns and users.rows as WizuDB sent them

await db.query('UPDATE users SET name = ? WHERE id = ?', ['Ada', 1])
const one = await db.one('SELECT * FROM users WHERE id = ?', [1])      // or null

await db.transaction(async (tx) => {          // commits when it returns, rolls back when it throws
  await tx.sql`UPDATE stock SET n = n - ${qty} WHERE sku = ${sku}`
  await tx.sql`INSERT INTO orders (sku, qty) VALUES (${sku}, ${qty})`
})                                            // "database busy" is tried again (retries: 2)

const where = sql`age > ${18}`                // a piece to put into another statement
await db.sql`SELECT * FROM ${db.id(table)} WHERE ${where}`   // id() checks a name; unsafe() is text as it is
```

**Values are never code.** WizuDB's HTTP API takes SQL text and has no bound values yet, so every
`${…}` and `?` is written as a literal WizuDB's own lexer reads back exactly:

| Value | Written as |
| --- | --- |
| text | `'…'` with `''` for a quote **and `\\` for a backslash** — WizuDB reads a backslash before a quote as part of the string, so doubling quotes alone would let a crafted value end the string early |
| number | digits without an exponent (WizuDB's lexer has none); a negative in brackets; past 2⁵³ pass a `BigInt` |
| `true` / `false` / `null` | `TRUE` / `FALSE` / `NULL` |
| `Date` | its epoch second (`TIMESTAMP`) |
| a list or a plain object | its JSON text (`JSON` / `JSONB` columns) |

A `?` inside a quoted text, a quoted name or a comment is not a place for a value. The tests run
every one of these against a real WizuDB.

**It refuses to run in a page.** SQL is the server's business: a page asks the server (a server
action, an event on the event line), and the server asks WizuDB. `allowBrowser: true` is for a local
tool that knows what it does.

## AIPL

An AIPL program declares its API in a `service` block, and `aipl api file.aipl --json` describes
it. From that description you get a client whose functions are the routes:

```js
import { aiplClient } from '@clarity-js/backend/aipl'
import description from './users.api.json' with { type: 'json' }     // aipl api users.aipl --json

const api = aiplClient(description, { url: 'http://127.0.0.1:8080' })
const ada  = await api.postUsers({ user: { name: 'Ada', email: 'ada@example.com', age: null } })
const same = await api.getUsersById({ id: ada.id })
await api.call('GET /users', { limit: 10 })                           // or by method and path

for await (const step of api.stream('POST /scan', { … })) render(step)  // a `returns stream<T>` route
```

- Inputs go where the route takes them — `path`, `query`, `header` (`x_api_key` is the header
  `x-api-key`, as AIPL names it), `cookie`, `body` (the JSON body is the value itself), `form`.
- They are checked against the route's AIPL types (`number`, `text`, `bool`, `option<T>`,
  `list<T>`, `map<K,V>`, the service's own types) **before anything is sent**; an input the route
  does not take is refused, as AIPL would refuse it. `check: false` leaves it all to the server.
- AIPL's error body (`{"error":{"code","message","fields"}}`) comes back as an `AIPLError` with
  `status`, `code` and `fields`. A stream that ends with `event: error` throws it too.
- Route names: `GET /users/{id}` → `getUsersById`, `POST /users` → `postUsers`, `GET /` → `getRoot`.

From a running server — `await connectAIPL({ url })` reads its `/openapi.json`.

Written once into your app, with types:

```bash
npx clarity-backend aipl users.aipl --out src/api.js     # runs `aipl api users.aipl --json` (AIPL_BIN picks the aipl)
npx clarity-backend aipl http://127.0.0.1:8080 --out src/api.js
```

`src/api.js` holds the description and one function per route; `src/api.d.ts` the service's types
and each route's inputs and answer.

## With a Clarity app

On the server — a server action, a page's `loader()`, an event handler on the event line:

```js
import { defineServerAction } from '@ozsarman/clarityjs/server-actions'
import { db } from './db.js'            // connectWizuDB(…) once
import { getUsersById } from './api.js' // written by clarity-backend

export const rename = defineServerAction('rename', async ({ id, name }) => {
  await db.query('UPDATE users SET name = ? WHERE id = ?', [name, id])
  return getUsersById({ id })
})
```
