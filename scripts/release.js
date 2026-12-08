#!/usr/bin/env node
/**
 * Clarity.js — Release Script
 *
 * Usage:
 *   node scripts/release.js patch   → bump 0.2.0 → 0.2.1
 *   node scripts/release.js minor   → bump 0.2.0 → 0.3.0
 *   node scripts/release.js major   → bump 0.2.0 → 1.0.0
 *
 * What it does:
 *   1. Bumps version in package.json and src/version.js
 *   2. Creates a git tag (v0.x.y)
 *   3. Prints the commit message to use
 *
 * Publishing is triggered by pushing the v* tag to GitHub: .github/workflows/release.yml tests and
 * then publishes every package whose version is not on npm yet (scripts/publish-missing.mjs).
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));
const pkgPath = resolve(__dir, '..', 'package.json');

const bumpType = process.argv[2];
if (!['patch', 'minor', 'major'].includes(bumpType)) {
  console.error('Usage: node scripts/release.js <patch|minor|major>');
  process.exit(1);
}

// ── Read current version ───────────────────────────────────────────────────────
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const [major, minor, patch] = pkg.version.split('.').map(Number);

let newVersion;
if (bumpType === 'major') newVersion = `${major + 1}.0.0`;
else if (bumpType === 'minor') newVersion = `${major}.${minor + 1}.0`;
else newVersion = `${major}.${minor}.${patch + 1}`;

// ── Bump package.json ──────────────────────────────────────────────────────────
pkg.version = newVersion;
writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
console.log(`✓ package.json → version ${newVersion}`);

// ── Bump src/version.js (single source used by codegen, CLI and runtime) ──────
const verPath = resolve(__dir, '..', 'src', 'version.js');
writeFileSync(verPath, readFileSync(verPath, 'utf8').replace(/VERSION = '[^']*'/, `VERSION = '${newVersion}'`));
console.log(`✓ src/version.js → ${newVersion}`);

// ── Print instructions ─────────────────────────────────────────────────────────
console.log('\nNext steps:');
console.log(`  git add package.json src/version.js CHANGELOG.md`);
console.log(`  git commit -m "release: v${newVersion}"`);
console.log(`  git tag v${newVersion}`);
console.log(`  git push github master v${newVersion}      # and the same to GitLab`);
console.log('\nThe tag starts .github/workflows/release.yml: it tests, then publishes what is not on npm yet');
console.log('(npm Trusted Publishing — each package needs its trusted publisher once, see PUBLISHING.md).');
