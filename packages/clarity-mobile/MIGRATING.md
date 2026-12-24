# Moving an app that calls Capacitor's plugins itself

The shape most apps have: one file (`phone.js` below) that imports the plugins, asks for permissions, throws when the
person says no and listens for the app's events. `@clarity-js/mobile` takes its place; what is the app's own stays.

## Before

```js
import { Capacitor, CapacitorHttp } from '@capacitor/core'

export async function locate() {
  const { Geolocation } = await import('@capacitor/geolocation')
  let permission = await Geolocation.checkPermissions()
  if (permission.coarseLocation !== 'granted') permission = await Geolocation.requestPermissions({ permissions: ['coarseLocation'] })
  if (permission.coarseLocation !== 'granted') throw Error('No permission')
  const { coords } = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 14000, maximumAge: 60000 })
  return { name: 'Where I am', lat: coords.latitude, lon: coords.longitude, accuracy: coords.accuracy }
}
export async function notify(text) {
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  if ((await LocalNotifications.checkPermissions()).display === 'granted')
    await LocalNotifications.schedule({ notifications: [{ id: Math.floor(Date.now() / 1000), title: 'Price', body: text }] })
}
export async function setupPhone({ goBack, resume }) {
  const { App } = await import('@capacitor/app')
  if (Capacitor.getPlatform() === 'android') await App.addListener('backButton', () => { if (!goBack()) App.minimizeApp() })
  await App.addListener('resume', resume)
}
```

## After

```js
// device.js — the one file that knows Capacitor
import { createMobile } from '@clarity-js/mobile'
import { capacitor } from '@clarity-js/mobile/capacitor'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { Geolocation } from '@capacitor/geolocation'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Share } from '@capacitor/share'

export const mobile = createMobile({
  provider: capacitor({ Capacitor, App, Browser, Geolocation, LocalNotifications, Share }),
  external: { hosts: ['shop.example.com', 'www.openstreetmap.org'] },
  back: 'minimize',
})
```

```js
// phone.js — the app's own words over it
import { mobile } from './device.js'

export async function locate(signal) {                       // called from a button, never when the app opens
  const r = await mobile.location.current({ accuracy: 'approximate', timeoutMs: 14_000, maximumAgeMs: 60_000, signal })
  return r.ok ? { ok: true, place: { name: 'Where I am', lat: r.value.latitude, lon: r.value.longitude, accuracy: r.value.accuracyM } } : r
}
export const permitAlerts = async () => (await mobile.notifications.request()).value === 'granted'
export const notify = (text, event) => mobile.notifications.show({ title: 'Price', body: text, once: event })
export const shareProduct = (p) => mobile.share({ title: p.name, text: p.name, url: 'https://shop.example.com/?p=' + encodeURIComponent(p.id) })

export function setupPhone({ goBack, resume }) {              // gives back the function that stops both
  const stops = [mobile.app.onBack(goBack, { order: 'router' }), mobile.app.onResume(resume)]
  return () => { for (const stop of stops) stop() }
}
```

| Was | Is | What changes |
| --- | --- | --- |
| a throw, one message for everything | `{ ok: false, code }` | the page can say "not allowed", "switched off" and "no answer in time" apart, and shows nothing for `cancelled` |
| a position that comes after the person chose another start | `signal` | it is dropped |
| `checkPermissions`, `requestPermissions`, then the position | `location.current()` | the system asks the person when the position is asked for; there is no loop after a no |
| `schedule({ notifications: [...] })` | `notifications.show()` | **a fault goes with it:** without `isExactNotification: false`, Android 12 and later open the system's "Alarms & reminders" settings over the app the first time |
| `addListener` with nothing to remove it | a stop function | a screen made again does not listen twice |
| `goBack` for everything | `order` | an open dialog closes first, then the router goes back, then the app is put away |

`goBack` returns `true` when it went back; anything else means it did not. A click handler that sends `target="_blank"`
links out can stay as it is and call `mobile.openExternal(link.href)`: the exact hosts are `external.hosts`, and a rule
of the app's own (a store's search page, say) is checked before the call.

## What stays the app's: its server

What a request may reach, by which method, how long it may take and what a redirect does are the app's rules, so there
is no HTTP client in the package. Keep them in one adapter:

```js
import { CapacitorHttp } from '@capacitor/core'

const BASE = 'https://shop.example.com', METHODS = { catalog: 'GET', cart: 'POST' }
export async function api(endpoint, { headers = {}, body } = {}) {
  const method = body ? 'POST' : 'GET'
  if (METHODS[endpoint] !== method) throw new Error('not one of the app\'s calls')
  const { status, data } = await CapacitorHttp.request({ url: `${BASE}/api/${endpoint}`, method, headers, ...(body ? { data: body } : {}),
    responseType: 'json', connectTimeout: 9000, readTimeout: 12_000, disableRedirects: true })
  if (status !== 200) throw new Error('the server answered ' + status)
  return typeof data === 'string' ? JSON.parse(data) : data
}
```

## The status bar

A long list running behind the clock comes from the safe area being put on `<body>` (or on the content), where it
scrolls away with it. That was in the template of `create-clarity --mobile` too. Give the inset to something that stays:

```css
.head { position: fixed; inset: 0 0 auto 0; height: calc(52px + env(safe-area-inset-top)); padding-top: env(safe-area-inset-top); background: Canvas; }
.body { padding-top: calc(52px + env(safe-area-inset-top)); }        /* once: not on <body> as well */
```

Fields smaller than 16 px make iOS zoom the page in when one is tapped, and leave it so.

## In order

1. Add the package and `device.js`; keep `phone.js`'s exports, so no screen changes.
2. Take the old `App.addListener` calls out in the same change: both at once would go back twice.
3. `npx clarity mobile doctor --platform android` and `ios`, then `sync`, `build` and `verify`.
4. On a phone: refuse the location, switch location off, close the share sheet, press back with a dialog open, open the
   app with a link while it is closed.
