# @clarity-js/ai

The agent's side of [Clarity.js](https://clarity-js.com) AI contracts. A component says what agents may read,
call and never touch:

```
component Till() {
  state items = []
  state total = 0
  ai:readable   = [items]
  ai:actionable = [addItem]
  ai:forbidden  = [total]
  …
}
```

The runtime enforces it — an agent's action that writes `total`, even indirectly, is refused — and records every
read, action and refused attempt. This package is the programmatic way in, and the way to keep that record so it
can be trusted:

- find components and read and act through their contracts;
- group actions, follow the audit as it happens, stream it to a socket or a logger;
- keep it as a **tamper-evident chain**: each entry hashed (SHA-256) with the one before it, or signed with
  HMAC-SHA256 when you give a key — editing, reordering, inserting or removing an entry breaks it, and says where;
- verify a chain on the server (`@clarity-js/ai/verify`, no page runtime) or with `npx clarity-ai verify`.

No dependencies; the hashes are computed in the package, synchronously, the same in browsers, workers and Node.

```sh
npm install @clarity-js/ai
```

## Act

```js
import { ClarityAI } from '@clarity-js/ai'

const ai = new ClarityAI()
ai.discover()                         // every mounted component with a contract
const till = ai.find('Till')
till.snapshot()                       // { items: [...] }
till.act('addItem', 'tea')
ai.batch(() => { till.act('addItem', 'cake'); till.act('addItem', 'tea') })   // one audit entry
ai.onAction((entry) => console.log(entry.type, entry.component, entry.action ?? entry.field))
ai.destroy()
```

## Keep the audit

```js
import { attachSignedAudit } from '@clarity-js/ai'

const audit = attachSignedAudit({ key: sessionKeyFromServer })   // no key: plain SHA-256
// … agents work …
audit.verify()                        // { ok: true, brokenAt: -1, length: 12 }
await fetch('/audit', { method: 'POST', body: JSON.stringify(audit.export()) })
```

```js
// on the server
import { verifyChain } from '@clarity-js/ai/verify'
const { ok, brokenAt } = verifyChain(await request.json(), { key: sessionKey })
```

```sh
AUDIT_KEY=… npx clarity-ai verify audit.json --key-env AUDIT_KEY
# ✗ broken at entry 7 of 12: forbidden_write Till total
```

Where the key lives decides what the chain proves. Kept on the server (a key per session, verified there), it
proves the page's record was not changed by anyone without the key. Kept only in the page, it still catches an
agent that edits the log, but not the page's own code.

Every field of an entry is hashed (sorted keys, `undefined` and functions left out), so arguments and values
cannot be changed unseen. `setHasher(fn)` swaps in your own signer; `canonical(entry)` is the exact text hashed.

## Stream

`ai.stream(send, { replay, filter })`, `ai.connect(url, onEntry)` in the page and
`attachAuditStreamToServer(wss)` on a WebSocket server carry the audit live — the core's `ai-stream`, re-exported.

## License

MIT
