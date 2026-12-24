/**
 * @clarity-js/mobile — what a phone gives an app, asked for the same way on every platform.
 *
 * An app made with Clarity.js stays JavaScript on a phone. What only the device has (where it is, its share sheet,
 * its notifications, the app coming back to the front, Android's back button, a link that opens the app) is asked
 * of `mobile`, never of a plugin: a provider stands between. `browser()` answers with the web's own APIs,
 * `capacitor({ App, Geolocation, … })` with Capacitor's plugins inside an iOS or Android app, `testProvider()` with
 * what a test says. A component never imports a provider, so another one later changes no component.
 *
 *   const mobile = createMobile({ provider: capacitor({ App, Geolocation, Share }) })
 *   const r = await mobile.location.current({ accuracy: 'approximate', timeoutMs: 14_000, signal })
 *   if (r.ok) use(r.value); else if (r.code !== 'cancelled') showManualStartPicker(r.code)
 *
 * Nothing here throws for what a phone is expected to do: every call gives { ok: true, value } or
 * { ok: false, code }, the code one of CODES. A provider that has no such feature says `unsupported`, one whose
 * plugin was not given says `plugin-missing`, and a person who said no says `permission-denied`: three different
 * things. Nothing asks for a permission by itself, nothing is kept, logged or sent anywhere, and importing this
 * file needs no window: it can be imported where the page is rendered on a server.
 */

/** Every code a result can carry. */
export const CODES = ['unsupported', 'plugin-missing', 'permission-denied', 'services-disabled', 'timeout', 'cancelled', 'unavailable', 'invalid', 'not-allowed'];
/** What `supports()` can be asked about. */
export const FEATURES = ['location', 'share', 'external', 'notifications', 'lifecycle', 'back', 'links'];

export const ok = (value) => ({ ok: true, value });
export const fail = (code, reason) => (reason ? { ok: false, code, reason } : { ok: false, code });

/** What a provider throws for a thing a phone is expected to do: the code the result will carry. */
export class MobileFault extends Error {
  constructor(code, reason = '') { super(reason || code); this.name = 'MobileFault'; this.code = CODES.includes(code) ? code : 'unavailable'; this.reason = reason; this.fault = true; }
}
export const fault = (code, reason) => new MobileFault(code, reason);

const state = (s) => (s === 'granted' || s === 'denied' ? s : 'prompt');      // 'default', 'prompt-with-rationale' … are all "not asked yet"
const BACK = { dialog: 0, router: 1, app: 2 };

/**
 * Whether a link may open the app, by rule: its scheme, its exact host, its path. Gives a result, never throws.
 *   rules.schemes   allowed schemes (default ['https'])
 *   rules.hosts     exact host names for http(s) links; none given, no http(s) link passes
 *   rules.paths     path prefixes (a whole segment: '/urun' passes /urun and /urun/12, not /urunler) or RegExps
 * A link with a user name or password in it, a path that climbs (..), a backslash or a control character is refused.
 * A custom scheme has no host of its own: app://list/3 is the path /list/3.
 */
