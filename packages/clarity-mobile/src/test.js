/**
 * @clarity-js/mobile/test — a provider a test tells what to say, the same every time: no device, no clock.
 *
 *   const provider = testProvider({ location: { permission: 'granted', position: { latitude: 40.5, longitude: 30.5, accuracy: 1200 } } })
 *   const mobile = createMobile({ provider })
 *   provider.control.emit('resume')                       // the app came back to the front
 *   provider.control.emit('url', 'https://example.test/list/3')
 *
 *   features        feature → true, false (unsupported) or 'plugin-missing' (all true unless said)
 *   location        permission ('prompt'), onRequest (what asking gives: 'granted'), position, fault (a code get()
 *                   fails with), hold (true: get() waits for control.release())
 *   share           fault (a code: 'cancelled' …)
 *   notifications   permission ('prompt'), onRequest ('granted')
 *   launchUrl       the link the app was started with
 *   slow            true: subscribing takes a turn, as on a phone
 * provider.control: state (change it as the test goes), calls (every call made, in order), emit(event, payload),
 * release(position?) and listening(event) (how many listeners the provider holds).
 */
import { fault } from './index.js';

export function testProvider(setup = {}) {
  const state = {
    platform: setup.platform ?? 'test',
    features: { location: true, share: true, external: true, notifications: true, lifecycle: true, back: true, links: true, ...setup.features },
    location: { permission: 'prompt', onRequest: 'granted', position: { latitude: 40.5, longitude: 30.5, accuracy: 1200, timestamp: 1 }, fault: null, hold: false, ...setup.location },
    share: { fault: null, ...setup.share },
    notifications: { permission: 'prompt', onRequest: 'granted', ...setup.notifications },
    launchUrl: setup.launchUrl ?? null, slow: !!setup.slow,
  };
  const calls = [], listeners = {}, held = [];
  const note = (...c) => { calls.push(c); };
  const provider = {
    name: 'test',
    get platform() { return state.platform; },
    supports: (feature) => state.features[feature] ?? false,
    location: {
      async check() { note('location.check'); if (state.location.fault === 'services-disabled') throw fault('services-disabled'); return state.location.permission; },
      async request(o = {}) { note('location.request', !!o.precise); if (state.location.permission === 'prompt') state.location.permission = state.location.onRequest; return state.location.permission; },
      async get(o) {
        note('location.get', { ...o });
        if (state.location.fault) throw fault(state.location.fault);
        if (state.location.permission === 'prompt') { note('location.ask'); state.location.permission = state.location.onRequest; }     // a platform asks its person when a position is asked for
        if (state.location.permission === 'denied') throw fault('permission-denied');
        if (state.location.hold) return new Promise((resolve) => held.push(resolve));
        return { ...state.location.position };
      },
    },
    async share(data) { note('share', { ...data }); if (state.share.fault) throw fault(state.share.fault); },
    async open(url) { note('open', url); },
    notifications: {
      async check() { note('notifications.check'); return state.notifications.permission; },
      async request() { note('notifications.request'); if (state.notifications.permission === 'prompt') state.notifications.permission = state.notifications.onRequest; return state.notifications.permission; },
      async show(n) { note('notifications.show', { ...n }); },
    },
    listen(event, fn) {
      const add = () => { note('listen', event); (listeners[event] ??= []).push(fn); return () => { note('unlisten', event); listeners[event].splice(listeners[event].indexOf(fn), 1); }; };
      return state.slow ? new Promise((resolve) => setTimeout(() => resolve(add()), 0)) : add();
    },
    async launchUrl() { note('launchUrl'); return state.launchUrl; },
    leave(how) { note('leave', how); },
    control: {
      state, calls,
      emit(event, payload) { for (const fn of [...(listeners[event] ?? [])]) fn(payload); },
      release(position) { for (const resolve of held.splice(0)) resolve({ ...(position ?? state.location.position) }); },
      listening: (event) => (listeners[event] ?? []).length,
    },
  };
  return provider;
}
