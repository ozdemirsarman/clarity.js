/**
 * Clarity.js — Incremental Static Regeneration (ISR)
 *
 * Belirli aralıklarla veya istek üzerine statik sayfaları yeniler.
 * Next.js revalidate / Nuxt routeRules ISR eşdeğeri.
 *
 * ── Kullanım (getStaticProps içinde) ─────────────────────────────────────────
 *
 *   // pages/blog/[slug].js
 *   export async function getStaticProps({ params }) {
 *     const post = await db.posts.findBySlug(params.slug);
 *     return {
 *       props: { post },
 *       revalidate: 60,   // 60 saniyede bir arka planda yeniden üret
 *     };
 *   }
 *
 * ── On-demand revalidation ────────────────────────────────────────────────────
 *
 *   // pages/api/revalidate.js
 *   import { revalidatePath, revalidateTag } from '@ozsarman/clarityjs/isr';
 *
 *   export async function POST(req, res) {
 *     const { path, secret } = req.body;
 *     if (secret !== process.env.REVALIDATE_SECRET) return res.status(401).json({ error: 'Unauthorized' });
 *
 *     await revalidatePath(path, { pagesDir: './pages', outDir: './dist' });
 *     res.json({ revalidated: true });
 *   }
 *
 * ── Express middleware ────────────────────────────────────────────────────────
 *
 *   import { createISRMiddleware } from '@ozsarman/clarityjs/isr';
 *
 *   const isr = createISRMiddleware({ outDir: './dist', pagesDir: './pages' });
 *   app.use(isr);  // Her istekte: bayat mı? → arka planda yenile → statik dosyayı sun
 *
 * Author: Özdemir Şarman
 */

import { readFile, writeFile, mkdir, stat, readdir } from 'node:fs/promises';
import { existsSync }                        from 'node:fs';
import { join, dirname, resolve }            from 'node:path';
import { pathToFileURL }                     from 'node:url';

// ─── ISR Metadata Store ───────────────────────────────────────────────────────

const ISR_META_FILE = '_clarity_isr.json';

/**
 * ISR metadata'yı diskten yükle.
 * @param {string} outDir
 * @returns {Promise<object>}
 */
