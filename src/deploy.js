// `clarity deploy`: the app built and put on Cloudflare Workers, with one command.
//
//   clarity deploy                 build, sign in if nobody is, deploy, say the address
//   clarity deploy --dry-run       everything but the upload (nobody needs to be signed in)
//   clarity deploy --name shop     under another name (the address is <name>.<your subdomain>.workers.dev)
//   clarity deploy --no-build      what is already in the build folder
//   clarity deploy --dir out       where the built files are, if not dist
//
// Two shapes of app, told apart by what is in the project:
//
//   a page (the default)     `npm run build` (or Vite), then the folder is served as static assets; an address that
//                            is no file gets index.html, so the router's paths open when they are typed or shared
//                            (or 404.html, where the build made one: a site of prerendered pages)
//   an app with a server     src/server.js and @clarity-js/ssr: `clarity build --adapter cloudflare`, then the
//                            worker answers and the client's files are served beside it
//
// Cloudflare reads wrangler.jsonc at the project's root. If there is none it is written (commit it: a "Deploy to
// Cloudflare" button and Cloudflare's own builds read the same file); one that is there is the project's own and is
// left as it is. The upload is Cloudflare's own tool, wrangler, with its own sign-in: this file never sees a key.

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const CONFIGS = ['wrangler.jsonc', 'wrangler.json', 'wrangler.toml'];
const WINDOWS = process.platform === 'win32';

