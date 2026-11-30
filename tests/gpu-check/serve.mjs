#!/usr/bin/env node
// The lab (tests/gpu-check/app), served the way a developer serves an application: by Vite's dev
// server with Clarity's plugin, with the packages taken from this repository.
//
//   node tests/gpu-check/serve.mjs            serve it and say where (Ctrl+C stops it)
//   node tests/gpu-check/serve.mjs 5199 dir   on that port, and a copy of it kept in another folder
//   import { serveLab } from './serve.mjs'    in a test: const lab = await serveLab(); … await lab.close()
//   import { buildLab } from './serve.mjs'    the same lab as a build: const built = await buildLab(dir); … await built.close()

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const LAB = path.join(ROOT, 'tests/gpu-check/app');
const VITE = path.join(ROOT, 'website/node_modules/vite/dist/node/index.js');

/** Whether Vite is here to serve it with (it is installed with the website: npm install in website/). */
export const canServe = () => fs.existsSync(VITE);

// the packages of this repository, by the names an application imports them with
const HERE = { alias: [
  { find: '@clarity-js/gl/hot', replacement: path.join(ROOT, 'packages/clarity-gl/src/hot.js') },
  { find: '@clarity-js/gl/webgpu', replacement: path.join(ROOT, 'packages/clarity-gl/src/webgpu.js') },
  { find: '@clarity-js/gl', replacement: path.join(ROOT, 'packages/clarity-gl/src/index.js') },
  { find: /^@ozsarman\/clarityjs\/(.+)$/, replacement: path.join(ROOT, 'src') + '/$1.js' },
] };

export async function serveLab({ root = LAB, port = 0 } = {}) {
  const { createServer } = await import(pathToFileURL(VITE).href);
  const clarity = (await import(pathToFileURL(path.join(ROOT, 'src/vite-plugin.js')).href)).default;
  const server = await createServer({
    configFile: false, root, logLevel: 'error', clearScreen: false,
    plugins: [clarity()],
    resolve: HERE,
    server: { port, host: '127.0.0.1', strictPort: port !== 0, allowedHosts: true, fs: { strict: false }, hmr: { overlay: false } },      // any name for it: a test opens it by one that is not localhost
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  await server.listen();
  return { url: `http://127.0.0.1:${server.httpServer.address().port}/`, close: () => server.close() };
}

/**
 * The lab built the way an application is built for its visitors (vite build), and that build served.
 * `files` are the scripts of the build, by name, with their text.
 */
export async function buildLab(outDir, { root = LAB } = {}) {
  const { build, preview } = await import(pathToFileURL(VITE).href);
  const clarity = (await import(pathToFileURL(path.join(ROOT, 'src/vite-plugin.js')).href)).default;
  await build({ configFile: false, root, logLevel: 'error', plugins: [clarity()], resolve: HERE, build: { outDir, emptyOutDir: true } });
  const server = await preview({ configFile: false, root, logLevel: 'error', build: { outDir }, preview: { port: 0, host: '127.0.0.1' } });
  const assets = path.join(outDir, 'assets');
  const files = fs.readdirSync(assets).filter((f) => f.endsWith('.js')).map((name) => ({ name, text: fs.readFileSync(path.join(assets, name), 'utf8') }));
  return { url: `http://127.0.0.1:${server.httpServer.address().port}/`, files, close: () => new Promise((done) => server.httpServer.close(() => done())) };
}

if (process.argv[1] && fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(fileURLToPath(import.meta.url))) {      // (a folder may be reached by another name: /tmp on a Mac)
  if (!canServe()) { console.error('Vite is not installed in website/ (npm install there)'); process.exit(1); }
  const lab = await serveLab({ port: Number(process.argv[2]) || 5199, root: process.argv[3] ? path.resolve(process.argv[3]) : LAB });
  console.log(`the lab: ${lab.url}   (?case=broken-file, broken-mark, unfed, tint, two, named, never, pin, restless, reload)`);
}
