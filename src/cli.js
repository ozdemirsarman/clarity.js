#!/usr/bin/env node
/**
 * Clarity.js CLI
 *
 * Usage:
 *   clarity build <file.clarity>       — compile a single file
 *   clarity build <dir/>               — compile all .clarity files in a directory
 *   clarity build --adapter <name>     — build the app for node | static | vercel | netlify | cloudflare
 *   clarity deploy [--dry-run]         — build the app and put it on Cloudflare Workers (wrangler's own sign-in)
 *   clarity model <file.solid>         — a solid said in a few lines → a checked .glb and a picture from four sides
 *   clarity check [dir|file]           — what does not compile, the linter, and (TypeScript projects) the types
 *   clarity gpu-check <url>            — your scene drawn with WebGL2 and with WebGPU at the same moment, and compared
 *   clarity demo                       — print a demo compilation
 *
 * Author: Özdemir Şarman
 */

import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, existsSync } from 'fs';
import { join, dirname, basename, extname, resolve, relative, sep } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { VERSION } from './version.js';
import { compile as compileSource } from './index.js';
import { projectPath } from './bundler.js';
import { typescriptFor, typescriptProject, WITHOUT_API } from './ts-find.js';

// A file is read by its project: TypeScript where there is a tsconfig.json and `typescript` is installed (1.4).
const compile = (source, options = {}) => compileSource(source, { typescript: typescriptFor(options.filename), ...options });
import { startDevServer } from './dev-server.js';
import { bundle } from './clarity-bundle.js';
import { formatCode, formatFile, lintCode, lintFile, processDirectory, formatLintReport, loadConfig } from './linter.js';
import { generateStaticSite } from './ssg.js';
import { analyzeBundle } from './analyze.js';
import { balance, untilFromText } from './sim.js';

// ─── Colors ──────────────────────────────────────────────────────────────────
// (none when the output is not a terminal, or when NO_COLOR is set: https://no-color.org)
const COLOR = !!process.stdout.isTTY && !process.env.NO_COLOR;
const c = Object.fromEntries(Object.entries({
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
  green:  '\x1b[32m',
  blue:   '\x1b[34m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  cyan:   '\x1b[36m',
  white:  '\x1b[37m',
}).map(([k, v]) => [k, COLOR ? v : '']));

function log(msg)    { console.log(msg); }
function ok(msg)     { console.log(`${c.green}✓${c.reset} ${msg}`); }
function info(msg)   { console.log(`${c.blue}ℹ${c.reset} ${msg}`); }
function warn(msg)   { console.log(`${c.yellow}⚠${c.reset} ${msg}`); }
function err(msg)    { console.error(`${c.red}✗${c.reset} ${msg}`); }
function header(msg) { console.log(`\n${c.bold}${c.cyan}${msg}${c.reset}`); }

// ─── Banner ───────────────────────────────────────────────────────────────────
function printBanner() {
  console.log(`
${c.bold}${c.cyan}  ╔═══════════════════════════════════╗
  ║   CLARITY.JS  v${VERSION.padEnd(19)}║
  ║   AI-Native UI Framework          ║
  ║   by Özdemir Şarman               ║
  ╚═══════════════════════════════════╝${c.reset}
`);
}

// ─── Commands ─────────────────────────────────────────────────────────────────
/** `clarity build --adapter <name>`: the app built for where it runs, with @clarity-js/ssr/build and the project's Vite. */
async function cmdBuildApp(argv) {
  const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : (argv.find(a => a.startsWith(name + '=')) ?? '').slice(name.length + 1) || undefined; };
  const adapter = opt('--adapter');
  const root = resolve(opt('--root') ?? process.cwd());
  let buildApp;
  try {
    const { createRequire } = await import('module');
    const path = createRequire(join(root, 'package.json')).resolve('@clarity-js/ssr/build');
    buildApp = (await import(pathToFileURL(path).href)).build;
  } catch {
    err('`clarity build --adapter` needs @clarity-js/ssr in the project: npm install @clarity-js/ssr');
    process.exit(1);
  }
  header(`Building for ${adapter}…`);
  try {
    const r = await buildApp({ adapter, root, server: opt('--server'), out: opt('--out'), log: (l) => info(l) });
    for (const f of r.output) ok(`${f.startsWith(root) ? f.slice(root.length + 1) : f}`);
    if (r.shells.length) ok(`partial prerendering: ${r.shells.length} shell(s) in the server's bundle`);
    log('');
    log(`${c.dim}Next:${c.reset} ${r.next}`);
  } catch (e) {
    err(e.message);
    process.exit(1);
  }
}

/**
 * `clarity model <file.solid>`: a solid said in a few lines → a checked .glb and a picture of it from four sides.
 * Nothing is written when the check finds something wrong (but the picture, where one is asked for: to see what).
 */
