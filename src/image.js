/**
 * Clarity.js — Image Optimization
 *
 * next/image / @nuxt/image eşdeğeri.
 * Responsive srcset, lazy loading, blur placeholder, CLS önleme, WebP/AVIF.
 *
 * ── Clarity şablonunda kullanım ───────────────────────────────────────────────
 *
 *   import { ClarityImage } from '@ozsarman/clarityjs/image'
 *
 *   component Hero() {
 *     render {
 *       { ClarityImage({
 *           src:     '/images/hero.jpg',
 *           alt:     'Hero görseli',
 *           width:   1200,
 *           height:  600,
 *           priority: true,       // LCP görüntüsü — hemen yükle
 *           sizes:   '100vw',
 *       }) }
 *
 *       { ClarityImage({
 *           src:    '/images/avatar.jpg',
 *           alt:    'Profil fotoğrafı',
 *           width:  80,
 *           height: 80,
 *           quality: 80,
 *           placeholder: 'blur',
 *           blurDataURL: 'data:image/jpeg;base64,...',
 *       }) }
 *     }
 *   }
 *
 * ── Vite plugin entegrasyonu (otomatik) ──────────────────────────────────────
 *
 *   clarityPlugin({ imageOptimization: true })
 *   // Build sırasında: görüntüleri WebP'ye çevirir, birden fazla boyut üretir
 *   // Dev: orijinal görüntüyü döndürür
 *
 * ── Loader API (özel CDN) ─────────────────────────────────────────────────────
 *
 *   import { setImageLoader } from '@ozsarman/clarityjs/image'
 *
 *   setImageLoader(({ src, width, quality }) =>
 *     `https://cdn.example.com/${src}?w=${width}&q=${quality}&fmt=webp`
 *   );
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

// ─── Varsayılan görüntü boyutları (responsive breakpoints) ───────────────────

const DEFAULT_SIZES = [16, 32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840];
const DEVICE_SIZES  = [640, 750, 828, 1080, 1200, 1920, 2048, 3840];
const IMAGE_SIZES   = [16, 32, 48, 64, 96, 128, 256, 384];

// ─── Loader ───────────────────────────────────────────────────────────────────

let _loader = null;

/**
 * Özel görüntü URL oluşturucu tanımla (CDN entegrasyonu için).
 *
 * @param {Function} loaderFn  – ({ src, width, quality, format }) => string
 */
export function setImageLoader(loaderFn) {
  _loader = loaderFn;
}

function _buildUrl(src, width, quality = 75, format = 'webp') {
  if (_loader) return _loader({ src, width, quality, format });

  // Varsayılan: Clarity image endpoint (geliştirme sunucusu + production)
  if (src.startsWith('http://') || src.startsWith('https://')) {
    // Harici URL — optimize edilemez, doğrudan döndür
    return src;
  }
  return `/_clarity/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality}&fmt=${format}`;
}

// ─── ClarityImage runtime component ──────────────────────────────────────────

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
export function ClarityImage(props = {}) {
  const {
    src,
    alt            = '',
    width,
    height,
    sizes          = '100vw',
    quality        = 75,
    priority       = false,
    placeholder    = 'empty',
    blurDataURL    = null,
    className      = '',
    style          = '',
    objectFit      = null,
    objectPosition = null,
    onLoad         = null,
    onError        = null,
  } = props;

  if (!src) throw new Error('[clarity/image] ClarityImage: src zorunludur');

  // Wrapper div — CLS önlemek için aspect ratio tutar
  const wrapper = typeof document !== 'undefined'
    ? _createClientImage(props)
    : null;

  return wrapper || _createSSRImage(props);
}

