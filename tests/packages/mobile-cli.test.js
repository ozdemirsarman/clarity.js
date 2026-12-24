// clarity mobile doctor / sync / build / verify (@clarity-js/mobile/cli). No phone, simulator, SDK or store is here:
// the projects and packages are small ones made for the test, and the platform's tools (java, gradlew, xcodebuild,
// aapt2, apksigner, plutil, codesign, the project's own command lines) are stand-ins that say what a real one says.
// What is proved is what the commands read, decide and report, and what they never do.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { main, doctor, sync, build, verify, readZip, openPackage, FORMAT, VERSION } from '../../packages/clarity-mobile/src/cli/cli.js'
import { satisfies } from '../../packages/clarity-mobile/src/cli/doctor.js'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const tmp = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-mobile-cli-')))
const put = (dir, files) => { for (const [name, data] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }); fs.writeFileSync(path.join(dir, name), data) } return dir }
const tree = (dir) => { const out = {}; const go = (d, under) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const rel = under ? under + '/' + e.name : e.name; if (e.isDirectory()) go(path.join(d, e.name), rel); else out[rel] = crypto.createHash('sha256').update(fs.readFileSync(path.join(d, e.name))).digest('hex') } }; go(dir, ''); return out }
const by = (r, code) => r.checks.filter((c) => c.code === code)
const one = (r, code) => { const found = by(r, code); assert.equal(found.length, 1, `one ${code} check (found ${found.length}: ${r.checks.map((c) => c.code).join(' ')})`); return found[0] }

// a zip written by hand (stored, or deflated where asked), as an APK or an IPA is one
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
function zip(file, entries, deflate = []) {
  const parts = [], central = []; let at = 0, count = 0
  for (const [name, content] of Object.entries(entries)) {
    const data = Buffer.from(content), n = Buffer.from(name), packed = deflate.includes(name) ? zlib.deflateRawSync(data) : data, method = deflate.includes(name) ? 8 : 0, crc = crc32(data)
    const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(method, 8); local.writeUInt32LE(crc, 14); local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(n.length, 26)
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(method, 10); c.writeUInt32LE(crc, 16); c.writeUInt32LE(packed.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42)
    parts.push(local, n, packed); central.push(c, n); at += 30 + n.length + packed.length; count++
  }
  const dir = Buffer.concat(central), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(count, 8); end.writeUInt16LE(count, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16)
  fs.writeFileSync(file, Buffer.concat([...parts, dir, end])); return file
}

// the platform's tools, standing in: each answers as its real one would; one that is not given is not on the machine
function tools(answers = {}) {
  const calls = []
  const run = (cmd, args = [], o = {}) => { const name = path.basename(cmd); calls.push([name, ...args]); const a = answers[name]; return a ? { found: true, status: 0, stdout: '', stderr: '', ...(typeof a === 'function' ? a(args, o) : a) } : { found: false, status: null, stdout: '', stderr: 'ENOENT' } }
  return Object.assign(run, { calls })
}

// a web build with an OCR worker that loads a gzipped model by name (the shape of the real fault)
const MODEL = zlib.gzipSync(Buffer.from('a small model: weights, weights, weights. '.repeat(30)))
const WEB = {
  'index.html': '<!doctype html><title>Market</title><link rel="stylesheet" href="app.css"><script type="module" src="./app.js"></script>',
  'app.js': "const ocr = new Worker('ocr/worker.js')\nexport const read = (picture) => ocr.postMessage(picture)\n",
  'app.css': 'body{margin:0}',
  'ocr/worker.js': "self.onmessage = async () => { const r = await fetch('model.bin.gz'); postMessage((await r.arrayBuffer()).byteLength) }\n",
  'ocr/model.bin.gz': MODEL,
}
const inApk = (web, more = {}) => ({ 'AndroidManifest.xml': '\u0003\u0000binary', ...Object.fromEntries(Object.entries(web).map(([k, v]) => ['assets/public/' + k, v])), 'assets/capacitor.config.json': '{"appId":"com.example.market","appName":"Market","webDir":"mobile-dist"}', ...more })
const project = (more = {}) => put(tmp(), { 'package.json': '{"name":"market","scripts":{"build:mobile":"vite build --outDir mobile-dist"}}', 'capacitor.config.json': '{"appId":"com.example.market","appName":"Market","webDir":"mobile-dist"}', ...more })

