// What the `clarity mobile` commands share: a check and its four outcomes, the result every command returns, a tool
// run without ever throwing, and the project as its own files say it. Node only: nothing here is for a page.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

export const FORMAT = 'clarity-mobile';
export const VERSION = 1;
export const NOT_A_STORE = 'Checked here, not accepted anywhere: a store decides for itself.';

/**
 * One check. `code` never changes between versions (a script can look for it); `status` is pass | fail | warn |
 * skipped; `required` says whether the command stands on it; `why` is one short line; `fix` what to do about it.
 */
export const check = (code, status, why, { fix = null, required = true, ...more } = {}) => ({ code, status, required, why, ...(fix && status !== 'pass' ? { fix } : {}), ...more });

/**
 * A command's result: ok when no required check failed. Under `strict` (a CI that must not be fooled) a required
 * check that was skipped, because its tool is not on this machine, fails it too.
 */
export function result(command, checks, { strict = false, ...more } = {}) {
  const stopped = checks.filter((c) => c.required && (c.status === 'fail' || (strict && c.status === 'skipped')));
  const count = (s) => checks.filter((c) => c.status === s).length;
  return { format: FORMAT, version: VERSION, command, ok: stopped.length === 0, strict, ...more, checks,
    summary: { pass: count('pass'), fail: count('fail'), warn: count('warn'), skipped: count('skipped') } };
}

const MARK = { pass: 'ok  ', fail: 'FAIL', warn: 'warn', skipped: 'skip' };
/** The result for a person: a line a check, its fix under it, and how it ended. */
export function formatResult(r) {
  const lines = [`clarity mobile ${r.command}${r.platform ? ' (' + r.platform + ')' : ''}`];
  for (const c of r.checks) {
    lines.push(`  ${MARK[c.status]} ${c.code}: ${c.why}${c.required ? '' : ' (not required)'}`);
    if (c.said && c.status !== 'pass') for (const l of c.said.split('\n')) lines.push(`       | ${l}`);       // the tool's own words
    if (c.fix && c.status !== 'pass') lines.push(`       → ${c.fix}`);
  }
  for (const o of r.outputs ?? []) lines.push(`  made: ${o}`);
  const s = r.summary;
  lines.push(`  ${r.ok ? 'ok' : 'not ok'}: ${s.pass} passed, ${s.fail} failed, ${s.warn} to look at, ${s.skipped} skipped${r.strict ? ' (strict: a required check that was skipped counts as failed)' : ''}`);
  if (r.note) lines.push(`  ${r.note}`);
  return lines.join('\n');
}

/** A tool, run. Never throws: `found` is false when it is not on this machine. */
export function runTool(cmd, args = [], { cwd, env, timeout = 20000 } = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', cwd, env, timeout, maxBuffer: 64 * 1024 * 1024 });
  if (r.error) return { found: r.error.code !== 'ENOENT', status: null, stdout: r.stdout ?? '', stderr: String(r.error.message) };
  return { found: true, status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/** A command line of the project's own (its build script, its prepare step), run in its shell. */
export function runShell(line, { cwd, env, timeout = 30 * 60 * 1000 } = {}) {
  const r = spawnSync(line, { shell: true, encoding: 'utf8', cwd, env, timeout, maxBuffer: 64 * 1024 * 1024 });
  return { status: r.error ? null : r.status, stdout: r.stdout ?? '', stderr: (r.stderr ?? '') + (r.error ? String(r.error.message) : '') };
}

export const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };
export const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
export const readText = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } };
export const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
export const sha = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
/** What a build tool said, without the advice around it: from its "What went wrong" (Gradle) or its error lines (Xcode), else its last lines. */
export function wentWrong(text, n = 8) {
  const lines = String(text ?? '').split('\n').map((l) => l.trimEnd()).filter((l) => l.trim());
  const at = lines.findIndex((l) => /^\* What went wrong:/.test(l));
  if (at >= 0) { const end = lines.findIndex((l, i) => i > at && /^\* /.test(l)); return lines.slice(at + 1, end < 0 ? at + 1 + n : Math.min(end, at + 1 + n)).join('\n'); }
  const errors = lines.filter((l) => /(^|\s)error:/i.test(l));
  return (errors.length ? [...new Set(errors)].slice(0, n) : lines.slice(-n)).join('\n');
}
export const lastLines = (text, n = 6) => String(text ?? '').trim().split('\n').slice(-n).join('\n');

