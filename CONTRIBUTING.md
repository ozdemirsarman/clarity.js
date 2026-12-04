# Contributing to Clarity.js

Thank you for your interest in contributing! This document covers everything you need to get started.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Making Changes](#making-changes)
- [Commit Conventions](#commit-conventions)
- [Pull Request Process](#pull-request-process)
- [Reporting Issues](#reporting-issues)

---

## Code of Conduct

This project follows the [Contributor Covenant Code of Conduct](./CODE_OF_CONDUCT.md). By participating, you agree to uphold these standards.

---

## Development Setup

**Requirements:** Node.js 18+, npm 9+

```bash
# Clone the repo
git clone https://github.com/ozdemirsarman/clarity.js.git
cd clarity-js

# Install dependencies
npm install

# Run the test suite
npm test

# Run tests in watch mode (re-runs on file changes)
node --watch tests/run.js
```

### Optional: ESLint Plugin Development

The ESLint plugin lives in `packages/eslint-plugin-clarity/`. It has no extra dependencies beyond Node.js.

```bash
# Test the plugin rules in isolation
node tools/eslint-plugin/index.js
```

---

## Project Structure

```
clarity-js/
├── src/
│   ├── index.js          # Public API entry point (re-exports everything)
│   ├── compiler.js       # .clarity DSL → JS compiler
│   ├── runtime.js        # signal(), computed(), effect(), batch()
│   ├── async-state.js    # createQuery(), createMutation(), cache
│   ├── devtools.js       # In-page DevTools overlay
│   ├── hydrate.js        # hydrateRoot() — SSR → client handoff
│   └── ssr.js            # renderToString / renderToStringAsync
├── packages/
│   └── clarity-ssr/      # @clarity-js/ssr — Express & Fastify integrations
├── tools/
│   └── eslint-plugin/    # eslint-plugin-clarity
│       ├── index.js
│       └── rules/
│           ├── missing-cleanup.js
│           └── stale-signal.js
├── types/
│   └── index.d.ts        # TypeScript declarations for the public API
├── tests/
│   └── run.js            # Single-file test runner (no framework needed)
├── docs/                 # Documentation site (static HTML)
│   ├── index.html
│   ├── playground.html
│   ├── assets/style.css
│   ├── guide/
│   └── api/
└── examples/             # Example applications
```

---

## Making Changes

### 1. Branch off `main`

```bash
git checkout -b feat/my-feature
# or
git checkout -b fix/issue-42
```

Use the prefix that matches your change type (see [Commit Conventions](#commit-conventions)).

### 2. Write code + tests

Every new feature or bug fix **must** include a corresponding test in `tests/run.js`. The test runner is a single file with zero dependencies — look at the existing pattern and add a new `test()` block.

### 3. Make sure tests pass

```bash
npm test
```

All tests must pass before opening a PR. The CI pipeline will reject failing test suites.

### 4. TypeScript declarations

If you add or change a public API, update `types/index.d.ts` accordingly. We don't auto-generate types — they are maintained by hand to stay minimal and readable.

---

## Commit Conventions

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <short summary>

[optional body]

[optional footer(s)]
```

### Types

| Type | When to use |
|------|-------------|
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation only changes |
| `refactor` | Code change that neither fixes a bug nor adds a feature |
| `test` | Adding or fixing tests |
| `chore` | Build system, CI, dependency updates |
| `perf` | Performance improvements |

### Scope (optional but encouraged)

Use the package/module affected: `compiler`, `runtime`, `async-state`, `devtools`, `ssr`, `types`, `docs`, `eslint-plugin`.

### Examples

```
feat(async-state): add refetchOnMount option to createQuery
fix(compiler): handle nested <when> with empty <else>
docs(guide): add SSR section to getting-started page
test(runtime): add batch() edge case for nested calls
chore: upgrade to Node 22 in CI matrix
```

---

## Pull Request Process

1. **Open an issue first** for non-trivial changes so we can discuss the approach before you invest time writing code.
2. Keep PRs focused — one feature or fix per PR. If you fix a bug while adding a feature, split them into two PRs.
3. Fill out the [PR template](.github/PULL_REQUEST_TEMPLATE.md) completely.
4. Make sure CI passes (tests + type check if applicable).
5. Request a review from a maintainer.
6. PRs are squash-merged into `main`.

---

## Reporting Issues

Use the GitHub issue tracker. Please fill out the relevant template:

- **Bug Report** — for unexpected behavior or crashes
- **Feature Request** — for ideas or proposed API changes

Before opening a new issue, search existing issues to avoid duplicates.

---

## Questions?

Open a [GitHub issue](https://github.com/ozdemirsarman/clarity.js/issues) — Issues are for bugs and feature proposals, Discussions are for questions and general conversation.
