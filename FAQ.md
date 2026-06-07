# Frequently Asked Questions

---

**Q: Why a new framework? Don't we have enough already?**

Most frameworks were designed before AI assistants became programming collaborators. None of them have a concept of what an AI should or shouldn't read. Clarity.js is designed with AI as a first-class consumer of component state — `ai:readable`, `ai:actionable`, `ai:forbidden` are grammar-level constructs, not middleware.

---

**Q: How is this different from React?**

React uses a virtual DOM and JSX transform. Clarity uses fine-grained signals (like Solid.js) and compiles a custom DSL to vanilla DOM operations. There's no VDOM, no reconciler, no fiber scheduler. A signal change updates exactly the DOM nodes that depend on it — nothing more.

The key difference is the AI permission system and the fact that `.clarity` is its own language, not embedded JavaScript.

---

**Q: How is this different from Solid.js?**

Solid.js uses JSX as its syntax and signals as its reactive primitive — Clarity.js is spiritually close to Solid. The differences are:

- Clarity has a custom `.clarity` DSL that's simpler to read and parse (no JSX transform quirks)
- Clarity has built-in AI contract declarations
- Clarity generates clean, debuggable vanilla JS (Solid's compiler output is more optimized)

---

**Q: Is Clarity.js production-ready?**

Not yet. It's at v0.1.0 — the language and compiler are functional and tested, but the ecosystem (SSR, HMR, devtools, router) is still being built. The v1.0.0 milestone targets production readiness.

---

**Q: Does it work without a bundler?**

Yes. The runtime is plain ESM. For quick prototyping you can load it with `<script type="module">` in any modern browser. Vite is recommended for development.

---

**Q: What browsers are supported?**

Any modern browser with ES2020 support: Chrome 80+, Firefox 75+, Safari 13.1+, Edge 80+. The runtime uses `WeakRef`, `Set`, and optional chaining — no IE support.

---

**Q: Can I use TypeScript with Clarity.js?**

The compiler itself is plain ESM JavaScript. Your `.clarity` files are not TypeScript. However, you can generate `.d.ts` files for every component with `clarity types`, and the package ships with `types/index.d.ts` for the compiler/runtime API.

---

**Q: How does the AI permission system actually enforce anything?**

In v0.1.0 it's declarative — the `ai:forbidden` list is available at runtime via `contract.forbidden`, and by convention AI agents read this before acting. There is no hard runtime enforcement yet. True enforcement (throwing if an agent tries to read a forbidden value) is planned for v0.4.0.

---

**Q: How do signals compare to useState in React?**

React's `useState` is component-scoped and triggers a full component re-render. Clarity signals are fine-grained — only the specific DOM text node or attribute that reads the signal re-renders when it changes. This is more efficient and easier to reason about.

---

**Q: Can I use existing npm packages?**

Yes. The `import` statement is supported in `.clarity` files and compiled directly to an ESM import. Any ES module package works.

---

**Q: How do I escape `{ }` in JSX if I want to show literal braces?**

Use HTML entities in your text: `&#123;` for `{` and `&#125;` for `}`. Or wrap in a string literal: `{"{"}`.

---

**Q: Why is the package called `@ozsarman/clarityjs` and not `clarity`?**

`clarity` was already taken on npm. The package name is `@ozsarman/clarityjs`, the CLI command is `clarity`, and the framework is called "Clarity.js".

---

**Q: Who built this?**

Clarity.js was designed and implemented by Claude (Anthropic's AI assistant) in collaboration with Özdemir Sarman. The premise was: *"Build a UI framework designed for yourself and other AI assistants."* The AI permission system is the answer to that prompt.
