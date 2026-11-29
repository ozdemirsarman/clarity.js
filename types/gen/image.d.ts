// Written by scripts/gen-types.mjs from src/image.js. Do not edit: edit the source and run the script.
/**
 * Özel görüntü URL oluşturucu tanımla (CDN entegrasyonu için).
 *
 * @param {Function} loaderFn  – ({ src, width, quality, format }) => string
 */
export function setImageLoader(loaderFn: Function): void;
/**
 * Optimize edilmiş görüntü elementi oluştur.
 *
 * @param {object} props
 * @param {string}   props.src           – görüntü yolu (zorunlu)
 * @param {string}   props.alt           – erişilebilirlik metni (zorunlu)
 * @param {number}   props.width         – görüntü genişliği px (zorunlu — CLS önleme)
 * @param {number}   props.height        – görüntü yüksekliği px (zorunlu — CLS önleme)
 * @param {string}   [props.sizes]       – CSS sizes değeri (örn: '(max-width: 768px) 100vw, 50vw')
 * @param {number}   [props.quality=75]  – sıkıştırma kalitesi 1-100
 * @param {boolean}  [props.priority]    – LCP görüntüsü: preload ekle, lazy yükleme kapat
 * @param {string}   [props.placeholder] – 'blur' | 'empty' (default: 'empty')
 * @param {string}   [props.blurDataURL] – base64 blur placeholder
 * @param {string}   [props.className]   – CSS sınıfı
 * @param {string}   [props.style]       – inline stil
 * @param {string}   [props.objectFit]   – CSS object-fit: 'cover' | 'contain' | ...
 * @param {string}   [props.objectPosition] – CSS object-position
 * @param {Function} [props.onLoad]      – yükleme tamamlandığında callback
 * @param {Function} [props.onError]     – hata durumunda callback
 * @returns {HTMLElement}
 */
export function ClarityImage(props?: {
    src: string;
    alt: string;
    width: number;
    height: number;
    sizes?: string;
    quality?: number;
    priority?: boolean;
    placeholder?: string;
    blurDataURL?: string;
    className?: string;
    style?: string;
    objectFit?: string;
    objectPosition?: string;
    onLoad?: Function;
    onError?: Function;
}): HTMLElement;
/**
 * Express/Vite için görüntü optimizasyon endpoint'i.
 * Dev server'da `/_clarity/image` isteğini karşılar.
 *
 * @param {object} [opts]
 * @param {boolean} [opts.sharp=false]  – sharp kütüphanesi varsa kullan (prod)
 * @returns {Function}  Express middleware
 */
export function createImageMiddleware(opts?: {
    sharp?: boolean;
}): Function;
/**
 * Vite plugin için görüntü optimizasyon hook'u.
 * vite-plugin.js içinde `generateBundle` hook'undan çağrılır.
 *
 * @param {string}  publicDir  – public/ dizini
 * @param {string}  outDir     – dist/ dizini
 * @param {object}  [opts]
 */
export function optimizeImages(publicDir: string, outDir: string, opts?: object): Promise<void>;