async function cmdModel(argv) {
  const VALUED = ['--out', '--picture', '--detail', '--root', '--section', '--section-out', '--scale'];
  const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : (argv.find(a => a.startsWith(name + '=')) ?? '').slice(name.length + 1) || undefined; };
  const every = (name) => argv.flatMap((a, i) => (a === name ? [argv[i + 1]] : a.startsWith(name + '=') ? [a.slice(name.length + 1)] : [])).filter(Boolean).flatMap((v) => v.split(','));
  const file = argv.find((a, i) => !a.startsWith('--') && !VALUED.includes(argv[i - 1]));
  if (!file) { err('clarity model <file.solid> [--out model.glb] [--out model.stl|.3mf|.step] [--scale 1000] [--picture model.png] [--section y=0.1] [--detail 96] [--json]   (- reads the text from stdin)'); process.exit(1); }
  const root = resolve(opt('--root') ?? process.cwd()), json = argv.includes('--json');
  // the renderer is the project's own copy, as it is for the build
  const { createRequire } = await import('node:module');
  const load = async (name) => {
    let found;
    try { found = createRequire(join(root, 'package.json')).resolve(name); } catch { throw new Error('clarity model needs @clarity-js/gl in the project: npm install @clarity-js/gl'); }
    return import(pathToFileURL(found).href);
  };
  let gl, assets, text;
  try {
    gl = await load('@clarity-js/gl'); assets = await load('@clarity-js/gl/assets');
    text = file === '-' ? readFileSync(0, 'utf8') : readFileSync(resolve(root, file), 'utf8');
  } catch (e) { err(e.code === 'ENOENT' ? `There is no ${file}.` : e.message); process.exit(1); }
  const base = file === '-' ? 'model' : file.replace(/\.[^./\\]+$/, ''), picture = opt('--picture') ? resolve(root, opt('--picture')) : null;
  const outs = (every('--out').length ? every('--out') : [base + '.glb']).map((f) => resolve(root, f));
  const KINDS = { glb: 'glb', stl: 'stl', '3mf': '3mf', step: 'step', stp: 'step' }, kind = (f) => KINDS[f.slice(f.lastIndexOf('.') + 1).toLowerCase()];
  const odd = outs.find((f) => !kind(f));
  if (odd) { err(`--out ${basename(odd)}: a solid is written as .glb (for a scene), .stl or .3mf (for a printer) or .step (for a drawing program).`); process.exit(1); }
  const scale = opt('--scale') === undefined ? 1000 : Number(opt('--scale'));
  if (!(scale > 0)) { err('--scale is how many millimetres one unit of the solid is (1000: a unit is a metre).'); process.exit(1); }
  const cuts = every('--section').map((said) => {
    const m = /^([xyz])(?:=(-?\d*\.?\d+))?$/.exec(said);
    if (!m) { err('--section takes the way the cut faces, and where it is if not through the middle: --section y, --section x=0.25'); process.exit(1); }
    return { axis: m[1], at: m[2] === undefined ? null : Number(m[2]), said };
  });
  // one cut is written to --section-out, or beside the text as name.section.png; several, each to name.section.<which>.png
  for (const cut of cuts) cut.file = resolve(root, cuts.length === 1 ? opt('--section-out') ?? base + '.section.png' : (opt('--section-out') ?? base + '.section.png').replace(/(\.[a-z]+)$/i, `.${cut.said.replace('=', '')}$1`));
  if (cuts.some((cut) => !/\.(png|svg)$/i.test(cut.file))) { err('--section-out is a .png (the cut in the colours of the parts) or an .svg (its outline, to scale).'); process.exit(1); }
  const shown = (f) => (relative(root, f) || f).split(sep).join('/');
  let built;
  try { built = gl.buildSolid(text, { detail: Number(opt('--detail')) || 96, sharp: !argv.includes('--soft') }); }
  catch (e) {
    if (json) log(JSON.stringify({ ok: false, problems: [{ what: e.message, fix: 'Mend that line.' }] }));
    else err(e.message);
    process.exit(1);
  }
  const put = (f, bytes) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, bytes); };
  if (picture && built.mesh) put(picture, assets.solidPNG(built.mesh));
  const sections = [];
  if (built.mesh) for (const cut of cuts) {
    const section = gl.sectionSolid(built.closed, cut);
    put(cut.file, /\.svg$/i.test(cut.file) ? assets.sectionSVG(section) : assets.sectionPNG(built.shape, built.report, cut));
    sections.push({ axis: section.axis, at: +section.at.toFixed(4) + 0, across: section.across, up: section.up, outlines: section.outlines.length, cutOut: section.outlines.filter((o) => o.hole).length, area: +section.area.toPrecision(5), size: section.size.map((v) => +v.toFixed(4)), file: shown(cut.file) });
  }
  const name = basename(base);
  let full = 0;
  if (built.ok) for (const f of outs) {
    const k = kind(f);
    if (k === 'step') { const step = assets.solidSTEP(built.closed, { name, scale }); full = step.rooms; put(f, step.text); }
    else put(f, k === 'glb' ? assets.solidGLB(built.mesh, { name }) : k === 'stl' ? assets.solidSTL(built.closed, { name, scale }) : assets.solid3MF(built.closed, { name, scale, shape: built.shape }));
  }
  if (json) { log(JSON.stringify({ ok: built.ok, problems: built.problems, report: built.report, out: built.ok ? shown(outs[0]) : null, outs: built.ok ? outs.map(shown) : [], picture: picture && built.mesh ? shown(picture) : null, section: sections[0] ?? null, sections })); process.exit(built.ok ? 0 : 1); }
  const sayCut = () => { for (const cut of sections) info(`Cut at ${cut.axis} = ${cut.at}: ${cut.outlines - cut.cutOut} outline${cut.outlines - cut.cutOut === 1 ? '' : 's'}${cut.cutOut ? `, ${cut.cutOut} cut out` : ''} · ${cut.size.join(' × ')} (${cut.across} across, ${cut.up} up) · area ${cut.area}: ${cut.file}`); };
  if (!built.ok) {
    err(`Not written: ${built.problems.length === 1 ? 'one thing is' : built.problems.length + ' things are'} wrong with the solid.`);
    for (const p of built.problems) { log(`  ${c.red}•${c.reset} ${p.what}`); log(`    ${c.dim}${p.fix}${c.reset}`); }
    if (picture && built.mesh) info(`A picture of it as it is: ${shown(picture)}`);
    sayCut();
    process.exit(1);
  }
  const r = built.report;
  ok(`${outs.map(shown).join(', ')}  ${c.dim}${r.size.map((v) => +v.toFixed(3)).join(' × ')} · ${r.triangles} triangles · ${r.pieces} piece${r.pieces === 1 ? '' : 's'} · ${r.holes} hole${r.holes === 1 ? '' : 's'}${r.rooms ? ` · ${r.rooms} closed room${r.rooms === 1 ? '' : 's'}` : ''} · volume ${+r.volume.toPrecision(4)}${c.reset}`);
  if (outs.some((f) => kind(f) !== 'glb')) info(`For a printer and a drawing program the solid stands on z, and one unit is ${scale} mm (--scale).`);
  if (full) info(`The .step has the solid full: ${full === 1 ? 'its closed room is' : `its ${full} closed rooms are`} not in it.`);
  if (picture) info(`Front, right, top and a corner view: ${shown(picture)}`);
  sayCut();
}

/** `clarity deploy`: build, sign in to Cloudflare if nobody is, deploy, say the address. */
async function cmdDeploy(argv) {
  const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : (argv.find(a => a.startsWith(name + '=')) ?? '').slice(name.length + 1) || undefined; };
  const target = argv.find((a, i) => !a.startsWith('--') && !['--name', '--dir', '--server', '--root'].includes(argv[i - 1]));
  if (target && target !== 'cloudflare') { err(`clarity deploy puts an app on Cloudflare Workers. For ${target} and other hosts: clarity ship ${target} (@clarity-js/agent).`); process.exit(1); }
  const { deploy } = await import('./deploy.js');
  header(argv.includes('--dry-run') ? 'Cloudflare Workers (a dry run)' : 'To Cloudflare Workers…');
  try {
    const r = await deploy({ root: resolve(opt('--root') ?? process.cwd()), name: opt('--name'), dir: opt('--dir'), server: opt('--server'), build: !argv.includes('--no-build'), dryRun: argv.includes('--dry-run'), log: (l) => info(l), onOutput: (s) => process.stdout.write(s) });
    log('');
    if (!r.ok) { err(`wrangler stopped with code ${r.code}.`); process.exit(1); }
    if (r.dryRun) ok(`It would be deployed: ${r.kind === 'server' ? 'a worker and its files' : 'the files in ' + r.assets}${r.wrote ? `; ${r.config} was written` : ''}. Without --dry-run it goes online.`);
    else ok(`Online${r.url ? `: ${c.bold}${r.url}${c.reset}` : ' (wrangler did not print an address: see its lines above)'}`);
  } catch (e) {
    err(e.message);
    process.exit(1);
  }
}

