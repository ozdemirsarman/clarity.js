// Builds the app into app/: the main process as one file (the agent inside it; Electron stays outside), the
// agent's panel as one script and its styles. app/ is what is packed (pack.mjs): it needs no node_modules.
//   node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '../..'), OUT = path.join(HERE, 'app');
const { build } = createRequire(path.join(ROOT, 'package.json'))('esbuild');
const { compile } = await import(pathToFileURL(path.join(ROOT, 'src/index.js')).href);
const pkg = JSON.parse(fs.readFileSync(path.join(HERE, 'package.json'), 'utf8'));

fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const own = { name: 'own', setup(b) {
  b.onResolve({ filter: /^@clarity-js\/agent(\/app)?$/ }, (a) => ({ path: path.join(ROOT, 'packages/clarity-agent/src', a.path.endsWith('/app') ? 'app.js' : 'index.js') }));
  b.onResolve({ filter: /^@ozsarman\/clarityjs\/runtime$|(^|\/)clarity-runtime(\.js)?$/ }, () => ({ path: path.join(ROOT, 'src/runtime.js') }));
  b.onLoad({ filter: /\.clarity$/ }, async (a) => ({ contents: compile(await fs.promises.readFile(a.path, 'utf8'), { filename: a.path, runtimePath: './clarity-runtime.js' }).code, loader: 'js', resolveDir: path.dirname(a.path) }));
} };
await build({ entryPoints: [path.join(HERE, 'src/main.js')], outfile: path.join(OUT, 'main.js'), bundle: true, platform: 'node', format: 'esm', target: 'node20', external: ['electron'], minify: true, legalComments: 'none', logLevel: 'warning', plugins: [own],
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } });
await build({ entryPoints: [path.join(ROOT, 'packages/clarity-agent/ui/main.js')], outfile: path.join(OUT, 'panel.js'), bundle: true, platform: 'browser', format: 'iife', target: 'es2020', minify: true, legalComments: 'none', logLevel: 'warning', plugins: [own] });
fs.copyFileSync(path.join(ROOT, 'packages/clarity-agent/ui/panel.css'), path.join(OUT, 'panel.css'));
fs.writeFileSync(path.join(OUT, 'package.json'), JSON.stringify({ name: 'clarity-agent', productName: 'Clarity Agent', version: pkg.version, description: pkg.description, author: pkg.author, license: pkg.license, type: 'module', main: 'main.js' }, null, 2) + '\n');
fs.copyFileSync(path.join(ROOT, 'LICENSE'), path.join(OUT, 'LICENSE'));
for (const f of fs.readdirSync(OUT)) console.log(`app/${f}  ${(fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0)} KB`);
