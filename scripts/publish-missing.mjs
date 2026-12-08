#!/usr/bin/env node
/**
 * Publish every package of this repository whose version is not on npm yet — one by one, the core
 * first. A version that is already there is left alone, so running it twice publishes nothing.
 *
 *   node scripts/publish-missing.mjs              publish what is missing
 *   node scripts/publish-missing.mjs --list       only say what is missing
 *   node scripts/publish-missing.mjs --dry-run    pack each missing one as npm would, publish nothing
 *
 * It is what .github/workflows/release.yml runs, with npm Trusted Publishing (OIDC): no token is
 * stored anywhere. From a machine it uses whatever npm login is there (`npm login --auth-type=web`).
 *
 * The rule it keeps (PUBLISHING.md): every version that exists has its own package on npm. A
 * version older than the one tagged `latest` goes out under the tag `previous`, so publishing a
 * missing old version never moves `latest` back; a prerelease (1.2.0-beta.1) goes under `next`.
 * The first version of a new package cannot come from CI (npm has no trusted publisher for a
 * package that does not exist yet): it is named, and the run stops there.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const LIST = args.has('--list');
const DRY = args.has('--dry-run');
const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';

/** The folders that publish to npm: the core, then each package that is neither private nor an editor's extension. */
export function publishable(root = ROOT) {
  const dirs = ['.'];
  const pk = path.join(root, 'packages');
  for (const d of fs.readdirSync(pk).sort()) if (fs.existsSync(path.join(pk, d, 'package.json'))) dirs.push(`packages/${d}`);
  return dirs
    .map((dir) => ({ dir, pkg: JSON.parse(fs.readFileSync(path.join(root, dir, 'package.json'), 'utf8')) }))
    .filter(({ pkg }) => !pkg.private && !pkg.engines?.vscode && pkg.name && pkg.version);
}

const parse = (v) => {
  const [main, pre = ''] = String(v).split('-', 2);
  return { nums: main.split('.').map(Number), pre };
};
/** -1, 0 or 1, as semver orders two versions. */
export function compare(a, b) {
  const x = parse(a), y = parse(b);
  for (let i = 0; i < 3; i++) if ((x.nums[i] ?? 0) !== (y.nums[i] ?? 0)) return (x.nums[i] ?? 0) < (y.nums[i] ?? 0) ? -1 : 1;
  if (x.pre === y.pre) return 0;
  if (!x.pre) return 1;
  if (!y.pre) return -1;
  return x.pre < y.pre ? -1 : 1;
}

/** The tag a version goes out under, given the version npm calls `latest` now (or none). */
export function tagFor(version, latest) {
  if (parse(version).pre) return 'next';
  if (latest && compare(version, latest) < 0) return 'previous';
  return 'latest';
}

function onNpm(name) {
  const r = spawnSync(NPM, ['view', name, 'versions', 'dist-tags', '--json'], { encoding: 'utf8' });
  if (r.status !== 0) {
    if (/E404|404 Not Found|is not in this registry/.test(r.stderr + r.stdout)) return { versions: [], latest: null, exists: false };
    throw new Error(`npm view ${name} failed:\n${r.stderr || r.stdout}`);
  }
  const j = JSON.parse(r.stdout || '{}');
  const versions = Array.isArray(j.versions) ? j.versions : j.versions ? [j.versions] : [];
  return { versions, latest: j['dist-tags']?.latest ?? null, exists: true };
}

function main() {
  const missing = [];
  for (const { dir, pkg } of publishable()) {
    const npm = onNpm(pkg.name);
    if (npm.versions.includes(pkg.version)) { console.log(`  ${pkg.name}@${pkg.version} is on npm`); continue; }
    missing.push({ dir, name: pkg.name, version: pkg.version, tag: tagFor(pkg.version, npm.latest), exists: npm.exists });
    console.log(`• ${pkg.name}@${pkg.version} is not on npm${npm.exists ? '' : ' (a new package)'}`);
  }
  if (!missing.length) { console.log('\nEvery version is on npm — nothing to publish.'); return 0; }
  if (LIST) return 0;

  for (const m of missing) {
    if (!m.exists && process.env.GITHUB_ACTIONS && !DRY) {
      console.error(`\n${m.name} is not on npm at all: its first version is published by hand, then its trusted publisher is added.`);
      return 1;
    }
    const flags = ['publish', '--access', 'public', '--tag', m.tag];
    if (m.dir === '.') flags.push('--ignore-scripts');   // its prepublishOnly is `npm test`, which has already run
    if (DRY) flags.push('--dry-run');
    console.log(`\n→ ${m.name}@${m.version} (tag ${m.tag})${DRY ? ' — dry run' : ''}`);
    try {
      execFileSync(NPM, flags, { cwd: path.join(ROOT, m.dir), stdio: 'inherit' });
    } catch {
      console.error(`\n${m.name}@${m.version} was not published; the ones after it were not tried.`);
      return 1;
    }
  }
  console.log(`\n${DRY ? 'Packed' : 'Published'}: ${missing.map((m) => `${m.name}@${m.version}`).join(', ')}`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