async function cmdBuild(args) {
  const argv      = Array.isArray(args) ? args : [args];
  if (argv.some(a => a === '--adapter' || a.startsWith('--adapter='))) return cmdBuildApp(argv);
  const target    = argv.find(a => !a.startsWith('--'));
  const secure    = argv.includes('--secure');
  const obfuscate = argv.includes('--obfuscate');
  const minify    = argv.includes('--minify') || obfuscate;
  if (!target) { err('Usage: clarity build <file|dir> [--secure] [--minify] [--obfuscate]'); process.exit(1); }
  let files = [];

  try {
    const stat = statSync(target);
    if (stat.isDirectory()) {
      files = readdirSync(target)
        .filter(f => f.endsWith('.clarity'))
        .map(f => join(target, f));
    } else {
      files = [target];
    }
  } catch (_) {
    err(`Cannot read: ${target}`);
    process.exit(1);
  }

  if (files.length === 0) {
    warn(`No .clarity files found in: ${target}`);
    return;
  }

  const tags = [secure && 'secure', minify && (obfuscate ? 'obfuscate' : 'minify')].filter(Boolean).join(' ');
  header(`Building ${files.length} file(s)...${tags ? c.cyan + ' [' + tags + ']' + c.reset : ''}`);
  if (secure) info('Secure mode: leak + XSS lint, ai:forbidden elimination');

  // Lazy-load the mangler only when needed (acorn/astring are optionalDependencies)
  let mangleFn = null;
  if (minify) {
    const m = await import('./secure-mangle.js');
    if (m.available) mangleFn = (code) => m.mangle(code, { style: obfuscate ? 'opaque' : 'short' }).code;
    else warn('--minify/--obfuscate skipped: run `npm install acorn astring`');
  }

  let success = 0, failed = 0;
  const outDirs = new Map(); // output dir → needs router?
  for (const file of files) {
    const src = readFileSync(file, 'utf8');
    try {
      let { code } = compile(src, {
        filename: file, scopeKey: projectPath(resolve(file)), runtimePath: './clarity-runtime.js', routerPath: './clarity-router.js', secure,
      });
      // Imports of sibling .clarity files point at their compiled .js output.
      code = code.replace(/(from\s+['"])([^'"]+)\.clarity(['"])/g, '$1$2.js$3');
      if (mangleFn) code = mangleFn(code);
      const outFile  = file.replace(/\.clarity$/, '.js');
      writeFileSync(outFile, code, 'utf8');
      const dir = dirname(outFile);
      outDirs.set(dir, outDirs.get(dir) || code.includes('./clarity-router.js'));
      ok(`${basename(file)} → ${basename(outFile)} (${code.length} bytes)`);
      success++;
    } catch (e) {
      err(`${basename(file)}: ${e.message}`);
      failed++;
    }
  }

  // The compiled modules import './clarity-runtime.js' (and the router when
  // used) — write self-contained copies next to the output.
  for (const [dir, needRouter] of outDirs) {
    for (const f of writeRuntimeFiles(dir, needRouter)) info(`runtime → ${join(dir, f)}`);
  }

  log('');
  log(`${c.dim}Results: ${c.green}${success} ok${c.reset}${c.dim}, ${failed > 0 ? c.red : ''}${failed} failed${c.reset}`);
}

/**
 * Write clarity-runtime.js (and clarity-router.js) into `dir` as standalone
 * ES modules. Returns the written file names.
 */
function writeRuntimeFiles(dir, withRouter = false) {
  const srcDir = dirname(fileURLToPath(import.meta.url));
  const runtime = readFileSync(join(srcDir, 'runtime.js'), 'utf8')
    .replace(/^import \{ VERSION \} from '\.\/version\.js';$/m, `const VERSION = ${JSON.stringify(VERSION)};`);
  writeFileSync(join(dir, 'clarity-runtime.js'), runtime, 'utf8');
  const written = ['clarity-runtime.js'];
  if (withRouter) {
    const router = readFileSync(join(srcDir, 'router.js'), 'utf8')
      .replace(/from '\.\/runtime\.js'/g, "from './clarity-runtime.js'");
    writeFileSync(join(dir, 'clarity-router.js'), router, 'utf8');
    written.push('clarity-router.js');
  }
  return written;
}

// The compiler and the linter together: what does not compile, and what compiles but is almost
// surely a mistake. In a TypeScript project (a tsconfig.json, and `typescript` installed) the types
// are checked too: inside each component, and between a component and what uses it (1.4).
// Warnings are shown; only an error makes the command fail.
//   clarity check                    the project in this folder
//   clarity check src/               the components in a folder (types: the whole project)
//   clarity check src/App.clarity    one file
//   --no-types                       leave the types alone
/** `clarity check --csp [path]`: what a strict Content-Security-Policy with Trusted Types would refuse. */
async function cmdCheckCSP(args) {
  const target = args.find((a) => !a.startsWith('--')) ?? '.';
  const json = args.includes('--json');
  const { checkCSP } = await import('./csp-check.js');
  let r;
  try { r = checkCSP(target); } catch (e) { err(e.message); process.exit(1); }
  if (json) { log(JSON.stringify(r, null, 2)); process.exit(r.findings.some((f) => f.severity === 'error') ? 1 : 0); }
  header(`Checking ${target === '.' ? 'the project' : target} against a strict Content-Security-Policy...`);
  for (const f of r.findings) log(`  ${f.severity === 'error' ? c.red + 'error' : c.yellow + 'warn '}${c.reset} ${f.file}:${f.line}:${f.col}  ${f.message} ${c.dim}(${f.rule})${c.reset}`);
  const errors = r.findings.filter((f) => f.severity === 'error').length, warnings = r.findings.length - errors;
  log('');
  log(`${c.dim}A policy the app can be served with ({NONCE}: new for each response):${c.reset}`);
  log(`  Content-Security-Policy: ${r.policy}`);
  log('');
  if (errors) { err(`${errors} error(s)${warnings ? `, ${warnings} warning(s)` : ''} in ${r.files} file(s)`); process.exit(1); }
  ok(warnings ? `Nothing refused (${warnings} warning(s)) in ${r.files} file(s)` : `Nothing refused in ${r.files} file(s)`);
}

