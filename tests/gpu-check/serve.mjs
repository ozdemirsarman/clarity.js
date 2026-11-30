#!/usr/bin/env node
// The lab (tests/gpu-check/app), served the way a developer serves an application: by Vite's dev
// server with Clarity's plugin, with the packages taken from this repository.
//
//   node tests/gpu-check/serve.mjs            serve it and say where (Ctrl+C stops it)
//   node tests/gpu-check/serve.mjs 5199 dir   on that port, and a copy of it kept in another folder
//   import { serveLab } from './serve.mjs'    in a test: const lab = await serveLab(); … await lab.close()

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const LAB = path.join(ROOT, 'tests/gpu-check/app');
const VITE = path.join(ROOT, 'website/node_modules/vite/dist/node/index.js');

/** Whether Vite is here to serve it with (it is installed with the website: npm install in website/). */
export const canServe = () => fs.existsSync(VITE);

export async function serveLab({ root = LAB, port = 0 } = {}) {
  const { createServer } = await import(pathToFileURL(VITE).href);
  const clarity = (await import(pathToFileURL(path.join(ROOT, 'src/vite-plugin.js')).href)).default;
  const server = await createServer({
    configFile: false, root, logLevel: 'error', clearScreen: false,
    plugins: [clarity()],
    resolve: { alias: [
      { find: '@clarity-js/gl/hot', replacement: path.join(ROOT, 'packages/clarity-gl/src/hot.js') },
      { find: '@clarity-js/gl/webgpu', replacement: path.join(ROOT, 'packages/clarity-gl/src/webgpu.js') },
      { find: '@clarity-js/gl', replacement: path.join(ROOT, 'packages/clarity-gl/src/index.js') },
      { find: /^@ozsarman\/clarityjs\/(.+)$/, replacement: path.join(ROOT, 'src') + '/$1.js' },
    ] },
    server: { port, host: '127.0.0.1', strictPort: port !== 0, allowedHosts: true, fs: { strict: false }, hmr: { overlay: false } },      // any name for it: a test opens it by one that is not localhost
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  await server.listen();
  return { url: `http://127.0.0.1:${server.httpServer.address().port}/`, close: () => server.close() };
}

if (process.argv[1] && fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(fileURLToPath(import.meta.url))) {      // (a folder may be reached by another name: /tmp on a Mac)
  if (!canServe()) { console.error('Vite is not installed in website/ (npm install there)'); process.exit(1); }
  const lab = await serveLab({ port: Number(process.argv[2]) || 5199, root: process.argv[3] ? path.resolve(process.argv[3]) : LAB });
  console.log(`the lab: ${lab.url}   (?case=broken-file, broken-mark, unfed, tint, two, named, never, pin, restless)`);
}
