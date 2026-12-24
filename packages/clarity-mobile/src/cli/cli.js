/**
 * The `clarity mobile …` command: Clarity's CLI hands its arguments here (src/cli.js in the core package finds this
 * package in the project, or beside it in Clarity's repository).
 *   clarity mobile doctor --platform android|ios        is this machine and project ready (looks; changes nothing)
 *   clarity mobile sync --platform android|ios          build the web app and put it into the native project
 *   clarity mobile build android|ios                    the native tools, run; the package stays on this machine
 *   clarity mobile verify <package>                     what is really inside an .apk .aab .app .xcarchive .ipa
 * Exit code: 0 all required checks passed, 1 one failed, 2 the command was not understood. --json writes one object
 * (format "clarity-mobile", version 1) and nothing else.
 */
import path from 'node:path';
import { FORMAT, VERSION, formatResult, exists } from './common.js';
import { doctor } from './doctor.js';
import { sync } from './sync.js';
import { build } from './build.js';
import { verify } from './verify.js';

export const USAGE = `Usage:
  clarity mobile doctor --platform android|ios [--json] [--strict]
  clarity mobile sync   --platform android|ios [--mode production|development] [--build-command "<line>"] [--web-dir <dir>] [--no-build]
  clarity mobile build  android [--format apk|aab] [--mode debug|release]
  clarity mobile build  ios [--target simulator|archive]
  clarity mobile verify <package: .apk .aab .app .xcarchive .ipa> [--web-dir <dir> | --manifest <file>] [--app-id <id>] [--allow-unsigned]

  --dir <project>   the project (default: here)        --json     one JSON object, for a script
  --strict          a required check that had to be skipped (its tool is not on this machine) counts as failed

doctor only looks. sync never removes or remakes a native project. build and verify send nothing anywhere:
a package that passes has been checked, not accepted by a store.
What a project says for itself goes in clarity.mobile.json: webDir, buildCommand, prepare, required, permissions.`;

const VALUED = new Set(['platform', 'dir', 'format', 'mode', 'target', 'web-dir', 'build-command', 'manifest', 'app-id']);
class Usage extends Error {}

export function parseArgs(args) {
  const o = { _: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const k = a.slice(2), name = k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    if (VALUED.has(k)) { o[name] = args[++i]; if (o[name] === undefined || o[name].startsWith('--')) throw new Usage(`--${k} needs a value`); }
    else if (['json', 'strict', 'no-build', 'allow-unsigned', 'help'].includes(k)) o[name] = true;
    else throw new Usage(`no option --${k}`);
  }
  return o;
}

const one = (value, of, what) => { if (!of.includes(value)) throw new Usage(`${what} is ${of.join(' or ')}${value === undefined ? '' : `, not ${value}`}`); return value; };

/** `clarity mobile …`: returns the exit code. `run` and `sh` are how tools and command lines are run (a test gives its own). */
export async function main(args, { log = console.log, err = console.error, run, sh, env = process.env, cwd = process.cwd() } = {}) {
  const [command, ...rest] = args;
  if (!command || command === 'help' || command === '--help' || command === '-h') { log(USAGE); return command ? 0 : 2; }
  let o = { json: rest.includes('--json') };
  try {
    if (!['doctor', 'sync', 'build', 'verify'].includes(command)) throw new Usage(`no command mobile ${command}`);
    o = parseArgs(rest);
    if (o.help) { log(USAGE); return 0; }
    const dir = path.resolve(cwd, o.dir ?? '.'), tools = { ...(run ? { run } : {}), ...(sh ? { sh } : {}), env }, strict = !!o.strict;
    let r;
    if (command === 'doctor') r = doctor({ dir, platform: one(o.platform, ['android', 'ios'], '--platform'), strict, ...tools });
    else if (command === 'sync') r = sync({ dir, platform: one(o.platform, ['android', 'ios'], '--platform'), mode: one(o.mode ?? 'production', ['production', 'development'], '--mode'), buildCommand: o.buildCommand, webDir: o.webDir, build: !o.noBuild, strict, ...tools });
    else if (command === 'build') {
      const platform = one(o._[0] ?? o.platform, ['android', 'ios'], 'the platform to build');
      r = platform === 'android' ? build({ dir, platform, format: one(o.format ?? 'apk', ['apk', 'aab'], '--format'), mode: one(o.mode ?? 'debug', ['debug', 'release'], '--mode'), strict, ...tools })
        : build({ dir, platform, target: one(o.target ?? 'simulator', ['simulator', 'archive'], '--target'), strict, ...tools });
    } else {
      if (!o._[0]) throw new Usage('verify needs the package to look into');
      const file = path.resolve(cwd, o._[0]);
      if (!exists(file)) throw new Usage(`no package at ${o._[0]}`);
      try { r = verify(file, { dir, webDir: o.webDir ? path.resolve(cwd, o.webDir) : undefined, manifest: o.manifest ? path.resolve(cwd, o.manifest) : undefined, appId: o.appId, allowUnsigned: !!o.allowUnsigned, strict, ...tools }); }
      catch (e) { throw new Usage(`${o._[0]}: ${e.message}`); }
    }
    log(o.json ? JSON.stringify(r, null, 2) : formatResult(r));
    return r.ok ? 0 : 1;
  } catch (e) {
    if (!(e instanceof Usage)) throw e;
    if (o.json) log(JSON.stringify({ format: FORMAT, version: VERSION, command, ok: false, usage: e.message }, null, 2));
    else { err(e.message); err(''); err(USAGE); }
    return 2;
  }
}

export { doctor } from './doctor.js';
export { sync, webManifest } from './sync.js';
export { build } from './build.js';
export { verify, openPackage } from './verify.js';
export { readZip } from './zip.js';
export { formatResult, FORMAT, VERSION } from './common.js';
