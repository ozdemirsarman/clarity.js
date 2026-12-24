// clarity mobile sync --platform android|ios: the web app built, and its files put into the native project that is
// already there. The project's own build command and its own output folder are used (a mobile build may differ from
// the site's: `npm run build:mobile` into mobile-dist/). A native project a person has changed by hand is never
// removed or made again: if there is none, the command says how to add one and stops. A package for people does not
// go out with a development server's address in it.
import fs from 'node:fs';
import path from 'node:path';
import { check, result, runShell, exists, isDir, sha, walk, readProject, devLeftovers, lastLines, FORMAT, VERSION } from './common.js';

/** The list of what was built: every file's path, size and hash. `clarity mobile verify` holds a package against it. */
export function webManifest(webDir) {
  return { format: FORMAT + '-web', version: VERSION, webDir, files: [...walk(webDir)].map(([name, f]) => ({ path: name, size: f.size, sha256: sha(f.bytes()) })) };
}

/**
 * sync({ dir, platform, mode, buildCommand, webDir, build }) → the result.
 *   mode: 'production' (the default) refuses a config that names a development server; 'development' lets it be
 *   buildCommand, webDir: over clarity.mobile.json and the package's scripts (build:mobile, else build)
 *   sh(line, { cwd, env }): how a command line is run (a test gives its own)
 */
export function sync({ dir = process.cwd(), platform, mode = 'production', buildCommand, webDir, build = true, strict = false, sh = runShell, env = process.env } = {}) {
  const p = readProject(dir), checks = [], add = (...a) => checks.push(check(...a));
  const done = () => result('sync', checks, { strict, platform, mode });
  const out = webDir ?? p.webDir, native = path.join(dir, platform);

  if (!isDir(native)) { add('PLATFORM_DIR', 'fail', `no ${platform}/ folder: the native project has not been added, and it is not made here`, { fix: `npx cap add ${platform}` }); return done(); }
  add('PLATFORM_DIR', 'pass', `${platform}/ is there and is kept as it is`);
  if (p.capacitor?.webDir && path.normalize(p.capacitor.webDir) !== path.normalize(out)) {
    add('WEB_DIR_SAME', 'fail', `the web build is in ${out}/, capacitor.config.json copies ${p.capacitor.webDir}/`, { fix: `set "webDir": "${out}" in capacitor.config.json (it is not changed from here)` });
    return done();
  }
  const left = devLeftovers(p.capacitor);
  if (left.length && mode !== 'development') { add('DEV_SERVER', 'fail', left.join('; '), { fix: 'take them out of the Capacitor config, or say --mode development for a device on your desk' }); return done(); }
  add('DEV_SERVER', left.length ? 'warn' : 'pass', left.length ? `development: ${left.join('; ')}` : 'the config names no development server', { required: !left.length });

  if (build) {
    const line = buildCommand ?? p.own.buildCommand ?? (p.pkg?.scripts?.['build:mobile'] ? 'npm run build:mobile' : p.pkg?.scripts?.build ? 'npm run build' : null);
    if (!line) { add('WEB_BUILD', 'fail', 'no build command: package.json has neither a build:mobile nor a build script', { fix: 'give --build-command, or "buildCommand" in clarity.mobile.json' }); return done(); }
    const r = sh(line, { cwd: dir, env });
    if (r.status !== 0) { add('WEB_BUILD', 'fail', `\`${line}\` ended with ${r.status ?? 'an error'}`, { fix: 'run it yourself to see why', said: lastLines(r.stderr || r.stdout) }); return done(); }
    add('WEB_BUILD', 'pass', `\`${line}\``, { command: line });
  } else add('WEB_BUILD', 'skipped', 'not built here (--no-build): the folder is taken as it is', { required: false });
  if (!exists(path.join(dir, out, 'index.html'))) { add('WEB_DIR', 'fail', `no ${out}/index.html after the build`, { fix: `say where the build writes: --web-dir, or "webDir" in clarity.mobile.json` }); return done(); }
  const list = webManifest(path.join(dir, out));
  list.webDir = out;
  add('WEB_DIR', 'pass', `${out}/: ${list.files.length} files`);
  fs.mkdirSync(path.join(dir, '.clarity-mobile'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.clarity-mobile/web-manifest.json'), JSON.stringify(list, null, 1) + '\n');
  add('WEB_MANIFEST', 'pass', '.clarity-mobile/web-manifest.json: what was built, for clarity mobile verify to hold a package against', { required: false });

  const r = sh(`npx cap sync ${platform}`, { cwd: dir, env });
  if (r.status !== 0) { add('CAP_SYNC', 'fail', `npx cap sync ${platform} ended with ${r.status ?? 'an error'}`, { fix: 'clarity mobile doctor says what is missing', said: lastLines(r.stderr || r.stdout) }); return done(); }
  add('CAP_SYNC', 'pass', `npx cap sync ${platform}`);

  // the project's own step on the platform's copy of the files (never on the web build): a file a packager would
  // rename gets the name the app asks for there, an asset is unpacked for one platform alone
  if (p.own.prepare) {
    const assets = path.join(native, platform === 'android' ? 'app/src/main/assets/public' : 'App/App/public');
    const q = sh(p.own.prepare, { cwd: dir, env: { ...env, CLARITY_MOBILE_PLATFORM: platform, CLARITY_MOBILE_ASSETS: assets, CLARITY_MOBILE_MODE: mode } });
    add('PREPARE', q.status === 0 ? 'pass' : 'fail', q.status === 0 ? `\`${p.own.prepare}\` on ${path.relative(dir, assets)}/` : `\`${p.own.prepare}\` ended with ${q.status ?? 'an error'}`, q.status === 0 ? {} : { fix: 'run it yourself to see why', said: lastLines(q.stderr || q.stdout) });
  }
  return done();
}