test('verify: the packager that dropped a .gz ending is caught: the path expected, the path found, and what to do', async () => {
  const dir = project(), web = put(path.join(dir, 'mobile-dist'), WEB), before = tree(web)
  // as Android's packager left it: the model unpacked, its .gz ending gone; the worker still asks for model.bin.gz
  const { 'ocr/model.bin.gz': gone, ...rest } = WEB
  const apk = zip(path.join(dir, 'app-debug.apk'), inApk({ ...rest, 'ocr/model.bin': zlib.gunzipSync(MODEL) }), ['assets/public/app.js'])
  const r = verify(apk, { dir, webDir: web, run: tools() })
  assert.equal(r.ok, false)
  const miss = one(r, 'WEB_FILE_MISSING')
  assert.equal(miss.status, 'fail'); assert.equal(miss.expected, 'ocr/model.bin.gz'); assert.equal(miss.found, 'ocr/model.bin'); assert.deepEqual(miss.askedBy, ['ocr/worker.js'])
  assert.match(miss.why, /ocr\/model\.bin\.gz was built but is not in the package; ocr\/model\.bin is \(unpacked, and its \.gz ending dropped\); ocr\/worker\.js asks for it by name/)
  assert.match(miss.fix, /packager unpacks a \.gz asset and drops the ending/)
  assert.equal(one(r, 'WEB_FILES').status, 'fail'); assert.equal(one(r, 'WEB_FILES').same, 4)
  assert.equal(by(r, 'WEB_REFERENCE_MISSING').length, 0, 'said once, not twice')
  // with nothing to hold it against, what the worker itself asks for still gives it away
  const alone = verify(apk, { dir, run: tools() })
  assert.equal(alone.ok, false); assert.equal(one(alone, 'WEB_FILES').status, 'skipped')
  const ref = one(alone, 'WEB_REFERENCE_MISSING')
  assert.equal(ref.status, 'fail'); assert.equal(ref.expected, 'ocr/model.bin.gz'); assert.equal(ref.found, 'ocr/model.bin'); assert.deepEqual(ref.askedBy, ['ocr/worker.js'])
  // the same bytes under another name are told apart from an unpacked file
  const renamed = verify(zip(path.join(dir, 'renamed.apk'), inApk({ ...rest, 'ocr/model.bin': MODEL })), { dir, webDir: web, run: tools() })
  assert.match(one(renamed, 'WEB_FILE_MISSING').why, /the same bytes under another name/)
  // the path and the content put right: it passes, and says how many files it held
  const good = verify(zip(path.join(dir, 'fixed.apk'), inApk(WEB)), { dir, webDir: web, run: tools() })
  assert.equal(good.ok, true, JSON.stringify(good.checks.filter((c) => c.status === 'fail')))
  assert.equal(one(good, 'WEB_FILES').status, 'pass'); assert.equal(one(good, 'WEB_FILES').same, 5); assert.equal(one(good, 'WEB_ENTRY').status, 'pass')
  assert.match(good.note, /not accepted/)
  // the command: one JSON object, exit code 1 then 0; the web build was read and not touched
  const out = []
  assert.equal(await main(['verify', apk, '--web-dir', web, '--dir', dir, '--json'], { log: (l) => out.push(l), run: tools() }), 1)
  const said = JSON.parse(out.join('\n')); assert.equal(said.format, FORMAT); assert.equal(said.version, VERSION); assert.equal(said.command, 'verify'); assert.equal(said.ok, false)
  assert.equal(await main(['verify', path.join(dir, 'fixed.apk'), '--web-dir', web, '--dir', dir], { log: () => {}, run: tools() }), 0)
  assert.deepEqual(tree(web), before)
})

test('verify: an older copy, a file left out, a script index.html names; and the list sync wrote stands in for the folder', () => {
  const dir = project(), web = put(path.join(dir, 'mobile-dist'), WEB)
  const { 'app.css': css, ...rest } = WEB
  const apk = zip(path.join(dir, 'app.apk'), inApk({ ...rest, 'app.js': "const ocr = new Worker('ocr/worker.js') // last week's\n" }))
  const r = verify(apk, { dir, webDir: web, run: tools() })
  assert.equal(one(r, 'WEB_FILE_STALE').expected, 'app.js'); assert.notEqual(one(r, 'WEB_FILE_STALE').expectedSha256, one(r, 'WEB_FILE_STALE').foundSha256)
  assert.equal(one(r, 'WEB_FILE_MISSING').expected, 'app.css'); assert.equal(one(r, 'WEB_FILE_MISSING').found, null)
  assert.equal(one(r, 'WEB_ENTRY').status, 'fail'); assert.deepEqual(one(r, 'WEB_ENTRY').missing, ['app.css'])
  // sync's list instead of the folder: the same findings, by hash
  const s = sync({ dir, platform: 'android', build: false, sh: () => ({ status: 0, stdout: '', stderr: '' }) })
  assert.equal(by(s, 'PLATFORM_DIR')[0].status, 'fail', 'no android/ here: sync stops, and writes no list')
  fs.mkdirSync(path.join(dir, 'android'))
  assert.equal(sync({ dir, platform: 'android', build: false, sh: () => ({ status: 0, stdout: '', stderr: '' }) }).ok, true)
  fs.rmSync(web, { recursive: true })
  const listed = verify(apk, { dir, run: tools() })
  assert.equal(one(listed, 'WEB_FILE_STALE').expected, 'app.js'); assert.equal(one(listed, 'WEB_FILE_MISSING').expected, 'app.css'); assert.match(one(listed, 'WEB_FILES').why, /web-manifest\.json/)
  // a file the project says must be there
  put(dir, { 'clarity.mobile.json': '{"required":["ocr/model.bin.gz","data/prices.json"]}' })
  assert.deepEqual(one(verify(apk, { dir, run: tools() }), 'REQUIRED_FILES').missing, ['data/prices.json'])
})