async function cmdCheck(args) {
  if (args.includes('--csp')) return cmdCheckCSP(args);
  const noTypes = args.includes('--no-types');
  const target = args.find((a) => !a.startsWith('--')) ?? '.';
  let stat;
  try { stat = statSync(target); } catch { err(`No such file or directory: ${target}`); process.exit(1); }
  const one = !stat.isDirectory();
  const config = await loadConfig();
  let errors = 0, warnings = 0, built = null;

  header(one ? `Checking ${target}...` : `Checking ${target === '.' ? 'the project' : target}...`);
  let results;
  if (one) {
    const src = readFileSync(target, 'utf8');
    try { built = compile(src, { filename: target }); }
    catch (e) { err(e.message); process.exit(1); }
    results = [{ ...lintCode(src, { rules: config.rules, filename: target, typescript: typescriptFor(target) }), filePath: target }];
  } else {
    results = await processDirectory(target, 'lint', {});
  }
  if (results.some((r) => r.issues?.length)) log(formatLintReport(results, 'pretty'));
  errors += results.reduce((n, r) => n + (r.errorCount ?? 0), 0);
  warnings += results.reduce((n, r) => n + (r.warningCount ?? 0), 0);

  // The types, where the project is TypeScript.
  let typed = null;
  const project = typescriptProject(one ? resolve(target) : join(resolve(target), 'x'));
  if (!noTypes && project.tsconfig && !project.typescript) {
    if (project.without) info(`${WITHOUT_API(`TypeScript ${project.without}`)}. The types were not checked.`);
    else info(`There is a tsconfig.json and no \`typescript\` installed: the types were not checked (npm i -D typescript@6).`);
  } else if (!noTypes && project.tsconfig) {
    const { checkTypes, formatTypeProblems } = await import('./ts-check.js');
    try { typed = checkTypes({ tsconfig: project.tsconfig, typescript: project.typescript, only: one ? [resolve(target)] : undefined }); }
    catch (e) { err(e.message); process.exit(1); }
    if (typed.problems.length) { log(''); log(formatTypeProblems(typed.problems)); log(''); }
    errors += typed.problems.filter((p) => p.severity === 'error').length;
    warnings += typed.problems.filter((p) => p.severity === 'warning').length;
  }

  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  if (errors > 0) { err(`${count(errors, 'error')}${warnings ? `, ${count(warnings, 'warning')}` : ''}`); process.exit(1); }
  ok(warnings ? `No errors (${count(warnings, 'warning')})` : 'No errors found');
  if (typed) info(`Types checked with TypeScript ${typed.typescript}: ${count(typed.components, 'component file')}, ${count(typed.files, 'file')} in all`);
  if (one) {
    info(`${built.ast.components.length} component(s)`);
    for (const comp of built.ast.components) {
      const stateCount   = comp.body.filter(n => n.type === 'StateDecl').length;
      const effectCount  = comp.body.filter(n => n.type === 'EffectDecl').length;
      const hasRender    = comp.body.some(n => n.type === 'RenderBlock');
      info(`  ${c.bold}${comp.name}${c.reset} — ${stateCount} state, ${effectCount} effects, render: ${hasRender ? 'yes' : 'no'}`);
    }
  } else {
    info(`${count(results.length, 'component file')}`);
  }
}

function cmdDemo() {
  printBanner();
  header('Demo: Compiling a Counter component');

  const source = `
component Counter() {
  state count = 0

  render {
    <div class="counter">
      <h1>{ count }</h1>
      <button on:click={ count++ }>Artir</button>
      <button on:click={ count-- }>Azalt</button>
    </div>
  }
}
`.trim();

  log(`\n${c.dim}// Source (.clarity):${c.reset}`);
  log(c.yellow + source + c.reset);

  try {
    const { code, tokens, ast } = compile(source, { filename: 'demo.clarity' });
    log(`\n${c.dim}// Generated JavaScript:${c.reset}`);
    log(c.green + code + c.reset);
    log(`\n${c.dim}Tokens: ${tokens.length} | AST nodes: ${JSON.stringify(ast).length} chars${c.reset}`);
  } catch (e) {
    err(`Compilation failed: ${e.message}`);
  }
}

function cmdAst(file) {
  header(`AST for ${file}`);
  const src = readFileSync(file, 'utf8');
  try {
    const { ast } = compile(src, { filename: file });
    log(JSON.stringify(ast, null, 2));
  } catch (e) {
    err(e.message);
    process.exit(1);
  }
}

function cmdTypes(file) {
  header(`Generating types for ${file}`);
  const src = readFileSync(file, 'utf8');
  try {
    const { dts, ast } = compile(src, { filename: file, types: true });
    const outFile = file.replace(/\.clarity$/, '.d.ts');
    writeFileSync(outFile, dts, 'utf8');
    ok(`${basename(file)} → ${basename(outFile)} (${dts.length} bytes)`);
    info(`${ast.components.length} component type(s) generated`);
    for (const comp of ast.components) {
      const hasProps = comp.params.length > 0;
      info(`  ${c.bold}${comp.name}${c.reset}${hasProps ? ` — ${comp.params.length} prop(s)` : ''}`);
    }
  } catch (e) {
    err(e.message);
    process.exit(1);
  }
}

function cmdBundle(args) {
  // Parse: clarity bundle <entry> [--out dist/bundle.js] [--minify] [--watch] [--prod]
  const entry    = args.find(a => !a.startsWith('--'));
  const outIdx   = args.indexOf('--out');
  const outfile  = outIdx >= 0 && args[outIdx + 1] ? args[outIdx + 1] : 'dist/bundle.js';
  const minify   = args.includes('--minify') || args.includes('--prod');
  const watch    = args.includes('--watch');
  const mode     = (minify || args.includes('--prod')) ? 'production' : 'development';

  if (!entry) {
    err('Usage: clarity bundle <entry.js> [--out dist/bundle.js] [--minify] [--watch]');
    process.exit(1);
  }

  bundle({
    entry:      entry,
    projectDir: process.cwd(),
    outfile,
    minify,
    watch,
    mode,
    sourcemap:  !minify,
  }).then(({ ok }) => {
    if (!ok && !watch) process.exit(1);
  }).catch(e => {
    err(e.message);
    process.exit(1);
  });
}

