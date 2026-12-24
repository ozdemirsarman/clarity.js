/**
 * @clarity-js/mobile/browser — the provider for a web page: the browser's own APIs, nothing installed.
 * A browser tab has no back button to take and no link that opens it as an app: those two are `unsupported`. A
 * browser does not say why a position could not be had beyond "denied", "timeout" and "unavailable": location
 * services switched off is `unavailable` here, not invented. The page is not touched until something is asked.
 */
import { fault } from './index.js';

export function browser(env = globalThis) {
  const nav = () => env.navigator, doc = () => env.document;
  const location = {
    async check() { try { return (await nav().permissions.query({ name: 'geolocation' })).state; } catch { return 'prompt'; } },
    // a browser asks its person only when a position is asked for
    async request() { try { await location.get({ precise: false, timeoutMs: 20000, maximumAgeMs: Infinity }); return 'granted'; } catch (e) { return e?.code === 'permission-denied' ? 'denied' : location.check(); } },
    get: ({ precise, timeoutMs, maximumAgeMs }) => new Promise((resolve, reject) => nav().geolocation.getCurrentPosition(
      (p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy, timestamp: p.timestamp }),
      (e) => reject(fault(e?.code === 1 ? 'permission-denied' : e?.code === 3 ? 'timeout' : 'unavailable')),
      { enableHighAccuracy: !!precise, timeout: timeoutMs, maximumAge: maximumAgeMs })),
  };
  const permission = () => (env.Notification.permission === 'default' ? 'prompt' : env.Notification.permission);
  return {
    name: 'browser', platform: 'web',
    supports(feature) {
      switch (feature) {
        case 'location': return !!nav()?.geolocation;
        case 'share': return typeof nav()?.share === 'function';
        case 'external': return typeof env.open === 'function';
        case 'notifications': return typeof env.Notification === 'function';
        case 'lifecycle': return typeof doc()?.addEventListener === 'function';
        default: return false;
      }
    },
    location,
    async share(data) { try { await nav().share(data); } catch (e) { throw fault(e?.name === 'AbortError' ? 'cancelled' : e?.name === 'NotAllowedError' ? 'permission-denied' : 'unavailable'); } },
    async open(url) { env.open(url, '_blank', 'noopener,noreferrer'); },
    notifications: {
      async check() { return permission(); },
      async request() { const s = await env.Notification.requestPermission(); return s === 'default' ? 'prompt' : s; },
      async show({ id, title, body }) { new env.Notification(title, { body, tag: 'clarity-' + id }); },
    },
    listen(event, fn) {
      if (event !== 'resume' && event !== 'pause') throw fault('unsupported');
      const d = doc(), heard = () => { if ((d.visibilityState === 'visible') === (event === 'resume')) fn(); };
      d.addEventListener('visibilitychange', heard);
      return () => d.removeEventListener('visibilitychange', heard);
    },
    launchUrl: () => null,
  };
}
