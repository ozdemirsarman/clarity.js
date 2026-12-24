// clarity mobile verify <package>: what is really inside an APK, an AAB, an iOS .app, an .xcarchive or an IPA, held
// against what was built. A build that passes can still ship without a file its page asks for (a packager renamed
// it, an old copy stayed behind): that is found here, before a store or a phone finds it. It reads; it changes
// nothing, sends nothing anywhere, and what passes here has been checked, not accepted by a store.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { check, result, runTool, exists, isDir, readJson, sha, walk, readProject, devLeftovers, permissionCheck, plistKeys, NOT_A_STORE } from './common.js';
import { readZip, bundleSigned } from './zip.js';

/** A package, opened: its kind, its files by path, and where in it the web app and Capacitor's config lie. */
export function openPackage(file) {
  const name = path.basename(file).toLowerCase();
  if (isDir(file)) {
    if (name.endsWith('.xcarchive')) {
      const apps = path.join(file, 'Products/Applications');
      const app = isDir(apps) ? fs.readdirSync(apps).find((f) => f.endsWith('.app')) : null;
      if (!app) throw new Error('no .app under Products/Applications in this archive');
      return { kind: 'xcarchive', platform: 'ios', files: walk(path.join(apps, app)), app: '', web: 'public/', config: 'capacitor.config.json', onDisk: path.join(apps, app) };
    }
    if (name.endsWith('.app')) return { kind: 'app', platform: 'ios', files: walk(file), app: '', web: 'public/', config: 'capacitor.config.json', onDisk: file };
    throw new Error('a folder that is neither an .app nor an .xcarchive');
  }
  if (name.endsWith('.apk')) return { kind: 'apk', platform: 'android', files: readZip(file), web: 'assets/public/', config: 'assets/capacitor.config.json' };
  if (name.endsWith('.aab')) return { kind: 'aab', platform: 'android', files: readZip(file), web: 'base/assets/public/', config: 'base/assets/capacitor.config.json' };
  if (name.endsWith('.ipa')) {
    const files = readZip(file), app = [...files.keys()].map((k) => /^Payload\/[^/]+\.app\//.exec(k)?.[0]).find(Boolean);
    if (!app) throw new Error('no Payload/<name>.app in this .ipa');
    return { kind: 'ipa', platform: 'ios', files, app, web: app + 'public/', config: app + 'capacitor.config.json' };
  }
  throw new Error('not a package this command reads (.apk, .aab, .ipa, .app, .xcarchive)');
}

/** What the web build was when it went in: the folder itself (--web-dir), or the list `clarity mobile sync` wrote. */
export function expectedWeb({ webDir, manifest, dir }) {
  if (webDir) {
    if (!isDir(webDir)) throw new Error(`no folder ${webDir}`);
    return { from: webDir, files: new Map([...walk(webDir)].map(([k, v]) => [k, { path: k, size: v.size, sha256: sha(v.bytes()), bytes: v.bytes }])) };
  }
  const file = manifest ?? path.join(dir, '.clarity-mobile/web-manifest.json'), listed = readJson(file);
  if (manifest && !listed?.files) throw new Error(`${manifest} is not a list written by clarity mobile sync`);
  return listed?.files ? { from: file, files: new Map(listed.files.map((f) => [f.path, f])) } : null;
}

const GZ_FIX = 'Android\'s packager unpacks a .gz asset and drops the ending, so the page asks for a name that is not there. Ask for the name the file has in the package, or give it an ending the packager leaves alone before it is packaged (the "prepare" step of clarity.mobile.json works on the platform\'s copy, not on the web build) and ask for that.';

/** The file in the package that an absent one most likely became. */
function nearest(name, want, web) {
  const found = [];
  if (/\.(gz|br)$/.test(name) && web.has(name.replace(/\.(gz|br)$/, ''))) found.push(name.replace(/\.(gz|br)$/, ''));
  for (const end of ['.gz', '.br']) if (web.has(name + end)) found.push(name + end);
  const base = name.split('/').pop();
  for (const k of web.keys()) if (!found.includes(k) && k.split('/').pop() === base) found.push(k);
  if (want?.sha256) for (const [k, e] of web) if (!found.includes(k) && e.size === want.size && sha(e.bytes()) === want.sha256) found.push(k);
  return found[0] ?? null;
}

/** How the one became the other, as far as the bytes say. */
function became(name, found, wantBytes, foundBytes) {
  if (wantBytes && foundBytes) {
    if (Buffer.compare(wantBytes, foundBytes) === 0) return 'the same bytes under another name';
    if (name.endsWith('.gz')) { try { if (Buffer.compare(zlib.gunzipSync(wantBytes), foundBytes) === 0) return 'unpacked, and its .gz ending dropped'; } catch { /* not gzip after all */ } }
  }
  return name.endsWith('.gz') && found === name.slice(0, -3) ? 'its .gz ending dropped' : 'a file by a like name';
}

/** The pages, scripts and styles in the package that write this file's name. */
function askers(web, name) {
  const base = name.split('/').pop(), out = [];
  for (const [k, e] of web) if (/\.(m?js|html|css)$/.test(k) && k !== name && e.size < 8e6 && e.bytes().includes(base)) out.push(k);
  return out;
}

const LOADS = /(?:new\s+Worker|importScripts|fetch|new\s+URL)\s*\(\s*(['"`])([^'"`\n$]+?\.(?:m?js|wasm|gz|br|bin|json|data|onnx|traineddata))\1/g;
const TAGS = /<script\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']|<link\b[^>]*?\bhref\s*=\s*["']([^"']+)["']/g;
/** A reference as written in `from`, as a path from the web root; null when it leaves the package (https:, //, data:). */
function resolve(ref, from) {
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(ref)) return null;
  const clean = ref.split(/[?#]/)[0];
  return path.posix.normalize(clean.startsWith('/') ? clean.slice(1) : path.posix.join(path.posix.dirname(from), clean)).replace(/^(\.\.\/)+/, '');
}

function findBuildTool(name, env) {
  const home = env.ANDROID_HOME || env.ANDROID_SDK_ROOT, tools = home ? path.join(home, 'build-tools') : null;
  if (tools && isDir(tools)) {
    const v = fs.readdirSync(tools).sort((a, b) => b.localeCompare(a, undefined, { numeric: true })).find((d) => exists(path.join(tools, d, name)));
    if (v) return path.join(tools, v, name);
  }
  return name;
}

/**
 * verify(package, options) → the result.
 *   dir: the project (its capacitor.config.json and clarity.mobile.json say what to expect)
 *   webDir | manifest: what the web build was (else .clarity-mobile/web-manifest.json of the project, if sync wrote one)
 *   appId, permissions: what to expect, over the project's files     allowUnsigned: an unsigned package is looked at, not failed
 *   run(cmd, args): the platform's tools (aapt2, apksigner, plutil, codesign); a tool that is not here leaves its check skipped
 */
export function verify(file, { dir = process.cwd(), webDir, manifest, appId, permissions, strict = false, allowUnsigned = false, run = runTool, env = process.env } = {}) {
  const pkg = openPackage(file), project = readProject(dir), checks = [];
  const web = new Map([...pkg.files].filter(([k]) => k.startsWith(pkg.web)).map(([k, v]) => [k.slice(pkg.web.length), v]));
  checks.push(check('PACKAGE_READ', 'pass', `${pkg.kind}: ${pkg.files.size} files, ${web.size} of them the web app (${pkg.web})`));

  // the page the app opens, and what it names
  const index = web.get('index.html');
  if (!index) checks.push(check('WEB_ENTRY', 'fail', `no ${pkg.web}index.html in the package`, { fix: 'build the web app, run clarity mobile sync, then build the package again' }));
  else {
    const missing = [];
    for (const m of index.bytes().toString('utf8').matchAll(TAGS)) { const to = resolve(m[1] ?? m[2], 'index.html'); if (to && !web.has(to)) missing.push(to); }
    checks.push(missing.length ? check('WEB_ENTRY', 'fail', `index.html names ${missing.join(', ')}, not in the package`, { missing, fix: 'build the web app, run clarity mobile sync, then build the package again' })
      : check('WEB_ENTRY', 'pass', 'index.html is there, and so is every script and stylesheet it names'));
  }

  // every file of the web build: there, and the same
  const built = expectedWeb({ webDir, manifest, dir });
  const told = new Set();
  if (!built) checks.push(check('WEB_FILES', 'skipped', 'nothing to hold the package against: no --web-dir, and clarity mobile sync has written no list for this project', { fix: 'give --web-dir <the built folder>, or run clarity mobile sync before building the package' }));
  else {
    let same = 0; const wrong = [];
    for (const [name, want] of built.files) {
      const have = web.get(name);
      if (have && have.size === want.size && sha(have.bytes()) === want.sha256) { same++; continue; }
      if (have) { wrong.push(check('WEB_FILE_STALE', 'fail', `${name} is in the package with other content than was built`, { expected: name, expectedSha256: want.sha256, foundSha256: sha(have.bytes()), fix: 'the package holds an older or a changed copy: run clarity mobile sync, then build the package again' })); continue; }
      const found = nearest(name, want, web), by = askers(web, name);
      const how = found ? became(name, found, want.bytes?.(), web.get(found).bytes()) : null;
      told.add(name);
      wrong.push(check('WEB_FILE_MISSING', 'fail', `${name} was built but is not in the package${found ? `; ${found} is (${how})` : ''}${by.length ? `; ${by.join(', ')} asks for it by name` : ''}`,
        { expected: name, found, askedBy: by, fix: found && /\.gz$/.test(name) && pkg.platform === 'android' ? GZ_FIX : found ? `the page asks for ${name}: ask for ${found}, or keep the name through packaging` : 'run clarity mobile sync, then build the package again; if it is still absent, the packager leaves it out (its ending, its size, an ignore rule)' }));
    }
    checks.push(...wrong.slice(0, 40));
    checks.push(check('WEB_FILES', wrong.length ? 'fail' : 'pass', `${same} of ${built.files.size} built files are in the package as built${wrong.length ? `, ${wrong.length} ${wrong.length === 1 ? 'is' : 'are'} not` : ''} (held against ${built.from})`, { same, wrong: wrong.length, of: built.files.size }));
  }

  // what the scripts in the package load by name
  for (const [name, e] of web) {
    if (!/\.(m?js|html)$/.test(name) || e.size > 8e6) continue;
    for (const m of e.bytes().toString('utf8').matchAll(LOADS)) {
      const to = resolve(m[2], name), fromRoot = resolve('/' + m[2].replace(/^\.?\//, ''), name);
      if (!to || web.has(to) || web.has(fromRoot) || told.has(to) || told.has(fromRoot)) continue;
      told.add(to);
      const found = nearest(to, null, web);
      checks.push(check('WEB_REFERENCE_MISSING', found ? 'fail' : 'warn', `${name} loads ${m[2]}, which is not in the package${found ? `; ${found} is` : ''}`,
        { expected: to, found, askedBy: [name], required: !!found, fix: found && /\.gz$/.test(to) && pkg.platform === 'android' ? GZ_FIX : found ? `ask for ${found}, or keep the name through packaging` : 'if it is a file of the app, it was left out; if it comes from the network, nothing to do' }));
    }
  }

  // files the project says must be there
  const required = (project.own.required ?? []).filter((f) => !web.has(f));
  if (project.own.required?.length) checks.push(required.length ? check('REQUIRED_FILES', 'fail', `${required.join(', ')}: required by clarity.mobile.json, not in the package`, { missing: required, fix: 'run clarity mobile sync, then build the package again' })
    : check('REQUIRED_FILES', 'pass', `all ${project.own.required.length} files clarity.mobile.json requires are in the package`));

  // nothing of development left in it
  const packed = pkg.files.get(pkg.config), left = packed ? devLeftovers(JSON.parse(packed.bytes().toString('utf8'))) : [];
  checks.push(left.length ? check('DEV_SERVER', 'fail', left.join('; '), { fix: 'take server.url and cleartext out of the Capacitor config, run clarity mobile sync, build again' })
    : check('DEV_SERVER', 'pass', packed ? 'the Capacitor config in the package names no development server' : 'no Capacitor config in the package to name a development server'));

  // whose app it is, and what it asks a person for
  const wantId = appId ?? project.capacitor?.appId ?? null, wantPerms = permissions ?? project.own.permissions?.[pkg.platform];
  let id = null, version = null, perms = null, why = null;
  if (pkg.platform === 'ios') {
    const plist = pkg.files.get(pkg.app + 'Info.plist');
    let xml = plist ? plist.bytes() : null;
    if (xml && xml.subarray(0, 6).toString() === 'bplist') {
      const tmp = pkg.onDisk ? null : fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-mobile-')), at = pkg.onDisk ? path.join(pkg.onDisk, 'Info.plist') : path.join(tmp, 'Info.plist');
      if (tmp) fs.writeFileSync(at, xml);
      const r = run('plutil', ['-convert', 'xml1', '-o', '-', at]);
      if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
      xml = r.found && r.status === 0 ? Buffer.from(r.stdout) : null;
      if (!xml) why = 'Info.plist is a binary plist and plutil is not on this machine';
    }
    if (xml) { const k = plistKeys(xml.toString('utf8')); id = k.CFBundleIdentifier ?? null; version = `${k.CFBundleShortVersionString ?? '?'} (${k.CFBundleVersion ?? '?'})`; perms = Object.keys(k); }
    else why ??= 'no Info.plist in the app';
  } else if (pkg.kind === 'apk') {
    const r = run(findBuildTool('aapt2', env), ['dump', 'badging', file]);
    if (r.found && r.status === 0) {
      const m = /package: name='([^']+)'(?:\s+versionCode='([^']*)')?(?:\s+versionName='([^']*)')?/.exec(r.stdout);
      id = m?.[1] ?? null; version = m ? `${m[3] ?? '?'} (${m[2] ?? '?'})` : null;
      perms = [...r.stdout.matchAll(/uses-permission(?:-sdk-\d+)?: name='([^']+)'/g)].map((x) => x[1]);
    } else why = 'the manifest of an APK is binary and aapt2 (Android build-tools) is not on this machine';
  } else why = 'the manifest of an .aab is not read here (bundletool reads it); verify an APK built from it';
  const toolFix = pkg.platform === 'ios' ? 'run this on a Mac (plutil comes with macOS)' : 'install the Android SDK build-tools and set ANDROID_HOME';
  if (id == null) checks.push(check('APP_ID', 'skipped', why, { fix: toolFix }));
  else if (!wantId) checks.push(check('APP_ID', 'skipped', `the package is ${id}, version ${version}; nothing says which id to expect`, { found: id, version, fix: 'give --app-id, or run where capacitor.config.json is' }));
  else checks.push(id === wantId ? check('APP_ID', 'pass', `${id}, version ${version}`, { found: id, version })
    : check('APP_ID', 'fail', `the package is ${id}, the project is ${wantId}`, { expected: wantId, found: id, version, fix: 'another app\'s package, or the id in the native project was not changed with the config: make them the same' }));
  checks.push(perms == null ? check('PERMISSIONS', 'skipped', why, { fix: toolFix }) : permissionCheck('PERMISSIONS', pkg.platform, perms, wantPerms));
  if (pkg.platform === 'ios') checks.push(pkg.files.has(pkg.app + 'PrivacyInfo.xcprivacy') ? check('IOS_PRIVACY_MANIFEST', 'pass', 'PrivacyInfo.xcprivacy is in the app', { required: false })
    : check('IOS_PRIVACY_MANIFEST', 'warn', 'no PrivacyInfo.xcprivacy in the app', { required: false, fix: 'add the privacy manifest to the App target if the app or a plugin uses an API that needs a stated reason' }));

  // who signed it
  const unsigned = (what) => check('SIGNATURE', allowUnsigned ? 'warn' : 'fail', what, { signing: 'unsigned', required: !allowUnsigned, fix: 'sign it, or pass --allow-unsigned when an unsigned package is what was meant' });
  if (pkg.kind === 'apk') {
    const r = run(findBuildTool('apksigner', env), ['verify', '--print-certs', file]);
    if (!r.found) checks.push(check('SIGNATURE', 'skipped', 'apksigner (Android build-tools) is not on this machine', { fix: 'install the Android SDK build-tools and set ANDROID_HOME' }));
    else if (r.status !== 0) checks.push(unsigned('not signed, or its signature does not verify'));
    else if (/CN=Android Debug/.test(r.stdout)) checks.push(check('SIGNATURE', 'pass', 'signed with the debug key: installs on a device, not for a store', { signing: 'debug' }));
    else checks.push(check('SIGNATURE', 'pass', `signed with a key of its own${/SHA-256 digest: ([0-9a-f]{16})/.exec(r.stdout) ? ` (certificate ${/SHA-256 digest: ([0-9a-f]{16})/.exec(r.stdout)[1]}…)` : ''}`, { signing: 'release' }));
  } else if (pkg.onDisk) {
    const r = run('codesign', ['-dv', '--verbose=2', pkg.onDisk]), said = r.stdout + r.stderr;
    if (!r.found) checks.push(check('SIGNATURE', 'skipped', 'codesign is not on this machine', { fix: 'run this on a Mac with Xcode\'s command line tools' }));
    else if (/not signed at all/.test(said)) checks.push(unsigned('not signed'));
    else if (/Signature=adhoc/.test(said)) checks.push(check('SIGNATURE', 'pass', 'signed ad hoc: runs in a simulator or on this Mac, not for a device or a store', { signing: 'adhoc' }));
    else if (/Authority=(Apple Distribution|iPhone Distribution)/.test(said)) checks.push(check('SIGNATURE', 'pass', 'signed for distribution', { signing: 'distribution' }));
    else if (/Authority=/.test(said)) checks.push(check('SIGNATURE', 'pass', 'signed for development: installs on registered devices, not for a store', { signing: 'development' }));
    else checks.push(check('SIGNATURE', 'skipped', 'codesign did not say who signed it', {}));
  } else if (pkg.kind === 'aab' && !bundleSigned(pkg.files)) checks.push(unsigned('not signed: there is no signature in this .aab'));
  else checks.push(check('SIGNATURE', 'skipped', `the signature of ${pkg.kind === 'aab' ? 'an .aab (it has one) is read by jarsigner or bundletool' : 'an .ipa is read from its unpacked .app with codesign'}, not here`, {}));

  return result('verify', checks, { strict, platform: pkg.platform, package: { kind: pkg.kind, file: path.basename(file) }, note: NOT_A_STORE });
}