/** Every file under a folder, by its path from there (with /): its size and a way to its bytes. */
export function walk(dir, under = '') {
  const out = new Map();
  for (const e of fs.readdirSync(path.join(dir, under), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const rel = under ? under + '/' + e.name : e.name;
    if (e.isDirectory()) for (const [k, v] of walk(dir, rel)) out.set(k, v);
    else if (e.isFile()) { const file = path.join(dir, rel); out.set(rel, { name: rel, size: fs.statSync(file).size, bytes: () => fs.readFileSync(file) }); }
  }
  return out;
}

/**
 * The project as its files say it: package.json, Capacitor's config (read when it is JSON; a .ts or .js config is
 * named but not run), and clarity.mobile.json, the project's own word on what `clarity mobile` cannot find out:
 *   { "webDir": "mobile-dist", "buildCommand": "npm run build:mobile", "prepare": "node scripts/mobile-prepare.mjs",
 *     "required": ["ocr/model.bin.gz"], "permissions": { "android": ["ACCESS_COARSE_LOCATION"], "ios": ["NSLocationWhenInUseUsageDescription"] } }
 */
export function readProject(dir) {
  const pkg = readJson(path.join(dir, 'package.json'));
  const configFile = ['capacitor.config.json', 'capacitor.config.ts', 'capacitor.config.js', 'capacitor.config.mjs'].find((f) => exists(path.join(dir, f))) ?? null;
  const capacitor = configFile === 'capacitor.config.json' ? readJson(path.join(dir, configFile)) : null;
  const own = readJson(path.join(dir, 'clarity.mobile.json')) ?? {};
  return { dir, pkg, configFile, capacitor, own, webDir: own.webDir ?? capacitor?.webDir ?? 'dist' };
}

/** What in a Capacitor config belongs to development only: a server address the app loads instead of its own files. */
export function devLeftovers(capacitor) {
  const out = [];
  const server = capacitor?.server ?? {};
  if (server.url) out.push(`server.url is ${server.url}: the app would load that address, not the files inside it`);
  if (server.cleartext) out.push('server.cleartext is on: plain http would be allowed');
  if (server.androidScheme === 'http') out.push('server.androidScheme is http');
  return out;
}

/** Android's permissions a store asks about, and iOS's purpose strings: what `permissions` in clarity.mobile.json answers for. */
export const ANDROID_SENSITIVE = ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'ACCESS_BACKGROUND_LOCATION', 'CAMERA', 'RECORD_AUDIO', 'READ_CONTACTS', 'WRITE_CONTACTS',
  'READ_CALENDAR', 'WRITE_CALENDAR', 'READ_SMS', 'SEND_SMS', 'RECEIVE_SMS', 'READ_CALL_LOG', 'READ_PHONE_STATE', 'CALL_PHONE', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE',
  'MANAGE_EXTERNAL_STORAGE', 'READ_MEDIA_IMAGES', 'READ_MEDIA_VIDEO', 'READ_MEDIA_AUDIO', 'BODY_SENSORS', 'ACTIVITY_RECOGNITION', 'BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT',
  'NEARBY_WIFI_DEVICES', 'POST_NOTIFICATIONS', 'SYSTEM_ALERT_WINDOW', 'QUERY_ALL_PACKAGES', 'REQUEST_INSTALL_PACKAGES', 'USE_EXACT_ALARM'];
const bare = (p) => String(p).replace(/^android\.permission\./, '');

/**
 * The permissions found, against the ones the project says it expects. With a list, a sensitive one outside it
 * fails; with no list nothing can be called unexpected, so they are named and left to be looked at.
 */
export function permissionCheck(code, platform, found, expected) {
  const sensitive = platform === 'android' ? found.map(bare).filter((p) => ANDROID_SENSITIVE.includes(p)) : found.filter((k) => /^NS\w+UsageDescription$/.test(k));
  const more = { found: sensitive };
  if (!sensitive.length) return check(code, 'pass', platform === 'android' ? 'no permission a store asks about' : 'no purpose string: the app asks for nothing a person must allow', more);
  if (!Array.isArray(expected)) return check(code, 'warn', `asks for ${sensitive.join(', ')}; the project does not say which it expects`, { ...more, required: false, fix: `list them in clarity.mobile.json: "permissions": { "${platform}": [${sensitive.map((s) => JSON.stringify(s)).join(', ')}] }` });
  const unexpected = sensitive.filter((p) => !expected.map(bare).includes(p));
  if (unexpected.length) return check(code, 'fail', `asks for ${unexpected.join(', ')}, which the project does not expect`, { ...more, unexpected, fix: 'take it out (a plugin may have added it), or add it to "permissions" in clarity.mobile.json if the app does need it' });
  return check(code, 'pass', `asks for ${sensitive.join(', ')}, as the project expects`, more);
}

/** The keys and plain values of an Info.plist written as XML (strings, and true / false). */
export function plistKeys(xml) {
  const out = {};
  for (const m of String(xml).matchAll(/<key>([^<]+)<\/key>\s*(?:<string>([^<]*)<\/string>|<(true|false)\s*\/>|<[a-z]+)/g)) out[m[1]] = m[3] ? m[3] === 'true' : m[2] ?? null;
  return out;
}
