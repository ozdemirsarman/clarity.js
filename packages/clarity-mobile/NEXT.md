# What comes after 0.1

Each its own release, in this order. Decisions taken here are for the design; nothing below is written.

## 1. Notifications a server sends

A notification `notifications.show()` puts up is the device's own, while the app runs. A price that falls while the app
is closed is noticed by a server, which sends through APNs (iOS) or FCM (Android).

- **A feature of its own, `push`**, beside `notifications`: `push.permission()`, `push.request()` (from a tap),
  `push.register()` → `{ ok, value: { token, platform } }`, `push.onToken(fn)`, `push.onOpened(fn)`. `supports('push')`
  is `plugin-missing` until the app hands over the plugin.
- **The token is the app's to send.** The package gives it to a handler and neither keeps nor sends it. It changes: a
  handler hears every new one. A person who takes the permission back, or signs out, is a call to the app's server to
  forget the token; so is an answer from APNs or FCM that the token is gone.
- **One event, one notification.** The server gives every event an id; it is the `once` key and the collapse key. A
  phone that shows the same event itself and is then sent it shows it once.
- **Tapped, it opens what it is about** by a link that goes through the same `links` rules as any other: a payload is
  not trusted more than a link.
- **No promise of delivery.** The systems drop and delay; the app asks for the prices again on `onResume` as it does now.

To do: the payload's shape and its limits; a server example (no key in it); the contract tests with a payload that is
not allowed, a token that changes, an event sent twice; a real phone each (a simulator is not enough for APNs' road).

## 2. A test track

TestFlight's internal testers and Google Play's internal track, and nothing further: no public release, no legal
declaration answered, no outside tester invited.

- **`clarity mobile release --plan`** first, alone: says which app, team or account, track, version and build number
  would go, from `verify`'s reading of the package itself, and what stops it (unsigned, a debug key, a build number
  already used). It sends nothing.
- **Sending is a second command** that takes the plan's id and asks for the app's id to be typed. The keys are named by
  path or environment variable, never read into a report.
- `verify --strict` has to have passed on the same file: the plan carries its hash.

To do: whether to call Apple's and Google's own tools (`xcrun altool`'s successor, `bundletool`, the Play API) or
fastlane; what a CI needs; reading an `.aab`'s manifest and signature first (skipped today).

## 3. Less of Capacitor

- **A second provider first.** The example over another shell, held to `tests/packages/mobile.test.js`. If a component
  has to change, the contract is wrong, and that is found cheaply here.
- **Then `@clarity-js/native`**, the pilot that draws with the platform's own views: a list, a field and a button in UIKit
  and Android Views, with Clarity's own layout, iPhone first, Hermes on Android. Its tests stand in for the phone today
  (`packages/clarity-native/`) and stay.
- **Measured on the same phones, side by side:** time to the first screen, memory, scrolling a list of 1,000, the
  keyboard over a field, VoiceOver and TalkBack, the package's size, and the hours it took to keep both working for
  three months. The Capacitor road is kept until those numbers say otherwise; no date is set.