test('verify: another app\'s id, a sensitive permission nobody expected, a development server left in, who signed it; a tool that is absent is skipped, and strict does not let that pass', () => {
  const dir = project({ 'clarity.mobile.json': '{"permissions":{"android":["ACCESS_COARSE_LOCATION"],"ios":["NSLocationWhenInUseUsageDescription"]}}' })
  const web = put(path.join(dir, 'mobile-dist'), WEB), apk = zip(path.join(dir, 'app.apk'), inApk(WEB))
  const badging = (id, perms) => ({ stdout: `package: name='${id}' versionCode='7' versionName='1.0.3' platformBuildVersionName='16'\n${perms.map((p) => `uses-permission: name='android.permission.${p}'`).join('\n')}\n` })
  const debug = { stdout: 'Signer #1 certificate DN: C=US, O=Android, CN=Android Debug\nSigner #1 certificate SHA-256 digest: 0f1e2d3c4b5a69788796a5b4c3d2e1f00f1e2d3c4b5a69788796a5b4c3d2e1f0\n' }
  const right = verify(apk, { dir, webDir: web, run: tools({ aapt2: badging('com.example.market', ['INTERNET', 'ACCESS_COARSE_LOCATION']), apksigner: debug }) })
  assert.equal(right.ok, true); assert.equal(one(right, 'APP_ID').found, 'com.example.market'); assert.equal(one(right, 'APP_ID').version, '1.0.3 (7)'); assert.equal(one(right, 'PERMISSIONS').status, 'pass'); assert.equal(one(right, 'SIGNATURE').signing, 'debug')
  const wrong = verify(apk, { dir, webDir: web, run: tools({ aapt2: badging('com.other.app', ['INTERNET', 'ACCESS_COARSE_LOCATION', 'CAMERA']), apksigner: { status: 1, stderr: 'DOES NOT VERIFY' } }) })
  assert.equal(wrong.ok, false)
  assert.equal(one(wrong, 'APP_ID').status, 'fail'); assert.equal(one(wrong, 'APP_ID').expected, 'com.example.market'); assert.equal(one(wrong, 'APP_ID').found, 'com.other.app')
  assert.equal(one(wrong, 'PERMISSIONS').status, 'fail'); assert.deepEqual(one(wrong, 'PERMISSIONS').unexpected, ['CAMERA'])
  assert.equal(one(wrong, 'SIGNATURE').status, 'fail'); assert.equal(one(wrong, 'SIGNATURE').signing, 'unsigned')
  const meant = verify(apk, { dir, webDir: web, allowUnsigned: true, run: tools({ aapt2: badging('com.example.market', []), apksigner: { status: 1 } }) })
  assert.equal(meant.ok, true); assert.equal(one(meant, 'SIGNATURE').status, 'warn')
  const own = verify(apk, { dir, webDir: web, run: tools({ aapt2: badging('com.example.market', []), apksigner: { stdout: 'Signer #1 certificate DN: CN=Somebody\nSigner #1 certificate SHA-256 digest: 00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff\n' } }) })
  assert.equal(one(own, 'SIGNATURE').signing, 'release'); assert.match(one(own, 'SIGNATURE').why, /certificate 0011223344556677…/); assert.doesNotMatch(JSON.stringify(own), /Somebody/, 'the signer\'s name is not repeated')
  // no Android tools on this machine: the three checks are skipped, which passes unless the CI is strict
  const bare = verify(apk, { dir, webDir: web, run: tools() })
  assert.deepEqual(['APP_ID', 'PERMISSIONS', 'SIGNATURE'].map((c) => one(bare, c).status), ['skipped', 'skipped', 'skipped']); assert.equal(bare.ok, true)
  assert.equal(verify(apk, { dir, webDir: web, strict: true, run: tools() }).ok, false)
  // a development server's address left in the packaged config
  const dev = verify(zip(path.join(dir, 'dev.apk'), inApk(WEB, { 'assets/capacitor.config.json': '{"appId":"com.example.market","server":{"url":"http://192.168.1.20:5173","cleartext":true}}' })), { dir, webDir: web, run: tools() })
  assert.equal(one(dev, 'DEV_SERVER').status, 'fail'); assert.match(one(dev, 'DEV_SERVER').why, /192\.168\.1\.20:5173.*cleartext/)

  // iOS: an .app folder, the same in an .xcarchive, and in an .ipa
  const plist = (id, keys) => `<?xml version="1.0"?><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>${id}</string><key>CFBundleShortVersionString</key><string>1.0</string><key>CFBundleVersion</key><string>3</string>${keys.map((k) => `<key>${k}</key><string>why</string>`).join('')}<key>UIRequiresFullScreen</key><true/></dict></plist>`
  const inApp = (id, keys, more = {}) => ({ 'Info.plist': plist(id, keys), 'capacitor.config.json': '{"appId":"com.example.market"}', ...Object.fromEntries(Object.entries(WEB).map(([k, v]) => ['public/' + k, v])), ...more })
  const app = put(path.join(dir, 'ios-out/App.app'), inApp('com.example.market', ['NSLocationWhenInUseUsageDescription'], { 'PrivacyInfo.xcprivacy': '<plist/>' }))
  const ios = verify(app, { dir, webDir: web, run: tools({ codesign: { stderr: 'Executable=App\nSignature=adhoc\n' } }) })
  assert.equal(ios.ok, true, JSON.stringify(ios.checks.filter((c) => c.status === 'fail'))); assert.equal(ios.platform, 'ios'); assert.equal(one(ios, 'APP_ID').version, '1.0 (3)'); assert.equal(one(ios, 'SIGNATURE').signing, 'adhoc'); assert.equal(one(ios, 'IOS_PRIVACY_MANIFEST').status, 'pass')
  const archive = put(path.join(dir, 'ios-out/App.xcarchive/Products/Applications/App.app'), inApp('com.other.app', ['NSLocationWhenInUseUsageDescription', 'NSCameraUsageDescription']))
  const bad = verify(path.join(dir, 'ios-out/App.xcarchive'), { dir, webDir: web, run: tools({ codesign: { stderr: 'Authority=Apple Development: someone\nAuthority=Apple Worldwide Developer Relations\n' } }) })
  assert.equal(bad.package.kind, 'xcarchive'); assert.equal(one(bad, 'APP_ID').status, 'fail'); assert.deepEqual(one(bad, 'PERMISSIONS').unexpected, ['NSCameraUsageDescription']); assert.equal(one(bad, 'SIGNATURE').signing, 'development'); assert.equal(one(bad, 'IOS_PRIVACY_MANIFEST').status, 'warn')
  assert.ok(archive)
  const ipa = zip(path.join(dir, 'App.ipa'), Object.fromEntries(Object.entries(inApp('com.example.market', [])).map(([k, v]) => ['Payload/App.app/' + k, v])))
  const packed = verify(ipa, { dir, webDir: web, run: tools() })
  assert.equal(packed.package.kind, 'ipa'); assert.equal(one(packed, 'APP_ID').status, 'pass'); assert.equal(one(packed, 'WEB_FILES').same, 5); assert.equal(one(packed, 'SIGNATURE').status, 'skipped')
  // a binary Info.plist is read through plutil where there is one, and skipped where there is not
  const bin = put(path.join(dir, 'ios-out/Bin.app'), { ...inApp('x', []), 'Info.plist': Buffer.concat([Buffer.from('bplist00'), Buffer.alloc(8)]) })
  assert.equal(one(verify(bin, { dir, webDir: web, run: tools({ plutil: { stdout: plist('com.example.market', []) } }) }), 'APP_ID').status, 'pass')
  assert.equal(one(verify(bin, { dir, webDir: web, run: tools() }), 'APP_ID').status, 'skipped')
})

