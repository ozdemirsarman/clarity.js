import { defineConfig } from 'vite'
import clarity from '@ozsarman/clarityjs/vite'

// One file, dist/main.js, built by Clarity's own compiler through its Vite plugin.
export default defineConfig({
  plugins: [clarity()],
  define: { 'process.env.NODE_ENV': '"production"' },
  resolve: { conditions: ['browser', 'production'] },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    modulePreload: false,
    minify: 'esbuild',
    rollupOptions: { input: 'src/main.js', output: { format: 'es', entryFileNames: 'main.js', inlineDynamicImports: true } },
  },
})
