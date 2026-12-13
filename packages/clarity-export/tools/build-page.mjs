// A page of one scene's own: its page component mounted alone (as the site's solo pages do it), built by Vite with
// Clarity's plugin as an export build, so every element carries its part name (data-part). The dumps open this page,
// not the site's: the export does not hang on the site's build, and the same works in a project that is not the site.
//   node tools/build-page.mjs <scene folder> <work out folder> <Page> [Component]
//   writes <work out>/page-src/ (the page's two files) and <work out>/export/demos/<Page>.html with its assets in
//   <work out>/export/demos/scenes/, the layout the dumps serve.
// The app's public folder (fonts and pictures the styles name by an absolute path) is the first public/ found above
// the scene's folder.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const ROOT = path.resolve(process.env.CLARITY_REPO || '/home/claude/clarity-dev');
const [sceneDir, outDir, pageName, component = 'Experience'] = process.argv.slice(2);
const VITE = path.join(ROOT, 'website/node_modules/vite/dist/node/index.js');
if (!fs.existsSync(VITE)) { console.log('build-page: Vite is not installed in website/ (npm install there)'); process.exit(2); }
fs.mkdirSync(path.join(outDir, 'page-src'), { recursive: true });
const src = fs.realpathSync(path.join(outDir, 'page-src')), demos = path.join(outDir, 'export/demos'), assets = path.join(demos, 'scenes');
const entry = path.relative(src, path.join(fs.realpathSync(sceneDir), 'Experience.clarity')).split(path.sep).join('/');
fs.writeFileSync(path.join(src, 'main.js'), `// the scene's page, alone (tools/build-page.mjs)\nimport { mount } from '@ozsarman/clarityjs/runtime'\nimport { ${component} } from ${JSON.stringify(entry.startsWith('.') ? entry : './' + entry)}\nmount(${component}, document.getElementById('experience'))\n`);
fs.writeFileSync(path.join(src, 'index.html'), `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${pageName}</title><style>html,body,#experience{margin:0;width:100%;height:100%;background:#000}</style></head>\n<body><main id="experience"></main><script type="module" src="./main.js"></script></body></html>\n`);
let pub = null;
for (let d = path.resolve(sceneDir); path.dirname(d) !== d && d.startsWith(ROOT); d = path.dirname(d)) if (fs.existsSync(path.join(d, 'public'))) { pub = path.join(d, 'public'); break; }
const t0 = Date.now();
const { build } = await import(pathToFileURL(VITE).href);
const clarity = (await import(pathToFileURL(path.join(ROOT, 'src/vite-plugin.js')).href)).default;
await build({
  configFile: false, root: src, base: '/demos/scenes/', logLevel: 'warn', clearScreen: false, publicDir: pub ?? false,
  plugins: [clarity({ partNames: true })],
  resolve: { alias: [
    { find: '@clarity-js/gl/hot', replacement: path.join(ROOT, 'packages/clarity-gl/src/hot.js') },
    { find: '@clarity-js/gl/webgpu', replacement: path.join(ROOT, 'packages/clarity-gl/src/webgpu.js') },
    { find: '@clarity-js/gl', replacement: path.join(ROOT, 'packages/clarity-gl/src/index.js') },
    { find: '@clarity-js/audio', replacement: path.join(ROOT, 'packages/clarity-audio/src/index.js') },
    { find: /^@ozsarman\/clarityjs\/(.+)$/, replacement: path.join(ROOT, 'src') + '/$1.js' },
  ] },
  build: { outDir: assets, emptyOutDir: true, target: 'es2022', reportCompressedSize: false, chunkSizeWarningLimit: 4096 },
});
fs.renameSync(path.join(assets, 'index.html'), path.join(demos, pageName + '.html'));
console.log(`page built: /demos/${pageName}.html, ${fs.readdirSync(path.join(assets, 'assets')).length} files, every element named by its part, in ${((Date.now() - t0) / 1000).toFixed(1)} s${pub ? ` (public: ${path.relative(ROOT, pub)})` : ''}`);
