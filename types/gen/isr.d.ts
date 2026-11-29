// Written by scripts/gen-types.mjs from src/isr.js. Do not edit: edit the source and run the script.
/**
 * Belirli bir yolu anında yeniden üret.
 *
 * @param {string}  path     – yenilenecek route (örn: '/blog/my-post')
 * @param {object}  opts
 * @param {string}  opts.pagesDir
 * @param {string}  opts.outDir
 * @param {string}  [opts.baseUrl]
 * @param {string}  [opts.clientScript]
 * @param {string}  [opts.title]
 * @returns {Promise<boolean>}  – başarıyla yenilendiyse true
 */
export function revalidatePath(path: string, opts?: {
    pagesDir: string;
    outDir: string;
    baseUrl?: string;
    clientScript?: string;
    title?: string;
}): Promise<boolean>;
/**
 * Tag'e göre birden fazla yolu yenile.
 * getStaticProps'ta `tags: ['posts']` ile etiketlenmiş sayfaları yeniler.
 *
 * @param {string}  tag
 * @param {object}  opts
 */
export function revalidateTag(tag: string, opts?: object): Promise<boolean>;
/**
 * Express middleware factory — stale-while-revalidate pattern.
 *
 * Çalışma prensibi:
 *  1. İstek gelir
 *  2. Statik HTML dosyası var mı? → Varsa hemen sun
 *  3. Dosya bayat mı (expiresAt geçti)? → Arka planda yenile (kullanıcıyı beklettirme)
 *  4. Statik dosya yoksa → SSR ile üret, hem sun hem kaydet
 *
 * @param {object} opts
 * @param {string}  opts.outDir
 * @param {string}  opts.pagesDir
 * @param {string}  [opts.baseUrl]
 * @param {string}  [opts.clientScript]
 * @param {string}  [opts.title]
 * @param {boolean} [opts.verbose]
 * @returns {Function}  Express middleware
 */
export function createISRMiddleware(opts?: {
    outDir: string;
    pagesDir: string;
    baseUrl?: string;
    clientScript?: string;
    title?: string;
    verbose?: boolean;
}): Function;
/**
 * Tüm bayat ISR sayfalarını periyodik olarak yenile.
 * Sunucu başlatılırken bir kez çağrıl.
 *
 * @param {object} opts
 * @param {string}  opts.outDir
 * @param {number}  [opts.interval=30000]  – kontrol aralığı (ms)
 * @returns {{ stop: Function }}
 */
export function startISRScheduler(opts?: {
    outDir: string;
    interval?: number;
}): {
    stop: Function;
};
