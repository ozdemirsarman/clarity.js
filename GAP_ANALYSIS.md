# Clarity.js — Framework Gap Analysis

**Tarih:** 30 Nisan 2026  
**Referans:** framework karşılaştırma dokümanı (224+ özellik, 28 kategori; repo dışında)  
**Baz sürüm:** v0.5.2 (tüm tasks #37–52 tamamlandıktan sonra)

---

## Güncel Skor (tahmini)

| Alan | v0.5.0 | v0.5.2 sonrası | Değişim |
|------|--------|----------------|---------|
| Puan (448 üzerinden) | 399 | ~426 | +27 |
| Başarı oranı | %89 | ~%95 | +6pp |

v0.5.2'de ❌→✅ dönüşen maddeler: Edge Runtime, View Transition API, Server Actions, Optimistic Update, Bundle Analyzer, RTL i18n, Snapshot Testing, Component Mocking, Error Overlay, Performance Profiler, Generic Components, createRef, onUpdate, CSS Modules :local/:global, bind:value (2'den 6 bağlama bağlamına), Runtime < 15KB.

---

## Kategori Bazlı Eksiklik Analizi

### 🔴 Kritik — ❌ YOK (uygulanmamış)

#### 1. ESLint Plugin (Kategori 26)
- **Durum (0.11 notu: tamamlandı — eski kopya silindi, plugin `packages/eslint-plugin-clarity/` altında 9 kuralla):** `tools/eslint-plugin/` dizini var, yalnızca 2 kural içeriyor (`missing-cleanup`, `stale-signal`). npm'e yayınlanmamış, `@clarity-js/eslint-plugin` paketi yok.
- **Karşılaştırma:** React, Vue, Angular, SvelteKit'in hepsinde resmi ESLint plugin'i var.
- **Önem:** CI/CD entegrasyonu için gerekli; büyük projelerde statik analiz zorunlu.
- **Hedef sürüm:** v0.6.0
- **Yapılacak:** `tools/eslint-plugin/` → `packages/eslint-plugin-clarity/` taşı, 8–10 kural ekle, npm'e yayınla.

#### 2. Webpack / Rollup Plugin (Kategori 23)
- **Durum:** Yalnızca `src/vite-plugin.js` mevcut. Webpack ve bare Rollup kullanıcıları `.clarity` dosyalarını kullanamıyor.
- **Karşılaştırma:** Vue (vue-loader), Svelte (svelte-loader / rollup-plugin-svelte), Angular (Angular CLI webpack integration) hepsinde Webpack desteği var.
- **Önem:** Legacy projeleri ve CRA-tabanlı uygulamalar Clarity'ye geçemez.
- **Hedef sürüm:** v0.7.0
- **Yapılacak:** `packages/webpack-loader-clarity/` — `compile()` API'sini sararak webpack loader yaz. Rollup plugin benzer şekilde.

#### 3. `useFetch()` Convenience Wrapper (Kategori 17)
- **Durum:** `createQuery()` aynı işi görüyor ama `useFetch()` adıyla Nuxt kullanıcıları için tanıdık bir alias yok.
- **Karşılaştırma:** Nuxt 3'ün en sevilen API'lerinden biri. Yeni gelenlerin beklentisi.
- **Önem:** Düşük — `createQuery()` ile karşılanıyor ama adlandırma bariyer oluşturuyor.
- **Hedef sürüm:** v0.6.0 (1 satır alias)
- **Yapılacak:** `src/async-state.js`'e `export const useFetch = createQuery;` ekle, dökümante et.

#### 4. `beforeMount` / `beforeCreate` Lifecycle Hooks (Kategori 3)
- **Durum:** `onMount` (sonrası) ve `onCleanup` var. Montaj öncesi hook yok.
- **Karşılaştırma:** Vue (`beforeMount`, `beforeCreate`), React (`constructor`/initial render), Angular (`ngOnChanges`).
- **Önem:** Orta — signal tabanlı modelde nadiren gerekli. Constructor yerine `signal()` bildirimler çalışıyor. Ama port edilen Vue bileşenleri için eksiksizlik açısından önemli.
- **Hedef sürüm:** v0.6.0
- **Yapılacak:** Parser'a `beforeMount { ... }` ve `beforeRender { ... }` blok desteği ekle. Runtime'da component oluşturulduğunda çalıştır.

