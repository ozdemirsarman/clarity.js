#!/usr/bin/env node
// build-demos.mjs — rebuilds the self-contained showcase demos served at /demos/*.html.
//
//   cd website && npm run build:demos
//
// For each demo: compile website/demos-src/src/<Name>.clarity with the repo's compiler,
// bundle runtime + helpers + component with esbuild (tree-shaken, one ES module), and
// write website/public/demos/<Name>.html with styles.css inlined. The pages need no
// other files; only AnalyticsDashboard loads its chart libraries from a CDN, and demos
// marked `split` (the 3D ones) are minified into a hashed file in public/demos/<Name>/.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { compile } from '../../src/index.js';
import { VERSION } from '../../src/version.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC_ROOT = path.resolve(here, '../demos-src');
const OUT_DIR = path.resolve(here, '../public/demos');
const RUNTIME = path.resolve(here, '../../src/runtime.js');
const REPO_SRC = path.resolve(here, '../../src');
const GL_PKG = path.resolve(here, '../../packages/clarity-gl/src/index.js');

const CHART_LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js',
  'https://cdn.jsdelivr.net/npm/apexcharts@3.49.0/dist/apexcharts.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/echarts/5.5.0/echarts.min.js',
];

export const DEMOS = [
  { name: 'OpsDashboard',       title: 'Ops Dashboard — pure Clarity' },
  { name: 'ShopCart',           title: 'Live Cart — e-commerce' },
  { name: 'UIKit',              title: 'UI Kit — core components' },
  { name: 'FormBuilder',        title: 'Form Builder' },
  { name: 'KanbanBoard',        title: 'Kanban — drag & drop' },
  { name: 'RealtimeBoard',      title: 'Realtime — multi-tab' },
  { name: 'ChatStream',         title: 'Chat — streaming' },
  { name: 'AIAgentConsole',     title: 'AI Agent — permission boundary', webmcp: true },
  { name: 'AnalyticsDashboard', title: 'Analytics — Chart.js/Apex/ECharts', libs: CHART_LIBS },
  // the 3D demos: drawn by Clarity's own renderer (packages/clarity-gl), minified into one file each
  { name: 'OrbRun',             title: 'Orb Run — 3D game (Clarity.js, own renderer)', fullBleed: true, split: true },
  { name: 'CoralLight',         title: 'Coral Light — an underwater game (Clarity.js, own renderer)', fullBleed: true, split: true },
  { name: 'Serpentine',         title: 'Serpentine — eight snakes, one living knot (Clarity.js, own renderer)', fullBleed: true, split: true },
  { name: 'Lightkeeper',        title: 'Lightkeeper — keep the light, bring the boats home (Clarity.js, own renderer)', fullBleed: true, split: true },
  { name: 'Dustup',             title: 'Dustup — lose them in your own dust (Clarity.js, own renderer)', fullBleed: true, split: true },
  { name: 'TeaStorm',           title: 'Storm in a Tea Glass — four kinds of weather in one glass of tea (Clarity.js, own renderer)', fullBleed: true, split: true },
  { name: 'Lagoon',             title: 'The Lagoon Wakes — feed the smallest, see who comes (Clarity.js, own renderer)', fullBleed: true, split: true },
  { name: 'ZoaGarden',          title: 'Zoa Garden — a reef tank at night: feed it, touch it, turn the light blue (Clarity.js, own renderer)', fullBleed: true, split: true },
  { name: 'LanternNight',       title: 'Lantern Night — paper lanterns afloat on a lake, every one a real light (Clarity.js, own renderer, manyLamps)', fullBleed: true, split: true },
  { name: 'ToyChest',           title: 'Toy Chest — tip out the toys, topple a tower, tidy up (Clarity.js, own renderer, own physics)', fullBleed: true, split: true },
  { name: 'WindmillLane',       title: 'Windmill Lane — drive a cart through a farm gate, turn up the wind (Clarity.js, own renderer, own physics: joints, a car, cloth)', fullBleed: true, split: true },
  { name: 'TicketHall',         title: 'Ticket Hall — a departures board and a ticket machine drawn into the scene (Clarity.js, own renderer, HTML-in-Canvas)', fullBleed: true, split: true },
  { name: 'EffectsLab',         title: 'Effects Lab — switch each effect off, compare and measure it (Clarity.js, own renderer, with its devtools)', fullBleed: true, split: true },
  // not a demo: a page that says what a browser makes of the renderer's WebGPU side (it opens the worlds above with ?gpu)
  { name: 'GpuCheck',           title: 'WebGPU check — what this browser makes of the renderer (Clarity.js)', split: true, tool: true },
  // nor is this: a ring of lanterns to take into a headset, and a report of what the headset made of it
  { name: 'XrCheck',            title: 'WebXR check — a scene in your headset (Clarity.js)', split: true, tool: true },
];

