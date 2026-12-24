# @clarity-js/mobile

What a phone gives a Clarity.js app, asked for the same way on every platform: where the device is, the share
sheet, an https link opened outside the app, a notification the device shows, the app coming back to the front,
Android's back button, and links that open the app.

```bash
npm install @clarity-js/mobile
npm install @capacitor/core @capacitor/app @capacitor/geolocation @capacitor/share      # and the other plugins the app uses
```

The app's components and rules stay JavaScript. They ask `mobile`; a **provider** stands between it and the
platform, and no component imports one:

```js
// src/native.js — the one file that knows the platform
import { createMobile } from '@clarity-js/mobile'
import { capacitor } from '@clarity-js/mobile/capacitor'
import { App } from '@capacitor/app'
import { Geolocation } from '@capacitor/geolocation'
import { Share } from '@capacitor/share'

export const mobile = createMobile({
  provider: capacitor({ App, Geolocation, Share }),
  links: { hosts: ['example.com'], paths: ['/list', '/product'] },
  back: 'minimize',
})
```

```js
// a component: the position is asked for when a person taps, never when the app opens
async function chooseStart(signal) {
  const result = await mobile.location.current({ accuracy: 'approximate', timeoutMs: 14_000, maximumAgeMs: 60_000, signal })
  if (result.ok) return result.value            // { latitude, longitude, accuracyM, timestamp }
  if (result.code === 'cancelled') return       // the person chose by hand meanwhile, or left: nothing to do
  showManualStartPicker(result.code)
}
const stop = mobile.app.onResume(refreshPrices)   // call stop() when the component goes
```

| Provider | From | For |
| --- | --- | --- |
| `browser()` | `@clarity-js/mobile/browser` | a web page: the browser's own APIs, nothing installed |
| `capacitor({ … })` | `@clarity-js/mobile/capacitor` | an iOS or Android app made with Capacitor: handed the plugins the app installed |
| `testProvider({ … })` | `@clarity-js/mobile/test` | a test: says what the test tells it, the same every time |

The Capacitor provider imports no plugin itself. A web or server-rendered project that never loads `native.js`
carries no Capacitor code and needs none installed, and importing any entry here needs no `window`.

## Results, not exceptions

Every call gives `{ ok: true, value }` or `{ ok: false, code }`. Nothing is thrown for what a phone is expected to do.

| Code | When |
| --- | --- |
| `unsupported` | this platform has no such thing (a browser tab has no back button) |
| `plugin-missing` | the provider would, were its plugin handed over or built into the app |
| `permission-denied` | the person, or the system for them, said no |
| `services-disabled` | location is switched off for the whole device (where the platform can tell: a browser cannot, and says `unavailable`) |
| `timeout` | no answer within `timeoutMs` |
| `cancelled` | the `signal` was aborted, or the person closed the share sheet |
| `unavailable` | the platform could not do it, and does not say more |
| `invalid` | what was asked makes no sense (no title, not a link) |
| `not-allowed` | a link outside the rules (its scheme, its host, its path) |

`mobile.supports('location')` answers `'yes'`, `'no'` or `'plugin-missing'` before anything is asked.

## What is asked, and when

- **Permissions are asked for only when you ask.** `location.permission()` and `notifications.permission()` look;
  `request()` asks the person: call it from a tap. `notifications.show()` without permission is
  `permission-denied`; it does not ask by itself, and a person who said no is not asked in a loop.
