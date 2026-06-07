import { defineConfig } from 'vite';
import clarity from '@ozsarman/clarityjs/vite';

// Served at the root of a custom domain (wizucode.com) → base '/'.
// If you deploy under a GitLab Pages subpath instead (e.g. user.gitlab.io/repo/),
// set base to '/repo/'.
export default defineConfig({
  base: '/',
  plugins: [clarity({ scanPages: true })],
  build: {
    outDir: 'dist',
    target: 'es2020',
  },
});