async function cmdFormat(args) {
  // clarity format [target] [--check] [--stdin] [--write]
  const check   = args.includes('--check');
  const stdin   = args.includes('--stdin');
  const target  = args.find(a => !a.startsWith('--')) ?? '.';

  if (stdin) {
    // stdin → stdout, for an editor's pipe
    let input = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', d => input += d);
    process.stdin.on('end', () => {
      loadConfig().then((config) => process.stdout.write(formatCode(input, config.format)));
    });
    return;
  }

  let stat;
  try { stat = statSync(target); } catch {
    err(`No such file or directory: ${target}`);
    process.exit(1);
  }

  if (stat.isDirectory()) {
    header(`Formatting ${target}/**/*.clarity...`);
    const results = await processDirectory(target, 'format', { write: !check });
    const changed = results.filter(r => r.changed).length;
    const total   = results.length;

    if (check) {
      if (changed > 0) {
        for (const r of results) if (r.changed) log(`  ${r.filePath}`);
        warn(`${changed} of ${total} files need formatting.`);
        process.exit(1);
      } else {
        ok(`All ${total} files are formatted.`);
      }
    } else {
      ok(`Formatted ${changed} of ${total} files.`);
    }
  } else {
    const { changed, content } = await formatFile(target, { write: !check });
    if (check) {
      if (changed) { warn(`${target} needs formatting.`); process.exit(1); }
      else ok(`${target} is formatted.`);
    } else {
      if (changed) ok(`Formatted ${target}.`);
      else info(`${target} was already formatted.`);
    }
  }
}

async function cmdLint(args) {
  // clarity lint [target] [--fix] [--rule <name>] [--format json|compact|pretty]
  const fix     = args.includes('--fix');
  const fmtIdx  = args.indexOf('--format');
  const fmtMode = fmtIdx >= 0 ? args[fmtIdx + 1] : 'pretty';
  const ruleIdx = args.indexOf('--rule');
  const ruleOverride = ruleIdx >= 0 ? args[ruleIdx + 1] : null;
  const target  = args.find(a => !a.startsWith('--')) ?? '.';

  let stat;
  try { stat = statSync(target); } catch {
    err(`No such file or directory: ${target}`);
    process.exit(1);
  }

  const config  = await loadConfig();
  const ruleOpts = ruleOverride
    ? { ...config.rules, [ruleOverride]: 'error' }
    : config.rules;

  let results = [];

  if (stat.isDirectory()) {
    if (fmtMode === 'pretty') header(`Linting ${target}/**/*.clarity...`);
    results = await processDirectory(target, 'lint', { fix, rules: ruleOpts });
  } else {
    results = [await lintFile(target, { fix, rules: ruleOpts })];
  }

  const report = formatLintReport(results, fmtMode);
  log(report);

  const totalErrors = results.reduce((s, r) => s + (r.errorCount ?? 0), 0);
  if (fix) {
    const fixed = results.filter(r => r.fixed).length;
    if (fixed > 0 && fmtMode === 'pretty') ok(`Fixed ${fixed} file${fixed === 1 ? '' : 's'}.`);
  }

  if (totalErrors > 0) process.exit(1);
}

async function cmdSsg(args) {
  // clarity ssg [pagesDir] [--out <outDir>] [--base <url>] [--concurrent N] [--verbose]
  const outIdx    = args.indexOf('--out');
  const baseIdx   = args.indexOf('--base');
  const concIdx   = args.indexOf('--concurrent');
  const outDir    = outIdx  >= 0 && args[outIdx  + 1] ? args[outIdx  + 1] : 'dist';
  const baseUrl   = baseIdx >= 0 && args[baseIdx + 1] ? args[baseIdx + 1] : '';
  const concurrent = concIdx >= 0 && args[concIdx + 1] ? parseInt(args[concIdx + 1], 10) : 4;
  const verbose   = args.includes('--verbose') || args.includes('-v');
  const pagesDir  = args.find(a => !a.startsWith('--')) ?? 'pages';

  header(`Generating static site → ${outDir}/`);
  info(`Pages: ${pagesDir}  |  Concurrent: ${concurrent}${baseUrl ? '  |  Base: ' + baseUrl : ''}`);

  try {
    const result = await generateStaticSite({
      pagesDir,
      outDir,
      baseUrl,
      concurrent,
      verbose,
    });

    const { pages = [], duration = 0, errors = [] } = result ?? {};

    log('');
    if (errors.length > 0) {
      for (const e of errors) err(`  ${e.path ?? e.file ?? '?'}: ${e.message ?? e}`);
      warn(`${pages.length} page(s) generated, ${errors.length} error(s) — ${duration}ms`);
      process.exit(1);
    } else {
      ok(`${pages.length} page(s) generated in ${duration}ms`);
      if (verbose) for (const p of pages) info(`  → ${p}`);
    }
  } catch (e) {
    err(`SSG failed: ${e.message}`);
    if (verbose) console.error(e);
    process.exit(1);
  }
}

async function cmdAnalyze(args) {
  // clarity analyze [distDir] [--json] [--open] [--out path] [--verbose]
  const distDir = args.find(a => !a.startsWith('--')) ?? 'dist';
  const outIdx  = args.indexOf('--out');
  const outFile = outIdx >= 0 && args[outIdx + 1] ? args[outIdx + 1] : 'clarity-analyze.html';
  const openBrowser = args.includes('--open');
  const emitJson    = args.includes('--json');
  const verbose     = args.includes('--verbose') || args.includes('-v');

  header(`Analysing bundle in ${distDir}/...`);

  try {
    const report = await analyzeBundle({
      distDir,
      outFile,
      open:    openBrowser,
      json:    emitJson,
      verbose: true,
    });

    ok(`Report generated → ${outFile}`);
    info(`Total: ${(report.total / 1024).toFixed(1)} KB  |  JS: ${(report.totalJS / 1024).toFixed(1)} KB  |  ${report.fileCount} files`);

    if (report.chunks.length > 0) {
      info('Top 5 chunks:');
      for (const c of report.chunks.slice(0, 5)) {
        const bar = '▓'.repeat(Math.max(1, Math.round(c.size / report.chunks[0].size * 15)));
        log(`  ${bar.padEnd(15)}  ${((c.size)/1024).toFixed(1).padStart(6)} KB  ${c.name}`);
      }
    }

    if (openBrowser) info('Opening in browser…');
  } catch (e) {
    err(e.message);
    process.exit(1);
  }
}

