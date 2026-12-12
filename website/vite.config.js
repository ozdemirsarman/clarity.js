import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import clarity from '@ozsarman/clarityjs/vite';

// The site uses the component library from this repository, as it is built for npm
// (packages/clarity-ui/dist: `node scripts/build-ui.mjs`). A project of your own just installs it.
const ui = (file) => fileURLToPath(new URL(`../packages/clarity-ui/${file}`, import.meta.url));
// The scene editor (/editor) draws with @clarity-js/gl from this repository's sources, as the showcase scenes do.
const gl = (file) => fileURLToPath(new URL(`../packages/clarity-gl/src/${file}`, import.meta.url));

// Served at the root of a custom domain (clarity-js.com) → base '/'.
// If you deploy under a GitLab Pages subpath instead (e.g. user.gitlab.io/repo/),
// set base to '/repo/'.
export default defineConfig({
  base: '/',
  plugins: [clarity({ scanPages: true })],
  resolve: {
    alias: [
      { find: /^@clarity-js\/ui\/styles\.css$/, replacement: ui('styles.css') },
      { find: /^@clarity-js\/ui$/, replacement: ui('dist/index.js') },
      { find: /^@clarity-js\/gl\/webgpu$/, replacement: gl('webgpu.js') },
      { find: /^@clarity-js\/gl$/, replacement: gl('index.js') },
      { find: /^@clarity-js\/charts\/maps\/(world|turkey)$/, replacement: fileURLToPath(new URL('../packages/clarity-charts/maps/$1.js', import.meta.url)) },
      { find: /^@clarity-js\/charts$/, replacement: fileURLToPath(new URL('../packages/clarity-charts/src/index.js', import.meta.url)) },
      { find: /^@clarity-js\/engine\/view$/, replacement: fileURLToPath(new URL('../packages/clarity-engine/src/view.js', import.meta.url)) },
      { find: /^@clarity-js\/engine\/editor$/, replacement: fileURLToPath(new URL('../packages/clarity-engine/src/editor.js', import.meta.url)) },
      { find: /^@clarity-js\/engine$/, replacement: fileURLToPath(new URL('../packages/clarity-engine/src/index.js', import.meta.url)) },
    ],
    dedupe: ['@ozsarman/clarityjs'],      // the library and the site share one runtime
  },
  server: { fs: { allow: ['..'] } },
  build: {
    outDir: 'dist',
    target: 'es2020',
  },
});
