// Module hooks for `clarity mcp --make`'s clarity_run: .clarity files are compiled as they are imported (for the
// server: server components in full), against this package's own runtime, so what is rendered and what renders
// it share one runtime. Stylesheets and pictures become empty modules. A run's files carry its number in their
// address (?clarity-run=N), and so do the project's files they import: each run sees the files as they are now.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

let runtime = null;
let compile = null;
const ASSET = /\.(css|scss|sass|less|styl|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|mp3|wav|ogg|mp4|webm|glb|gltf|hdr|ktx2)$/i;
const RUN = /[?&]clarity-run=(\d+)/;
const OWN = new URL('./', import.meta.url).href;           // Clarity's own files: never made again

export function initialize(data) { runtime = data?.runtime ?? null; }

export async function resolve(specifier, context, next) {
  // Clarity itself is this package, whoever imports it: one runtime for what is rendered and what renders it
  const own = specifier === '@ozsarman/clarityjs' || specifier.startsWith('@ozsarman/clarityjs/');
  const r = await next(specifier, own ? { ...context, parentURL: import.meta.url } : context);
  const run = context.parentURL && RUN.exec(context.parentURL);
  if (run && r.url.startsWith('file:') && !r.url.includes('/node_modules/') && !r.url.startsWith(OWN) && !RUN.test(r.url)) {
    return { ...r, url: r.url + (r.url.includes('?') ? '&' : '?') + 'clarity-run=' + run[1] };
  }
  return r;
}

export async function load(url, context, next) {
  const bare = url.split('?')[0];
  if (bare.startsWith('file:') && bare.endsWith('.clarity')) {
    compile ??= (await import('./index.js')).compile;
    const file = fileURLToPath(bare);
    const out = compile(await readFile(file, 'utf8'), { filename: file, runtimePath: runtime ?? new URL('./runtime.js', import.meta.url).href, serverComponents: 'server' });
    return { format: 'module', source: out.code, shortCircuit: true };
  }
  if (bare.startsWith('file:') && ASSET.test(bare)) return { format: 'module', source: 'export default ' + JSON.stringify(bare) + ';', shortCircuit: true };
  return next(url, context);
}
