// The rules of the app: a market list that works with no network and no permission, and asks the device only when a
// person taps. It knows `mobile` (createMobile's), a place to keep the list (`store`: get/set of strings) and, when
// there are any, where prices come from (`fetchPrices`). It knows no platform and no plugin: the same file runs in
// the browser, in the iOS and Android app and under the test provider.
// Everything here is made up: the places, the prices, the shop. No real position is needed to try it.

import type { Mobile, PermissionState, Position, Result } from '@clarity-js/mobile';

export interface Place { id: string; name: string; latitude: number; longitude: number }
export interface Item { id: number; name: string; price: number; normal: number }
export interface Start { kind: 'manual' | 'device'; id?: string; name: string; latitude: number; longitude: number; accuracyM?: number | null }
export interface Store { get(key: string): string | null; set(key: string, value: string): void }
export interface MarketOptions {
  mobile: Mobile;
  store?: Store;
  fetchPrices?: ((items: Item[]) => Promise<Record<number, number>>) | null;
  onChange?: () => void;
  now?: () => number;
}
export interface View { items: Item[]; start: Start | null; notice: string; locating: boolean; dialog: boolean; opened: string | null; pricesAge: number | null; spent: number; normal: number; saved: number; refreshes: number }

export const PLACES: Place[] = [
  { id: 'centre', name: 'Town centre', latitude: 40.5, longitude: 30.5 },
  { id: 'station', name: 'Station', latitude: 40.52, longitude: 30.47 },
  { id: 'harbour', name: 'Harbour', latitude: 40.46, longitude: 30.55 },
];
/** Two things to try the list with: 95 and 145 TL are 240 TL to pay, 60 TL saved of 300. */
export const EXAMPLE = [{ name: 'Milk', price: 95, normal: 120 }, { name: 'Coffee', price: 145, normal: 180 }];
export const memory = (): Store => { const kept = new Map<string, string>(); return { get: (k) => kept.get(k) ?? null, set: (k, v) => { kept.set(k, String(v)); } }; };
const read = <T>(store: Store, key: string, otherwise: T): T => { try { const v = store.get(key); return v === null ? otherwise : JSON.parse(v); } catch { return otherwise; } };

/**
 *   mobile        createMobile({ provider })
 *   store         where the list, the start chosen by hand and the last prices are kept (default: memory)
 *   fetchPrices   async (items) => ({ [itemId]: price }): the network; it may fail, and the app goes on with what it has
 *   onChange      called after anything changed, for the page to draw again
 */