test('a zip is read as it is written: stored and deflated entries; what is not a zip says so', () => {
  const dir = tmp(), file = zip(path.join(dir, 'a.zip'), { 'a.txt': 'stored', 'dir/b.txt': 'deflated, '.repeat(50) }, ['dir/b.txt'])
  const z = readZip(file)
  assert.deepEqual([...z.keys()], ['a.txt', 'dir/b.txt']); assert.equal(z.get('a.txt').bytes().toString(), 'stored'); assert.equal(z.get('dir/b.txt').bytes().toString(), 'deflated, '.repeat(50)); assert.equal(z.get('dir/b.txt').size, 500)
  fs.writeFileSync(path.join(dir, 'not.apk'), 'plain text')
  assert.throws(() => openPackage(path.join(dir, 'not.apk')), /not a zip/)
  assert.throws(() => openPackage(file), /not a package this command reads/)
})

const NODE_MODULES = (v = '9.0.0', node = '>=22.0.0') => Object.fromEntries(['core', 'cli', 'android', 'ios'].map((n) => [`node_modules/@capacitor/${n}/package.json`, JSON.stringify({ name: '@capacitor/' + n, version: v, ...(n === 'cli' ? { engines: { node } } : {}) })]))
const ANDROID = (id = 'com.example.market') => ({
  'android/gradlew': '#!/bin/sh\n', 'android/gradle/wrapper/gradle-wrapper.properties': 'distributionUrl=https\\://services.gradle.org/distributions/gradle-8.14.3-all.zip\n',
  'android/app/build.gradle': `android {\n  defaultConfig {\n    applicationId "${id}"\n    versionCode 7\n    versionName "1.0.3"\n  }\n}\n`,
  'android/app/capacitor.build.gradle': 'android { compileOptions { sourceCompatibility JavaVersion.VERSION_21 } }\n',
  'android/app/src/main/AndroidManifest.xml': '<manifest><uses-permission android:name="android.permission.INTERNET" /><uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" /></manifest>',
})
const JAVA = (v) => ({ java: { stderr: `openjdk version "${v}" 2026-07-15\nOpenJDK Runtime Environment\n` } })