function cmdDev(args) {
  // Parse: clarity dev [dir] [--port N] [--open]
  let dir  = process.cwd();
  let port = 3000;
  let open = false;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--port' && args[i + 1]) { port = parseInt(args[i + 1], 10); i++; }
    else if (args[i] === '--open')            { open = true; }
    else if (!args[i].startsWith('--'))       { dir = args[i]; }
  }

  startDevServer({ dir, port, open });
}

// ─── balance ───────────────────────────────────────────
/**
 * clarity balance <rules.js> [--seeds 24 | 1,2,3] [--seconds 60] [--dt 0.01667] [--every 0.25]
 *                            [--until "score >= 10"] [--measure a,b] [--min-rate 1] [--json]
 *
 * Plays the game in <rules.js> once a seed, with no page, and says how the games went.
 * The module exports its simulation maker (createSim, a default export, or the first
 * create… function) and may export `advise(report, t)` (or `policy`): the player to use.
 * The game is over when `--until` holds, or when the module's `done(report)` says so.
 */
async function cmdBalance(args) {
  const opt = (name, fallback) => { const i = args.indexOf('--' + name); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback; };
  const flags = new Set(['seeds', 'seconds', 'dt', 'every', 'until', 'measure', 'min-rate']);
  const file = args.find((a, i) => !a.startsWith('--') && !(i > 0 && flags.has(args[i - 1].slice(2))));
  if (!file) { err('Usage: clarity balance <rules.js> [--seeds 24] [--seconds 60] [--until "score >= 10"] [--json]'); process.exit(1); }
  let mod;
  try { mod = await import(pathToFileURL(resolve(file)).href); }
  catch (e) { err(`Could not load ${file}: ${e.message}`); process.exit(1); }
  const make = mod.createSim ?? (typeof mod.default === 'function' ? mod.default : null) ?? Object.entries(mod).find(([k, v]) => /^create/.test(k) && typeof v === 'function')?.[1];
  if (typeof make !== 'function') { err(`${file} exports no simulation: export createSim({ seed }) (or a default function) that returns { step(dt), report() }`); process.exit(1); }
  const policy = mod.advise ?? mod.policy ?? null;
  const untilText = opt('until', null);
  let until = null;
  try { until = untilText ? untilFromText(untilText) : (mod.done ?? mod.until ?? null); } catch (e) { err(e.message); process.exit(1); }
  const seedsArg = String(opt('seeds', '24'));
  const seeds = seedsArg.includes(',') ? seedsArg.split(',').map((s) => (Number.isFinite(Number(s)) ? Number(s) : s.trim())) : Math.max(1, parseInt(seedsArg, 10) || 24);
  const names = opt('measure', null)?.split(',').map((s) => s.trim()).filter(Boolean) ?? null;
  const measure = names ? (report) => Object.fromEntries(names.map((n) => [n, n.split('.').reduce((o, k) => (o == null ? undefined : o[k]), report)]).filter(([, v]) => typeof v === 'number')) : null;
  const options = { seeds, seconds: Number(opt('seconds', 60)), dt: Number(opt('dt', 1 / 60)), every: Number(opt('every', 0.25)), policy, until, measure };

  let result;
  try { result = balance(make, options); }
  catch (e) { err(e.message); process.exit(1); }
  const { runs, summary } = result;
  const minRate = opt('min-rate', null);
  const failed = minRate !== null && summary.rate < Number(minRate);

  if (args.includes('--json')) {
    console.log(JSON.stringify({ file, seconds: options.seconds, dt: options.dt, until: untilText, policy: !!policy, summary, runs: runs.map(({ seed, t, done, acts, numbers }) => ({ seed, t, done, acts, ...numbers })) }, null, 2));
    process.exit(failed ? 1 : 0);
  }

  header(`Balance: ${file}`);
  log(`${c.dim}${runs.length} games, up to ${options.seconds} s each, ${policy ? 'played by the module\'s own policy' : 'with nobody playing'}${until ? '' : ' (no end condition: every game runs the full time)'}${c.reset}`);
  log('');
  const cols = [...new Set(runs.flatMap((r) => Object.keys(r.numbers)))].slice(0, 7);
  const pad = (v, n) => String(v).padStart(n);
  const fmt = (v) => (v === undefined ? '' : Number.isInteger(v) ? String(v) : v.toFixed(2));
  const width = (k) => Math.max(k.length, 7);
  log(`${c.bold}${pad('seed', 6)}  ${until ? 'end     ' : ''}${pad('time', 8)}  ${pad('acts', 5)}  ${cols.map((k) => pad(k, width(k))).join('  ')}${c.reset}`);
  for (const r of runs) {
    const end = until ? (r.done ? `${c.green}reached${c.reset} ` : `${c.red}not yet${c.reset} `) : '';
    log(`${pad(r.seed, 6)}  ${end}${pad(r.t.toFixed(1), 7)}s  ${pad(r.acts, 5)}  ${cols.map((k) => pad(fmt(r.numbers[k]), width(k))).join('  ')}`);
  }
  log('');
  if (until) {
    const t = summary.time;
    log(`${summary.done === summary.games ? c.green + '✓' : c.yellow + '!'}${c.reset} ${summary.done} of ${summary.games} games reached the end${t ? ` — in ${t.min} … ${t.max} s (median ${t.median} s)` : ''}`);
  }
  for (const k of cols) { const m = summary.measures[k]; if (m) log(`  ${c.dim}${k}:${c.reset} ${m.min} … ${m.max} (median ${m.median}, mean ${m.mean})`); }
  if (failed) { log(''); err(`Only ${(summary.rate * 100).toFixed(0)}% of the games reached the end; --min-rate asks for ${(Number(minRate) * 100).toFixed(0)}%.`); process.exit(1); }
}

// ─── mcp ─────────────────────────────────────────────────────────────────────
/**
 * clarity mcp [--port 7332] [--allow <origin>] [--open <url>] [--root <project folder>] [--make]
 *
 * An MCP server on stdio, for an agent (Claude Code, Claude Desktop, Cursor …) to read and play a
 * Clarity page, and to work on the project: its build errors, its routes, the page's log (--root:
 * the project's folder, the working folder unless given). The page connects to it when it calls connectAgent() and is opened with ?agent in
 * its address; --open does that for you. Everything said to a person goes to stderr: stdout
 * carries the protocol and nothing else.
 */
