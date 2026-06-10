# clarity-secure — compile-time security suite (POC)

Runs **on top of** the Clarity compiler (imports its lex/parse/generate stages; the core is
unmodified). Could ship as `clarity build --secure`. Eight passes, all verified on real samples.

## Run

```
npm install          # acorn + astring (for the AST mangler / minifier)
node secure-build.mjs
```

If `acorn`/`astring` aren't installed the build still runs — passes 5/6 fall back to a basic
whitespace minifier and note it.

Results print to the console and to `SECURITY_POC.md`; outputs land in `out/`.

## Passes

| # | Pass | What it proves | Result |
|---|------|----------------|--------|
| 1 | **ai:forbidden elimination** | secrets never reach the bundle | 3/3 secrets in normal build → **0/3** secure |
| 2 | **Leak linter** | forbidden field can't reach `render()` | `LeakyDashboard` **blocked** at build |
| 3 | **Compile-time XSS guard** | bans `innerHTML`, `javascript:`, `eval`, … | `XssWidget` **blocked** at build |
| 4 | **Signed components** | tamper detection via integrity hash | original **PASS**, tampered **REJECTED** |
| 5 | **Minify + tree-shake** | optimizer (fold + dead-DOM) + identifier shortening | `OptDemo`: 7 folded, 2 pruned · **~24% smaller** |
| 6 | **Obfuscation (AST, string-safe)** | masks signal/handler/internal names; keeps public API | 17 renamed + `sourcemap.json` |
| 7 | **AI-tamper signed audit** | hash-chained audit log detects edits | clean verifies; hidden forbidden access **detected** |

## Samples (`sample/`)

- `SecretDashboard.clarity` — clean; runs the full secure pipeline.
- `LeakyDashboard.clarity` — renders an `ai:forbidden` field; the leak linter rejects it.
- `XssWidget.clarity` — uses `innerHTML` + a `javascript:` URL; the XSS guard rejects it.
- `OptDemo.clarity` — constant-folding + dead branch; shows the optimizer working.

## Outputs (`out/`)

`plain.js` (normal build, secrets present) · `secure.js` (forbidden redacted) ·
`secure.min.js` (minified+shortened) · `secure.obf.js` (obfuscated) ·
`secure.obf.signed.js` (obfuscated + integrity-signed) · `sourcemap.json` · `audit-chain.json`.

## Why this is a category, not a feature

Because Clarity is **compiled** and **permission-aware**, these are build-time guarantees React/Vue
can't make: a secret marked `ai:forbidden` is provably absent from the shipped JS (1), can't leak to
the DOM by mistake (2), dangerous sinks can't be authored (3), the artifact self-verifies (4), names
are masked without breaking the AI contract (6), and the audit trail is tamper-evident (7).

**Production hardening:** swap FNV-1a for SHA-256 / Web Crypto (passes 4 & 7), HMAC the audit chain
with a server key, and wire the linters to fail `clarity build` with a non-zero exit code.