test('doctor, Android: what is installed, what it needs, whose app, its version and permissions; it looks and changes nothing', () => {
  const dir = project({ ...NODE_MODULES(), ...ANDROID(), 'mobile-dist/index.html': '<!doctype html>', 'clarity.mobile.json': '{"webDir":"mobile-dist","permissions":{"android":["ACCESS_COARSE_LOCATION"]}}' })
  const sdk = tmp(), before = tree(dir), run = tools(JAVA('21.0.4'))
  const r = doctor({ dir, platform: 'android', run, env: { ANDROID_HOME: sdk }, node: 'v22.12.0' })
  assert.equal(r.ok, true, JSON.stringify(r.checks.filter((c) => c.status === 'fail')))
  assert.deepEqual(r.checks.map((c) => c.code), ['CAPACITOR_PACKAGES', 'NODE', 'CAPACITOR_CONFIG', 'APP_ID', 'DEV_SERVER', 'WEB_DIR', 'PLATFORM_DIR', 'JDK', 'ANDROID_SDK', 'GRADLE', 'ANDROID_APP', 'ANDROID_SIGNING', 'ANDROID_PERMISSIONS'])
  assert.equal(one(r, 'ANDROID_APP').version, '1.0.3'); assert.equal(one(r, 'ANDROID_APP').build, 7); assert.match(one(r, 'GRADLE').why, /8\.14\.3/); assert.match(one(r, 'NODE').why, /asks for >=22\.0\.0/)
  assert.equal(one(r, 'ANDROID_SIGNING').status, 'warn'); assert.equal(one(r, 'ANDROID_SIGNING').required, false)
  for (const c of r.checks) { assert.equal(typeof c.why, 'string'); if (c.status !== 'pass') assert.ok(c.fix, c.code + ' says what to do') }
  assert.deepEqual(run.calls, [['java', '-version']], 'the one thing it asked the machine'); assert.deepEqual(tree(dir), before, 'nothing written')
  // each thing that can be wrong, under its own code
  const fails = (o, more = {}) => doctor({ dir: o.dir ?? dir, platform: 'android', run: tools(o.java ?? JAVA('21.0.4')), env: o.env ?? { ANDROID_HOME: sdk }, node: o.node ?? 'v22.12.0', ...more }).checks.filter((c) => c.status === 'fail').map((c) => c.code)
  assert.deepEqual(fails({ node: 'v20.11.1' }), ['NODE']); assert.deepEqual(fails({ java: JAVA('17.0.9') }), ['JDK']); assert.deepEqual(fails({ java: {} }), ['JDK']); assert.deepEqual(fails({ env: {} }), ['ANDROID_SDK'])
  assert.deepEqual(fails({ dir: project({ ...NODE_MODULES(), ...ANDROID('com.other.app'), 'clarity.mobile.json': '{"permissions":{"android":[]}}' }) }), ['ANDROID_APP', 'ANDROID_PERMISSIONS'])
  assert.deepEqual(fails({ dir: project({ ...NODE_MODULES() }) }), ['PLATFORM_DIR', 'GRADLE'])
  assert.deepEqual(fails({ dir: project({ ...ANDROID() }) }), ['CAPACITOR_PACKAGES'])
  const dev = project({ ...NODE_MODULES(), ...ANDROID(), 'capacitor.config.json': '{"appId":"market","appName":"Market","webDir":"dist","server":{"url":"http://10.0.2.2:5173"}}', 'clarity.mobile.json': '{"webDir":"mobile-dist"}' })
  assert.deepEqual(fails({ dir: dev }), ['APP_ID', 'WEB_DIR_SAME', 'DEV_SERVER', 'ANDROID_APP'])
  assert.deepEqual(fails({ dir: project({ ...ANDROID(), 'node_modules/@capacitor/core/package.json': '{"version":"9.0.0"}', 'node_modules/@capacitor/cli/package.json': '{"version":"7.4.0"}', 'node_modules/@capacitor/android/package.json': '{"version":"9.0.0"}' }) }), ['CAPACITOR_PACKAGES'])
  // a plugin that compiles with one JDK and no other: a newer one on the PATH does not do (a real build with JDK 25 stopped there).
  // The one it asks for here is a number no machine has: doctor also looks where Linux keeps its JDKs, and GitHub's runner has a 21
  const pinned = { 'package.json': '{"dependencies":{"@capacitor/geolocation":"^9.0.0"}}', 'node_modules/@capacitor/geolocation/android/build.gradle': 'kotlin {\n    jvmToolchain(97)\n}\n' }
  const at = (java, more = {}, env = {}) => one(doctor({ dir: project({ ...NODE_MODULES(), ...ANDROID(), ...pinned, ...more }), platform: 'android', run: tools(JAVA(java)), env: { ANDROID_HOME: sdk, ...env }, node: 'v22.12.0' }), 'JDK_TOOLCHAIN')
  assert.equal(at('97.0.1').status, 'pass'); assert.equal(at('25.0.1').status, 'fail'); assert.match(at('25.0.1').why, /@capacitor\/geolocation compiles with JDK 97 and no other.*JDK 25 is not it/)
  assert.equal(at('25.0.1', {}, { HOME: put(tmp(), { '.gradle/jdks/eclipse_adoptium-97-aarch64/release': 'x' }) }).status, 'pass', 'one Gradle finds by itself')
  assert.equal(at('25.0.1', { 'android/build.gradle': 'java.toolchain.languageVersion.set(JavaLanguageVersion.of(25))' }).status, 'pass', 'the project said another will do')
  // a range it can read, and one it says it cannot
  assert.equal(satisfies('v22.12.0', '>=22.0.0'), true); assert.equal(satisfies('20.19.0', '>=22.0.0'), false); assert.equal(satisfies('20.19.0', '^18.0.0 || >=20.10.0'), true); assert.equal(satisfies('22.0.0', 'latest'), null)
})