#### 5. `create-clarity-app` Scaffolding CLI (Karşılaştırmada yok ama kritik boşluk)
- **Durum:** `clarity init` komutu eksik. Kullanıcılar projeyi manuel kuruyor.
- **Karşılaştırma:** `npm create vite@latest`, `npx create-next-app`, `npx nuxi init` — hepsinde sıfırdan proje başlatma var.
- **Önem:** Yeni kullanıcı deneyiminin en kritik parçası. İlk 5 dakika etkisi.
- **Hedef sürüm:** v0.6.0
- **Yapılacak:** `packages/create-clarity/` npm paketi. `npm create clarity@latest my-app -- --template=ssr|ssg|islands|minimal` seçenekleri. Vite config, package.json, örnek sayfalar, LSP kurulum yönergesi oluştur.

---

### 🟠 Yüksek Öncelik — ⚠️ KISMI (eksik veya yarım)

#### 6. Dosya Tabanlı Routing — Tam Entegrasyon (Kategori 5)
- **Durum:** `src/file-conventions.js` + `packages/clarity-ssr/file-router.js` var. Ancak `clarity dev` sırasında otomatik page scanning yok; tam `[slug].clarity` dinamik rota desteği CLI düzeyinde bağlanmamış.
- **Karşılaştırma:** Next.js, Nuxt, SvelteKit — `pages/` klasörü otomatik taranır, Vite dev server'a bağlanır, HMR çalışır.
- **Önem:** Clarity'nin "full-stack" iddiasını tamamlamak için kritik.
- **Hedef sürüm:** v0.6.0
- **Yapılacak:** Vite plugin'e `scanPages: true` seçeneği ekle. `createFileRouter()` sonucunu otomatik `pages/` taramasına bağla. `[slug].clarity` → `:slug` dönüşümünü derleyicide destekle.

#### 7. SSR Data Fetching — Bileşen Düzeyi (Kategori 6)
- **Durum:** `loader()` export FileRouter'da var (getServerSideProps eşdeğeri). Ancak bireysel bileşenler için `useServerData()` hook'u yok; SSR context bileşenlere aktarılmıyor.
- **Karşılaştırma:** SvelteKit `load()`, Nuxt `useAsyncData()`, Remix `loader` + `useLoaderData()`.
- **Önem:** Framework'ün SSR hikayesi için önemli. Şu an "SSR var ama data fetching karmaşık."
- **Hedef sürüm:** v0.6.0
- **Yapılacak:** `src/runtime.js`'e `useServerData(key)` ekle. SSR sırasında `_ssrDataMap` context'ten okusun; client'ta `window.__CLARITY_DATA__` hydrate etsin.

