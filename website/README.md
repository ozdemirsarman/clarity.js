# Clarity.js website

The official site for Clarity.js — **written in Clarity.js itself** and bundled
with Vite. It doubles as the framework's largest real-world example (dogfooding).

- File-based routing via `pages/` (`scanPages` Vite plugin → `virtual:clarity-pages`)
- Shared `.clarity` components in `components/`
- Code samples kept as plain strings in `src/snippets.js`, rendered by `CodeBlock`
- Design system in `src/styles.css`

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
```

## Build

```bash
npm run build    # → dist/
npm run preview
```

## Deploy

GitLab Pages + the clarity-js.com custom domain. See [DEPLOY.md](./DEPLOY.md).

## Structure

```
pages/                 # file-based routes
  index.clarity        # landing  (/)
  examples.clarity     # /examples  (live counter)
  not-found.clarity    # 404
  docs/
    index.clarity      # /docs
    getting-started.clarity
    reactivity.clarity
    components.clarity
    routing.clarity
    data.clarity
    server-actions.clarity
    styling.clarity
    testing.clarity
    api.clarity
components/             # Nav, Footer, CodeBlock, DocsSidebar
src/                    # main.js, styles.css, snippets.js
```