test('doctor, iOS: Xcode, the project\'s id and version against the config, purpose strings, the privacy manifest', () => {
  const pbx = (id, team = '') => `buildSettings = {\n CURRENT_PROJECT_VERSION = 3;\n MARKETING_VERSION = 1.0;\n PRODUCT_BUNDLE_IDENTIFIER = ${id};\n ${team ? `DEVELOPMENT_TEAM = ${team};` : ''}\n};`
  const IOS = (id, keys, team) => ({ 'ios/App/App.xcodeproj/project.pbxproj': pbx(id, team), 'ios/App/App/Info.plist': `<plist><dict>${keys.map((k) => `<key>${k}</key><string>why</string>`).join('')}</dict></plist>` })
  const dir = project({ ...NODE_MODULES(), ...IOS('com.example.market', ['NSLocationWhenInUseUsageDescription'], 'ABCDE12345'), 'ios/App/App/PrivacyInfo.xcprivacy': '<plist/>', 'clarity.mobile.json': '{"permissions":{"ios":["NSLocationWhenInUseUsageDescription"]}}' })
  const run = tools({ xcodebuild: { stdout: 'Xcode 26.1\nBuild version 17B55\n' } })
  const r = doctor({ dir, platform: 'ios', run, node: 'v22.12.0' })
  assert.equal(r.ok, true, JSON.stringify(r.checks.filter((c) => c.status === 'fail')))
  assert.match(one(r, 'XCODE').why, /Xcode 26\.1/); assert.equal(one(r, 'IOS_APP').build, '3'); assert.equal(one(r, 'IOS_SIGNING').status, 'pass'); assert.equal(one(r, 'IOS_PRIVACY_MANIFEST').status, 'pass'); assert.deepEqual(run.calls, [['xcodebuild', '-version']])
  assert.doesNotMatch(JSON.stringify(r), /ABCDE12345/, 'the team is not repeated')
  const other = doctor({ dir: project({ ...NODE_MODULES(), ...IOS('com.other.app', ['NSCameraUsageDescription']), 'clarity.mobile.json': '{"permissions":{"ios":[]}}' }), platform: 'ios', run: tools(), node: 'v22.12.0' })
  assert.deepEqual(other.checks.filter((c) => c.status === 'fail').map((c) => c.code), ['XCODE', 'IOS_APP', 'IOS_PURPOSE_STRINGS'])
  assert.deepEqual(other.checks.filter((c) => c.status === 'warn').map((c) => c.code), ['WEB_DIR', 'IOS_SIGNING', 'IOS_PRIVACY_MANIFEST'])
  // purpose strings nobody listed are named, and left to be looked at
  const unsaid = doctor({ dir: project({ ...NODE_MODULES(), ...IOS('com.example.market', ['NSCameraUsageDescription']) }), platform: 'ios', run, node: 'v22.12.0' })
  assert.equal(one(unsaid, 'IOS_PURPOSE_STRINGS').status, 'warn'); assert.match(one(unsaid, 'IOS_PURPOSE_STRINGS').fix, /"ios": \["NSCameraUsageDescription"\]/)
})

test('sync: the project\'s own build command and output folder; the native project is kept; a development server does not go out; the prepare step works on the platform\'s copy', () => {
  const dir = project({ 'android/keep-this.txt': 'changed by hand', 'clarity.mobile.json': '{"webDir":"mobile-dist","prepare":"node scripts/mobile-prepare.mjs"}' })
  const lines = [], sh = (line, o) => { lines.push([line, o.env?.CLARITY_MOBILE_PLATFORM ?? null, o.env?.CLARITY_MOBILE_ASSETS ? path.relative(dir, o.env.CLARITY_MOBILE_ASSETS) : null]); if (line === 'npm run build:mobile') put(path.join(dir, 'mobile-dist'), WEB); return { status: 0, stdout: '', stderr: '' } }
  const r = sync({ dir, platform: 'android', sh })
  assert.equal(r.ok, true, JSON.stringify(r.checks.filter((c) => c.status === 'fail')))
  assert.deepEqual(lines, [['npm run build:mobile', null, null], ['npx cap sync android', null, null], ['node scripts/mobile-prepare.mjs', 'android', 'android/app/src/main/assets/public']])
  assert.equal(fs.readFileSync(path.join(dir, 'android/keep-this.txt'), 'utf8'), 'changed by hand')
  const list = JSON.parse(fs.readFileSync(path.join(dir, '.clarity-mobile/web-manifest.json'), 'utf8'))
  assert.equal(list.webDir, 'mobile-dist'); assert.deepEqual(list.files.map((f) => f.path), ['app.css', 'app.js', 'index.html', 'ocr/model.bin.gz', 'ocr/worker.js']); assert.equal(list.files[3].size, MODEL.length)
  // a build command given, and one that fails
  const given = []; sync({ dir, platform: 'ios', buildCommand: 'npm run build -- --mode app', sh: (l) => { given.push(l); return { status: 0, stdout: '', stderr: '' } } })
  assert.deepEqual(given, [], 'no ios/ folder: nothing was run, and none was made'); assert.equal(fs.existsSync(path.join(dir, 'ios')), false)
  const failed = sync({ dir, platform: 'android', buildCommand: 'npm run nope', sh: () => ({ status: 1, stdout: '', stderr: 'npm error Missing script: "nope"' }) })
  assert.equal(failed.ok, false); assert.equal(one(failed, 'WEB_BUILD').status, 'fail'); assert.match(one(failed, 'WEB_BUILD').said, /Missing script/); assert.equal(by(failed, 'CAP_SYNC').length, 0)
  // a development server in the config: production stops before anything runs, development says so and goes on
  put(dir, { 'capacitor.config.json': '{"appId":"com.example.market","appName":"Market","webDir":"mobile-dist","server":{"url":"http://192.168.1.20:5173","cleartext":true}}' })
  const ran = [], quiet = (l) => { ran.push(l); return { status: 0, stdout: '', stderr: '' } }
  const stopped = sync({ dir, platform: 'android', sh: quiet })
  assert.equal(stopped.ok, false); assert.equal(one(stopped, 'DEV_SERVER').status, 'fail'); assert.deepEqual(ran, [])
  const desk = sync({ dir, platform: 'android', mode: 'development', sh: quiet })
  assert.equal(desk.ok, true); assert.equal(one(desk, 'DEV_SERVER').status, 'warn'); assert.equal(ran.length, 3)
  // the folder the build writes is not the one Capacitor copies: said, and the config is not changed from here
  put(dir, { 'capacitor.config.json': '{"appId":"com.example.market","appName":"Market","webDir":"dist"}' })
  assert.equal(one(sync({ dir, platform: 'android', sh: quiet }), 'WEB_DIR_SAME').status, 'fail'); assert.match(fs.readFileSync(path.join(dir, 'capacitor.config.json'), 'utf8'), /"webDir":"dist"/)
  assert.ok(!ran.concat(lines.map((l) => l[0])).some((l) => /cap add|rm |rmdir/.test(l)), 'a native project is never added or removed from here')
})