function _createSSRImage({ src, alt, width, height, sizes, quality, priority, placeholder, blurDataURL, className, style, objectFit, objectPosition }) {
  // SSR: <img> tag HTML string olarak üretilir — ssr.js tarafından kullanılır
  // Bu fonksiyon doğrudan HTMLElement döndürür — server ortamında string tabanlı render

  // srcset üret
  const relevantSizes = _getRelevantSizes(width);
  const srcset = relevantSizes
    .map(w => `${_buildUrl(src, w, quality)} ${w}w`)
    .join(', ');

  // Placeholder stili
  let imgStyle = '';
  if (objectFit)      imgStyle += `object-fit:${objectFit};`;
  if (objectPosition) imgStyle += `object-position:${objectPosition};`;
  if (style)          imgStyle += style;

  // Blur placeholder
  if (placeholder === 'blur' && blurDataURL) {
    imgStyle += `background-image:url(${blurDataURL});background-size:cover;`;
  }

  const loading = priority ? 'eager' : 'lazy';
  const decoding = priority ? 'sync' : 'async';
  const fetchpriority = priority ? ' fetchpriority="high"' : '';

  // SSR için basit string döndür (ssr.js h() fonksiyonuyla entegre olur)
  return {
    __clarityImageSSR: true,
    html: `<img
      src="${_buildUrl(src, width ?? 1200, quality)}"
      srcset="${srcset}"
      sizes="${sizes}"
      alt="${_escAttr(alt)}"
      width="${width || ''}"
      height="${height || ''}"
      loading="${loading}"
      decoding="${decoding}"${fetchpriority}
      ${className ? `class="${_escAttr(className)}"` : ''}
      ${imgStyle ? `style="${_escAttr(imgStyle)}"` : ''}
    />`,
  };
}

function _createClientImage({ src, alt, width, height, sizes, quality, priority, placeholder, blurDataURL, className, style, objectFit, objectPosition, onLoad, onError }) {
  const img = document.createElement('img');

  // Zorunlu attr
  img.alt = alt;
  if (width)  img.width  = width;
  if (height) img.height = height;

  // Stil
  const styles = [];
  if (objectFit)      styles.push(`object-fit:${objectFit}`);
  if (objectPosition) styles.push(`object-position:${objectPosition}`);
  if (style)          styles.push(style);
  if (styles.length)  img.style.cssText = styles.join(';');

  if (className) img.className = className;

  // Blur placeholder
  if (placeholder === 'blur' && blurDataURL) {
    img.style.backgroundImage = `url(${blurDataURL})`;
    img.style.backgroundSize  = 'cover';
    img.addEventListener('load', () => {
      img.style.backgroundImage = '';
    }, { once: true });
  }

  // srcset
  const relevantSizes = _getRelevantSizes(width);
  img.srcset  = relevantSizes.map(w => `${_buildUrl(src, w, quality)} ${w}w`).join(', ');
  img.sizes   = sizes;
  img.src     = _buildUrl(src, width ?? 1200, quality);
  img.loading = priority ? 'eager' : 'lazy';
  img.decoding = priority ? 'sync' : 'async';

  if (priority) {
    img.setAttribute('fetchpriority', 'high');
    // Preload link ekle
    _injectPreload(src, sizes, relevantSizes, quality);
  }

  if (onLoad)  img.addEventListener('load', onLoad);
  if (onError) img.addEventListener('error', onError);

  return img;
}

// ─── Vite / Dev Server: görüntü endpoint'i ───────────────────────────────────

/**
 * Express/Vite için görüntü optimizasyon endpoint'i.
 * Dev server'da `/_clarity/image` isteğini karşılar.
 *
 * @param {object} [opts]
 * @param {boolean} [opts.sharp=false]  – sharp kütüphanesi varsa kullan (prod)
 * @returns {Function}  Express middleware
 */
