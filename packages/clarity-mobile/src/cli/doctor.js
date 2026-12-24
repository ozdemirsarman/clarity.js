// clarity mobile doctor --platform android|ios: is this machine and this project ready to make that platform's
// package. It looks and says; it installs nothing, makes no certificate or account, and writes no file. Every check
// has a code that stays, how it went, one line of why and what to do about it.
import fs from 'node:fs';
import path from 'node:path';
import { check, result, runTool, exists, isDir, readJson, readText, readProject, devLeftovers, permissionCheck, plistKeys } from './common.js';

/** ">=22.0.0" and the like against a version: true, false, or null when the range is of another shape. */
export function satisfies(version, range) {
  const v = String(version).replace(/^v/, '').split('.').map(Number);
  let known = false;
  for (const alt of String(range).split('||')) {
    let ok = true, read = false;
    for (const part of alt.trim().split(/\s+/).filter(Boolean)) {
      const m = /^(>=|>|\^|~)?v?(\d+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(part);
      if (!m) { ok = false; read = false; break; }
      read = true;
      const w = [Number(m[2]), Number(m[3] ?? 0), Number(m[4] ?? 0)], cmp = v[0] - w[0] || (v[1] ?? 0) - w[1] || (v[2] ?? 0) - w[2];
      if (m[1] === '>') ok &&= cmp > 0; else if (m[1] === '^') ok &&= cmp >= 0 && v[0] === w[0]; else if (m[1] === '~') ok &&= cmp >= 0 && v[0] === w[0] && (v[1] ?? 0) === w[1]; else ok &&= cmp >= 0;
    }
    known ||= read;
    if (read && ok) return true;
  }
  return known ? false : null;
}

const installed = (dir, name) => readJson(path.join(dir, 'node_modules', name, 'package.json'));
/** The plugins that compile with one JDK and no other (Kotlin's jvmToolchain(21)): the JDK on the PATH may be newer and still not do. */
function toolchains(dir, names) {
  const out = new Map();
  for (const n of names) {
    const v = /jvmToolchain\((\d+)\)/.exec(readText(path.join(dir, 'node_modules', n, 'android/build.gradle')) ?? '')?.[1];
    if (v) out.set(Number(v), [...(out.get(Number(v)) ?? []), n]);
  }
  return out;
}
/** Whether a JDK of that major version is where Gradle looks for one by itself. */
function jdkInstalled(n, run, env, java) {
  if (java === n) return true;
  const home = env.HOME ?? '', named = new RegExp(`(^|[^\\d])${n}([^\\d]|$)`);
  for (const d of [path.join(home, '.gradle/jdks'), path.join(home, '.sdkman/candidates/java'), '/usr/lib/jvm']) if (isDir(d) && fs.readdirSync(d).some((f) => named.test(f))) return true;
  const m = process.platform === 'darwin' ? run('/usr/libexec/java_home', ['-V']) : { stdout: '', stderr: '' };
  return new RegExp(`^\\s+${n}[.\\s]`, 'm').test(m.stdout + '\n' + m.stderr);
}
const major = (v) => Number(String(v ?? '').replace(/^[^\d]*/, '').split('.')[0]);

/**
 * doctor({ dir, platform }) → the result. `run(cmd, args)` asks the machine (java -version, xcodebuild -version):
 * nothing else is run, and nothing is changed. `node` and `env` are this process's unless a test says otherwise.
 */
export function doctor({ dir = process.cwd(), platform, strict = false, run = runTool, env = process.env, node = process.version } = {}) {
  const p = readProject(dir), checks = [], add = (...a) => checks.push(check(...a));
  const native = path.join(dir, platform);

  // the packages, and what they ask of Node
  const cli = installed(dir, '@capacitor/cli'), core = installed(dir, '@capacitor/core'), plat = installed(dir, '@capacitor/' + platform);
  const asked = { ...p.pkg?.dependencies, ...p.pkg?.devDependencies };
  if (!core || !cli || !plat) {
    const absent = [['@capacitor/core', core], ['@capacitor/cli', cli], ['@capacitor/' + platform, plat]].filter(([, v]) => !v).map(([n]) => n);
    add('CAPACITOR_PACKAGES', 'fail', `${absent.join(', ')} ${absent.length > 1 ? 'are' : 'is'} not installed in this project${absent.some((n) => !asked[n]) ? '' : ' (package.json names it: npm install has not been run)'}`,
      { fix: absent.some((n) => !asked[n]) ? `npm install ${absent.filter((n) => n !== '@capacitor/cli').join(' ')}${absent.includes('@capacitor/cli') ? ' && npm install -D @capacitor/cli' : ''}`.trim() : 'npm install' });
  } else if (new Set([major(core.version), major(cli.version), major(plat.version)]).size > 1) add('CAPACITOR_PACKAGES', 'fail', `@capacitor/core ${core.version}, cli ${cli.version} and ${platform} ${plat.version} are not of one major version`, { fix: 'bring the @capacitor/* packages to the same major version' });
  else add('CAPACITOR_PACKAGES', 'pass', `Capacitor ${core.version} (core), ${cli.version} (cli), ${plat.version} (${platform})`, { capacitor: core.version });
  const wants = cli?.engines?.node ?? core?.engines?.node ?? null, fits = wants ? satisfies(node, wants) : null;
  if (!wants) add('NODE', 'skipped', `Node ${node}; the installed Capacitor does not say which Node it needs`, { required: false });
  else if (fits === null) add('NODE', 'warn', `Node ${node}; Capacitor asks for "${wants}", a range not read here`, { required: false });
  else add('NODE', fits ? 'pass' : 'fail', `Node ${node}; Capacitor ${cli?.version ?? core.version} asks for ${wants}`, fits ? {} : { fix: `use a Node that is ${wants} for the mobile commands (the web build keeps the Node it has)` });

  // the config: whose app, and where its web files come from
  const c = p.capacitor;
  if (!p.configFile) add('CAPACITOR_CONFIG', 'fail', 'no capacitor.config.json (or .ts / .js) in the project', { fix: 'npx cap init, or start from npm create clarity@latest -- --mobile' });
  else if (!c) add('CAPACITOR_CONFIG', 'skipped', `${p.configFile} is code: it is not run here, so the app's id and web folder were not read`, { fix: 'a capacitor.config.json can be read without running anything' });
  else {
    add('CAPACITOR_CONFIG', c.appId && c.appName ? 'pass' : 'fail', c.appId && c.appName ? `${c.appName} (${c.appId}), web files from ${p.webDir}/` : `${p.configFile} has no ${c.appId ? 'appName' : 'appId'}`, c.appId && c.appName ? {} : { fix: 'give the app an id (com.example.app) and a name' });
    if (c.appId) add('APP_ID', /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_-]*)+$/.test(c.appId) ? 'pass' : 'fail', `the id ${c.appId} ${/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_-]*)+$/.test(c.appId) ? 'is a name both stores take' : 'is not of the form com.example.app'}`, { fix: 'letters, digits and dots, each part starting with a letter' });
    if (p.own.webDir && c.webDir && path.normalize(p.own.webDir) !== path.normalize(c.webDir)) add('WEB_DIR_SAME', 'fail', `clarity.mobile.json says the web build is in ${p.own.webDir}/, capacitor.config.json copies ${c.webDir}/`, { fix: `set "webDir": "${p.own.webDir}" in capacitor.config.json` });
    const left = devLeftovers(c);
    add('DEV_SERVER', left.length ? 'fail' : 'pass', left.length ? left.join('; ') : 'the config names no development server', left.length ? { fix: 'take them out before a package for people is made (clarity mobile sync --mode development keeps them for a device on your desk)' } : {});
  }
  const web = path.join(dir, p.webDir);
  add('WEB_DIR', exists(path.join(web, 'index.html')) ? 'pass' : 'warn', exists(path.join(web, 'index.html')) ? `${p.webDir}/index.html is built` : `${p.webDir}/index.html is not there yet`, { required: false, fix: 'clarity mobile sync builds it' });
  add('PLATFORM_DIR', isDir(native) ? 'pass' : 'fail', isDir(native) ? `${platform}/ is there` : `no ${platform}/ folder: the native project has not been added`, { fix: `npx cap add ${platform}` });

  if (platform === 'android') {
    const j = run('java', ['-version']), jv = /version "(\d+)(?:\.(\d+))?/.exec(j.stdout + j.stderr), java = jv ? (Number(jv[1]) === 1 ? Number(jv[2]) : Number(jv[1])) : null;
    const need = Number(/JavaVersion\.VERSION_(\d+)/.exec(readText(path.join(native, 'app/capacitor.build.gradle')) ?? '')?.[1] ?? 0) || null;
    if (!j.found || java == null) add('JDK', 'fail', 'no JDK answers to `java -version`', { fix: `install a JDK${need ? ' ' + need : ''} (Android Studio brings one) and put it on the PATH or in JAVA_HOME` });
    else add('JDK', !need || java >= need ? 'pass' : 'fail', `JDK ${java}${need ? `; the Android project is written for ${need}` : ''}`, need && java < need ? { fix: `install JDK ${need} or newer` } : {});
    // a plugin written in Kotlin may ask for one JDK exactly; Gradle then looks for that one and stops if there is none
    const loosened = /toolchain\.languageVersion/.test((readText(path.join(native, 'build.gradle')) ?? '') + (readText(path.join(native, 'build.gradle.kts')) ?? '')) || /foojay/.test((readText(path.join(native, 'settings.gradle')) ?? '') + (readText(path.join(native, 'settings.gradle.kts')) ?? ''));
    for (const [n, plugins] of toolchains(dir, Object.keys(asked))) {
      const there = java != null && jdkInstalled(n, run, env, java);
      add('JDK_TOOLCHAIN', there || loosened ? 'pass' : 'fail', there ? `JDK ${n}, which ${plugins.join(' and ')} compile${plugins.length > 1 ? '' : 's'} with, is on this machine` : loosened ? `${plugins.join(' and ')} ask for JDK ${n}; the project's own Gradle files say another will do` : `${plugins.join(' and ')} compile${plugins.length > 1 ? '' : 's'} with JDK ${n} and no other (jvmToolchain), and none was found${java ? `: JDK ${java} is not it` : ''}`,
        { fix: `install JDK ${n} and point JAVA_HOME at it, or set those plugins' java.toolchain.languageVersion in android/build.gradle` });
    }
    const sdk = env.ANDROID_HOME || env.ANDROID_SDK_ROOT || /^sdk\.dir=(.+)$/m.exec(readText(path.join(native, 'local.properties')) ?? '')?.[1]?.trim() || null;
    add('ANDROID_SDK', sdk && isDir(sdk) ? 'pass' : 'fail', sdk && isDir(sdk) ? `the Android SDK is at ${sdk}` : sdk ? `the Android SDK is said to be at ${sdk}, which is not there` : 'no Android SDK is named (ANDROID_HOME, or sdk.dir in android/local.properties)', { fix: 'install the Android SDK (Android Studio does) and set ANDROID_HOME' });
    const gradle = /gradle-([\d.]+)-/.exec(readText(path.join(native, 'gradle/wrapper/gradle-wrapper.properties')) ?? '')?.[1];
    add('GRADLE', exists(path.join(native, 'gradlew')) ? 'pass' : 'fail', exists(path.join(native, 'gradlew')) ? `the project's own Gradle wrapper${gradle ? ' (' + gradle + ')' : ''}` : 'no android/gradlew: the project has no Gradle wrapper', { fix: `npx cap add android writes it; do not delete android/gradlew` });
    const g = readText(path.join(native, 'app/build.gradle')) ?? readText(path.join(native, 'app/build.gradle.kts'));
    if (g == null) add('ANDROID_APP', isDir(native) ? 'fail' : 'skipped', 'no android/app/build.gradle to read the id and version from', { fix: 'npx cap add android' });
    else {
      const id = /applicationId\s*=?\s*["']([^"']+)["']/.exec(g)?.[1], code = /versionCode\s*=?\s*(\d+)/.exec(g)?.[1], name = /versionName\s*=?\s*["']([^"']+)["']/.exec(g)?.[1];
      const same = !c?.appId || id === c.appId;
      add('ANDROID_APP', id && code && name && same ? 'pass' : 'fail', !id || !code || !name ? `android/app/build.gradle does not say its ${!id ? 'applicationId' : !code ? 'versionCode' : 'versionName'}` : same ? `${id}, version ${name} (build ${code})` : `android/app/build.gradle says ${id}, capacitor.config.json says ${c.appId}`,
        { id, version: name, build: code ? Number(code) : null, fix: same ? 'set it in android/app/build.gradle' : 'make the two ids the same (the native project keeps the id it was added with)' });
      add('ANDROID_SIGNING', /signingConfigs\s*\{[\s\S]*?release/.test(g) ? 'pass' : 'warn', /signingConfigs\s*\{[\s\S]*?release/.test(g) ? 'a release signing config is named in build.gradle (its key was not read)' : 'no release signing config: a release package will come out unsigned', { required: false, fix: 'add signingConfigs { release { … } } reading the keystore from outside the repository; no key is made or read here' });
    }
    const manifest = readText(path.join(native, 'app/src/main/AndroidManifest.xml'));
    if (manifest == null) add('ANDROID_PERMISSIONS', isDir(native) ? 'fail' : 'skipped', 'no android/app/src/main/AndroidManifest.xml', { fix: 'npx cap add android' });
    else {
      checks.push(permissionCheck('ANDROID_PERMISSIONS', 'android', [...manifest.matchAll(/<uses-permission[^>]*android:name="([^"]+)"/g)].map((m) => m[1]), p.own.permissions?.android));
      if (/android:usesCleartextTraffic="true"/.test(manifest)) add('ANDROID_CLEARTEXT', 'fail', 'AndroidManifest.xml allows plain http (usesCleartextTraffic)', { fix: 'take it out unless the app must reach an http address, and then name only that address in a network security config' });
    }
  } else {
    const x = run('xcodebuild', ['-version']), xv = /Xcode (\S+)/.exec(x.stdout)?.[1];
    add('XCODE', x.found && xv ? 'pass' : 'fail', x.found && xv ? `Xcode ${xv}` : 'no Xcode answers to `xcodebuild -version`', { fix: 'install Xcode on a Mac and run xcode-select --install; an iOS package cannot be made elsewhere' });
    const app = path.join(native, 'App'), proj = isDir(app) ? fs.readdirSync(app).find((f) => f.endsWith('.xcodeproj')) : null, pbx = proj ? readText(path.join(app, proj, 'project.pbxproj')) : null;
    if (pbx == null) add('IOS_APP', isDir(native) ? 'fail' : 'skipped', 'no ios/App/*.xcodeproj to read the id and version from', { fix: 'npx cap add ios' });
    else {
      const id = /PRODUCT_BUNDLE_IDENTIFIER = "?([^";]+)"?;/.exec(pbx)?.[1], v = /MARKETING_VERSION = "?([^";]+)"?;/.exec(pbx)?.[1], b = /CURRENT_PROJECT_VERSION = "?([^";]+)"?;/.exec(pbx)?.[1];
      const same = !c?.appId || id === c.appId;
      add('IOS_APP', id && v && b && same ? 'pass' : 'fail', !id || !v || !b ? `the Xcode project does not say its ${!id ? 'bundle identifier' : !v ? 'version (MARKETING_VERSION)' : 'build number (CURRENT_PROJECT_VERSION)'}` : same ? `${id}, version ${v} (build ${b})` : `the Xcode project says ${id}, capacitor.config.json says ${c.appId}`,
        { id, version: v, build: b, fix: same ? 'set it on the App target in Xcode' : 'make the two ids the same (the native project keeps the id it was added with)' });
      add('IOS_SIGNING', /DEVELOPMENT_TEAM = "?[A-Z0-9]{6,}"?;/.test(pbx) ? 'pass' : 'warn', /DEVELOPMENT_TEAM = "?[A-Z0-9]{6,}"?;/.test(pbx) ? 'a team is set on the project (its certificates were not read)' : 'no team is set: a simulator build works, an archive for devices will not sign', { required: false, fix: 'choose a team on the App target in Xcode; no certificate or account is made here' });
    }
    const plist = readText(path.join(app, 'App/Info.plist'));
    if (plist == null) add('IOS_PURPOSE_STRINGS', isDir(native) ? 'fail' : 'skipped', 'no ios/App/App/Info.plist', { fix: 'npx cap add ios' });
    else checks.push(permissionCheck('IOS_PURPOSE_STRINGS', 'ios', Object.keys(plistKeys(plist)), p.own.permissions?.ios));
    const privacy = isDir(path.join(app, 'App')) && fs.readdirSync(path.join(app, 'App')).includes('PrivacyInfo.xcprivacy');
    add('IOS_PRIVACY_MANIFEST', privacy ? 'pass' : 'warn', privacy ? 'ios/App/App/PrivacyInfo.xcprivacy is there' : 'no PrivacyInfo.xcprivacy in ios/App/App', { required: false, fix: 'add the privacy manifest to the App target if the app or a plugin uses an API that needs a stated reason' });
  }
  return result('doctor', checks, { strict, platform });
}
