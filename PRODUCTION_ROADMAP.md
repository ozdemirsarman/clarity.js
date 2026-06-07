# Clarity.js — Production Roadmap (v0.5.2 → v1.0.0)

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
- [ ] **Scoped slots — edge case'ler + `let:` destructuring** · 🟠 Orta · Küçük
  - İç içe scoped slot senaryoları, `let:value={ { a, b } }` destructuring
  - Parser + codegen test suite genişletme
- [ ] **Template type checking (Volar) derinleştirme** · 🟡 Orta · Büyük
  - Şablon ifadelerinde (`{ count + 1 }`) TypeScript type narrowing
  - AST `BinaryExpr`/`CallExpr` düğümlerini TS tip context'e map et
  - Hedef: `src/ts-plugin.js`

---

## 🟢 v0.6.0 Sprint 3 — AI Agent SDK (sürümün asıl teması)

Hedef: Clarity'nin farklılaştırıcı AI-native vizyonunu programatik hale getirmek.

- [ ] **`clarity-ai` TypeScript SDK paketi** · 🟢 Planlı · Büyük
  - AI agent'larının bileşen contract'larıyla etkileşim API'si
  - `packages/clarity-ai/` — tip güvenli `readable`/`actionable`/`snapshot`/`act`
- [ ] **Runtime `ai:forbidden` enforcement** · 🟢 Planlı · Orta
  - `_protectedSignal` üzerinden forbidden alanlara erişim engelleme + audit
- [ ] **AI Contracts devtools tab** · 🟢 Planlı · Orta
  - Şu an placeholder olan sekmeyi canlı contract görüntüleyiciye çevir
  - Hedef: `packages/clarity-devtools-ext/`
- [ ] **Batch AI actions** · 🟢 Planlı · Küçük
  - `ai.batch(() => { contract.act('a'); contract.act('b'); })` tek atomik audit kaydı
- [ ] **AI audit streaming (WebSocket)** · 🟢 Planlı · Orta
  - Gerçek zamanlı AI etkileşim feed'i; devtools + harici dinleyiciler

---

## 🔵 v0.7.0 — Build, Performans & Ekosistem

Hedef: Legacy entegrasyon + derleme zamanı performans + büyük uygulama ölçeklenebilirliği.

- [ ] **Webpack loader** (`packages/webpack-loader-clarity/`) · 🔴 Kritik · Orta
  - `compile()` API'sini saran loader; CRA/legacy projeler `.clarity` kullanabilsin
- [ ] **Rollup plugin** (`packages/rollup-plugin-clarity/`) · 🟠 Yüksek · Küçük
  - Bare Rollup kullanıcıları için
- [ ] **Compiler optimizer** (`src/optimizer.js`) · 🟠 Yüksek · Büyük
  - Sabit ifade folding, dead code elimination
  - SSR'da client-only kod elimine etme
  - Kullanılmayan state için derleme uyarısı (linter ile entegre)
- [ ] **Otomatik memoization** · 🟠 Orta · Büyük
  - `memo(ComponentFn)` HOC; `list()` içinde key-based DOM recycling optimizasyonu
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
- [ ] E2E test suite (Playwright) — gerçek scaffold edilen uygulamalar üzerinde · 🔴 Kritik · Büyük
  - `create-clarity` ile üretilen her template build alıp tarayıcıda çalışıyor mu
  - SSR hydration, routing, form submit, AI contract akışları
- [ ] Hydration mismatch test seti — SSR↔client tutarlılığı · 🔴 Kritik · Orta
- [ ] Tüm paketler için ayrı test çalıştırıcıları (monorepo test) · 🟠 Yüksek · Orta
- [ ] Memory leak regresyon testleri (effect/listener temizliği) · 🟠 Yüksek · Orta
- [ ] Fuzz/property testleri — lexer/parser dayanıklılığı · 🟡 Orta · Orta

### 2. Performans

- [ ] js-framework-benchmark sonuçları (vs React/Solid/Vue/Svelte) · 🔴 Kritik · Büyük
- [ ] Bundle size bütçesi + CI gate (runtime < 15KB korunmalı) · 🔴 Kritik · Küçük
- [ ] Büyük liste (10k+ satır) render & update profili · 🟠 Yüksek · Orta
- [ ] SSR throughput benchmark (req/s, TTFB) · 🟠 Yüksek · Orta
- [ ] Cold-start / hydration time ölçümü + bütçe · 🟡 Orta · Orta

