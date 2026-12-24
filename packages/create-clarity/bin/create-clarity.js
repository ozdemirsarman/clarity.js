#!/usr/bin/env node
/**
 * create-clarity — scaffold a new Clarity.js project.
 *
 *   npm create clarity@latest my-app
 *   npm create clarity@latest               # prompts for everything
 *   npx create-clarity my-app --ssr --ts --router
 *
 * Flags (skip the matching prompt):
 *   --ssr / --spa / --game   template (--game: a small 3D game with rules, tests, sound and input)
 *   --ts / --typescript      TypeScript add-on
 *   --router                 router add-on
 *   --i18n                   i18n add-on
 *   --testing                testing add-on
 *   --mobile                 iOS and Android app with Capacitor (not with --ssr)
 *   -y, --yes                accept all defaults, no prompts
 *   --local <path>           use a local clarity-js (file: dependency) — for testing
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const prompts = require('../lib/prompts');
const { scaffold, isNonEmptyDir } = require('../lib/scaffold');

const c = prompts.colors;
const PKG_VERSION = require('../package.json').version;
// the versions a new project asks for (bumped with each release of the framework)
const VERSIONS = { clarity: '^1.18.0', gl: '^1.7.0', audio: '^1.0.0', capacitor: '^9.0.0', mobile: '^0.1.0' };   // (1.1.0 was the first whose `clarity lint` and `clarity check` read a file as the compiler does)

function parseArgs(argv) {
  const args = { _: [], flags: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--local') { args.flags.local = argv[++i]; }
    else if (a.startsWith('--')) { args.flags[a.slice(2)] = true; }
    else if (a === '-y') { args.flags.yes = true; }
    else { args._.push(a); }
  }
  return args;
}

function validateProjectName(name) {
  if (!name) return 'Project name is required';
  if (!/^[a-z0-9._-]+$/i.test(name)) return 'Use only letters, numbers, dashes, dots and underscores';
  return null;
}

async function main() {
  const argv = parseArgs(process.argv.slice(2));
  const yes = !!argv.flags.yes;

  console.log(`\n${c.bold}${c.cyan}create-clarity${c.reset} ${c.gray}v${PKG_VERSION}${c.reset}`);
  console.log(`${c.gray}Scaffold a Clarity.js app.${c.reset}\n`);

  // ── Project name ───────────────────────────────────────────────────────────
  let projectName = argv._[0];
  if (!projectName) {
    projectName = yes ? 'clarity-app' : await prompts.text('Project name', 'clarity-app');
  }
  const nameErr = validateProjectName(projectName);
  if (nameErr) { console.error(`${c.yellow}✗ ${nameErr}${c.reset}`); process.exit(1); }

  const targetDir = path.resolve(process.cwd(), projectName);
  if (isNonEmptyDir(targetDir)) {
    const ok = yes ? false : await prompts.confirm(`Directory "${projectName}" is not empty. Continue and overwrite files?`, false);
    if (!ok) { console.log(`${c.yellow}Aborted.${c.reset}`); process.exit(1); }
  }

  // ── Template ───────────────────────────────────────────────────────────────
  let ssr = false, game = false;
  if ('game' in argv.flags) game = true;
  else if ('ssr' in argv.flags) ssr = true;
  else if ('spa' in argv.flags) ssr = false;
  else if (!yes) {
    const picked = await prompts.select('Which template?', [
      { value: 'spa',  label: 'Basic (SPA)', hint: 'client-rendered single-page app' },
      { value: 'ssr',  label: 'SSR',         hint: 'server-side rendering + hydration' },
      { value: 'game', label: 'Game (3D)',   hint: 'rules, a 3D scene, input, sound and tests' },
    ], 0);
    ssr = picked === 'ssr'; game = picked === 'game';
  }

  // ── Add-ons ────────────────────────────────────────────────────────────────
  let addons;
  const flagAddons = ['typescript', 'ts', 'router', 'i18n', 'testing', 'mobile'].some(f => f in argv.flags);
  if (game) addons = new Set();                 // the game template stands alone: it brings its own tests
  else if (flagAddons || yes) {
    addons = new Set();
    if (argv.flags.typescript || argv.flags.ts) addons.add('typescript');
    if (argv.flags.router) addons.add('router');
    if (argv.flags.i18n) addons.add('i18n');
    if (argv.flags.testing) addons.add('testing');
    if (argv.flags.mobile) addons.add('mobile');
  } else {
    const picked = await prompts.multiselect('Add-ons?', [
      { value: 'typescript', label: 'TypeScript', hint: 'typed config + .d.ts', selected: false },
      { value: 'router',     label: 'Router',     hint: 'multi-page routing',   selected: false },
      { value: 'i18n',       label: 'i18n',        hint: 'translations',         selected: false },
      { value: 'testing',    label: 'Testing',     hint: '@ozsarman/clarityjs/test setup', selected: false },
      ...(ssr ? [] : [{ value: 'mobile', label: 'Mobile', hint: 'iOS and Android app (Capacitor)', selected: false }]),
    ]);
    addons = new Set(picked);
  }

  if (ssr && addons.has('mobile')) {
    console.log(`${c.yellow}!${c.reset} The mobile add-on is for a single-page app: an app on a phone has no server to render it. Left out.`);
    addons.delete('mobile');
  }

  // ── clarity-js dependency source ───────────────────────────────────────────
  const localRoot = argv.flags.local ? path.resolve(process.cwd(), argv.flags.local) : null;
  const clarityDep = localRoot ? `file:${localRoot}` : VERSIONS.clarity;

  const options = {
    projectName,
    ssr,
    game,
    localRoot,
    glDep: VERSIONS.gl,
    audioDep: VERSIONS.audio,
    typescript: addons.has('typescript'),
    router: addons.has('router'),
    i18n: addons.has('i18n'),
    testing: addons.has('testing'),
    mobile: addons.has('mobile'),
    capacitorDep: VERSIONS.capacitor,
    mobileDep: VERSIONS.mobile,
    clarityDep,
  };

  // ── Scaffold ───────────────────────────────────────────────────────────────
  const { written } = scaffold(targetDir, options);

  console.log(`\n${c.green}✓${c.reset} Created ${c.bold}${projectName}${c.reset} ${c.gray}(${written.length} files)${c.reset}`);
  const addonList = [
    options.typescript && 'TypeScript',
    options.router && 'Router',
    options.i18n && 'i18n',
    options.testing && 'Testing',
    options.mobile && 'Mobile',
  ].filter(Boolean);
  console.log(`  ${c.gray}template:${c.reset} ${game ? 'Game (3D)' : ssr ? 'SSR' : 'Basic (SPA)'}${addonList.length ? `  ${c.gray}add-ons:${c.reset} ${addonList.join(', ')}` : ''}`);

  console.log(`\n${c.bold}Next steps:${c.reset}`);
  console.log(`  cd ${projectName}`);
  console.log(`  npm install`);
  console.log(`  npm run dev${game ? `      ${c.gray}# play it${c.reset}` : ''}`);
  if (options.mobile) console.log(`  npx cap add ios && npx cap add android   ${c.gray}# once: the native projects${c.reset}\n  npm run native && npm run ios            ${c.gray}# build, copy, open in Xcode${c.reset}`);
  if (game) { console.log(`  npm test         ${c.gray}# the rules, played with no browser${c.reset}`); console.log(`  npm run balance  ${c.gray}# many games on many seeds${c.reset}`); }
  console.log('');
}

main().catch(err => {
  console.error(`\n${c.yellow}create-clarity failed:${c.reset} ${err.message}`);
  process.exit(1);
});
