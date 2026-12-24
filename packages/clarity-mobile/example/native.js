// The iOS and Android app: the one file that knows Capacitor. Import it from main.js in the app build only
// (`npm run build:mobile`); the web build imports web.js instead and carries none of this.
import { createMobile } from '@clarity-js/mobile'
import { capacitor } from '@clarity-js/mobile/capacitor'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Geolocation } from '@capacitor/geolocation'
import { Share } from '@capacitor/share'
import { AppLauncher } from '@capacitor/app-launcher'
import { LocalNotifications } from '@capacitor/local-notifications'

export const mobile = createMobile({
  provider: capacitor({ Capacitor, App, Geolocation, Share, AppLauncher, LocalNotifications }),
  links: { hosts: ['market.example.test'], paths: ['/list', '/product'] },
  external: { hosts: ['maps.example.test'] },
  back: 'minimize',
})