- **A position is asked for once and not kept.** Nothing here stores, logs or sends it. `accuracy` is
  `'approximate'` unless you say `'precise'` (on Android only the coarse permission is asked for; iOS and Android 12+
  let the person choose either way, and the result's `accuracyM` says what came).
- **A result that comes late is dropped.** Abort the `signal` when the person picks a start by hand or leaves the
  screen: the call ends `cancelled` and what the device says afterwards reaches nobody.
- **One event is one notification.** `notifications.show({ title, body, once: 'price-12' })` shows a key once.

## The app's own events

`onResume`, `onPause`, `onBack` and `onOpenURL` each give back the function that stops them; however many
handlers there are, the platform has one listener for each kind of event, and a component that goes before the
platform finished subscribing leaves nothing behind.

- **Back** (Android): handlers run by `order`, an open `'dialog'` first, then the `'router'`, then the `'app'`
  (the default); the first to return `true` took it. If none did, `back: 'minimize'` or `'exit'` decides.
- **Links**: only links that pass `links` reach `onOpenURL`: an allowed scheme (https unless you add your own), an
  exact host, a path under one of `paths` (whole segments: `/list` passes `/list/3`, not `/listing`). A link with a
  user name in it, or a path that climbs, is refused. The link the app was started with comes first, once, and the
  same link said twice within a second and a half is one link. A handler that returns `false` did not take it: a link
  nobody took waits for the next handler that comes (the screen it is for, still loading when the app was started by it).

## A provider of your own

A provider is an object with `name`, `platform`, `supports(feature)`, `location.check / request / get`, `share`,
`open`, `notifications.check / request / show`, `listen(event, fn)` (giving back a stop function, or a promise of
one), and optionally `launchUrl()` and `leave(how)`; it throws `fault(code)` for what a phone is expected to do.
`types/index.d.ts` has it as `MobileProvider`, and `tests/packages/mobile.test.js` is the contract every provider
is held to: run yours through it.

## Work offline, by a worker

`example/offline/` (in the repository) is a worker with a WASM and data of its own (reading a photo, a small model), as an app does it
from the first opening on with no network. The first piece of work after an install carries the start of the worker,
the reading of its files and the compiling: `task.js` gives the start a time limit apart from the work's, keeps the
worker, lets it be started early (`ready()`), and says where it stopped (`phase`: start, read, compile, work) and
which start it was (`attempt`). Its times hold no input, no answer and nothing of the device. It is an example to
copy, not part of the package; no reader of pictures is in Clarity.

Measured on an Android 16 emulator, airplane mode on from before the first opening, a 12 MB data file, clean installs:

| | web view 133, five installs | web view 154, two installs |
| --- | --- | --- |
| the first piece of work | 5 of 5, start 57 to 78 ms, work 25 to 29 ms | 2 of 2, start 557 and 595 ms, work 98 and 110 ms |
| the next, by the same worker | 3 to 5 ms | 17 and 31 ms |
| the app ended and opened again, still offline | 5 of 5, start 51 to 61 ms | 2 of 2, start 476 and 766 ms |

The first web view was a new emulator's; the other emulator's disk was almost full, which may say more of the
difference than the web view does. No first piece of work failed here.

## An example

`example/` is a small market list that needs no network and no permission (in the repository; the next
`create-clarity`, after 1.18, starts a `--mobile` app with it): `market.js` (its rules: the list kept
on the device, what is saved, a start picked by hand or asked of the device from its button, prices with their age,
one notification for one fall of a price), `Market.clarity` (its one screen, which knows no platform), `market.css`
(the status bar and the safe areas, controls a finger can press), and the two files that know the platform:
`web.js` and `native.js`. `tests/packages/mobile-example.test.js` runs its rules under the test provider. The
places and prices are made up.

## Status

0.1.0, the first version: names may still change before 1.0. Held in Node by the contract tests, each provider over a stand-in for its platform. The example
ran with Capacitor 9 and its real plugins in an iOS simulator (iPhone 17 Pro Max, iOS 26.5) and an Android emulator
(Android 16, API 36). **Not yet run on a real phone.** `NEXT.md` in the repository has what comes after: notifications a server sends
(APNs, FCM), a test track, a second provider. An HTTP client is left to the app on purpose; `MIGRATING.md` shows where
one goes, and how an app that calls the plugins itself moves over.

MIT

## The `clarity mobile` commands

Four commands for the way from a web build to a package, run from the project (`npx clarity mobile …`: the command is
in `@ozsarman/clarityjs` after 1.22.1; with that version or an older one, `main([...])` of `@clarity-js/mobile/cli` is the same). They are
Node code behind a door of their own, `@clarity-js/mobile/cli`; nothing of them is in what a page imports.

```sh
clarity mobile doctor --platform android --json      # is this machine and project ready? looks, changes nothing
clarity mobile sync --platform android               # build the web app, put it into android/
clarity mobile build android --format apk --mode debug
clarity mobile build android --format aab --mode release
clarity mobile build ios --target simulator          # or --target archive
clarity mobile verify android/app/build/outputs/apk/debug/app-debug.apk --json
```

- **doctor** reads: the installed `@capacitor/*` packages and the Node they ask for, the Capacitor config (id, name,
  web folder, a development server left in it), and for Android the JDK, the SDK, the Gradle wrapper, the id and
  version in `build.gradle`, the permissions and the signing config; for iOS Xcode, the id, version and build number
  of the Xcode project, the purpose strings, the privacy manifest, the team. Each check has a code that stays
  (`JDK`, `ANDROID_APP`, `IOS_PURPOSE_STRINGS` …), a status, one line of why and what to do. It installs nothing and
  makes no certificate or account.
- **sync** runs the project's own build (`build:mobile` if there is one, else `build`, or `--build-command`), takes
  the folder that build writes (`dist` is not assumed: `--web-dir`, or `webDir` in `clarity.mobile.json`), writes
  down what was built (`.clarity-mobile/web-manifest.json`) and runs `npx cap sync <platform>`. A native project is
  never removed or made again; if there is none it says `npx cap add <platform>` and stops. A config that names a
  development server stops it unless `--mode development` is said.
- **build** runs the Gradle wrapper in `android/` or `xcodebuild` in `ios/App` and says where the package is. What it
  reports keeps compiling, archiving and signing apart (`states`), and `upload` is always `never`: nothing is sent to
  a store or a test track from here.
- **verify** opens an `.apk`, `.aab`, `.ipa`, `.app` or `.xcarchive` and looks at what is really in it: `index.html`
  and what it names, every built file by path and hash (against `--web-dir`, or the list sync wrote), what the
  scripts load by name (a worker, WASM, data), the files `clarity.mobile.json` requires, a development server left
  in the packaged config, the app's id and version, its sensitive permissions against the ones the project expects,
  and who signed it. The id, permissions and signature need the platform's own tools (`aapt2`, `apksigner`, `plutil`,
  `codesign`); where one is not on the machine its check is `skipped`.