export function checkLink(href, rules = {}) {
  let url;
  try { url = new URL(String(href)); } catch { return fail('invalid'); }
  const scheme = url.protocol.slice(0, -1), web = scheme === 'https' || scheme === 'http';
  if (!(rules.schemes ?? ['https']).includes(scheme)) return fail('not-allowed', 'scheme');
  if (url.username || url.password) return fail('not-allowed', 'credentials');
  if (web && !(rules.hosts ?? []).includes(url.hostname)) return fail('not-allowed', 'host');
  let path;
  try { path = decodeURIComponent(web ? url.pathname : '/' + url.host + url.pathname).replace(/\/+$/, '') || '/'; } catch { return fail('invalid'); }
  if (/\\|[\u0000-\u001f]|(^|\/)\.\.(\/|$)|\/\//.test(path)) return fail('not-allowed', 'path');
  const allowed = (rules.paths ?? ['/']).some((p) => (p instanceof RegExp ? p.test(path) : p === '/' || path === p.replace(/\/+$/, '') || path.startsWith(p.replace(/\/+$/, '') + '/')));
  if (!allowed) return fail('not-allowed', 'path');
  return ok({ url: url.href, scheme, host: web ? url.hostname : '', path, params: Object.fromEntries(url.searchParams), hash: url.hash.slice(1) });
}

/**
 * The device, behind one provider.
 *   provider          browser(), capacitor({ … }) or testProvider(): required
 *   links             the links that may open the app (see checkLink), and onReject(code, url) for the ones refused
 *   external.hosts    exact hosts openExternal() may go to (not given: any https host)
 *   back              what Android's back button does when no handler took it: 'none' (default), 'minimize', 'exit'
 *   dedupeMs          a link arriving again within this long is the same link (default 1500)
 *   onError           a handler of yours that threw (default: console.error)
 */
export function createMobile(options = {}) {
  const provider = options.provider;
  if (!provider || typeof provider.supports !== 'function') throw new TypeError('createMobile({ provider }): give it a provider: browser(), capacitor({ … }) or testProvider()');
  const now = options.now ?? (() => Date.now());
  const report = options.onError ?? ((e) => console.error(e));

  const supports = (feature) => {
    if (!FEATURES.includes(feature)) throw new TypeError(`mobile.supports(): no feature "${feature}" (${FEATURES.join(', ')})`);
    const s = provider.supports(feature);
    return s === true || s === 'yes' ? 'yes' : s === 'plugin-missing' ? 'plugin-missing' : 'no';
  };
  // one call: is it there at all, then the provider, its faults turned into results; given up when the signal
  // says so or the time is out, and what the provider says after that is dropped
  const attempt = async (feature, run, { signal, timeoutMs } = {}) => {
    if (signal?.aborted) return fail('cancelled');
    const there = supports(feature);
    if (there !== 'yes') return fail(there === 'plugin-missing' ? 'plugin-missing' : 'unsupported');
    const work = Promise.resolve().then(run).then(ok, (e) => (e?.fault ? fail(e.code, e.reason) : fail('unavailable')));
    if (!signal && !(timeoutMs > 0)) return work;
    let onAbort, timer;
    try {
      return await new Promise((resolve) => {
        if (signal) { onAbort = () => resolve(fail('cancelled')); signal.addEventListener('abort', onAbort, { once: true }); }
        if (timeoutMs > 0) timer = setTimeout(() => resolve(fail('timeout')), timeoutMs);
        work.then(resolve);
      });
    } finally { clearTimeout(timer); if (onAbort) signal.removeEventListener('abort', onAbort); }
  };
  const precise = (o) => o?.accuracy === 'precise';
  const badAccuracy = (o) => o?.accuracy !== undefined && o.accuracy !== 'approximate' && o.accuracy !== 'precise';

  // ── where the device is: asked for once, when a person asks; never kept ──
  const location = {
    /** Whether the app may ask where the device is: 'granted', 'denied' or 'prompt' (not asked yet). Asks nobody. */
    permission: () => attempt('location', async () => state(await provider.location.check())),
    /** Ask the person. Call it from a tap, never when the app opens. */
    request: (o = {}) => (badAccuracy(o) ? Promise.resolve(fail('invalid', 'accuracy')) : attempt('location', async () => state(await provider.location.request({ precise: precise(o) })), { signal: o.signal })),
    /** Where the device is now: { latitude, longitude, accuracyM, timestamp }. */
    current(o = {}) {
      if (badAccuracy(o)) return Promise.resolve(fail('invalid', 'accuracy'));
      const timeoutMs = o.timeoutMs ?? 15000, maximumAgeMs = o.maximumAgeMs ?? 0;
      if (!(timeoutMs > 0) || !(maximumAgeMs >= 0)) return Promise.resolve(fail('invalid', 'timeoutMs, maximumAgeMs'));
      return attempt('location', async () => {
        const p = await provider.location.get({ precise: precise(o), timeoutMs, maximumAgeMs });
        const latitude = Number(p?.latitude), longitude = Number(p?.longitude), accuracy = Number(p?.accuracy);
        if (!(Math.abs(latitude) <= 90) || !(Math.abs(longitude) <= 180)) throw fault('unavailable');
        return { latitude, longitude, accuracyM: accuracy >= 0 ? accuracy : null, timestamp: Number(p.timestamp) || now() };
      }, { signal: o.signal, timeoutMs });
    },
  };

  /** The device's share sheet. A person closing it is { ok: false, code: 'cancelled' }: nothing to tell them. */
  const share = (data = {}) => {
    const out = {};
    for (const k of ['title', 'text', 'url']) if (data[k] !== undefined && data[k] !== null && data[k] !== '') out[k] = String(data[k]);
    if (!Object.keys(out).length) return Promise.resolve(fail('invalid', 'title, text or url'));
    if (out.url) { try { if (!/^https?:$/.test(new URL(out.url).protocol)) return Promise.resolve(fail('invalid', 'url')); } catch { return Promise.resolve(fail('invalid', 'url')); } }
    return attempt('share', async () => { await provider.share(out); return { shared: true }; });
  };

  /** An https link, opened outside the app (the device's browser). */
  const openExternal = (href) => {
    let url;
    try { url = new URL(String(href)); } catch { return Promise.resolve(fail('invalid', 'url')); }
    if (url.protocol !== 'https:' || url.username || url.password) return Promise.resolve(fail('not-allowed', url.protocol !== 'https:' ? 'scheme' : 'credentials'));
    if (options.external?.hosts && !options.external.hosts.includes(url.hostname)) return Promise.resolve(fail('not-allowed', 'host'));
    return attempt('external', async () => { await provider.open(url.href); return { opened: true }; });
  };

  // ── a notification the device shows by itself (not one a server sends) ──
  let nextId = Math.floor(now() / 1000) % 2_000_000_000 + 1;            // not 1 at every start: a notification with an id already on the screen replaces that one
  const shownOnce = new Set();
  const notifications = {
    permission: () => attempt('notifications', async () => state(await provider.notifications.check())),
    request: () => attempt('notifications', async () => state(await provider.notifications.request())),
    /** Show one. `once`: a key; a notification with a key already shown is not shown again ({ shown: false }). */
    show(n = {}) {
      if (typeof n.title !== 'string' || !n.title) return Promise.resolve(fail('invalid', 'title'));
      if (n.once !== undefined && shownOnce.has(String(n.once))) return Promise.resolve(ok({ shown: false }));
      if (n.once !== undefined) shownOnce.add(String(n.once));       // taken now: a second call while the first is on its way is the same one
      return attempt('notifications', async () => {
        if (state(await provider.notifications.check()) !== 'granted') throw fault('permission-denied');
        await provider.notifications.show({ id: nextId++, title: n.title, body: n.body === undefined ? '' : String(n.body) });
        return { shown: true };
      }).then((r) => { if (!r.ok && n.once !== undefined) shownOnce.delete(String(n.once)); return r; });
    },
  };

  // ── what happens to the app: one listener at the provider for each kind of event, however many handlers ──
  const hubs = {};
  const release = (event) => { const h = hubs[event], stop = h.handle; h.handle = null; h.starting = null; try { stop?.(); } catch (e) { report(e); } };
  const call = (fn, ...args) => { try { return fn(...args); } catch (e) { report(e); return undefined; } };
  let lastLink = null, launchTaken = false, waiting = null;           // waiting: a link nobody has taken yet
  const link = (href) => {
    const r = checkLink(href, options.links);
    if (!r.ok) { call(options.links?.onReject ?? (() => {}), r.code, String(href)); return; }
    const t = now();
    if (lastLink && lastLink.url === r.value.url && t - lastLink.at < (options.dedupeMs ?? 1500)) return;     // the same link, said twice
    lastLink = { url: r.value.url, at: t };
    waiting = null;
    let taken = false;
    for (const e of [...hubs.url.entries]) if (call(e.fn, r.value) !== false) taken = true;
    if (!taken) waiting = r.value;                       // the screen it is for may not be there yet: a page that loads later is given it
  };
  const dispatch = (event, payload) => {
    const entries = [...(hubs[event]?.entries ?? [])];
    if (event === 'url') return link(payload);
    if (event !== 'back') { for (const e of entries) call(e.fn); return; }
    // back: an open dialog first, then the router's history, then the app; within one kind, the newest first
    for (const e of entries.sort((a, b) => a.rank - b.rank || b.at - a.at)) if (call(e.fn, { canGoBack: !!payload?.canGoBack }) === true) return;
    if (options.back === 'exit' || options.back === 'minimize') call(() => provider.leave?.(options.back));
  };
  let order = 0;
  const on = (event, feature, fn, rank = 0) => {
    if (typeof fn !== 'function') throw new TypeError('a handler is a function');
    if (supports(feature) !== 'yes') return () => {};
    const h = (hubs[event] ??= { entries: [], handle: null, starting: null });
    const entry = { fn, rank, at: order++ };
    h.entries.push(entry);
    if (!h.starting && !h.handle) {
      const mine = h.starting = Promise.resolve().then(() => provider.listen(event, (payload) => dispatch(event, payload))).then((stop) => {
        if (h.starting !== mine) { try { stop?.(); } catch (e) { report(e); } return; }
        h.handle = typeof stop === 'function' ? stop : () => {};
        h.starting = null;
        if (!h.entries.length) release(event);          // everyone left before the provider had finished subscribing
      }, (e) => { if (h.starting === mine) h.starting = null; if (!e?.fault) report(e); });
    }
    let stopped = false;
    return () => {
      if (stopped) return;
      stopped = true;
      h.entries.splice(h.entries.indexOf(entry), 1);
      if (!h.entries.length && h.handle) release(event);
    };
  };
  const app = {
    /** The app came back to the front. Returns the function that stops it: call it when the component goes. */
    onResume: (fn) => on('resume', 'lifecycle', fn),
    onPause: (fn) => on('pause', 'lifecycle', fn),
    /**
     * Android's back button. `order`: 'dialog' (an open dialog closes first), 'router' (then the router goes back),
     * 'app' (then the app's own). A handler that took it returns true; if none did, `back` of createMobile decides.
     * It is told { canGoBack }: whether the page has been anywhere it could go back from (a router asks this; an app
     * opened by a link on an inner page has not).
     */
    onBack(fn, o = {}) {
      if (o.order !== undefined && !(o.order in BACK)) throw new TypeError('onBack(fn, { order }): "dialog", "router" or "app"');
      return on('back', 'back', fn, BACK[o.order ?? 'app']);
    },
    /**
     * A link opened the app, by the rules of `links`: fn({ url, scheme, host, path, params, hash }). The link the app
     * was started with comes first, once. A handler that returns false did not take it ("not mine"): a link nobody
     * took is kept for the next handler that comes (the screen it is for, still loading when the app was started by it).
     */
    onOpenURL(fn) {
      let gone = false;
      const off = on('url', 'links', fn), stop = () => { gone = true; off(); };
      if (waiting) Promise.resolve().then(() => { const w = waiting; if (gone || !w) return; waiting = null; if (call(fn, w) === false) waiting ??= w; });
      if (!launchTaken && supports('links') === 'yes') {
        launchTaken = true;
        Promise.resolve().then(() => provider.launchUrl?.()).then((href) => { if (href) link(href); }, () => {});
      }
      return stop;
    },
  };

  return { platform: provider.platform ?? 'web', provider: provider.name ?? '', supports, location, share, openExternal, notifications, app, links: { check: (href) => checkLink(href, options.links) } };
}
