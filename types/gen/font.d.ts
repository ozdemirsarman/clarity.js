// Written by scripts/gen-types.mjs from src/font.js. Do not edit: edit the source and run the script.
/**
 * Google Fonts entegrasyonu — next/font/google eşdeğeri.
 * Runtime'da preconnect + stylesheet URL üretir.
 * Build sırasında (Vite plugin ile) fontları self-host eder.
 *
 * @param {string}  family   – Font ailesi adı (örn: 'Inter', 'Roboto Mono')
 * @param {object}  opts
 * @param {number[]}  [opts.weights=[400]]  – Yüklenecek font ağırlıkları
 * @param {string[]}  [opts.subsets=['latin']]  – unicode subset'leri
 * @param {string}    [opts.display='swap']  – CSS font-display değeri
 * @param {boolean}   [opts.preload=true]    – <link rel="preload"> ekle
 * @param {string[]}  [opts.axes]           – Variable font axis'leri (örn: ['wght'])
 * @param {string}    [opts.variable]       – CSS custom property adı (örn: '--font-inter')
 * @param {boolean}   [opts.italic=false]   – italic varyantları da yükle
 * @returns {FontObject}
 */
/** @typedef {Record<string, any>} FontObject  A font as GoogleFont() and LocalFont() give it: its class name, its CSS variable, its style. */
export function GoogleFont(family: any, opts?: {}): {
    className: string;
    variable: any;
    style: {
        fontFamily: string;
    };
    __clarity_font__: boolean;
    __type__: string;
    family: any;
    googleUrl: string;
    preload: any;
    display: any;
    weights: any;
    subsets: any;
    cssVariable: any;
};
/**
 * Lokal font tanımı — next/font/local eşdeğeri.
 * Sistemde kayıtlı veya /public/fonts/ altındaki fontlar için @font-face üretir.
 *
 * @param {object}  opts
 * @param {Array<{path:string, weight?:string, style?:string, format?:string}>} opts.src
 * @param {string}  [opts.variable]    – CSS custom property adı
 * @param {string}  [opts.display='swap']
 * @param {boolean} [opts.preload=true]
 * @param {string}  [opts.family]     – Belirtilmezse dosya adından çıkarılır
 * @param {string}  [opts.unicodeRange]
 * @returns {FontObject}
 */
export function LocalFont(opts?: {
    src: Array<{
        path: string;
        weight?: string;
        style?: string;
        format?: string;
    }>;
    variable?: string;
    display?: string;
    preload?: boolean;
    family?: string;
    unicodeRange?: string;
}): FontObject;
/**
 * Kayıtlı tüm fontlar için SSR <head> HTML'i üret.
 * `renderToDocument()` içinde veya manuel layout'larda çağrılır.
 *
 * @returns {string}  HTML string — <link> + <style> etiketleri
 */
export function renderFontHead(): string;
/**
 * Kayıtlı fontları temizle (SSR arasında state sıfırlama için).
 */
export function resetFontRegistry(): void;
/**
 * Kayıtlı font listesini döndür (Vite plugin build entegrasyonu için).
 */
export function getRegisteredFonts(): any[];
/**
 * Google Fonts CSS'ini indir ve @font-face kurallarını woff2 dosyaları
 * ile birlikte outDir'e kaydet. Vite plugin `generateBundle` hook'undan çağrılır.
 *
 * @param {Array}   fonts     – getRegisteredFonts() çıktısı (sadece google tipi)
 * @param {string}  outDir    – dist/ dizini
 * @param {string}  fontsDir  – font dosyaları alt dizini (default: 'fonts')
 * @returns {Promise<{ css: string, downloaded: number }>}
 */
export function downloadGoogleFonts(fonts: any[], outDir: string, fontsDir?: string): Promise<{
    css: string;
    downloaded: number;
}>;
/**
 * Vite plugin'i için font optimization hook'u.
 * clarityPlugin({ fontOptimization: true }) ile otomatik aktif olur.
 *
 * @param {object} opts
 * @param {string}  opts.outDir
 * @param {string}  [opts.fontsDir='fonts']
 */
export function optimizeFonts(opts?: {
    outDir: string;
    fontsDir?: string;
}): Promise<{
    css: string;
    downloaded: number;
}>;
/**
 * Tüm @font-face kurallarına font-display değerini uygula.
 * Mevcut bir CSS string'ine uygulanır.
 *
 * @param {string} css           – Mevcut @font-face CSS
 * @param {string} [display='swap']
 * @returns {string}  Güncellenmiş CSS
 */
export function applyFontDisplay(css: string, display?: string): string;
export namespace SystemFonts {
    namespace sans {
        let className: string;
        let variable: string;
        namespace style {
            let fontFamily: string;
        }
    }
    namespace mono {
        let className_1: string;
        export { className_1 as className };
        let variable_1: string;
        export { variable_1 as variable };
        export namespace style_1 {
            let fontFamily_1: string;
            export { fontFamily_1 as fontFamily };
        }
        export { style_1 as style };
    }
    namespace serif {
        let className_2: string;
        export { className_2 as className };
        let variable_2: string;
        export { variable_2 as variable };
        export namespace style_2 {
            let fontFamily_2: string;
            export { fontFamily_2 as fontFamily };
        }
        export { style_2 as style };
    }
}
/**
 * A font as GoogleFont() and LocalFont() give it: its class name, its CSS variable, its style.
 */
export type FontObject = Record<string, any>;