/** A name Cloudflare takes for a Worker: small letters, digits and dashes, at most 63. */
export function workerName(name) {
  const s = String(name ?? '').replace(/^@[^/]+\//, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 63).replace(/-+$/, '');
  return s || 'clarity-app';
}

/** What the project is and what would be done, with nothing done yet. */
export function plan({ root = process.cwd(), name, dir, server, today = new Date().toISOString().slice(0, 10) } = {}) {
  root = path.resolve(root);
  let pkg = {};
  try { pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')); } catch { /* a folder with no package.json */ }
  const serverEntry = server ?? 'src/server.js';
  let ssrBuild = null;
  if (fs.existsSync(path.join(root, serverEntry))) {
    try { ssrBuild = createRequire(path.join(root, 'package.json')).resolve('@clarity-js/ssr/build'); } catch { /* a server.js of the project's own making */ }
    if (server && !ssrBuild) throw new Error(`--server ${server} needs @clarity-js/ssr in the project: npm install @clarity-js/ssr`);
  } else if (server) throw new Error(`There is no ${server} in this project.`);
  const kind = ssrBuild ? 'server' : 'page';
  const existing = CONFIGS.find((f) => fs.existsSync(path.join(root, f))) ?? null;
  const assets = kind === 'server' ? 'dist/client' : dir ?? (fs.existsSync(path.join(root, 'dist/client/index.html')) ? 'dist/client' : 'dist');
  const config = kind === 'server'
    ? { name: workerName(name ?? pkg.name), main: './dist/worker/index.js', compatibility_date: today, assets: { directory: './dist/client', binding: 'ASSETS', html_handling: 'drop-trailing-slash' } }
    : { name: workerName(name ?? pkg.name), compatibility_date: today, assets: { directory: './' + assets.replace(/^\.\//, ''), html_handling: 'drop-trailing-slash', not_found_handling: fs.existsSync(path.join(root, assets, '404.html')) ? '404-page' : 'single-page-application' } };
  const build = kind === 'server' ? 'clarity build --adapter cloudflare' : pkg.scripts?.build ? 'npm run build' : 'npx vite build';
  return { root, kind, name: config.name, assets, build, ssrBuild, serverEntry, config, configFile: existing ?? 'wrangler.jsonc', writes: !existing };
}

const jsonc = (config) => `// Written by \`clarity deploy\`. Cloudflare reads it: the name is the address (<name>.<your subdomain>.workers.dev),
// and the folder is what is served. Commit it; change it as you like, it is not written again.
${JSON.stringify(config, null, 2)}
`;

/** One command, its output passed on as it comes and kept. → { code, output } */
function run(spawnImpl, cmd, args, { cwd, env, inherit = false, onOutput } = {}) {
  return new Promise((resolve, reject) => {
    // (npm and npx are .cmd files on Windows, which Node starts only through a shell; nothing here has a space in it)
    const child = spawnImpl(cmd, args, { cwd, env, shell: WINDOWS, stdio: inherit ? 'inherit' : ['inherit', 'pipe', 'pipe'] });
    let output = '';
    const take = (d) => { const s = String(d); output = (output + s).slice(-40000); onOutput?.(s); };
    child.stdout?.on('data', take); child.stderr?.on('data', take);
    child.on('error', (e) => reject(new Error(e.code === 'ENOENT' ? `${cmd} is not installed.` : e.message)));
    child.on('close', (code) => resolve({ code, output }));
  });
}

/**
 * Build and deploy. → { ok, url, name, kind, config: 'wrangler.jsonc', wrote, dryRun }
 * `log(line)` hears what is being done; `onOutput(text)` hears the tools' own words.
 */
export async function deploy({ root = process.cwd(), name, dir, server, build = true, dryRun = false, env = process.env, spawnImpl = spawn, log = () => {}, onOutput = () => {} } = {}) {
  const p = plan({ root, name, dir, server });

  if (build) {
    log(`Building (${p.build})…`);
    if (p.kind === 'server') {
      const { build: buildApp } = await import(pathToFileURL(p.ssrBuild).href);
      await buildApp({ adapter: 'cloudflare', root: p.root, server: p.serverEntry, log });
    } else {
      const [cmd, ...args] = p.build.split(' ');
      const r = await run(spawnImpl, cmd, args, { cwd: p.root, env, onOutput });
      if (r.code !== 0) throw new Error(`The build stopped with code ${r.code}.`);
    }
  }
  const index = path.join(p.root, p.assets, 'index.html');
  if (p.kind === 'page' && !fs.existsSync(index)) throw new Error(`There is no ${p.assets}/index.html to serve. ${build ? 'Say where the build puts its files: --dir <folder>.' : 'Build first, or leave --no-build out.'}`);

  let wrote = false;
  if (p.writes) {
    fs.writeFileSync(path.join(p.root, p.configFile), jsonc(p.config));
    wrote = true;
    log(`Wrote ${p.configFile} (commit it).`);
  }

  const signedIn = async () => {
    if (env.CLOUDFLARE_API_TOKEN) return true;
    const who = await run(spawnImpl, 'npx', ['--yes', 'wrangler', 'whoami'], { cwd: p.root, env });
    return who.code === 0 && !/not authenticated|not logged in/i.test(who.output);
  };
  if (!dryRun && !(await signedIn())) {
    log('Nobody is signed in to Cloudflare here: wrangler opens the browser for it.');
    const login = await run(spawnImpl, 'npx', ['--yes', 'wrangler', 'login'], { cwd: p.root, env, inherit: true });
    if (login.code !== 0) throw new Error('Signing in to Cloudflare did not finish. Try again, or set CLOUDFLARE_API_TOKEN (a token that may edit Workers).');
  }

  log(dryRun ? 'Checking the upload (nothing is sent)…' : 'Deploying…');
  const args = ['--yes', 'wrangler', 'deploy', ...(dryRun ? ['--dry-run'] : []), ...(name ? ['--name', workerName(name)] : [])];
  const r = await run(spawnImpl, 'npx', args, { cwd: p.root, env, onOutput });
  const urls = [...r.output.matchAll(/https:\/\/[^\s'")\]]+/g)].map((m) => m[0]).filter((u) => !/developers\.cloudflare\.com|dash\.cloudflare\.com|github\.com|npmjs\.com/.test(u));
  return { ok: r.code === 0, code: r.code, url: dryRun ? null : urls.find((u) => /\.workers\.dev/.test(u)) ?? urls.at(-1) ?? null, name: name ? workerName(name) : p.writes || wrote ? p.name : null, kind: p.kind, assets: p.assets, config: p.configFile, wrote, dryRun, output: r.output.slice(-4000) };
}