test('build: Gradle\'s wrapper and xcodebuild, run; compile, archive and signing told apart; nothing is ever uploaded', () => {
  const dir = project({ ...ANDROID(), 'ios/App/App.xcworkspace/contents.xcworkspacedata': '<Workspace/>' })
  const calls = []
  const gradle = (leaves) => tools({ gradlew: (args, o) => { calls.push(['gradlew', ...args, path.relative(dir, o.cwd)]); if (leaves) put(dir, { [leaves]: 'package' }); return { status: 0 } } })
  const apk = build({ dir, platform: 'android', format: 'apk', mode: 'debug', run: gradle('android/app/build/outputs/apk/debug/app-debug.apk') })
  assert.equal(apk.ok, true); assert.deepEqual(apk.states, { compile: 'done', archive: 'not asked', sign: 'debug', upload: 'never' }); assert.deepEqual(apk.outputs.map((o) => path.relative(dir, o)), ['android/app/build/outputs/apk/debug/app-debug.apk'])
  const unsigned = build({ dir, platform: 'android', format: 'apk', mode: 'release', run: gradle('android/app/build/outputs/apk/release/app-release-unsigned.apk') })
  assert.equal(unsigned.states.sign, 'unsigned'); assert.equal(one(unsigned, 'SIGNING').status, 'warn'); assert.equal(unsigned.ok, true)
  // a bundle has the same name signed or not (a real one, made with no signing config, was once reported as signed): it is looked into
  const bundle = (entries) => tools({ gradlew: (args, o) => { calls.push(['gradlew', ...args, path.relative(dir, o.cwd)]); fs.mkdirSync(path.join(dir, 'android/app/build/outputs/bundle/release'), { recursive: true }); zip(path.join(dir, 'android/app/build/outputs/bundle/release/app-release.aab'), entries); return { status: 0 } } })
  const inAab = Object.fromEntries(Object.entries(WEB).map(([k, v]) => ['base/assets/public/' + k, v]))
  const bare = build({ dir, platform: 'android', format: 'aab', mode: 'release', run: bundle(inAab) })
  assert.equal(bare.states.sign, 'unsigned'); assert.equal(one(bare, 'SIGNING').status, 'warn')
  const file = path.join(dir, 'android/app/build/outputs/bundle/release/app-release.aab')
  assert.equal(one(verify(file, { dir, run: tools() }), 'SIGNATURE').status, 'fail'); assert.equal(one(verify(file, { dir, allowUnsigned: true, run: tools() }), 'SIGNATURE').status, 'warn')
  const aab = build({ dir, platform: 'android', format: 'aab', mode: 'release', run: bundle({ ...inAab, 'META-INF/UPLOAD.SF': 'x', 'META-INF/UPLOAD.RSA': 'x' }) })
  assert.equal(aab.states.sign, 'release'); assert.match(aab.outputs[0], /app-release\.aab$/); assert.equal(one(verify(file, { dir, run: tools() }), 'SIGNATURE').status, 'skipped')
  assert.deepEqual(calls, [['gradlew', 'assembleDebug', 'android'], ['gradlew', 'assembleRelease', 'android'], ['gradlew', 'bundleRelease', 'android'], ['gradlew', 'bundleRelease', 'android']])
  const broken = build({ dir, platform: 'android', run: tools({ gradlew: { status: 1, stderr: 'FAILURE: Build failed with an exception.\n* What went wrong:\nSDK location not found.' } }) })
  assert.equal(broken.ok, false); assert.equal(broken.states.compile, 'failed'); assert.equal(one(broken, 'COMPILE').said, 'SDK location not found.'); assert.equal(one(broken, 'UPLOAD').status, 'pass')
  assert.equal(one(build({ dir: project(), platform: 'android', run: tools() }), 'PLATFORM_DIR').status, 'fail')
  // iOS: a simulator build is not signed; an archive that stops at signing compiled, and says what is missing
  const x = tools({ xcodebuild: (args) => { if (args.includes('build')) put(dir, { 'ios/build/clarity/Build/Products/Debug-iphonesimulator/App.app/Info.plist': '<plist/>' }); return args.includes('archive') ? { status: 65, stderr: 'error: Signing for "App" requires a development team. Select a development team in the Signing & Capabilities editor.' } : { status: 0 } } })
  const sim = build({ dir, platform: 'ios', target: 'simulator', run: x })
  assert.equal(sim.ok, true); assert.equal(sim.states.sign, 'none (simulator)'); assert.match(sim.outputs[0], /Debug-iphonesimulator\/App\.app$/)
  assert.deepEqual(x.calls[0].slice(0, 8), ['xcodebuild', '-workspace', 'App.xcworkspace', '-scheme', 'App', '-configuration', 'Debug', '-sdk']); assert.ok(x.calls[0].includes('CODE_SIGNING_ALLOWED=NO'))
  const arch = build({ dir, platform: 'ios', target: 'archive', run: x })
  assert.equal(arch.ok, false); assert.deepEqual(arch.states, { compile: 'done', archive: 'failed', sign: 'failed', upload: 'never' }); assert.equal(one(arch, 'SIGNING').status, 'fail'); assert.match(one(arch, 'SIGNING').fix, /no certificate, profile or account is made here/)
  for (const c of [...x.calls, ...calls]) assert.doesNotMatch(c.join(' '), /upload|altool|notarytool|publish|fastlane|exportArchive/i)
})

