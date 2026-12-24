/**
 * @clarity-js/mobile/capacitor — the provider for an iOS or Android app made with Capacitor.
 *
 * It is handed the plugins the app installed, in the one file that sets the app up, and imports none itself: a
 * web build that never loads that file carries no Capacitor code, and a plugin that was not handed over is
 * `plugin-missing`, which is not a person saying no.
 *
 *   import { App } from '@capacitor/app'
 *   import { Geolocation } from '@capacitor/geolocation'
 *   import { Share } from '@capacitor/share'
 *   const mobile = createMobile({ provider: capacitor({ App, Geolocation, Share }) })
 *
 *   App                 the app coming back and going, Android's back button, links that open the app, leaving
 *   Geolocation         where the device is
 *   Share               the share sheet
 *   AppLauncher         an https link in the device's own browser (Browser instead: a browser sheet over the app)
 *   LocalNotifications  a notification the device shows
 *   Capacitor           @capacitor/core's, for the platform's name (otherwise the page's own `Capacitor`)
 * Written to the plugins' version 9 definitions; a call a platform has not implemented is `plugin-missing` too.
 */
import { fault } from './index.js';

// @capacitor/geolocation's own error codes (its README, "Errors")
const LOCATION = { 'OS-PLUG-GLOC-0003': 'permission-denied', 'OS-PLUG-GLOC-0008': 'permission-denied', 'OS-PLUG-GLOC-0007': 'services-disabled',
  'OS-PLUG-GLOC-0009': 'services-disabled', 'OS-PLUG-GLOC-0017': 'services-disabled', 'OS-PLUG-GLOC-0010': 'timeout' };
const said = (e) => String(e?.message ?? '');
const general = (e) => (e?.code === 'UNIMPLEMENTED' ? 'plugin-missing' : null);
const locationFault = (e) => fault(general(e) ?? LOCATION[e?.code] ?? (/services? (are|is) not enabled|services disabled/i.test(said(e)) ? 'services-disabled'
  : /denied/i.test(said(e)) ? 'permission-denied' : /time(d)? ?out|in time/i.test(said(e)) ? 'timeout' : 'unavailable'));
const best = (...states) => (states.includes('granted') ? 'granted' : states.some((s) => s && s !== 'denied') ? 'prompt' : 'denied');

export function capacitor(plugins = {}, env = globalThis) {
  const { App, Geolocation, Share, AppLauncher, Browser, LocalNotifications } = plugins;
  const core = plugins.Capacitor ?? env.Capacitor;
  const have = (plugin) => (plugin ? true : 'plugin-missing');
  const EVENTS = { resume: 'resume', pause: 'pause', back: 'backButton', url: 'appUrlOpen' };
  return {
    name: 'capacitor',
    get platform() { try { return core?.getPlatform?.() ?? 'web'; } catch { return 'web'; } },
    supports(feature) {
      switch (feature) {
        case 'location': return have(Geolocation);
        case 'share': return have(Share);
        case 'external': return have(AppLauncher ?? Browser);
        case 'notifications': return have(LocalNotifications);
        case 'lifecycle': case 'back': case 'links': return have(App);
        default: return false;
      }
    },
    location: {
      async check() { try { const s = await Geolocation.checkPermissions(); return best(s.location, s.coarseLocation); } catch (e) { throw locationFault(e); } },
      async request({ precise } = {}) {
        try { const s = await Geolocation.requestPermissions({ permissions: precise ? ['location', 'coarseLocation'] : ['coarseLocation'] }); return best(s.location, s.coarseLocation); } catch (e) { throw locationFault(e); }
      },
      async get({ precise, timeoutMs, maximumAgeMs }) {
        // location switched off for the whole device: looking at the permission says so at once. Asked for a position
        // instead, Android's plugin puts up a dialog to switch it on, and an answer comes only when that is closed.
        try { await Geolocation.checkPermissions?.(); } catch (e) { const f = locationFault(e); if (f.code === 'services-disabled') throw f; }
        try {
          const p = await Geolocation.getCurrentPosition({ enableHighAccuracy: !!precise, timeout: timeoutMs, maximumAge: maximumAgeMs });
          return { latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy, timestamp: p.timestamp };
        } catch (e) { throw locationFault(e); }
      },
    },
    async share(data) { try { await Share.share(data); } catch (e) { throw fault(general(e) ?? (/cancel/i.test(said(e)) || e?.name === 'AbortError' ? 'cancelled' : 'unavailable')); } },
    async open(url) {
      try {
        if (AppLauncher) { const r = await AppLauncher.openUrl({ url }); if (r && r.completed === false) throw fault('unavailable'); } else await Browser.open({ url });
      } catch (e) { throw e?.fault ? e : fault(general(e) ?? 'unavailable'); }
    },
    notifications: {
      async check() { try { return (await LocalNotifications.checkPermissions()).display; } catch (e) { throw fault(general(e) ?? 'unavailable'); } },
      async request() { try { return (await LocalNotifications.requestPermissions()).display; } catch (e) { throw fault(general(e) ?? 'unavailable'); } },
      // (isExactNotification: false. It is shown now, not at a time; left out, Android 12+ opens the system's "Alarms &
      // reminders" settings over the app and the call does not come back until the person leaves them)
      async show({ id, title, body }) { try { await LocalNotifications.schedule({ notifications: [{ id, title, body, isExactNotification: false }] }); } catch (e) { throw fault(general(e) ?? 'unavailable'); } },
    },
    async listen(event, fn) {
      if (!EVENTS[event]) throw fault('unsupported');
      const handle = await App.addListener(EVENTS[event], (data) => fn(event === 'url' ? data?.url : event === 'back' ? { canGoBack: !!data?.canGoBack } : undefined));
      return () => { handle?.remove?.(); };
    },
    async launchUrl() { try { return (await App.getLaunchUrl())?.url ?? null; } catch { return null; } },
    leave(how) { return how === 'exit' ? App.exitApp?.() : App.minimizeApp?.(); },
  };
}
