// Written by scripts/gen-types.mjs from src/ssg.js. Do not edit: edit the source and run the script.
/**
 * Statik site oluştur — pages/ dizinini tarar, her sayfa için HTML üretir.
 *
 * @param {object} opts
 * @param {string}  opts.pagesDir   – sayfa dosyalarının dizini (default: 'pages')
 * @param {string}  opts.outDir     – HTML çıktı dizini        (default: 'dist')
 * @param {string}  opts.publicDir  – kopyalanacak statik dosyalar (default: 'public')
 * @param {string}  [opts.baseUrl]  – canonical URL tabanı
 * @param {string}  [opts.title]    – varsayılan sayfa başlığı
 * @param {string}  [opts.clientScript] – client JS bundle yolu (dist/app.js gibi)
 * @param {number}  [opts.concurrent=4] – eş zamanlı render sayısı
 * @param {boolean} [opts.verbose]  – ayrıntılı log
 * @returns {Promise<SSGResult>}
 */
export function generateStaticSite(opts?: {
    pagesDir: string;
    outDir: string;
    publicDir: string;
    baseUrl?: string;
    title?: string;
    clientScript?: string;
    concurrent?: number;
    verbose?: boolean;
}): Promise<SSGResult>;
/**
 * Tek bir sayfa için statik props çek.
 * Sayfa dosyasında `export async function getStaticProps({ params })` beklenir.
 *
 * @param {string}  file    – sayfa dosyasının mutlak yolu
 * @param {object}  params  – URL parametreleri (dinamik rotalar için)
 * @returns {Promise<{ props: object, revalidate?: number, notFound?: boolean }>}
 */
export function fetchStaticProps(file: string, params?: object): Promise<{
    props: object;
    revalidate?: number;
    notFound?: boolean;
}>;
/**
 * Dinamik rota için statik yolları çek.
 * Sayfa dosyasında `export async function getStaticPaths()` beklenir.
 *
 * @param {string} file – sayfa dosyasının mutlak yolu
 * @returns {Promise<Array<{ params: object }>>}
 */
export function fetchStaticPaths(file: string): Promise<Array<{
    params: object;
}>>;
/**
 * Server tarafında SSG context'i oluştur.
 * Component'ler içinde kullanılabilir (server-side only).
 *
 * @param {object} params   – URL parametreleri
 * @param {object} props    – getStaticProps'tan gelen props
 * @returns {object}
 */
export function createSSGContext(params?: object, props?: object): object;
/**
 * What generateStaticSite() wrote: its pages, and what failed.
 */
export type SSGResult = Record<string, any>;