async function _loadMeta(outDir) {
  const metaPath = join(resolve(outDir), ISR_META_FILE);
  if (!existsSync(metaPath)) return {};
  try {
    const raw = await readFile(metaPath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

/**
 * ISR metadata'yı diske kaydet.
 */
async function _saveMeta(outDir, data) {
  const metaPath = join(resolve(outDir), ISR_META_FILE);
  await writeFile(metaPath, JSON.stringify(data, null, 2), 'utf8');
}

// ─── On-demand revalidation ───────────────────────────────────────────────────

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
export async function revalidatePath(path, opts = {}) {
  const { pagesDir = 'pages', outDir = 'dist', baseUrl = '', clientScript = null, title = '' } = opts;

  const meta = await _loadMeta(outDir);
  const entry = meta[path];

  if (!entry) {
    console.warn(`[clarity/isr] revalidatePath: '${path}' ISR metadata bulunamadı`);
    return false;
  }

  const success = await _regeneratePage(path, entry, { outDir, baseUrl, clientScript, title });

  if (success) {
    meta[path] = {
      ...entry,
      generatedAt: Date.now(),
      expiresAt:   Date.now() + entry.revalidate * 1000,
    };
    await _saveMeta(outDir, meta);
  }

  return success;
}

/**
 * Tag'e göre birden fazla yolu yenile.
 * getStaticProps'ta `tags: ['posts']` ile etiketlenmiş sayfaları yeniler.
 *
 * @param {string}  tag
 * @param {object}  opts
 */
export async function revalidateTag(tag, opts = {}) {
  const { outDir = 'dist' } = opts;
  const meta = await _loadMeta(outDir);
  const paths = Object.entries(meta)
    .filter(([, entry]) => Array.isArray(entry.tags) && entry.tags.includes(tag))
    .map(([p]) => p);

  console.log(`[clarity/isr] Tag '${tag}' için ${paths.length} sayfa yenileniyor...`);
  const results = await Promise.all(paths.map(p => revalidatePath(p, opts)));
  return results.every(Boolean);
}

// ─── Express ISR Middleware ───────────────────────────────────────────────────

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
export function createISRMiddleware(opts = {}) {
  const {
    outDir       = 'dist',
    pagesDir     = 'pages',
    baseUrl      = '',
    clientScript = null,
    title        = '',
    verbose      = false,
  } = opts;

  const log = (...args) => verbose && console.log('[clarity/isr]', ...args);

  // Arka planda yenileme kuyrukta mı? Duplicate önlemek için
  const _revalidating = new Set();

  return async function isrMiddleware(req, res, next) {
    // Sadece GET isteklerini yönet
    if (req.method !== 'GET') return next();

    const urlPath = req.path === '/' ? '/' : req.path.replace(/\/$/, '');
    const outDirAbs = resolve(outDir);

    // Statik HTML dosyasını ara
    const htmlFile = urlPath === '/'
      ? join(outDirAbs, 'index.html')
      : join(outDirAbs, urlPath.slice(1), 'index.html');

    const fileExists = existsSync(htmlFile);

    if (fileExists) {
      // Dosya var — hemen sun
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Clarity-SSG', 'hit');

      // Bayatlık kontrolü — arka planda yenile
      const meta = await _loadMeta(outDir);
      const entry = meta[urlPath];
      if (entry && Date.now() > entry.expiresAt && !_revalidating.has(urlPath)) {
        _revalidating.add(urlPath);
        log(`stale → arka planda yenileniyor: ${urlPath}`);
        _regeneratePage(urlPath, entry, { outDir, baseUrl, clientScript, title })
          .then(async (ok) => {
            if (ok) {
              meta[urlPath] = {
                ...entry,
                generatedAt: Date.now(),
                expiresAt:   Date.now() + entry.revalidate * 1000,
              };
              await _saveMeta(outDir, meta);
              log(`✅ arka planda yenilendi: ${urlPath}`);
            }
          })
          .finally(() => _revalidating.delete(urlPath));
      }

      return res.sendFile(htmlFile);
    }

    // Dosya yok — SSR ile üret ve kaydet
    log(`miss → SSR ile üretiliyor: ${urlPath}`);
    try {
      const { renderToDocument } = await import('./ssr.js');
      const { buildRouteTable, selectRoute } = await import('./pages-router.js');

      const pagesAbs = resolve(pagesDir);
      const match = selectRoute(buildRouteTable(await _pageFiles(pagesAbs)), urlPath);
      if (!match) return next();

      const { params } = match;
      const mod = await import(pathToFileURL(join(pagesAbs, match.route.file)).href);
      const route = {
        component: typeof mod.default === 'function' ? mod.default : Object.values(mod).find((v) => typeof v === 'function'),
        loader: typeof mod.loader === 'function' ? mod.loader : null,
        meta: mod.meta ?? {},
      };
      if (!route.component) return next();
      let pageProps = params;

      if (route.loader) {
        const loaderData = await route.loader({ params, query: req.query, req });
        pageProps = { ...params, loaderData };
      }

      const html = renderToDocument(route.component, {
        props: pageProps, title: route.meta?.title ?? title, clientScript,
      });

      await mkdir(dirname(htmlFile), { recursive: true });
      await writeFile(htmlFile, html, 'utf8');

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Clarity-SSG', 'generated');
      res.send(html);
    } catch (err) {
      console.error(`[clarity/isr] SSR hata: ${err.message}`);
      next(err);
    }
  };
}

/** The page modules under pagesDir (.js / .mjs), relative paths with '/', files starting with _ or . left out. */
async function _pageFiles(root, dir = root, out = []) {
  let entries = [];
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (e.name.startsWith('_') || e.name.startsWith('.')) continue;
    const full = join(dir, e.name);
    if (e.isDirectory()) await _pageFiles(root, full, out);
    else if (/\.m?js$/.test(e.name)) out.push(full.slice(root.length + 1).split(/[\\/]/).join('/'));
  }
  return out;
}

// ─── Periyodik revalidation scheduler ────────────────────────────────────────

/**
 * Tüm bayat ISR sayfalarını periyodik olarak yenile.
 * Sunucu başlatılırken bir kez çağrıl.
 *
 * @param {object} opts
 * @param {string}  opts.outDir
 * @param {number}  [opts.interval=30000]  – kontrol aralığı (ms)
 * @returns {{ stop: Function }}
 */
export function startISRScheduler(opts = {}) {
  const { outDir = 'dist', interval = 30_000, ...rest } = opts;

  const timer = setInterval(async () => {
    const meta  = await _loadMeta(outDir);
    const stale = Object.entries(meta).filter(([, e]) => Date.now() > e.expiresAt);

    if (stale.length === 0) return;
    console.log(`[clarity/isr] ${stale.length} bayat sayfa yenileniyor...`);

    for (const [path, entry] of stale) {
      await revalidatePath(path, { outDir, ...rest });
    }
  }, interval);

  return { stop: () => clearInterval(timer) };
}

// ─── Internal: single page regen ─────────────────────────────────────────────

async function _regeneratePage(routePath, entry, { outDir, baseUrl, clientScript, title }) {
  try {
    const { renderToDocument } = await import('./ssr.js');
    const pageFile = resolve(entry.file);
    const mod      = await import(pathToFileURL(pageFile).href + `?t=${Date.now()}`);

    let pageProps = entry.params ?? {};
    if (typeof mod.getStaticProps === 'function') {
      const result = await mod.getStaticProps({ params: entry.params ?? {} });
      if (result?.notFound) return false;
      pageProps = { ...pageProps, ...(result?.props ?? {}) };
    }

    const html = renderToDocument(mod.default, {
      props: pageProps, title: mod.meta?.title ?? title, clientScript,
    });

    const htmlFile = routePath === '/'
      ? join(resolve(outDir), 'index.html')
      : join(resolve(outDir), routePath.slice(1), 'index.html');

    await mkdir(dirname(htmlFile), { recursive: true });
    await writeFile(htmlFile, html, 'utf8');
    return true;
  } catch (err) {
    console.error(`[clarity/isr] regen hata (${routePath}): ${err.message}`);
    return false;
  }
}