export function createMarket({ mobile, store = memory(), fetchPrices = null, onChange = () => {}, now = () => Date.now() }: MarketOptions) {
  let items: Item[] = read<Item[]>(store, 'market.items', []);                            // price is what it costs now, normal what it costs without the offer
  let start: Start | null = read<Start | null>(store, 'market.start', null);              // a place chosen by hand is kept; where the device is, never
  let prices: { at: number; by: Record<number, number> } | null = read<{ at: number; by: Record<number, number> } | null>(store, 'market.prices', null);      // the last ones seen, and when
  let notice = '', locating: AbortController | null = null, dialog = false, opened: string | null = null, refreshes = 0;
  const changed = () => { onChange(); };
  const keep = () => { store.set('market.items', JSON.stringify(items)); };
  let nextId = items.reduce((n, i) => Math.max(n, i.id), 0) + 1;

  const totals = () => {
    const spent = items.reduce((n, i) => n + i.price, 0), normal = items.reduce((n, i) => n + (i.normal ?? i.price), 0);
    return { spent, normal, saved: normal - spent };
  };
  /** How old the prices shown are, in whole minutes; null when none was ever fetched. */
  const pricesAge = () => (prices ? Math.max(0, Math.floor((now() - prices.at) / 60000)) : null);

  function add(name: string, price: number | string, normal: number | string = price) {
    name = String(name ?? '').trim();
    const costs = Number(price), without = Number(normal);
    if (!name || String(price).trim() === '' || !(costs >= 0) || !(without >= costs)) return false;
    items = [...items, { id: nextId++, name, price: costs, normal: without }];
    keep(); changed();
    return true;
  }
  function remove(id: number) { items = items.filter((i) => i.id !== id); keep(); changed(); }
  function fillExample() { for (const e of EXAMPLE) add(e.name, e.price, e.normal); }
  /** Asked for in a dialog first: Android's back button closes it before anything else. */
  function clear() { items = []; dialog = false; keep(); changed(); }

  // ── where the trip starts: by hand always works; the device is asked only from its button ──
  function pickStart(placeId: string) {
    const place = PLACES.find((p) => p.id === placeId);
    if (!place) return;
    locating?.abort();                                           // a position still on its way must not overwrite this
    locating = null;
    start = { kind: 'manual', ...place };
    store.set('market.start', JSON.stringify(start));
    notice = ''; changed();
  }
  async function useDeviceLocation(): Promise<Result<Position>> {
    locating?.abort();
    const mine = locating = new AbortController();
    notice = ''; changed();
    const r = await mobile.location.current({ accuracy: 'approximate', timeoutMs: 14_000, maximumAgeMs: 60_000, signal: mine.signal });
    if (locating !== mine) return r;                             // the person chose something else meanwhile
    locating = null;
    if (r.ok) start = { kind: 'device', name: 'Where you are', latitude: r.value.latitude, longitude: r.value.longitude, accuracyM: r.value.accuracyM };
    else if (r.code !== 'cancelled') notice = r.code;            // the page says why, and the places to pick by hand are right there
    changed();
    return r;
  }

  // ── prices: from the network when it answers, otherwise the last ones, with their age said ──
  async function refreshPrices(): Promise<boolean> {
    refreshes++;
    if (!fetchPrices) return false;
    let by: Record<number, number>;
    try { by = await fetchPrices(items); } catch { changed(); return false; }             // no network: what is on the screen stays
    const fell: Item[] = [];
    items = items.map((i) => {
      const p = by[i.id];
      if (!(p >= 0) || p === i.price) return i;
      if (p < i.price) fell.push({ ...i, price: p });
      return { ...i, price: p, normal: Math.max(i.normal ?? p, p) };
    });
    prices = { at: now(), by };
    store.set('market.prices', JSON.stringify(prices)); keep();
    // one fall of one price is one notification, however often the app comes back; shown only if the person allowed them
    for (const i of fell) await mobile.notifications.show({ title: 'Price fell', body: `${i.name}: ${i.price} TL`, once: `${i.id}@${i.price}` });
    changed();
    return true;
  }

  const share = () => mobile.share({ title: 'Market list', text: items.map((i) => `${i.name} — ${i.price} TL`).join('\n') || 'An empty list' });
  /** The way there, in the device's own maps or browser: the person's tap sends the start, nothing else does. */
  const openRoute = (): Promise<Result<{ opened: true }>> => (start ? mobile.openExternal(`https://maps.example.test/route?from=${start.latitude},${start.longitude}`) : Promise.resolve({ ok: false, code: 'invalid' }));
  const askNotifications = async (): Promise<Result<PermissionState>> => { const r = await mobile.notifications.request(); changed(); return r; };

  /** The component is on the page: the app's events are listened for. Gives back the function that stops them all. */
  function mount() {
    const stops = [
      mobile.app.onResume(() => { refreshPrices(); }),
      mobile.app.onBack(() => { if (!dialog) return false; dialog = false; changed(); return true; }, { order: 'dialog' }),
      mobile.app.onOpenURL((link) => { opened = link.path; changed(); }),
    ];
    return () => { for (const stop of stops) stop(); locating?.abort(); locating = null; };
  }

  return { add, remove, clear, fillExample, totals, pricesAge, pickStart, useDeviceLocation, refreshPrices, share, openRoute, askNotifications, mount,
    /** Draw again after anything changed, whoever changed it (the device, the network, the back button). */
    watch(fn: () => void) { onChange = fn; },
    openDialog() { dialog = true; changed(); }, closeDialog() { dialog = false; changed(); },
    /** What the page draws. */
    view: (): View => ({ items, start, notice, locating: !!locating, dialog, opened, pricesAge: pricesAge(), ...totals(), refreshes }) };
}
export type MarketApp = ReturnType<typeof createMarket>;
