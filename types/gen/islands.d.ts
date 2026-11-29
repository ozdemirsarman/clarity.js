// Written by scripts/gen-types.mjs from src/islands.js. Do not edit: edit the source and run the script.
/**
 * @typedef {'load' | 'idle' | 'visible' | 'hover' | 'none'} IslandStrategy
 *
 *   load    – sayfa yüklenince hemen hidrate et (varsayılan)
 *   idle    – requestIdleCallback ile boş anında
 *   visible – IntersectionObserver ile görünür olunca
 *   hover   – fareyle üzerine gelince
 *   none    – hiçbir zaman (sadece statik HTML)
 */
/**
 * Bir bileşeni sunucuda render et + client hidrasyon bilgisini göm.
 *
 * @param {Function}      ComponentFn   – Clarity component fonksiyonu
 * @param {object}        [props={}]    – bileşen prop'ları
 * @param {object}        [opts={}]
 * @param {IslandStrategy} [opts.strategy='load']  – hidrasyon stratejisi
 * @param {string}        [opts.id]     – benzersiz adacık kimliği (otomatik üretilir)
 * @param {string}        [opts.import] – client bundle'da bileşenin import yolu
 * @returns {string}  HTML string (hidrasyon metadata'sı gömülü)
 */
export function createIsland(ComponentFn: Function, props?: object, opts?: {
    strategy?: IslandStrategy;
    id?: string;
    import?: string;
}): string;
/**
 * Sayfadaki tüm `<clarity-island>` elementlerini bulup hidrate eder.
 * Client entry point'te çağrılır.
 *
 * @param {object} [componentMap={}]  – bileşen adı → ComponentFn eşlemesi
 *                                       (dinamik import desteklenmiyorsa)
 */
export function hydrateIslands(componentMap?: object): void;
/**
 * Bir bileşeni sunucu bileşeni olarak işaretle.
 * Bu bileşenler client bundle'a dahil edilmez.
 *
 * @param {Function} ComponentFn
 * @returns {Function}  Aynı fonksiyon + __clarity_server__ = true işareti
 */
export function defineServerComponent(ComponentFn: Function): Function;
/**
 * Bir bileşen sunucu bileşeni mi?
 */
export function isServerComponent(ComponentFn: any): boolean;
/**
 * Vite transform hook'u — `island:client` direktifini işler.
 * clarityPlugin() içinde otomatik kullanılır.
 *
 * `island:client` direktifi olan JSX elementini:
 *   <Counter island:client="visible" initialCount={0} />
 *
 * Buna dönüştürür (server):
 *   createIsland(Counter, { initialCount: 0 }, { strategy: 'visible' })
 *
 * @internal
 */
export function transformIslandDirective(code: any, id: any): any;
/**
 * SSR sırasında bir sayfanın adacıklarını render et.
 * renderToDocument() ile birlikte kullanım içindir.
 *
 * @param {Function}   PageComponent
 * @param {object}     props
 * @param {object}     islandDefs   – { ComponentName: { ComponentFn, strategy } }
 * @returns {string}   HTML
 */
export function renderPageWithIslands(PageComponent: Function, props?: object, islandDefs?: object): string;
/**
 * load    – sayfa yüklenince hemen hidrate et (varsayılan)
 * idle    – requestIdleCallback ile boş anında
 * visible – IntersectionObserver ile görünür olunca
 * hover   – fareyle üzerine gelince
 * none    – hiçbir zaman (sadece statik HTML)
 */
export type IslandStrategy = "load" | "idle" | "visible" | "hover" | "none";
