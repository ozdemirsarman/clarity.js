# clarity-secure — Security Suite POC results

Run 2026-06-10 · over `@ozsarman/clarityjs` 0.8.1 (passes run on the compiler's
lex/parse/generate output — the core is not modified).

```
=== clarity-secure — full security suite POC ===

[1] leak linter on SecretDashboard: clean ✓
[2] forbidden elimination: redacted 3 secrets → apiKey,dbPassword,sessionToken
    secrets in NORMAL build : 3 / 3
    secrets in SECURE build : 0 / 3
[5] optimizer on OptDemo (tree-shake/dead-DOM): folded 7 constants · pruned 2 dead nodes
    e.g. 60*60*1000 folded to 3600000: yes ✓
    minify+shorten: 3061 -> 2337 bytes, 882 gz (23.7% smaller)
[6] obfuscation (AST, string-safe): renamed 17 identifiers incl. signals/handlers; sourcemap → 17 entries
[4] signed component: integrity hash 165b7615
    verify original  : PASS ✓
    verify tampered  : REJECTED ✓

[2] leak linter on LeakyDashboard: BLOCKED ✓ — LeakyDashboard: ai:forbidden 'apiKey' is referenced in render() — the secret would reach the DOM
[3] XSS guard on XssWidget: BLOCKED ✓ — dangerous DOM sink: assignment to innerHTML; javascript: URL literal
    XSS guard on SecretDashboard: clean ✓

[7] AI-tamper signed audit: built 5 chained entries · verify OK ✓
    after hiding the forbidden access (entry 3): TAMPER DETECTED ✓ at entry 3
```

## What each pass does

**1 · ai:forbidden elimination.** Forbidden `state` initializers are redacted at the AST level before
code generation, so secrets never exist in the bundle. Measured: 3/3 secrets in a normal
build, **0/3** in the secure build.

**2 · Leak linter.** A compile-time error if an `ai:forbidden` field is referenced in `render()` (or also
listed `ai:readable`). `SecretDashboard` passes; `LeakyDashboard` is **blocked** before it can ship.

**3 · Compile-time XSS guard.** Rejects `innerHTML`/`outerHTML` assignment, `insertAdjacentHTML`,
`document.write`, `eval`, `new Function`, and `javascript:` URL literals. `XssWidget` is **blocked**;
`SecretDashboard` passes. (Clarity already auto-escapes interpolations and guards URL attributes at
runtime; this pass bans the escape hatches at build time.)

**4 · Signed components.** Each build embeds an integrity hash (FNV-1a here — swap for SHA-256 / Web
Crypto in production). `__verifyIntegrity(srcText)` re-hashes the shipped module and throws on
mismatch. Demonstrated: original **PASS**, tampered **REJECTED**. In the browser the host passes its
own `<script>` text to `__verifyIntegrity`.

**5 · Minify + tree-shake.** Uses the compiler's optimizer (`optimize:true` → constant folding +
dead-DOM pruning), then an AST identifier-shortening + compact-print pass (acorn + astring).

**6 · Obfuscation.** String-safe AST mangler renames locally-declared names — **including signals,
computeds, actions/handlers and internal temps** — to opaque `_0x..` names, while preserving imports,
exported component names, object/property keys, member names and string literals. An optional
**sourcemap** (`out/sourcemap.json`) records the original→mangled mapping. Verified: mangled output
still mounts and behaves identically (checked in jsdom).

**7 · AI-tamper signed audit.** `getAIAuditLog()` entries are wrapped in a **hash chain** (each entry's
hash includes the previous one), making the log tamper-evident: editing or deleting any past entry —
e.g. an attacker hiding a forbidden-access attempt — breaks verification at that index. Demonstrated:
clean chain verifies; a tampered chain is **detected**. (FNV-1a here; use SHA-256 / HMAC with a server
key in production.)

## How it ships

```
clarity build --secure  →  lint(forbidden) → lint(xss) → compile{optimize}
                           → stripForbidden → generate → minify → obfuscate → sign
```
Any lint failure aborts the build. Output files are in `out/`.