// esbuild plugin: `./clarity-runtime.js` (what compiled components and the helpers import)
// resolves to the repo runtime, and `.clarity` files are compiled on load.
const clarityPlugin = {
  name: 'clarity',
  setup(build) {
    build.onResolve({ filter: /(^|\/)clarity-runtime(\.js)?$/ }, () => ({ path: RUNTIME }));
    // The framework's own subpath exports and the 3D package resolve to this repo.
    build.onResolve({ filter: /^@ozsarman\/clarityjs(\/[\w-]+)?$/ }, (args) => {
      const sub = args.path.split('/')[2] ?? 'index';
      return { path: sub === 'runtime' ? RUNTIME : path.join(REPO_SRC, sub + '.js') };
    });
    build.onResolve({ filter: /^@clarity-js\/gl$/ }, () => ({ path: GL_PKG }));
    build.onResolve({ filter: /^@clarity-js\/gl\/webgpu$/ }, () => ({ path: path.join(path.dirname(GL_PKG), 'webgpu.js') }));
    build.onLoad({ filter: /\.clarity$/ }, async (args) => {
      const source = await fs.promises.readFile(args.path, 'utf8');
      const filename = path.basename(args.path);
      try {
        const { code } = compile(source, { filename, runtimePath: './clarity-runtime.js' });
        return { contents: code, loader: 'js', resolveDir: path.dirname(args.path) };
      } catch (err) {
        // ParseError messages already carry line, column, a source snippet and a hint.
        return { errors: [{ text: err.message }] };
      }
    });
  },
};

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function buildDemo(demo, css) {
  const entry = path.join(SRC_ROOT, 'src', `${demo.name}.clarity`);
  const assetsDir = path.join(OUT_DIR, demo.name);
  const result = await esbuild.build({
    stdin: {
      contents: [
        `import { mount } from './clarity-runtime.js';`,
        `import { ${demo.name} } from ${JSON.stringify('./' + path.relative(SRC_ROOT, entry))};`,
        // the 3D worlds: ?gpu in the address draws them with WebGPU (its code is a file of its own, fetched only then)
        ...(demo.split && !demo.tool ? [`import { defaultBackend, webgpu } from '@clarity-js/gl';`, `if (/[?&]gpu\\b/.test(location.search)) defaultBackend(webgpu);`] : []),
        // and where the browser has WebMCP, the world's AI contract is offered to its agent (a chunk fetched only then)
        ...((demo.split && !demo.tool) || demo.webmcp ? [`if (document.modelContext || navigator.modelContext) import('@ozsarman/clarityjs/webmcp').then((m) => m.autoWebMCP());`] : []),
        `mount(${demo.name}, document.getElementById('app'));`,
      ].join('\n'),
      resolveDir: SRC_ROOT,
      sourcefile: `${demo.name}.entry.js`,
      loader: 'js',
    },
    bundle: true,
    write: false,
    format: 'esm',
    target: 'es2020',
    charset: 'utf8',
    legalComments: 'none',
    logLevel: 'silent',
    plugins: [clarityPlugin],
    ...(demo.split ? {
      // minified file by file afterwards: esbuild's minifier, run over a split build in a process that has already
      // built another, names things differently on some machines (macOS) than in a fresh one; file by file it
      // gives the same bytes everywhere, so a build is the same on every machine
      splitting: true, minify: false, outdir: assetsDir, entryNames: 'main-[hash]', chunkNames: '[name]-[hash]',
    } : {}),
  });
  for (const w of result.warnings) console.warn(`  warning (${demo.name}): ${w.text}`);

  let scriptTag;
  if (demo.split) {
    fs.rmSync(assetsDir, { recursive: true, force: true });
    fs.mkdirSync(assetsDir, { recursive: true });
    // Hashed names: the site caches static files for 30 days, so a rebuild must change URLs.
    const main = result.outputFiles.find((f) => path.basename(f.path).startsWith('main-'));
    // Only what the page can reach is written: esbuild also emits the chunk of every import() it meets, even one whose
    // caller was shaken out of this demo (a decoder for packed models, in a demo that loads no model).
    const reached = new Set([main]);
    for (const f of reached) for (const g of result.outputFiles) if (!reached.has(g) && f.text.includes(path.basename(g.path))) reached.add(g);
    for (const f of reached) fs.writeFileSync(f.path, (await esbuild.transform(f.text, { minify: true, format: 'esm', target: 'es2020', charset: 'utf8', legalComments: 'none' })).code);
    scriptTag = `<script type="module" src="./${demo.name}/${path.basename(main.path)}"></script>`;
  } else {
    // Never let the inlined module close its own <script> element.
    const js = result.outputFiles[0].text.replace(/<\/(script)/gi, '<\\/$1');
    scriptTag = `<script type="module">\n${js}</script>`;
  }
  const libTags = (demo.libs ?? []).map((u) => `  <script src="${u}"></script>\n`).join('');

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>${escapeHtml(demo.title)}</title><style>${css}</style>
${libTags}</head><body${demo.fullBleed ? ' class="full-bleed"' : ''}><div id="app"></div>
<!-- Built by website/scripts/build-demos.mjs with the Clarity.js ${VERSION} compiler. Source: website/demos-src/src/${demo.name}.clarity -->
${scriptTag}</body></html>
`;
}

// A page that is not a `.clarity` component: plain JavaScript on the renderer, with a page of its own.
// (Morning Catch draws a fish market in pixel art: website/demos-src/morning-catch/.)
export const PAGES = [
  { name: 'MorningCatch', dir: 'morning-catch', entry: 'market.js', title: 'Morning Catch — a Hong Kong fish market in pixel art, drawn live (Clarity.js, own renderer)' },
  // (Yelkovan is a flight game painted on a 2D canvas, on the runtime, the game loop and the input: website/demos-src/yelkovan/.)
  { name: 'Yelkovan', dir: 'yelkovan', entry: 'flight.js', title: 'Yelkovan — a vertical flight game over the Storm Islands, in six sectors (Clarity.js)' },
];

async function buildPage(page) {
  const dir = path.join(SRC_ROOT, page.dir), assetsDir = path.join(OUT_DIR, page.name);
  const result = await esbuild.build({
    entryPoints: [path.join(dir, page.entry)], bundle: true, write: false, format: 'esm', target: 'es2020', charset: 'utf8', legalComments: 'none', logLevel: 'silent',
    plugins: [clarityPlugin], minify: true, outdir: assetsDir, entryNames: 'main-[hash]',
  });
  for (const w of result.warnings) console.warn(`  warning (${page.name}): ${w.text}`);
  fs.mkdirSync(assetsDir, { recursive: true });
  for (const f of fs.readdirSync(assetsDir)) if (/^main-.*\.js$/.test(f)) fs.rmSync(path.join(assetsDir, f));          // (its poster stays)
  const main = result.outputFiles[0];
  fs.writeFileSync(main.path, main.contents);
  const html = fs.readFileSync(path.join(dir, 'page.html'), 'utf8');
  if (!html.includes('<!--SCRIPT-->')) throw new Error(`${page.dir}/page.html has no <!--SCRIPT--> mark`);
  return html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(page.title)}</title>`).replace('<!--SCRIPT-->',
    `<!-- Built by website/scripts/build-demos.mjs with Clarity.js ${VERSION}. Source: website/demos-src/${page.dir}/ -->\n<script type="module" src="./${page.name}/${path.basename(main.path)}"></script>`);
}