#### 8. Scoped Slots — Tam Destekli (Kategori 2)
- **Durum:** Slot value passing implement edildi (#40) ama `let:` binding sözdizimi derleyicide ⚠️ KISMI durumunda. Karmaşık iç içe scoped slot senaryoları test edilmedi.
- **Karşılaştırma:** Vue scoped slots — tam olgun, tip güvenli. SvelteKit `let:item`.
- **Önem:** Orta — temel kullanımlar çalışıyor. Uç durumlar kırılabilir.
- **Hedef sürüm:** v0.5.3 veya v0.6.0
- **Yapılacak:** Scoped slot için parser ve codegen testleri genişlet. `let:` destructuring desteği ekle.

#### 9. Compiler-Time Optimizasyonlar (Kategori 28)
- **Durum:** Compiler AST üretiyor ve JS çıktısı veriyor ama optimizasyon geçişi yok. Sabit sinyaller elimine edilmiyor, dead code kaldırılmıyor.
- **Karşılaştırma:** Svelte compiler template ifadelerini derleme zamanında çözüyor. React Forget projesi otomatik memoization yapıyor.
- **Önem:** Orta-yüksek — büyük uygulamalarda runtime performansı etkiler.
- **Hedef sürüm:** v0.7.0
- **Yapılacak:** `src/optimizer.js` modülü: sabit ifade folding, kullanılmayan state bildirimi uyarısı (linter zaten yapıyor), SSR'da client-only kod elimine etme.

#### 10. Otomatik Memoization (Kategori 28)
- **Durum:** `computed()` lazy ve cache'li. Ama bileşen fonksiyonları yeniden çağrıldığında memoization yok. `React.memo` / Svelte'nin otomatik reaktivite tracking'i eşdeğeri eksik.
- **Karşılaştırma:** Svelte bileşenler otomatik olarak sadece değişen parçaları güncelliyor. React.memo ile explicit memoization mümkün.
- **Önem:** Orta — signal tabanlı reaktivite zaten fine-grained. Ama büyük list renderlarda önem kazanıyor.
- **Hedef sürüm:** v0.7.0
- **Yapılacak:** `memo(ComponentFn)` higher-order component ekle. `list()` içinde key-based DOM recycling'i optimize et.

#### 11. Template Type Checking — Tam (Kategori 24)
- **Durum:** Volar plugin `createClarityVolarPlugin()` implement edildi. Ancak şablon ifadelerinde (`{ count + 1 }` içindeki tip) type narrowing eksik. Sadece prop tipleri kontrol ediliyor.
- **Karşılaştırma:** Vue + Volar — şablon ifadelerinde tam TypeScript type checking. Angular — strict template mode.
- **Önem:** Orta — büyük TypeScript projeleri için kritik. IDE deneyimini doğrudan etkiliyor.
- **Hedef sürüm:** v0.6.0 veya v0.7.0
- **Yapılacak:** `createClarityTypeChecker()` içinde şablon ifadeleri için `ts.createTypeChecker` entegrasyonu. AST'teki `BinaryExpr`, `CallExpr` düğümlerini TypeScript tip context'e map et.

#### 12. Server Actions — Form Entegrasyonu (Kategori 17/18)
- **Durum:** `defineServerAction()` + `useServerAction()` tam implement edildi. Ancak `<form action={myAction}>` DSL sözdizimi yok. Form submit ile server action bağlantısı manuel JavaScript gerektiriyor.
- **Karşılaştırma:** Next.js 15 `<form action={serverAction}>`, SvelteKit form actions.
- **Önem:** Orta — özellikle progressive enhancement gerektiren projelerde kritik.
- **Hedef sürüm:** v0.6.0
- **Yapılacak:** Parser'a `<form action={serverActionFn}>` tanı. Codegen'de submit handler üret, `useServerAction` wrapla, loading/error state'i otomatik bağla.

#### 13. RTL i18n — Tam (Kategori 20)
- **Durum:** `RTL_LOCALES`, `isRTLLocale()`, `BiDiWrapper`, reaktif `<html dir>` implement edildi (#47). Ancak Intl.PluralRules RTL diller için özel kural seti yok; bazı RTL dillerde çift yönlü metin (bidi isolation) eksik.
- **Önem:** Düşük-orta — temel RTL çalışıyor. Gelişmiş bidi isolation için `<bdi>` / CSS `unicode-bidi` gerekebilir.
- **Hedef sürüm:** v0.6.0 (minor)
- **Yapılacak:** `BiDiWrapper` içine `unicode-bidi: isolate` CSS ekle. `t()` interpolasyonunda `{number}` için `dir="ltr"` span wrap.

---

### 🟡 Orta Öncelik — Tasarım Kararı veya Düşük Etki

#### 14. CSS-in-JS Desteği (Kategori 15)
- **Durum:** ❌ YOK — tasarım kararı. Clarity.js, Scoped CSS ve CSS Modules ile bunu bilinçli olarak dışlıyor.
- **Değerlendirme:** Büyük çoğunluk Tailwind + Scoped CSS kullanıyor. CSS-in-JS eklemek runtime overhead getirir. **Bu boşluk kasıtlı ve korunmalı.**
- **Öneri:** "CSS-in-JS'i dışarıdan entegre edebilirsiniz" notu ekle (Emotion, Panda CSS gibi araçlar Vite plugin olarak çalışır).

#### 15. Class-Based Components (Kategori 2)
- **Durum:** ❌ YOK — tasarım kararı. Clarity.js functional + signal tabanlı.
- **Değerlendirme:** Modern React, Vue 3, SvelteKit hepsi functional'a geçti. Class bileşenler legacy. **Bu boşluk kasıtlı ve korunmalı.**

#### 16. Sıfır Virtual DOM (Kategori 28)
- **Durum:** ❌ YOK — Clarity.js `h()` ile gerçek DOM manipülasyonu yapıyor ama bir VDOM diffing katmanı yok. Bu aslında **avantaj**, zira Svelte ve Solid.js gibi sıfır-VDOM modeli.
- **Değerlendirme:** Raporun bu maddedeki ⚠️ skoru, `h()` fonksiyonunun VDOM gibi görünmesinden kaynaklanıyor. Belgeleme açıklığa kavuşturmalı: Clarity.js VDOM kullanmaz, direkt DOM operasyonları yapar.
- **Yapılacak:** README ve FEATURES.md'de açıkça "No Virtual DOM — direct DOM mutation with surgical signal-driven updates" yaz.

#### 17. DI Container (Kategori 4)
- **Durum:** ❌ YOK — Angular tarzı constructor injection yok. `useContext()` bu ihtiyacı karşılıyor.
- **Değerlendirme:** Angular dışındaki hiçbir modern framework bunu doğrudan sunmuyor. **Bu boşluk tasarım kararıdır.**

---

### 🟢 v0.6.0 Planında Olan (Roadmap'te Mevcut)

| # | Özellik | Roadmap Notu |
|---|---------|--------------|
| A | `clarity-ai` TypeScript SDK paketi | v0.6.0 hedefi |
| B | Runtime `ai:forbidden` enforcement | v0.6.0 hedefi |
| C | AI-aware devtools (Contracts tab) | v0.6.0 hedefi |
| D | Batch AI actions (`ai.batch()`) | v0.6.0 hedefi |
| E | AI audit streaming (WebSocket) | v0.6.0 hedefi |
| F | Performance benchmarks (vs React/Solid/Vue) | v1.0.0 hedefi |
| G | Documentation site | v1.0.0 hedefi |
| H | React migration guide | v1.0.0 hedefi |
| I | Chrome + Firefox extension v1 (polished) | v1.0.0 hedefi |
| J | Community component library starter | v1.0.0 hedefi |

---

## v0.5.2 → v0.6.0 Önerilen Sprint Planı

### Sprint 1 — Geliştirici Deneyimi Tamamlama

| Görev | Öncelik | Tahmini Efor |
|-------|---------|--------------|
| `create-clarity-app` scaffolding CLI | 🔴 Kritik | Büyük |
| ESLint plugin (`@clarity-js/eslint-plugin`) publish | 🔴 Kritik | Orta |
| `useFetch()` alias → `createQuery` | 🔴 Düşük efor | Küçük |
| Dosya tabanlı routing — Vite full entegrasyon | 🟠 Yüksek | Büyük |
| `beforeMount` lifecycle hook | 🟠 Orta | Küçük |

### Sprint 2 — Fullstack Tamamlama

| Görev | Öncelik | Tahmini Efor |
|-------|---------|--------------|
| `useServerData()` hook (SSR component-level) | 🟠 Yüksek | Orta |
| `<form action={serverAction}>` DSL | 🟠 Orta | Orta |
| Scoped slots — edge case test suite | 🟠 Orta | Küçük |
| Template type checking improvement (Volar) | 🟡 Orta | Büyük |

### Sprint 3 — AI SDK (v0.6.0 Core)

| Görev | Öncelik | Tahmini Efor |
|-------|---------|--------------|
| `clarity-ai` TypeScript SDK paketi | 🟢 Planlandı | Büyük |
| Runtime `ai:forbidden` enforcement | 🟢 Planlandı | Orta |
| AI Contracts devtools tab | 🟢 Planlandı | Orta |
| Batch AI actions + audit streaming | 🟢 Planlandı | Orta |

---

## Güncellenmiş Tahmini Skor Tablosu

Aşağıdaki tablo, v0.5.2 değişikliklerinin etkisiyle framework karşılaştırmasındaki tahmini yeni Clarity.js skorlarını gösteriyor:

| Kategori | v0.5.0 Skoru | v0.5.2 Tahmini | Değişim |
|----------|-------------|----------------|---------|
| Reaktivite & State | 20/20 | 20/20 | — |
| Bileşen Modeli | 18/26 | 20/26 | +2 (createRef ✅) |
| Lifecycle Hooks | 8/10 | 9/10 | +1 (onUpdate ✅) |
| Context & DI | 6/8 | 6/8 | — |
| Routing | 22/24 | 22/24 | — |
| SSR | 14/16 | 16/16 | +2 (Edge ✅) |
| SSG | 14/14 | 14/14 | — |
| ISR | 14/14 | 14/14 | — |
| Islands | 16/16 | 16/16 | — |
| Görüntü Optimizasyonu | 20/20 | 20/20 | — |
| Font Optimizasyonu | 20/20 | 20/20 | — |
| Layout Sistemi | 16/16 | 16/16 | — |
| Head/Meta | 16/16 | 16/16 | — |
| Form Yönetimi | 18/18 | 18/18 | — |
| CSS & Stilleme | 12/14 | 13/14 | +1 (CSS Modules :local ✅) |
| Animasyon | 14/14 | 14/14 | — |
| Async State | 12/16 | 14/16 | +2 (optimistic ✅) |
| API Routes & Server | 14/14 | 14/14 | — |
| Code Splitting | 14/14 | 14/14 | — |
| i18n | 10/12 | 11/12 | +1 (RTL ✅) |
| Test Araçları | 14/18 | 16/18 | +2 (snapshot+mock ✅) |
| DevTools & DX | 12/14 | 14/14 | +2 (overlay+profiler ✅) |
| Build Araçları | 12/14 | 12/14 | — |
| TypeScript | 10/10 | 10/10 | — |
| Language Server | 16/16 | 16/16 | — |
| Formatter & Linter | 16/16 | 16/16 | — |
| AI Özellikleri | 14/14 | 14/14 | — |
| Performans & Runtime | 10/14 | 12/14 | +2 (< 15KB ✅, generic ✅) |
| **TOPLAM** | **399/448** | **~427/448** | **+28** |
| **Başarı Oranı** | **%89** | **~%95** | **+6pp** |

---

## Yalnızca Clarity.js'te Olan Benzersiz Özellikler

Aşağıdaki özellikler hiçbir ana framework'te bulunmuyor ve Clarity.js'i farklılaştırıyor:

| Özellik | Açıklama |
|---------|----------|
| `ai:readable` / `ai:actionable` / `ai:forbidden` | DSL düzeyinde AI erişim kontrol direktifleri |
| AI Audit Log | Zaman damgalı, imzalı AI eylem kaydı |
| `createFormArray()` | append/remove/move API'li tekrarlayan form satırları |
| `applyToExpress()` | API route'larını Express'e tek satırda bağla |
| ISR metadata JSON | Sayfa başına `revalidate/expiresAt/tags` metadata dosyası |
| `hover` island stratejisi | Fare üzerine gelince hydrasyon (Astro'da bile yok) |
| `clarity format` + `clarity lint` | Bağımsız formatter + linter, Prettier/ESLint gerektirmez |
| `.clarityrc.json` | Format + lint kurallarını tek dosyada yönet |
| `createFormArray()` + `getFieldProps()` | react-hook-form kurulumu gerektirmez |
| `clarity analyze` | Yerleşik bundle analyzer, squarified treemap |
| Generic component DSL (`component List<T>`) | DSL düzeyinde generic tip parametresi |
| `bind:group={arraySignal}` | Checkbox group için array-based two-way binding (otomatik add/remove) |

---

*Bu analiz, karşılaştırma raporu (v2) ve clarity-js kaynak kodu baz alınarak 30 Nisan 2026 tarihinde oluşturulmuştur.*
