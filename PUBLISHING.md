# Publishing Clarity.js to npm

The brand is **Clarity.js** and the site is **clarity-js.com**, but the npm
package name `clarity-js` is already taken by Microsoft Clarity (the analytics
library). So the framework publishes under **`@ozsarman/clarityjs`** (no hyphen). The
scaffolder publishes as **`create-clarity`**, which is what `npm create clarity`
resolves to.

| What users type            | npm package      | Status        |
| -------------------------- | ---------------- | ------------- |
| `npm i @ozsarman/clarityjs`          | `@ozsarman/clarityjs`      | core runtime  |
| `npm create clarity@latest`| `create-clarity` | project setup |

Everything in the repo already imports from `@ozsarman/clarityjs` (e.g.
`import { mount } from '@ozsarman/clarityjs/runtime'`). The brand text, the domain
`clarity-js.com`, and the repo URL `gitlab.com/ozsarman/clarity.js` are
unchanged.

---

## How releases are published now (1.18.1+)

Releases go out from **GitHub Actions** with npm **Trusted Publishing** (OIDC) — no npm token
or OTP is stored anywhere. GitLab CI did this until December 2026, when GitLab's shared-runner
minutes ran out (every job ended in `ci_quota_exceeded`); `.gitlab-ci.yml` is gone, so GitLab
runs nothing now and stays the main repository.

- `.github/workflows/ci.yml` runs on every push to `master` and every pull request: the tests on
  Node 20, 22 and 24, the packages' tests, the size budget, `check-skills`, the API surface, the
  scenes' rules, the `npm create clarity` templates, the real-browser suite and the site build.
- `.github/workflows/release.yml` runs when a `v*` tag is pushed (or from the Actions tab, with a
  dry run): it tests, then `node scripts/publish-missing.mjs` publishes every package whose
  version is not on npm yet, one by one, the core first. An older version goes under the tag
  `previous`, so `latest` never moves back.

So a release is:

```bash
node scripts/release.js minor      # bumps package.json + src/version.js
# update CHANGELOG.md, commit "release: vX.Y.Z", tag vX.Y.Z, push master + tag to GitLab and GitHub
```

One-time setup per package: npmjs.com → package → Settings → Trusted publishing → GitHub
Actions: user `ozdemirsarman`, repository `clarity.js`, workflow `release.yml`, with
"npm publish" allowed (a package may have up to ten trusted publishers, so the old GitLab one
can stay). Or, from a logged-in machine, for each package:

```bash
npm trust github <package> --file release.yml --repo ozdemirsarman/clarity.js --allow-publish
```

The first version of a new package cannot come from CI (npm has no trusted publisher for a
package that does not exist yet): publish it by hand, then add its trusted publisher.
`node scripts/publish-missing.mjs --list` says what is missing from npm from any machine.

The manual flow below still works from a machine where you can enter your 2FA code.

### Before a release: what the tests do not have

From 1.0 a release is tried by hand on real devices before its commit is pushed. The tests run
in one browser on one GPU; these four steps are the rest.

