# @clarity-js/mobile

What a phone gives a Clarity.js app, asked for the same way on every platform: where the device is, the share
sheet, an https link opened outside the app, a notification the device shows, the app coming back to the front,
Android's back button, and links that open the app.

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
  same link said twice within a second and a half is one link.

## A provider of your own

A provider is an object with `name`, `platform`, `supports(feature)`, `location.check / request / get`, `share`,
`open`, `notifications.check / request / show`, `listen(event, fn)` (giving back a stop function, or a promise of
one), and optionally `launchUrl()` and `leave(how)`; it throws `fault(code)` for what a phone is expected to do.
`types/index.d.ts` has it as `MobileProvider`, and `tests/packages/mobile.test.js` is the contract every provider
is held to: run yours through it.

## An example

`example/` is a small market list that needs no network and no permission: `market.js` (its rules: the list kept
on the device, what is saved, a start picked by hand or asked of the device from its button, prices with their age,
one notification for one fall of a price), `Market.clarity` (its one screen, which knows no platform), `market.css`
(the status bar and the safe areas, controls a finger can press), and the two files that know the platform:
`web.js` and `native.js`. `tests/packages/mobile-example.test.js` runs its rules under the test provider. The
places and prices are made up.

## Status

0.1.0, not published. Held in Node by the contract tests, each provider over a stand-in for its platform (for
Capacitor: its plugins' version 9 definitions and error codes). **Not yet run on a simulator or a device.**
Not here yet: notifications a server sends (APNs, FCM), an HTTP client, anything that draws.

MIT
