// Written by scripts/gen-types.mjs from src/layout.js. Do not edit: edit the source and run the script.
/**
 * Programatik layout tanımı.
 *
 * @param {string}    name           – Layout adı (benzersiz)
 * @param {Function}  ComponentFn   – Layout bileşeni ({ children, ...props }) => node
 * @param {object}    [opts]
 * @param {string}    [opts.parent]  – Ebeveyn layout adı (nested layouts)
 */
export function defineLayout(name: string, ComponentFn: Function, opts?: {
    parent?: string;
}): void;
/**
 * Kayıtlı layout'u al.
 * @param {string} name
 * @returns {{ name: string, ComponentFn: Function, parent: string|null } | null}
 */
export function getLayout(name: string): {
    name: string;
    ComponentFn: Function;
    parent: string | null;
} | null;
/**
 * Tüm layout kayıtlarını sıfırla (test / SSR yeniden başlatma için).
 */
export function resetLayoutRegistry(): void;
/**
 * Sayfa metadata tanımla — layout seçimi, auth guard, title vb.
 * Sayfa dosyasında `export const pageMeta = definePageMeta({...})` şeklinde kullanılır.
 *
 * @param {object}  opts
 * @param {string}  [opts.layout]     – Kullanılacak layout adı (yoksa 'default')
 * @param {string}  [opts.title]      – Sayfa başlığı
 * @param {boolean} [opts.auth]       – Kimlik doğrulama gerektiriyor mu?
 * @param {string}  [opts.middleware] – Middleware adı
 * @param {object}  [opts.meta]       – Ek metadata
 * @returns {PageMeta}
 */
export function definePageMeta(opts?: {
    layout?: string;
    title?: string;
    auth?: boolean;
    middleware?: string;
    meta?: object;
}): PageMeta;
/**
 * Bir layout adından başlayarak en üst layout'a kadar zincir oluşturur.
 * ['root', 'blog'] gibi dıştan içe sıralı döner.
 *
 * @param {string} layoutName
 * @returns {Array<{ name: string, ComponentFn: Function }>}
 */
export function buildLayoutChain(layoutName: string): Array<{
    name: string;
    ComponentFn: Function;
}>;
/**
 * Sayfa bileşenini layout zinciriyle sar.
 * En dış layout en üstte, sayfa bileşeni en içte.
 *
 * @param {Function}  PageComponent
 * @param {Array}     layoutChain    – buildLayoutChain() çıktısı
 * @returns {Function}  Sarılmış bileşen (render için kullanılır)
 */
export function wrapWithLayouts(PageComponent: Function, layoutChain: any[]): Function;
/**
 * Bir sayfayı layout zinciriyle SSR render et.
 *
 * @param {Function}  PageComponent
 * @param {object}    [props={}]
 * @param {string}    [layoutName]     – layout adı; yoksa pageMeta.layout veya 'default'
 * @returns {string}  HTML string
 */
export function renderWithLayouts(PageComponent: Function, props?: object, layoutName?: string): string;
/**
 * `pages/` dizin yapısını tarayıp _layout.js dosyalarını bulur,
 * otomatik olarak defineLayout() ile kaydeder.
 *
 * File-router ve SSG pipeline'da çağrılır.
 *
 * @param {string}  pagesDir   – Mutlak yol
 * @param {string}  [rootName='default']
 * @returns {Promise<string[]>}  Kaydedilen layout adları
 */
export function scanAndRegisterLayouts(pagesDir: string, rootName?: string): Promise<string[]>;
/**
 * Client router ile entegrasyon — route değiştiğinde layout'u güncelle.
 * `hydrateRoot` ve router `navigate` ile birlikte çalışır.
 *
 * @param {object} opts
 * @param {HTMLElement}  opts.container   – Layout wrapper DOM node
 * @param {Function}     opts.getPage     – (path: string) => { ComponentFn, layoutName }
 */
export function initLayoutRouter(opts?: {
    container: HTMLElement;
    getPage: Function;
}): {
    destroy: () => void;
};
/**
 * Boş layout — sadece children render eder, ek sarmalama yok.
 * `layout: 'none'` veya doğrudan kullananlar için.
 */
export function BlankLayout({ children }: {
    children: any;
}): any;
/**
 * Gerektiğinde kullanılabilecek basit HTML shell layout.
 * SSR root layout olarak kullanılabilir.
 *
 * @param {object} props
 * @param {*}     props.children
 * @param {string} [props.lang='tr']
 * @param {string} [props.title]
 * @param {string} [props.bodyClass]
 */
export function HTMLShellLayout({ children, lang, title, bodyClass }: {
    children: any;
    lang?: string;
    title?: string;
    bodyClass?: string;
}): any;
/**
 * What definePageMeta() was given.
 */
export type PageMeta = Record<string, any>;