1. `node scripts/gen-types.mjs` writes the core's declarations again from the source, and
   `node scripts/api-surface.mjs` says whether the source and `api/surface.json` agree. A name that left or
   changed its kind means a major version ([STABILITY.md](STABILITY.md)); new names are written
   with `--write` and named in the changelog.
   `node scripts/check-skills.mjs` says whether what an AI reads is still true (every example
   compiles, every imported name exists; `--write` remakes `website/public/llms.txt`,
   `clarity-skill.txt` and the skill's copy of the language), and `node scripts/check-scaffold.mjs`
   makes every `npm create clarity` template, installs it and runs its own scripts (it needs the
   network and a few minutes).
2. On an iPhone, in Safari, and on an Android phone, in Chrome: open two worlds of the showcase
   and [the WebGPU check](https://clarity-js.com/demos/GpuCheck.html), kept in front until its
   report appears. Every world drawn, no complaints, every shader accepted.
3. In a headset's browser: [the WebXR check](https://clarity-js.com/demos/XrCheck.html). Go in,
   point at a lantern with each hand, press, come out. The report says how many pictures a second
   were drawn and that the press was heard.
4. The reports go into the changelog entry of the release, with the devices' names. What could
   not be tried is said there too.

A release that touches TypeScript in components (1.4 and later) is tried with TypeScript beside
it. Since 1.11 `typescript` (6, which has the compiler's JavaScript API; 7.0 has none) is a
devDependency, so `npm install` brings it and `npm test`, `node scripts/check-skills.mjs` (it
compiles the `clarity-ts` samples), `node scripts/gen-types.mjs` and `node scripts/check-port.mjs`
find it in `node_modules`; `CLARITY_TSC=/path/to/tsc` still picks another. `node scripts/check-scaffold.mjs ts` (the `--ts` templates
run `clarity check` as their typecheck, under `strict`).

The site runs `master`, so the check pages of a release can be opened before its version is on
npm: push the work, deploy the site, try, and only then push the commit that changes the version.

The bundler plugins (since 1.2) go out by hand, after the core they depend on:
`rollup-plugin-clarity` and `webpack-loader-clarity` (`cd packages/<name> && npm publish`). They
carry the version of the core they were last changed for (1.4.0, which gave them the `typescript`
option; a release that does not touch them does not republish them), and `peerDependencies` names the first core that has
`@ozsarman/clarityjs/bundler` (1.2.0). Before publishing run `node scripts/check-bundlers.mjs`:
it packs the three packages as npm will, installs them beside the real webpack and Rollup, builds
an app four ways and uses each build in a browser (it needs the network, about two minutes).

The component library (since 1.3) goes out by hand, after the core it depends on:
`@clarity-js/ui` (`cd packages/clarity-ui && npm publish --access public`). What is published is
`dist/`, which is kept in the repository: `node scripts/build-ui.mjs` writes it from `src/`, and
the unit tests fail when it is not what the sources give. Before publishing run
`node scripts/check-ui.mjs`: it serves a page with every component, built as the package is
published, and uses each one in a real browser with the pointer and with the keyboard alone (no
network needed, about twenty seconds; `CLARITY_E2E_CHROME=…` for an installed browser,
`CLARITY_UI_AXE=/path/to/axe.min.js` to run axe-core's rules as well), and
`node scripts/check-ui.mjs --installed`: it packs the core and the library as npm will, installs
the two tarballs with Vite in a new project, builds it and uses the result (needs the network,
about a minute). `peerDependencies` names
the first core that has rest parameters (1.3.0). The site's page `/docs/ui` uses the same `dist/`.

The porting tool (since 1.5) goes out by hand, after the core it depends on: `@clarity-js/port`
(`cd packages/clarity-port && npm publish --access public`). It carries the version of the core
it was last changed for, and `dependencies` names that core (the fixes of 1.5 are what a ported
effect on a ref needs) and `typescript`, which is its parser. Before publishing run
`node scripts/check-port.mjs`: it ports the fixtures
of the tests, serves them as a browser with no bundler loads them, and uses them there; the
ported React Three Fiber scene and the ported three.js script have to draw, move and answer a
click (no network needed; with a software renderer it takes a few minutes,
`CLARITY_E2E_CHROME=…` for an installed browser). `node scripts/check-skills.mjs` holds the
samples of the site's porting page to what the tool writes today. Run the tool over a real code
base too before a release that changes its rules: that is where its rules came from.

`clarity gpu-check` (since 1.6) is part of the core, and needs the renderer that knows it:
`@clarity-js/gl` 1.1.0 or later in the page (publish the renderer with the core, or the command
tells every page to update). Before publishing run `node scripts/check-gpu-check.mjs`: it serves
a small scene with Vite's dev server (Vite is installed with the website) and runs the command
against it in a real browser on both backends, eighteen checks, about fifty seconds on a GPU
(`CLARITY_E2E_GPU=1 CLARITY_E2E_CHROME=…` for this machine's own GPU and an installed browser;
without them it draws on the CPU, about four minutes). The two terminal samples of the site's
page are what the command prints for the reports in `tests/gpu-check/samples`, kept from a run on
a real GPU: when the report's shape or the command's wording changes, run it again there, replace
the two files and paste the output (`node scripts/check-skills.mjs` says when they disagree).

The switches of the devtools' 3D tab (since 1.7) are in the core (`src/devtools.js`) and in the
renderer (`@clarity-js/gl` 1.2.0 or later in the page: an older scene is listed without them, and
the tab says so). Before publishing run `node scripts/check-devtools-3d.mjs`: the same small
scene, with the devtools open on their 3D tab, in a real browser with WebGL2 and with WebGPU,
nineteen checks, about forty seconds on a GPU (`CLARITY_E2E_GPU=1 CLARITY_E2E_CHROME=…`; on the
CPU about five minutes, with a few pictures timed instead of the tab's own 30 + 180). With
`--keep <dir>` it leaves the two pictures of a held moment, pictures of the panel and what it
measured. The cost table of the site's graphics page is what the tab shows for
`tests/gpu-check/samples/cost.json`, kept from such a run on a real GPU
(`<dir>/webgl2-cost-bloom.json`): replace the file and paste `<dir>/webgl2-cost-bloom.txt` when
the wording changes (`node scripts/check-skills.mjs` says when they disagree).

The editor packages (since 1.1) go out by hand too, after the core they depend on:
`@clarity-js/language-server` (`cd packages/clarity-language-server && npm publish --access public`)
and `eslint-plugin-clarity` (`cd packages/eslint-plugin-clarity && npm publish`). They and the
VS Code extension carry one minor version (a fix to one of them, 1.1.1, does not move the others), and `dependencies` in the first two names the core's minor
version. They go out again when the language changes (1.3: the rest parameter; 1.4: types), since an older one
calls the new syntax a mistake. From 1.4 the extension is two files, `dist/extension.js` and
`dist/typecheck-worker.js` (the type check's thread), and from 1.4.2 two more for Clarity Agent's view,
`dist/agent-panel.js` and `dist/agent-panel.css`: `build.mjs` writes them all. The extension is packed with `cd packages/vscode-clarity && npx --yes @vscode/vsce package
--no-dependencies -o ../../website/public/clarity-vscode.vsix` (the site serves that file; rebuild
it whenever `src/language.js`, `src/linter.js`, the parser or the extension changes), and
published to the Marketplace with `npx @vscode/vsce publish` from the owner's publisher account
(`publisher` in its package.json must be that account's id).

Three packages are not published by CI and go out by hand, from an npm session of the owner's:
`@clarity-js/gl` (`cd packages/clarity-gl && npm publish --access public`), `@clarity-js/audio`
(`cd packages/clarity-audio && npm publish --access public`) and `create-clarity`
(`cd packages/create-clarity && npm publish`). When the core's minor version changes, the
versions a new project asks for (`VERSIONS` in `packages/create-clarity/bin/create-clarity.js`:
the core, the renderer and the audio package) change with it and `create-clarity` gets a new
version. Publish the packages a template depends on before `create-clarity`: the game template
(`--game`) installs all three.

---

## One-time setup (manual publishing)

You publish from **your own machine** (these commands need your npm account —
they can't be run from the sandbox).

```bash
# 1. Make sure you have an npm account: https://www.npmjs.com/signup
# 2. Log in (opens a browser for 2FA if enabled)
npm login
npm whoami          # should print your npm username
```

---

## Publish the core package (`@ozsarman/clarityjs`)

```bash
cd /Users/ozdemirsarman/Documents/Claude/Projects/GENEL_MERAK_EDILEN_DEGERLENDIRILEN_KONULAR/clarity-js

# Confirm what will ship (42 files, ~197 kB — src/, types/, README, LICENSE):
npm pack --dry-run

# prepublishOnly runs the full 234-test suite automatically before it uploads.
npm publish --access public
```

After it finishes:

```bash
npm view clarityjs version     # should print 0.6.0
```

---

## Publish the scaffolder (`create-clarity`)

```bash
cd packages/create-clarity
npm pack --dry-run             # 6 files, ~8 kB
npm publish --access public
npm view create-clarity version
```

Smoke-test the published flow in a throwaway folder:

```bash
cd /tmp
npm create clarity@latest test-app
cd test-app && npm install && npm run dev
```

This pulls `clarityjs@^0.6.0` from npm — confirm the dev server boots and the
page renders.

---

## After publishing — switch the site to the npm command

The landing-page hero currently shows `git clone …` because npm wasn't live
yet. Once both packages are published, change the hero install line back to the
real one-liner in `website/pages/index.clarity`:

```
{ " npm create clarity@latest" }
```

The "Build something today" section already uses `npm create clarity@latest`,
so it starts working automatically once `create-clarity` is on npm. Redeploy the
site after the edit.

---

## Releasing future versions

Bump the version (this also tags + can run the release script), then publish:

```bash
npm version patch        # or minor / major  → updates package.json + git tag
npm publish --access public
```

Keep `@ozsarman/clarityjs` and `create-clarity`'s default dependency (`^0.6.0` in
`packages/create-clarity/bin/create-clarity.js`) in sync when you bump the
major/minor.

---

## Notes

- `--access public` is **required** for a scoped package — without it npm
  publishes it as private (restricted) and `npm i @ozsarman/clarityjs` would 403.
- Why scoped: npm rejects the unscoped `clarityjs` as "too similar to
  clarity-js" (Microsoft's analytics package) under its typo-squatting policy.
  Scoped names under your own `@ozsarman` scope are exempt. This is the standard
  pattern for frameworks (`@angular/core`, `@sveltejs/kit`, `@nestjs/core`).
- The repo folder stays named `clarity-js/` and the GitLab repo stays
  `gitlab.com/ozsarman/clarity.js`. Only the npm identity is `@ozsarman/clarityjs`.
