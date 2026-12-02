# Clarity.js — Production Roadmap (v0.5.2 → v1.0.0)

> **Historical.** This checklist was written at v0.5.2 and is kept for the record. The current plan is in [ROADMAP.md](ROADMAP.md).

**Amaç:** Bu listedeki tüm maddeler tamamlandığında Clarity.js *özellik olarak eksiksiz*, *test edilmiş*, *belgelenmiş* ve *gerçek production ortamında güvenle çalıştırılabilir* olacaktır.

**Başlangıç noktası:** v0.5.2 (427/448 ~%95 özellik skoru) + v0.6.0 Sprint 1 tamamlandı (create-clarity, beforeMount, useFetch, eslint v0.4.0).

**"Production-ready" tanımı (çıkış kapısı):** Bu dökümanın sonundaki [Definition of Done](#definition-of-done--v100-çıkış-kapısı) kontrol listesindeki her madde ✅ olduğunda v1.0.0 etiketlenebilir.

İşaretleme: `[ ]` yapılacak · `[~]` kısmi/devam ediyor · `[x]` tamam.

---

## ✅ Tamamlandı — v0.6.0 Sprint 1 (DX boşlukları)

- [x] `create-clarity` scaffolding CLI (`packages/create-clarity/`)
- [x] `beforeMount` lifecycle hook (lexer→parser→codegen→runtime→typegen)
- [x] `useFetch()` — `createQuery` üstüne Nuxt-stili alias
- [x] `eslint-plugin-clarity` v0.4.0 — 9 kural, recommended/all configs, yayına hazır
- [x] Fix: `createMutation().mutate()` artık promise döndürüyor

---

## ✅ Tamamlandı — v0.7.0 (2026-06-08)

npm'de **`@ozsarman/clarityjs@0.7.0`** canlı. Bu sürümde shipped:

- [x] **Güvenlik katmanı** (`src/security.js`) — XSS (`sanitizeURL`/`sanitizeHTML`/`safeJSONForScript`), CSP (`createNonce`/`buildCSP`/`createCSP`), CSRF (double-submit + `withCSRFProtection`), güvenlik audit log. Runtime URL-attr guard + SSR script-injection (`</script>`) düzeltmesi.
- [x] **Scoped slots + `let:` destructuring** — parser/codegen uçtan uca; `let:{ id, name }`, `let:[a,b]`, çoklu positional bindings (önceden tamamen kırıktı).
- [x] **Template type checking (Volar)** — `checkTemplateScope` (tanımsız identifier tespiti, kod 9012) + typegen per-component `Slots` interface.
- [x] **clarity-ai TS SDK** v0.5.0 — tam `.d.ts` tipleri; batch actions (mevcut); `stream()`/`connect()`.
- [x] **AI audit streaming** (`src/ai-stream.js`) — `createAuditStream` · `attachAuditStreamToServer` (ws) · `connectAuditStream` (browser, auto-reconnect).
- [x] **AI Contracts devtools tab** — `src/devtools.js`'e canlı contract görüntüleyici (readable/actionable/forbidden + audit feed).
- [x] **Webpack loader** (`packages/webpack-loader-clarity/`) + **Rollup plugin** (`packages/rollup-plugin-clarity/`).
- [x] **Compiler optimizer** (`src/optimizer.js`) — constant folding, logical short-circuit, ternary collapse, dead-DOM/`when test={false}` budama; `compile(src, { optimize: true })`.
- [x] **Otomatik memoization** — `memo()` HOC (shallow-equal props → node yeniden kullanımı). (List key-recycling hâlâ açık.)
- [x] **Benchmark** — `benchmarks/speed` (Clarity 1.10, Solid, Svelte, Vue, Preact, React 19; gerçek Chrome, M4 Max, 2026-12-02) + `benchmarks/sizes` + `BENCHMARKS.md`. jsdom harness kaldırıldı.
- [x] **Dokümantasyon sitesi canlı** — clarity-js.com (OVH VPS + GitLab).
- 278/278 test yeşil · runtime 13.3 KB (<15KB).

---

## 🟠 v0.6.0 Sprint 2 — Fullstack Tamamlama

Hedef: "SSR var ama data fetching karmaşık" algısını kapatmak; full-stack iddiasını tamamlamak.

- [x] **Dosya tabanlı routing — Vite tam entegrasyonu** · 🔴 Kritik · Büyük ✅ (2026-06-04)
  - `scanPages: true` Vite seçeneği; `pages/` otomatik tarama + `virtual:clarity-pages` + watcher HMR
  - `[slug]`→`:slug`, `[...all]`→`*` dönüşümü (`src/pages-router.js`)
  - `createPagesRouter()` lazy/code-split router; create-clarity Router add-on'u file-based oldu
- [x] **`useServerData()` — bileşen düzeyi SSR data hook** · 🟠 Yüksek · Orta ✅ (2026-06-04)
  - `src/server-data.js`: iki geçişli prefetch (`renderWithServerData`), `__serverData` serileştirme, client fetch + hydration-read; `renderToDocumentWithData`
- [x] **`<form action={serverAction}>` DSL** · 🟠 Orta · Orta ✅ (2026-06-04)
  - Codegen submit handler (preventDefault + FormData → action); `useServerAction`/düz fn desteği
  - String literal action native kalır (progressive enhancement); parser `_isJSXAttrName` ile keyword-attr düzeltmesi
- [x] **Scoped slots — edge case'ler + `let:` destructuring** · 🟠 Orta · Küçük ✅ (2026-06-08)
  - `let:{ id, name }` (rename + default), `let:[a, b]`, çoklu positional bindings; parser `let:` direktifi + `:prop` shorthand; codegen `_patternIdents`
- [x] **Template type checking (Volar) derinleştirme** · 🟡 Orta · Büyük ✅ (2026-06-08)
  - `checkTemplateScope`: render bloğunda tanımsız identifier tespiti (props/state/computed/import/let:/global scope), kod 9012; typegen per-component `Slots` interface
  - Hedef: `src/ts-plugin.js` + `src/typegen.js`

---

## 🟢 v0.6.0 Sprint 3 — AI Agent SDK (sürümün asıl teması)

Hedef: Clarity'nin farklılaştırıcı AI-native vizyonunu programatik hale getirmek.

- [x] **`clarity-ai` TypeScript SDK paketi** · 🟢 · Büyük ✅ (2026-06-08)
  - `packages/clarity-ai/` v0.5.0 — tip güvenli `readable`/`actionable`/`snapshot`/`act`, tam `index.d.ts`, `stream()`/`connect()`
- [x] **Runtime `ai:forbidden` enforcement** · 🟢 · Orta ✅ (2026-06-07)
  - `_protectedSignal` AI-action context'inde read+write blokluyor; `ClarityAIForbiddenError` + audit
- [x] **AI Contracts devtools tab** · 🟢 · Orta ✅ (2026-06-08)
  - `src/devtools.js` 'AI' sekmesi: canlı readable/actionable/forbidden + audit feed (jsdom doğrulandı)
- [x] **Batch AI actions** · 🟢 · Küçük ✅ (2026-06-08)
  - `ai.batch(() => { ... })` → tek `batch` audit kaydı + `children`
- [x] **AI audit streaming (WebSocket)** · 🟢 · Orta ✅ (2026-06-08)
  - `src/ai-stream.js`: `createAuditStream` · `attachAuditStreamToServer` · `connectAuditStream`

---

## 🔵 v0.7.0 — Build, Performans & Ekosistem

Hedef: Legacy entegrasyon + derleme zamanı performans + büyük uygulama ölçeklenebilirliği.

- [x] **Webpack loader** (`packages/webpack-loader-clarity/`) · 🔴 Kritik · Orta ✅ (2026-06-08)
  - `compile()` saran loader + scoped CSS runtime injection; CRA/legacy `.clarity` kullanabilir
- [x] **Rollup plugin** (`packages/rollup-plugin-clarity/`) · 🟠 Yüksek · Küçük ✅ (2026-06-08)
  - Bare Rollup için `transform` plugin'i (source map + CSS)
- [~] **Compiler optimizer** (`src/optimizer.js`) · 🟠 Yüksek · Büyük (kısmi, 2026-06-08)
  - ✅ Sabit ifade folding, logical short-circuit, ternary collapse, dead-DOM/`when test={false}` budama; `compile(src,{optimize:true})`
  - [ ] SSR'da client-only kod elimine etme · [ ] kullanılmayan state derleme uyarısı (linter entegrasyonu)
- [~] **Otomatik memoization** · 🟠 Orta · Büyük (kısmi, 2026-06-08)
  - ✅ `memo(ComponentFn)` HOC (shallow-equal) · [ ] `list()` key-based DOM recycling
- [ ] **esbuild/SWC tabanlı hızlı transform yolu** · 🟡 Orta · Orta
  - Büyük projelerde derleme süresini düşür
- [ ] **RTL bidi isolation cilası** · 🟡 Düşük · Küçük
  - `BiDiWrapper`'a `unicode-bidi: isolate`; `t()` içinde sayı için `dir="ltr"` span

---

## 🟣 v1.0.0 — Stabilizasyon & Production Hardening

Bu blok özellik değil **olgunlaştırma**dır. Production'da güvenle çalışmanın ön koşulu.

### 1. Test & Kalite

- [ ] Test coverage > %95 (satır + dal) · 🔴 Kritik · Büyük
  - Coverage aracı entegrasyonu (c8/nyc), rapor + CI eşiği
- [x] E2E test suite (Playwright) — gerçek scaffold edilen uygulamalar üzerinde · 🔴 Kritik · Büyük — 0.12: `npm run test:e2e`, CI `e2e` job
  - `create-clarity` ile üretilen her template build alıp tarayıcıda çalışıyor mu
  - SSR hydration, routing, form submit, AI contract akışları
- [x] Hydration mismatch test seti — SSR↔client tutarlılığı · 🔴 Kritik · Orta — 0.12: hydrateRoot yeniden yazıldı, H1–H5 + E2E
- [ ] Tüm paketler için ayrı test çalıştırıcıları (monorepo test) · 🟠 Yüksek · Orta
- [ ] Memory leak regresyon testleri (effect/listener temizliği) · 🟠 Yüksek · Orta
- [ ] Fuzz/property testleri — lexer/parser dayanıklılığı · 🟡 Orta · Orta

### 2. Performans

- [~] js-framework-benchmark sonuçları (vs React/Solid) · 🔴 Kritik · Büyük (kısmi, 2026-06-08)
  - ✅ `benchmarks/speed`: gerçek tarayıcıda (Playwright + Chrome) altı framework, Vue/Svelte/Preact dahil · `BENCHMARKS.md` yenilendi
- [~] Bundle size bütçesi (runtime 13.3KB < 15KB) · 🔴 Kritik · Küçük (CI gate hâlâ açık)
- [x] Büyük liste (10k+ satır) render & update profili · 🟠 Yüksek · Orta ✅ (2026-06-08)
- [ ] SSR throughput benchmark (req/s, TTFB) · 🟠 Yüksek · Orta
- [ ] Cold-start / hydration time ölçümü + bütçe · 🟡 Orta · Orta

### 3. Güvenlik

- [x] SSR XSS denetimi — `escapeHTML`/`escapeAttr` + `</script>` breakout escape + URL-attr sanitize · 🔴 Kritik · Orta ✅ (2026-06-08)
- [x] CSP uyumluluğu (`createNonce`/`buildCSP`/`createCSP` nonce desteği) · 🔴 Kritik · Orta ✅ (2026-06-08)
- [x] Server Actions CSRF koruması (`withCSRFProtection` double-submit) · 🔴 Kritik · Orta ✅ (2026-06-08)
- [x] `ai:forbidden` baypas edilemezliği — güvenlik testi · 🟠 Yüksek · Orta ✅ (2026-06-07)
  - Runtime enforcement: `_protectedSignal` AI-action context'inde read+write blokluyor, `ClarityAIForbiddenError` + audit. Contract `read()`. Statement read'leri signal-aware (return/alias kaçağı kapandı). E2E doğrulandı.
- [ ] Bağımlılık güvenlik taraması (npm audit, sürekli) · 🟠 Yüksek · Küçük
- [ ] Audit log imza/bütünlük doğrulama · 🟡 Orta · Küçük

### 4. Erişilebilirlik (a11y)

- [x] Router'da focus yönetimi (sayfa geçişinde odak + duyuru) · 🟠 Yüksek · Orta — 0.12
- [x] `Transition`/`TransitionGroup` için `prefers-reduced-motion` · 🟠 Yüksek · Küçük — 0.12 (`@ozsarman/clarityjs/motion`)
- [ ] Form bileşenlerinde ARIA + hata duyuruları (`aria-live`) · 🟠 Yüksek · Orta
- [ ] Klavye navigasyon denetimi (Link, Outlet, Portal) · 🟡 Orta · Orta

### 5. Dokümantasyon

- [~] Dokümantasyon sitesi (mevcut `docs/` → tam site) · 🔴 Kritik · Büyük
  - ✅ `website/` Clarity.js ile yazıldı + **canlı: clarity-js.com** (OVH VPS + GitLab). /ai canlı demo çalışıyor.
  - Kalan: API referansını `.d.ts`'ten otomatik üretme · `/benchmarks` sayfası
- [ ] React'ten geçiş rehberi · 🟠 Yüksek · Orta
- [ ] Vue'dan geçiş rehberi · 🟡 Orta · Orta
- [ ] "No Virtual DOM" mimari açıklaması (README + FEATURES) · 🟡 Düşük · Küçük
- [ ] Her paket için README + örnek (eslint, create-clarity, ai, forms, i18n, testing) · 🟠 Yüksek · Orta
- [ ] Production deployment rehberleri (Node, Cloudflare, Vercel, Deno, Bun) · 🟠 Yüksek · Orta
- [ ] Gerçek dünya örnek uygulama (RealWorld/Conduit ya da e-ticaret) · 🟠 Yüksek · Büyük

### 6. Sürüm, API & Dağıtım

- [ ] Public API yüzey dondurma + semver garanti dökümanı · 🔴 Kritik · Orta
- [ ] 0.13: `ai:actionable` zorunlu izin listesi (0.12'de uyarı + `setAIStrictActions`) · 🔴 Kritik · Küçük
- [ ] Deprecation politikası + uyarı mekanizması · 🟠 Yüksek · Küçük
- [ ] Monorepo sürümleme (Changesets) + otomatik changelog · 🔴 Kritik · Orta
- [ ] Tüm paketlerin npm'e yayını (clarity-js, create-clarity, eslint-plugin-clarity, clarity-ai, forms, i18n, testing) · 🔴 Kritik · Orta
- [ ] `provenance` + imzalı yayın (npm provenance) · 🟡 Orta · Küçük
- [ ] `.d.ts` tip eksiksizlik denetimi (tüm public export'lar tipli) · 🟠 Yüksek · Orta
- [ ] Tarayıcı destek matrisi + gerekli polyfill dökümanı · 🟡 Orta · Küçük

### 7. CI/CD & Operasyon

- [ ] Tüm paketlerde CI matrisi (Node 18/20/22, lint+test+build) · 🔴 Kritik · Orta
- [ ] Release otomasyonu (tag → build → test → publish) · 🟠 Yüksek · Orta
- [~] Bundle size + benchmark regresyon gate'leri CI'da · 🟠 Yüksek · Küçük — 0.12: boyut kapısı var (`size:check`), benchmark kapısı yok
- [ ] Issue/PR şablonları, CONTRIBUTING (var), CODE_OF_CONDUCT, SECURITY.md · 🟡 Orta · Küçük
- [ ] LICENSE doğrulama (tüm paketlerde tutarlı) · 🟡 Düşük · Küçük

### 8. Production Sağlamlık

- [ ] Production error reporting hook'u (Sentry vb. adaptörü) · 🟠 Yüksek · Orta
- [ ] Graceful degradation — JS hata anında SSR içeriği görünür kalmalı · 🟠 Yüksek · Orta
- [ ] Streaming SSR backpressure + abort handling · 🟡 Orta · Orta
- [ ] ISR/SSG cache invalidation production senaryoları · 🟡 Orta · Orta
- [ ] Devtools/error-overlay production build'de tamamen tree-shake · 🟠 Yüksek · Küçük

---

## 🧩 Tarayıcı DevTools Extension v1 (v1.0.0 paralel)

- [ ] Chrome extension cilalı v1 — component ağaç görünümü · 🟠 Yüksek · Büyük
- [ ] Firefox extension paritesi · 🟡 Orta · Orta
- [ ] Signal grafiği / bağımlılık görselleştirme · 🟡 Orta · Orta
- [ ] AI Contracts canlı sekmesi (Sprint 3 ile ortak) · 🟠 Yüksek · Orta

---

## 🚫 Kasıtlı Kapsam Dışı (Won't Do — tasarım kararı)

Bunlar eksiklik değil, bilinçli tercih. Production-ready tanımına dahil **değil**.

- CSS-in-JS runtime (Scoped CSS + CSS Modules yeterli; Emotion/Panda harici entegre edilebilir)
- Class-based components (functional + signal modeli)
- Angular tarzı DI container (`useContext()` karşılıyor)
- Virtual DOM diffing katmanı (Clarity zaten VDOM kullanmıyor — avantaj, belgelenecek)

---

## 📅 Sonraki / Henüz Planlanmadı (v1.0 sonrası)

- Native mobile — Clarity → React Native köprüsü
- WebGL/Canvas render backend (veri-yoğun UI)
- Offline-first / local-first sync primitifleri
- Clarity Studio — `.clarity` üreten görsel editör

---

## Definition of Done — v1.0.0 Çıkış Kapısı

Aşağıdakilerin **tamamı** ✅ olduğunda Clarity.js production-ready kabul edilir:

- [ ] Tüm v0.6.0 (Sprint 2 + 3) ve v0.7.0 özellikleri shipped
- [ ] Test coverage > %95 + E2E suite yeşil
- [ ] js-framework-benchmark sonuçları yayınlandı, runtime < 15KB CI gate aktif
- [ ] Güvenlik denetimi tamam (XSS, CSP, CSRF, ai:forbidden)
- [ ] a11y temel gereksinimleri karşılandı (focus, reduced-motion, ARIA)
- [ ] Dokümantasyon sitesi canlı + en az 1 gerçek dünya örnek uygulaması
- [ ] React geçiş rehberi yayında
- [ ] Tüm paketler npm'de, semver dondurulmuş, Changesets ile sürümleniyor
- [ ] CI tüm paketlerde yeşil; release otomasyonu çalışıyor
- [ ] Public API `.d.ts` eksiksiz ve tipli
- [ ] Production error reporting + graceful degradation doğrulandı

---

*Bu roadmap `ROADMAP.md` ve `GAP_ANALYSIS.md` baz alınarak hazırlandı. Tarih: 4 Haziran 2026. Kaynak: clarity-js v0.5.2 + Sprint 1.*
