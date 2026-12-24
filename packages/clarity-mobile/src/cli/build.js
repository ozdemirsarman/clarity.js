// clarity mobile build android|ios: the native project's own tools, run: the Gradle wrapper in android/, xcodebuild
// for ios/. What comes out stays on this machine. Compiling, archiving, signing and uploading are told apart in what
// is reported, and the last is never done from here: nothing is sent to a store, a test track or anywhere else.
import fs from 'node:fs';
import path from 'node:path';
import { readZip, bundleSigned } from './zip.js';
import { check, result, runTool, exists, isDir, wentWrong } from './common.js';

const GRADLE = { apk: { debug: 'assembleDebug', release: 'assembleRelease' }, aab: { debug: 'bundleDebug', release: 'bundleRelease' } };
const newest = (dir, end) => (isDir(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(end)).map((f) => path.join(dir, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs) : []);

/**
 * build({ dir, platform, format, mode, target }) → the result, with `outputs` (the files made) and `states`:
 *   compile | archive: 'done' | 'failed' | 'not asked'     sign: 'unsigned' | 'debug' | 'release' | 'development' | 'none (simulator)' | 'not known'
 *   upload: 'never' (always)
 * android: format apk | aab, mode debug | release.   ios: target simulator | archive.
 * run(cmd, args, { cwd, timeout }): how a tool is run (a test gives its own).
 */
export function build({ dir = process.cwd(), platform, format = 'apk', mode = 'debug', target = 'simulator', strict = false, run = runTool } = {}) {
  const checks = [], add = (...a) => checks.push(check(...a)), outputs = [];
  const states = { compile: 'not asked', archive: 'not asked', sign: 'not known', upload: 'never' };
  const done = () => { add('UPLOAD', 'pass', 'nothing was sent anywhere: the package is a file on this machine', { required: false }); return result('build', checks, { strict, platform, states, outputs, ...(platform === 'android' ? { packageFormat: format, mode } : { target }) }); };
  const native = path.join(dir, platform);
  if (!isDir(native)) { add('PLATFORM_DIR', 'fail', `no ${platform}/ folder: the native project has not been added`, { fix: `npx cap add ${platform}, then clarity mobile sync --platform ${platform}` }); return done(); }

  if (platform === 'android') {
    const wrapper = path.join(native, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
    if (!exists(wrapper)) { add('GRADLE', 'fail', 'no Gradle wrapper in android/', { fix: 'npx cap add android writes it; clarity mobile doctor --platform android says what else is missing' }); return done(); }
    const task = GRADLE[format][mode], r = run(wrapper, [task], { cwd: native, timeout: 60 * 60 * 1000 });
    states.compile = r.found && r.status === 0 ? 'done' : 'failed';
    if (states.compile === 'failed') { add('COMPILE', 'fail', r.found ? `gradlew ${task} ended with ${r.status ?? 'an error'}` : 'the Gradle wrapper could not be started', { fix: 'clarity mobile doctor --platform android', said: wentWrong(r.stderr + '\n' + r.stdout) }); return done(); }
    add('COMPILE', 'pass', `gradlew ${task}`);
    const made = newest(path.join(native, 'app/build/outputs', format === 'apk' ? 'apk' : 'bundle', mode), '.' + format);
    if (!made.length) { add('PACKAGE', 'fail', `the build ended well but left no .${format} in android/app/build/outputs`, { fix: 'a product flavour puts it in another folder: look under android/app/build/outputs' }); return done(); }
    outputs.push(made[0]);
    // (Gradle says "unsigned" in an APK's name; a bundle has the same name either way, so it is looked into)
    let bare = /unsigned/.test(path.basename(made[0]));
    if (format === 'aab') { try { bare = !bundleSigned(readZip(made[0])); } catch { bare = null; } }
    states.sign = bare === null ? 'not known' : bare ? 'unsigned' : mode === 'debug' ? 'debug' : 'release';
    add('PACKAGE', 'pass', path.relative(dir, made[0]));
    add('SIGNING', states.sign === 'unsigned' || states.sign === 'not known' ? 'warn' : 'pass', states.sign === 'unsigned' ? 'unsigned: the project names no release signing config, so this file cannot be installed or uploaded as it is'
      : states.sign === 'not known' ? 'the package could not be read, so whether it is signed is not known' : states.sign === 'debug' ? 'signed with the debug key: for a device on your desk, not for a store' : 'signed by the project\'s release signing config (clarity mobile verify reads who signed it)', { signing: states.sign, required: false, fix: 'add a release signing config to android/app/build.gradle; no key is made here' });
  } else {
    const app = path.join(native, 'App'), space = isDir(app) ? fs.readdirSync(app).find((f) => f.endsWith('.xcworkspace')) : null, proj = isDir(app) ? fs.readdirSync(app).find((f) => f.endsWith('.xcodeproj')) : null;
    if (!space && !proj) { add('XCODE_PROJECT', 'fail', 'no Xcode workspace or project in ios/App', { fix: 'npx cap add ios' }); return done(); }
    const where = space ? ['-workspace', space] : ['-project', proj], derived = path.join(native, 'build/clarity');
    if (target === 'simulator') {
      const r = run('xcodebuild', [...where, '-scheme', 'App', '-configuration', 'Debug', '-sdk', 'iphonesimulator', '-derivedDataPath', derived, 'CODE_SIGNING_ALLOWED=NO', 'build'], { cwd: app, timeout: 60 * 60 * 1000 });
      states.compile = r.found && r.status === 0 ? 'done' : 'failed';
      if (states.compile === 'failed') { add('COMPILE', 'fail', r.found ? `xcodebuild build ended with ${r.status ?? 'an error'}` : 'xcodebuild is not on this machine', { fix: 'clarity mobile doctor --platform ios', said: wentWrong(r.stderr + '\n' + r.stdout) }); return done(); }
      add('COMPILE', 'pass', 'xcodebuild build (Debug, iphonesimulator)');
      states.sign = 'none (simulator)';
      const made = path.join(derived, 'Build/Products/Debug-iphonesimulator/App.app');
      if (isDir(made)) { outputs.push(made); add('PACKAGE', 'pass', path.relative(dir, made)); } else add('PACKAGE', 'fail', 'the build ended well but left no App.app where it was looked for', { fix: `look under ${path.relative(dir, derived)}/Build/Products` });
      add('SIGNING', 'pass', 'not signed: a simulator runs it as it is', { signing: states.sign, required: false });
    } else {
      const archive = path.join(derived, 'App.xcarchive');
      const r = run('xcodebuild', [...where, '-scheme', 'App', '-configuration', 'Release', '-destination', 'generic/platform=iOS', '-archivePath', archive, 'archive'], { cwd: app, timeout: 60 * 60 * 1000 });
      const said = r.stdout + r.stderr, signing = /requires a development team|No signing certificate|Signing for .* requires|No profiles for|Provisioning profile/.test(said);
      states.compile = r.found && (r.status === 0 || signing) ? 'done' : 'failed';
      states.archive = r.found && r.status === 0 ? 'done' : 'failed';
      if (states.archive === 'failed') {
        add(signing ? 'SIGNING' : 'COMPILE', 'fail', !r.found ? 'xcodebuild is not on this machine' : signing ? 'the archive stopped at signing: no team, certificate or profile fits' : `xcodebuild archive ended with ${r.status ?? 'an error'}`,
          { fix: signing ? 'choose a team on the App target in Xcode and let it manage signing; no certificate, profile or account is made here' : 'clarity mobile doctor --platform ios', said: wentWrong(said) });
        states.sign = signing ? 'failed' : 'not known';
        return done();
      }
      add('COMPILE', 'pass', 'xcodebuild archive (Release)');
      add('ARCHIVE', 'pass', path.relative(dir, archive));
      outputs.push(archive);
      states.sign = 'development';
      add('SIGNING', 'pass', 'signed as the project\'s settings say (clarity mobile verify reads how); exporting an .ipa for a store is a step of its own, not taken here', { required: false });
    }
  }
  return done();
}