export function createImageMiddleware(opts = {}) {
  const { sharp: useSharp = false } = opts;

  return async function imageMiddleware(req, res, next) {
    if (!req.path.startsWith('/_clarity/image')) return next();

    const { url, w, q = '75', fmt = 'webp' } = req.query;
    if (!url) return res.status(400).json({ error: 'url parametresi gerekli' });

    const width   = parseInt(w, 10) || null;
    const quality = Math.min(100, Math.max(1, parseInt(q, 10)));

    try {
      // Dev modda: orijinal görüntüyü döndür (optimizasyon yok)
      if (!useSharp) {
        const { createReadStream, existsSync } = await import('node:fs');
        const { resolve } = await import('node:path');
        const filePath = resolve('.' + decodeURIComponent(url));
        if (!existsSync(filePath)) return res.status(404).end();
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return createReadStream(filePath).pipe(res);
      }

      // Production: sharp ile WebP dönüşümü
      const _sharpPkg = 'sharp';
      const sharp = await import(/* @vite-ignore */ _sharpPkg);
      const { resolve } = await import('node:path');
      const filePath = resolve('.' + decodeURIComponent(url));

      let pipeline = sharp.default(filePath);
      if (width) pipeline = pipeline.resize(width);

      const buffer = await pipeline[fmt === 'avif' ? 'avif' : 'webp']({ quality }).toBuffer();
      res.setHeader('Content-Type', `image/${fmt}`);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(buffer);

    } catch (err) {
      console.error('[clarity/image] middleware hata:', err.message);
      next(err);
    }
  };
}

// ─── Build-time görüntü optimizasyonu (Vite plugin hook) ─────────────────────

/**
 * Vite plugin için görüntü optimizasyon hook'u.
 * vite-plugin.js içinde `generateBundle` hook'undan çağrılır.
 *
 * @param {string}  publicDir  – public/ dizini
 * @param {string}  outDir     – dist/ dizini
 * @param {object}  [opts]
 */
export async function optimizeImages(publicDir, outDir, opts = {}) {
  const { quality = 80, formats = ['webp'], sizes = DEVICE_SIZES } = opts;

  let sharp;
  try {
    const _sharpPkg = 'sharp';
    sharp = (await import(/* @vite-ignore */ _sharpPkg)).default;
  } catch {
    console.warn('[clarity/image] sharp bulunamadı — görüntü optimizasyonu atlandı. npm install sharp');
    return;
  }

  const { readdir, mkdir: mkdirFn, stat: statFn } = await import('node:fs/promises');
  const { join: joinFn, extname: extnFn }          = await import('node:path');
  const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff']);

  async function processDir(dir, outBase) {
    const entries = await readdir(dir).catch(() => []);
    for (const entry of entries) {
      const srcFull  = joinFn(dir, entry);
      const info     = await statFn(srcFull).catch(() => null);
      if (!info) continue;

      if (info.isDirectory()) {
        await processDir(srcFull, joinFn(outBase, entry));
        continue;
      }

      const ext = extnFn(entry).toLowerCase();
      if (!IMAGE_EXTS.has(ext)) continue;

      await mkdirFn(joinFn(outBase, '_clarity_images'), { recursive: true });

      for (const fmt of formats) {
        for (const w of sizes) {
          const outName = `${entry.replace(ext, '')}_${w}.${fmt}`;
          const outFull = joinFn(outBase, '_clarity_images', outName);
          try {
            await sharp(srcFull).resize(w)[fmt]({ quality }).toFile(outFull);
          } catch { /* skip */ }
        }
      }
    }
  }

  await processDir(publicDir, outDir);
  console.log('[clarity/image] ✅ Görüntü optimizasyonu tamamlandı');
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function _getRelevantSizes(width) {
  const max = width ? width * 2 : 3840;
  return DEFAULT_SIZES.filter(s => s <= max);
}

function _injectPreload(src, sizes, widths, quality) {
  if (typeof document === 'undefined') return;
  const link = document.createElement('link');
  link.rel         = 'preload';
  link.as          = 'image';
  link.imageSrcset = widths.map(w => `${_buildUrl(src, w, quality)} ${w}w`).join(', ');
  link.imageSizes  = sizes;
  document.head.appendChild(link);
}

function _escAttr(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
