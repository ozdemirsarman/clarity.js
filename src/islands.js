/**
 * Clarity.js — Islands Architecture
 *
 * Statik HTML sayfa üzerinde seçici hidrasyon (selective hydration).
 * Astro Islands / React Server Components benzeri model.
 *
 * Çalışma prensibi:
 *  1. Tüm sayfa sunucuda statik HTML olarak render edilir
 *  2. Sadece `island:client` direktifi olan bileşenler client JS yükler
 *  3. Diğer bileşenler sıfır JavaScript gönderir
 *
 * ── Kullanım (.clarity içinde) ────────────────────────────────────────────────
 *
 *   component App() {
 *     render {
 *       <div>
 *         <StaticHeader />                    // Server-only — sıfır JS
 *         <Counter island:client />           // İnteraktif adacık — JS yüklenir
 *         <StaticFooter />                    // Server-only — sıfır JS
 *
 *         // Yükleme stratejisi seçimi:
 *         <HeavyWidget island:client="visible" />   // Görünür olunca
 *         <Analytics island:client="idle" />        // Tarayıcı boştayken
 *         <Modal island:client="load" />            // Sayfa yüklenir yüklenmez
 *         <Tooltip island:client="hover" />         // Hover'da
 *       </div>
 *     }
 *   }
 *
 * ── Programatik API ───────────────────────────────────────────────────────────
 *
 *   import { createIsland, hydrateIslands } from '@ozsarman/clarityjs/islands';
 *
 *   // Server: adacık HTML'i oluştur + hidrasyon şeridi göm
 *   const html = createIsland(Counter, { initialCount: 0 }, { strategy: 'visible' });
 *
 *   // Client: sayfadaki tüm adacıkları bul ve hidrate et
 *   hydrateIslands();
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

import { renderToString } from './ssr.js';

// ─── Adacık stratejileri ──────────────────────────────────────────────────────

/**
 * @typedef {'load' | 'idle' | 'visible' | 'hover' | 'none'} IslandStrategy
 *
 *   load    – sayfa yüklenince hemen hidrate et (varsayılan)
 *   idle    – requestIdleCallback ile boş anında
 *   visible – IntersectionObserver ile görünür olunca
 *   hover   – fareyle üzerine gelince
 *   none    – hiçbir zaman (sadece statik HTML)
 */

// ─── Server-side: adacık oluştur ──────────────────────────────────────────────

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
export function createIsland(ComponentFn, props = {}, opts = {}) {
  const {
    strategy = 'load',
    id       = `island-${Math.random().toString(36).slice(2, 8)}`,
    importPath = null,
  } = opts;

  // Bileşeni sunucuda render et
  const innerHTML = renderToString(ComponentFn, { props });

  // Hidrasyon verisi — JSON olarak data attribute'a gömülür
  const islandData = JSON.stringify({
    component: ComponentFn.name || ComponentFn.displayName || 'Unknown',
    props,
    strategy,
    importPath,
  });

  return `<clarity-island
  id="${id}"
  data-strategy="${strategy}"
  data-island='${_escapeAttr(islandData)}'
  style="display:contents"
>${innerHTML}</clarity-island>`;
}

// ─── Client-side: adacıkları hidrate et ──────────────────────────────────────

/**
 * Sayfadaki tüm `<clarity-island>` elementlerini bulup hidrate eder.
 * Client entry point'te çağrılır.
 *
 * @param {object} [componentMap={}]  – bileşen adı → ComponentFn eşlemesi
 *                                       (dinamik import desteklenmiyorsa)
 */
export function hydrateIslands(componentMap = {}) {
  if (typeof document === 'undefined') return; // SSR ortamda çalışmasın

  const islands = document.querySelectorAll('clarity-island');
  if (islands.length === 0) return;

  console.log(`[clarity/islands] ${islands.length} adacık bulundu`);

  for (const el of islands) {
    _scheduleHydration(el, componentMap);
  }
}