async function main() {
  const only = process.argv.slice(2);
  const demos = only.length ? DEMOS.filter((d) => only.includes(d.name)) : DEMOS;
  const pages = only.length ? PAGES.filter((d) => only.includes(d.name)) : PAGES;
  if (only.length && demos.length + pages.length !== only.length) {
    const known = new Set([...DEMOS, ...PAGES].map((d) => d.name));
    throw new Error(`Unknown demo(s): ${only.filter((n) => !known.has(n)).join(', ')}`);
  }

  const css = fs.readFileSync(path.join(SRC_ROOT, 'styles.css'), 'utf8');
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let failed = 0;
  for (const demo of demos) {
    try {
      const html = await buildDemo(demo, css);
      const out = path.join(OUT_DIR, `${demo.name}.html`);
      fs.writeFileSync(out, html);
      console.log(`  ${demo.name.padEnd(20)} ${(Buffer.byteLength(html) / 1024).toFixed(1).padStart(6)} KB  -> ${path.relative(process.cwd(), out)}`);
    } catch (err) {
      failed++;
      const msgs = err.errors?.length
        ? err.errors.map((e) => (e.location ? `${e.location.file}:${e.location.line}: ` : '') + e.text).join('\n')
        : err.message;
      console.error(`  ${demo.name}: FAILED\n    ${msgs}`);
    }
  }
  for (const page of pages) {
    try {
      const html = await buildPage(page);
      const out = path.join(OUT_DIR, `${page.name}.html`);
      fs.writeFileSync(out, html);
      console.log(`  ${page.name.padEnd(20)} ${(Buffer.byteLength(html) / 1024).toFixed(1).padStart(6)} KB  -> ${path.relative(process.cwd(), out)}`);
    } catch (err) {
      failed++;
      console.error(`  ${page.name}: FAILED\n    ${err.errors?.length ? err.errors.map((e) => e.text).join('\n') : err.message}`);
    }
  }
  console.log(`Clarity.js ${VERSION}: built ${demos.length + pages.length - failed}/${demos.length + pages.length} demos.`);
  if (failed) process.exit(1);
}

main().catch((err) => { console.error(err); process.exit(1); });