test('the command: 0, 1 and 2; one JSON object and nothing else; the core CLI finds it; the page\'s side of the package knows nothing of Node', async () => {
  const say = async (args, io = {}) => { const out = [], errs = []; const code = await main(args, { log: (l) => out.push(l), err: (l) => errs.push(l), run: tools(), ...io }); return { code, out: out.join('\n'), err: errs.join('\n') } }
  assert.equal((await say([])).code, 2); assert.equal((await say(['help'])).code, 0); assert.match((await say(['help'])).out, /clarity mobile verify <package/)
  for (const bad of [['deploy'], ['doctor'], ['doctor', '--platform', 'windows'], ['sync', '--platform', 'ios', '--mode', 'fast'], ['build'], ['build', 'android', '--format', 'exe'], ['build', 'ios', '--target', 'store'], ['verify'], ['verify', 'no-such.apk'], ['doctor', '--platform'], ['doctor', '--platform', 'ios', '--fix']]) {
    const r = await say(bad); assert.equal(r.code, 2, bad.join(' ')); assert.match(r.err, /Usage:/)
  }
  const usage = await say(['build', 'android', '--format', 'exe', '--json'])
  assert.equal(usage.code, 2); assert.equal(usage.err, ''); assert.deepEqual(JSON.parse(usage.out), { format: FORMAT, version: VERSION, command: 'build', ok: false, usage: '--format is apk or aab, not exe' })
  const dir = project(), json = await say(['doctor', '--platform', 'android', '--dir', dir, '--json'])
  assert.equal(json.code, 1); const r = JSON.parse(json.out); assert.equal(r.format, FORMAT); assert.equal(r.version, 1); assert.equal(r.platform, 'android'); assert.equal(r.summary.fail, r.checks.filter((c) => c.status === 'fail').length)
  const words = await say(['doctor', '--platform', 'android', '--dir', dir]); assert.match(words.out, /FAIL PLATFORM_DIR: no android\/ folder[^\n]*\n\s+→ npx cap add android/); assert.match(words.out, /not ok: \d+ passed, \d+ failed/)
  // through Clarity's own CLI, as a person types it
  const cli = (...args) => spawnSync(process.execPath, [path.join(REPO, 'src/cli.js'), 'mobile', ...args], { encoding: 'utf8', cwd: dir })
  assert.equal(cli('doctor', '--platform', 'windows').status, 2); assert.equal(cli('help').status, 0)
  const typed = cli('doctor', '--platform', 'ios', '--json'); assert.equal(typed.status, 1); assert.equal(JSON.parse(typed.stdout).command, 'doctor')
  // the package: the command has a door of its own, and what a page imports reaches neither it nor Node
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO, 'packages/clarity-mobile/package.json'), 'utf8'))
  assert.equal(pkg.exports['./cli'].import, './src/cli/cli.js'); assert.ok(fs.existsSync(path.join(REPO, 'packages/clarity-mobile', pkg.exports['./cli'].types)))
  for (const f of ['index.js', 'browser.js', 'capacitor.js', 'test.js']) assert.doesNotMatch(fs.readFileSync(path.join(REPO, 'packages/clarity-mobile/src', f), 'utf8'), /from\s+['"](node:|\.\/cli)|child_process/, f)
})