async function cmdMcp(args) {
  const opt = (name, fallback) => { const i = args.indexOf('--' + name); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback; };
  const { createMcpServer } = await import('./mcp.js');
  const say = (text) => process.stderr.write(`[clarity mcp] ${text}\n`);
  const allow = args.flatMap((a, i) => (a === '--allow' && args[i + 1] ? args[i + 1].split(',') : [])).map((o) => o.trim()).filter(Boolean);
  const server = createMcpServer({ port: Number(opt('port', 7332)), allow, log: say, root: resolve(opt('root', '.')), make: args.includes('--make') });
  let port;
  try { port = await server.listen(); }
  catch (e) { say(e.code === 'EADDRINUSE' ? `port ${opt('port', 7332)} is taken (another clarity mcp?). Give another: --port 7333` : e.message); process.exit(1); }
  const mark = port === 7332 ? '?agent' : `?agent=${port}`;
  say(`waiting for a page on http://127.0.0.1:${port}. Open yours with ${mark} added to its address.`);
  const url = opt('open', null);
  if (url) {
    const full = url + (url.includes('?') ? '&' : '?') + mark.slice(1);
    const { spawn } = await import('node:child_process');
    const [cmd, cmdArgs] = process.platform === 'darwin' ? ['open', [full]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', full]] : ['xdg-open', [full]];
    try { spawn(cmd, cmdArgs, { stdio: 'ignore', detached: true }).on('error', () => say(`could not open a browser: open ${full} yourself`)).unref(); say(`opening ${full}`); } catch { say(`could not open a browser: open ${full} yourself`); }
  }
  await server.serveStdio();
  await server.close();
  process.exit(0);
}

// ─── game ────────────────────────────────────────────────────────────────────
/** clarity game kits | new "<pitch>" | play [dir] | validate [dir] | export [dir] — the engine for AI agents (game-cli.js) */
async function cmdGame(args) {
  const { gameCommand } = await import('./game-cli.js');
  process.exit(await gameCommand(args, { log, err }));
}

// ─── agent ───────────────────────────────────────────────────────────────────
/**
 * clarity agent | dream | gen | keys | models — Clarity Agent (@clarity-js/agent): an agent that builds with
 * Clarity on the user's own model, Dream Engine, asset connectors, keys and limits. From the project's
 * node_modules, or this repository's packages/.
 */
async function cmdAgentPackage(cmd, args) {
  const { createRequire } = await import('module');
  let url = null;
  try { url = pathToFileURL(createRequire(join(process.cwd(), 'package.json')).resolve('@clarity-js/agent/cli')).href; }
  catch {
    const here = join(dirname(fileURLToPath(import.meta.url)), '../packages/clarity-agent/src/cli.js');
    try { statSync(here); const { ensureHooks } = await import('./game-cli.js'); ensureHooks(); url = pathToFileURL(here).href; } catch { /* not here either */ }
  }
  if (!url) { err('Clarity Agent is not installed here: npm install -D @clarity-js/agent'); process.exit(1); }
  const { main } = await import(url);
  process.exit(await main([cmd, ...args]));
}

/** clarity export godot … — the package @clarity-js/export: the project's own, else the one beside this package. */
async function cmdExport(args) {
  const { createRequire } = await import('module');
  let url = null;
  try { url = pathToFileURL(createRequire(join(process.cwd(), 'package.json')).resolve('@clarity-js/export/cli')).href; }
  catch {
    const here = join(dirname(fileURLToPath(import.meta.url)), '../packages/clarity-export/src/cli.js');
    try { statSync(here); url = pathToFileURL(here).href; } catch { /* not here either */ }
  }
  if (!url) { err('clarity export needs @clarity-js/export, which is not on npm yet: run it from the repository, https://github.com/ozdemirsarman/clarity.js'); process.exit(1); }
  const { main } = await import(url);
  process.exit(await main(args));
}

// ─── mobile ──────────────────────────────────────────────────────────────────
/** clarity mobile doctor | sync | build | verify — the package @clarity-js/mobile: the project's own, else the one beside this package. */
async function cmdMobile(args) {
  const { createRequire } = await import('module');
  let url = null;
  try { url = pathToFileURL(createRequire(join(process.cwd(), 'package.json')).resolve('@clarity-js/mobile/cli')).href; }
  catch {
    const here = join(dirname(fileURLToPath(import.meta.url)), '../packages/clarity-mobile/src/cli/cli.js');
    try { statSync(here); url = pathToFileURL(here).href; } catch { /* not here either */ }
  }
  if (!url) { err('clarity mobile is not installed here: npm install @clarity-js/mobile'); process.exit(2); }
  const { main } = await import(url);
  process.exit(await main(args));
}

// ─── gpu-check ───────────────────────────────────────────────────────────────
/**
 * clarity gpu-check <url> [--scene name] [--frame n] [--replay tape.json] [--out dir] [--json] …
 *
 * Opens the page at <url> in a real browser twice, in a clean context each time: once drawing
 * with WebGL2, once with WebGPU. Takes both to the same moment, reads the two pictures and
 * compares them. A shader the GPU refuses is reported with its material, its stage and its
 * place. The browser is driven from here: nothing of it is in a page's bundle. (gpu-check.js)
 */
async function cmdGpuCheck(args) {
  const { gpuCheck, gpuCheckOptions, formatGpuCheck, GPU_CHECK_USAGE } = await import('./gpu-check.js');
  if (args.includes('--help') || args.includes('-h')) { log(GPU_CHECK_USAGE); return; }
  const json = args.includes('--json');
  let options;
  try { options = gpuCheckOptions(args); }
  catch (e) {
    if (json) console.log(JSON.stringify({ result: 'error', exit: 8, message: e.message }, null, 2));
    else { err(e.message); log(''); log(GPU_CHECK_USAGE); }
    process.exit(8);
  }
  const report = await gpuCheck({ ...options, onProgress: json || !process.stderr.isTTY ? null : (text) => process.stderr.write(`${c.dim}${text}…${c.reset}\n`) });
  if (json) console.log(JSON.stringify(report, null, 2));
  else { log(''); log(formatGpuCheck(report, { color: COLOR, cwd: process.cwd() })); log(''); }
  process.exit(report.exit);
}

function cmdHelp() {
  printBanner();
  log(`${c.bold}Usage:${c.reset}`);
  log(`  clarity dev    [dir] [--port N] [--open]                  Start dev server with HMR`);
  log(`  clarity bundle <entry.js> [--out dist/] [--minify] [--watch] [--prod]  Bundle for production`);
  log(`  clarity build  <file.clarity>            Compile a .clarity file to .js`);
  log(`  clarity build  <directory/>              Compile all .clarity files in a directory`);
  log(`  clarity build  --adapter <name>          Build the app for node | static | vercel | netlify | cloudflare`);
  log(`  clarity deploy [--dry-run] [--name n] [--dir dist] [--no-build]  Build the app and put it on Cloudflare Workers (a wrangler.jsonc is written once)`);
  log(`  clarity model <file.solid> [--out x.glb] [--picture x.png] [--detail 96] [--json]  A solid said in a few lines: checked, then written as .glb`);
  log(`  clarity check  --csp [path]              What a strict Content-Security-Policy would refuse`);
  log(`                 [--server src/server.js] [--out dist]`);
  log(`  clarity ssg     [pagesDir] [--out dist]  Generate static HTML for all pages`);
  log(`  clarity analyze [dist]    [--open] [--json] [--out report.html]  Bundle size report`);;
  log(`  clarity balance <rules.js> [--seeds 24] [--seconds 60] [--until "score >= 10"] [--json]  Play a simulation on many seeds`);
  log(`  clarity mcp    [--port 7332] [--open <url>] [--allow <origin>] [--root .]  An MCP server: an AI agent reads and plays your page, and sees its build errors, routes and log`);
  log(`                 --make: and builds with Clarity (docs, validate, run, look)`);
  log(`  clarity game   kits | new "<pitch>" [--dir d] | play [dir] | validate [dir]  A game from one sentence, played by bots before it is handed over`);
  log(`                 export [dir] --target html|itch|web|pwa|desktop|capacitor|quest  The game packed: one HTML file, an itch.io zip, an installable page, a shell`);
  log(`  clarity export godot <scene folder> [--out dir] [--no-check] [--compare]  A scene as a Godot project, held to its JavaScript (@clarity-js/export, not on npm yet)`);
  log(`  clarity mobile doctor|sync|build|verify …  Is the machine ready, the web app into the native project, the package made and looked into (@clarity-js/mobile)`);
  log(`  clarity agent  ["what to do"] [--model provider:model]  An agent that builds apps, sites and games with Clarity, on your own model (@clarity-js/agent)`);
  log(`  clarity dream  "<idea>"            An idea → dream.md, style.json, assets.yaml (Dream Engine)`);
  log(`  clarity gen    <kind> "<prompt>"   An image, sprite, SVG icon, 3D model, video, voice, sound or music from a connected service`);
  log(`  clarity keys   list | set <id> | limits    Model and service keys (kept on this computer) and spending limits`);
  log(`  clarity ship   <target> [--dir dist]  Publish a build: netlify, cloudflare, vercel, github-pages, surge, itch`);
  log(`  clarity ssg    --base https://mysite.com --concurrent 8  Custom base URL & concurrency`);
  log(`  clarity check  [dir|file] [--no-types]   What does not compile, what the linter finds, and (TypeScript projects) the types`);
  log(`  clarity gpu-check <url> [--frame n] [--replay tape.json] [--scene name] [--out dir] [--json]  Your scene on WebGL2 and on WebGPU, compared (gpu-check --help)`);
  log(`  clarity format [dir|file] [--check]      Format .clarity files (--check: CI mode)`);
  log(`  clarity format --stdin                   Read from stdin, write to stdout`);
  log(`  clarity lint   [dir|file] [--fix]        Lint .clarity files`);
  log(`  clarity lint   --rule <name> [dir|file]  Run a specific rule`);
  log(`  clarity lint   --format json             JSON output`);
  log(`  clarity types  <file.clarity>            Generate TypeScript .d.ts declarations`);
  log(`  clarity ast    <file.clarity>            Print the AST as JSON`);
  log(`  clarity demo                             Run a demo compilation`);
  log(`  clarity help                             Show this help`);
  log(`  clarity --version                        Print the version`);
  log('');
  log(`${c.bold}Examples:${c.reset}`);
  log(`  clarity dev                         Serve cwd on port 3000`);
  log(`  clarity dev ./my-app --port 8080    Serve ./my-app on port 8080`);
  log(`  clarity build examples/counter.clarity`);
  log(`  clarity build examples/`);
  log(`  clarity ssg pages/ --out dist --base https://mysite.com`);
  log(`  clarity ssg --verbose               SSG with a detailed log`);
  log(`  clarity format src/                 Format in place`);
  log(`  clarity format --check src/         For CI: reports, writes nothing`);
  log(`  clarity lint src/ --fix             Lint and fix what can be fixed`);
  log(`  clarity check src/App.clarity`);
  log(`  clarity gpu-check http://localhost:5173/ --frame 120 --out artifacts/scene`);
  log(`  clarity game new "A short platformer across neon rooftops" --dir rooftops`);
  log(`  clarity types src/App.clarity`);
  log('');
  log(`${c.dim}Clarity.js v${VERSION} — AI-Native UI Framework${c.reset}`);
}

// ─── Entry ───────────────────────────────────────────────────────────────────
const [,, command, ...restArgs] = process.argv;
const target = restArgs[0];

switch (command) {
  case 'dev':    cmdDev(restArgs); break;
  case 'bundle': cmdBundle(restArgs); break;
  case 'build': cmdBuild(restArgs); break;
  case 'deploy': cmdDeploy(restArgs); break;
  case 'model': cmdModel(restArgs); break;
  case 'check': cmdCheck(restArgs); break;
  case 'gpu-check': cmdGpuCheck(restArgs); break;
  case 'types': target ? cmdTypes(target) : (err('Usage: clarity types <file>'), process.exit(1)); break;
  case 'ast':   target ? cmdAst(target)   : (err('Usage: clarity ast <file>'), process.exit(1));   break;
  case 'format': cmdFormat(restArgs); break;
  case 'lint':   cmdLint(restArgs);   break;
  case 'ssg':     cmdSsg(restArgs);     break;
  case 'analyze': cmdAnalyze(restArgs); break;
  case 'balance': cmdBalance(restArgs); break;
  case 'mcp':     cmdMcp(restArgs);     break;
  case 'game':    cmdGame(restArgs);    break;
  case 'export':  cmdExport(restArgs);  break;
  case 'mobile':  cmdMobile(restArgs);  break;
  case 'agent': case 'dream': case 'gen': case 'keys': case 'models': case 'ship': cmdAgentPackage(command, restArgs); break;
  case 'demo':  cmdDemo(); break;
  case 'version':
  case '--version':
  case '-V':
    console.log(VERSION); break;
  case 'help':
  case '--help':
  case '-h':
  default:
    cmdHelp();
}