Exit code 0: every required check passed; 1: one failed; 2: the command was not understood. `--json` writes one
object and nothing else: `{ format: "clarity-mobile", version: 1, command, ok, checks: [{ code, status, required, why,
fix }], summary }`. `--strict` is for a CI: a required check that had to be skipped counts as failed.

What `clarity mobile` cannot find out, the project says in `clarity.mobile.json`:

```json
{
  "webDir": "mobile-dist",
  "buildCommand": "npm run build:mobile",
  "prepare": "node scripts/mobile-prepare.mjs",
  "required": ["ocr/model.bin.gz"],
  "permissions": { "android": ["ACCESS_COARSE_LOCATION"], "ios": ["NSLocationWhenInUseUsageDescription"] }
}
```

`prepare` runs after the files are in the native project, on that copy (`CLARITY_MOBILE_ASSETS`,
`CLARITY_MOBILE_PLATFORM`), never on the web build: a file one platform's packager would rename can be given the
name the app asks for there. The fault this was written for: Android's packager unpacked two `.gz` files and dropped
the ending, the worker still asked for the old names, the build passed and reading a photo could not have worked.
`verify` says the path it expected, the path it found and what to do:

```
FAIL WEB_FILE_MISSING: ocr/model.bin.gz was built but is not in the package; ocr/model.bin is (unpacked, and its
     .gz ending dropped); ocr/worker.js asks for it by name
```

What this is not: a package that passes has been checked, not accepted by a store. The commands are tested with
small projects and packages made for the test and with stand-ins for the platform's tools, and were run on a real
Capacitor 9 app: `doctor` and `sync` for both platforms, `build` and `verify` of a debug `.apk`, an unsigned release
`.aab` and a simulator `.app`.