function _scheduleHydration(el, componentMap) {
  const strategy = el.dataset.strategy || 'load';
  const data     = _parseIslandData(el);
  if (!data) return;

  switch (strategy) {
    case 'load':
      _hydrateElement(el, data, componentMap);
      break;

    case 'idle':
      if ('requestIdleCallback' in window) {
        requestIdleCallback(() => _hydrateElement(el, data, componentMap));
      } else {
        setTimeout(() => _hydrateElement(el, data, componentMap), 200);
      }
      break;

    case 'visible': {
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            observer.unobserve(el);
            _hydrateElement(el, data, componentMap);
          }
        }
      }, { rootMargin: '50px' });
      observer.observe(el);
      break;
    }

    case 'hover':
      el.addEventListener('mouseenter', () => _hydrateElement(el, data, componentMap), { once: true });
      el.addEventListener('touchstart', () => _hydrateElement(el, data, componentMap), { once: true, passive: true });
      break;

    case 'none':
      // Statik — hidrasyonsuz
      break;

    default:
      _hydrateElement(el, data, componentMap);
  }
}

async function _hydrateElement(el, data, componentMap) {
  if (el.dataset.hydrated) return;
  el.dataset.hydrated = 'true';

  let ComponentFn = componentMap[data.component];

  // Dinamik import denemeleri
  if (!ComponentFn && data.importPath) {
    try {
      const mod = await import(data.importPath);
      ComponentFn = mod[data.component] ?? mod.default;
    } catch (err) {
      console.error(`[clarity/islands] import hatası (${data.importPath}): ${err.message}`);
      return;
    }
  }

  if (!ComponentFn) {
    console.warn(`[clarity/islands] Bileşen bulunamadı: ${data.component}`);
    return;
  }

  try {
    const { hydrateRoot } = await import('./hydrate.js');
    hydrateRoot(ComponentFn, el, data.props);
    console.log(`[clarity/islands] ✅ ${data.component} (${data.strategy})`);
  } catch (err) {
    console.error(`[clarity/islands] hidrasyon hatası (${data.component}): ${err.message}`);
  }
}

function _parseIslandData(el) {
  try {
    return JSON.parse(el.dataset.island || '{}');
  } catch {
    return null;
  }
}

// ─── defineServerComponent ────────────────────────────────────────────────────

/**
 * Bir bileşeni sunucu bileşeni olarak işaretle.
 * Bu bileşenler client bundle'a dahil edilmez.
 *
 * @param {Function} ComponentFn
 * @returns {Function}  Aynı fonksiyon + __clarity_server__ = true işareti
 */
export function defineServerComponent(ComponentFn) {
  ComponentFn.__clarity_server_only__ = true;
  return ComponentFn;
}

/**
 * Bir bileşen sunucu bileşeni mi?
 */
export function isServerComponent(ComponentFn) {
  return !!ComponentFn.__clarity_server_only__;
}

// ─── Vite plugin: islands dönüşümü ───────────────────────────────────────────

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
export function transformIslandDirective(code, id) {
  // island:client direktifini tara — basit regex tabanlı dönüşüm
  // CodeGenerator'dan geçtikten sonra üretilen JS'e uygulanır
  return code.replace(
    /(\w+)\(\{\s*([^}]*)"island:client"\s*:\s*"([^"]*)"([^}]*)\}\)/g,
    (match, fnName, beforeProps, strategy, afterProps) => {
      const props = (beforeProps + afterProps).replace(/,\s*,/g, ',').trim().replace(/^,|,$/g, '');
      return `createIsland(${fnName}, {${props}}, { strategy: '${strategy || 'load'}' })`;
    }
  );
}

// ─── SSR helper: adacıkları HTML'e göm ───────────────────────────────────────

/**
 * SSR sırasında bir sayfanın adacıklarını render et.
 * renderToDocument() ile birlikte kullanım içindir.
 *
 * @param {Function}   PageComponent
 * @param {object}     props
 * @param {object}     islandDefs   – { ComponentName: { ComponentFn, strategy } }
 * @returns {string}   HTML
 */
export function renderPageWithIslands(PageComponent, props = {}, islandDefs = {}) {
  // Server ortamında adacıkları statik HTML + hidrasyon metadata'sı ile render et
  // global'e adacık factory'leri kaydet — ssr.js render sırasında bunları kullanır
  if (typeof globalThis !== 'undefined') {
    globalThis.__clarity_islands__ = islandDefs;
  }

  try {
    return renderToString(PageComponent, { props });
  } finally {
    if (typeof globalThis !== 'undefined') {
      delete globalThis.__clarity_islands__;
    }
  }
}

// ─── Util ─────────────────────────────────────────────────────────────────────

function _escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