### 3. Güvenlik

- [ ] SSR XSS denetimi — `escapeHTML`/`escapeAttr` tüm enjeksiyon yollarında · 🔴 Kritik · Orta
- [ ] CSP uyumluluğu (inline script/style stratejisi, nonce desteği) · 🔴 Kritik · Orta
- [ ] Server Actions girdi doğrulama + CSRF koruması · 🔴 Kritik · Orta
- [x] `ai:forbidden` baypas edilemezliği — güvenlik testi · 🟠 Yüksek · Orta ✅ (2026-06-07)
  - Runtime enforcement: `_protectedSignal` AI-action context'inde read+write blokluyor, `ClarityAIForbiddenError` + audit. Contract `read()`. Statement read'leri signal-aware (return/alias kaçağı kapandı). E2E doğrulandı.
- [ ] Bağımlılık güvenlik taraması (npm audit, sürekli) · 🟠 Yüksek · Küçük
- [ ] Audit log imza/bütünlük doğrulama · 🟡 Orta · Küçük

### 4. Erişilebilirlik (a11y)

- [ ] Router'da focus yönetimi (sayfa geçişinde odak + duyuru) · 🟠 Yüksek · Orta
- [ ] `Transition`/`TransitionGroup` için `prefers-reduced-motion` · 🟠 Yüksek · Küçük
- [ ] Form bileşenlerinde ARIA + hata duyuruları (`aria-live`) · 🟠 Yüksek · Orta
- [ ] Klavye navigasyon denetimi (Link, Outlet, Portal) · 🟡 Orta · Orta

### 5. Dokümantasyon

- [~] Dokümantasyon sitesi (mevcut `docs/` → tam site) · 🔴 Kritik · Büyük
  - ✅ `website/` Clarity.js ile yazıldı: landing + 9 rehber + API referansı + examples + 404, Vite build doğrulandı. Deploy bekliyor (GitLab push + wizucode.com DNS).
  - Kalan: canlıya alma + API referansını `.d.ts`'ten otomatik üretme
- [ ] React'ten geçiş rehberi · 🟠 Yüksek · Orta
- [ ] Vue'dan geçiş rehberi · 🟡 Orta · Orta
- [ ] "No Virtual DOM" mimari açıklaması (README + FEATURES) · 🟡 Düşük · Küçük
- [ ] Her paket için README + örnek (eslint, create-clarity, ai, forms, i18n, testing) · 🟠 Yüksek · Orta
- [ ] Production deployment rehberleri (Node, Cloudflare, Vercel, Deno, Bun) · 🟠 Yüksek · Orta
- [ ] Gerçek dünya örnek uygulama (RealWorld/Conduit ya da e-ticaret) · 🟠 Yüksek · Büyük

### 6. Sürüm, API & Dağıtım

- [ ] Public API yüzey dondurma + semver garanti dökümanı · 🔴 Kritik · Orta
- [ ] Deprecation politikası + uyarı mekanizması · 🟠 Yüksek · Küçük
- [ ] Monorepo sürümleme (Changesets) + otomatik changelog · 🔴 Kritik · Orta
- [ ] Tüm paketlerin npm'e yayını (clarity-js, create-clarity, eslint-plugin-clarity, clarity-ai, forms, i18n, testing) · 🔴 Kritik · Orta
- [ ] `provenance` + imzalı yayın (npm provenance) · 🟡 Orta · Küçük
- [ ] `.d.ts` tip eksiksizlik denetimi (tüm public export'lar tipli) · 🟠 Yüksek · Orta
- [ ] Tarayıcı destek matrisi + gerekli polyfill dökümanı · 🟡 Orta · Küçük

### 7. CI/CD & Operasyon

- [ ] Tüm paketlerde CI matrisi (Node 18/20/22, lint+test+build) · 🔴 Kritik · Orta
- [ ] Release otomasyonu (tag → build → test → publish) · 🟠 Yüksek · Orta
- [ ] Bundle size + benchmark regresyon gate'leri CI'da · 🟠 Yüksek · Küçük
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
