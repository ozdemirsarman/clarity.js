# Clarity.js v0.7.0 — Launch Announcements (security angle)

**Positioning:** AI permission-aware UI framework. The new security layer is the natural other half of the AI story: `ai:forbidden` governs *what an agent may touch*; the new XSS/CSP/CSRF layer governs *what untrusted data may become*. Honest framing: early / experimental / building in public.

**Facts to keep accurate**
- Live on npm: `npm i @ozsarman/clarityjs` (v0.7.0) · `npm create clarity@latest`
- Site live: https://clarity-js.com · Live permission demo: https://clarity-js.com/ai
- v0.7.0 adds: a security toolkit (XSS/CSP/CSRF + audit), working scoped slots with `let:` destructuring, and template type checking
- 261/261 tests green · ~13 KB runtime
- Repo: https://gitlab.com/ozsarman/clarity.js
- Disclaimer: unrelated to Microsoft Clarity (analytics)

---

## X / Twitter

### Option A — single post (recommended)
Clarity.js already lets you declare what an AI agent can read, act on, or never touch in your UI.

v0.7.0 adds the other half: a security layer that governs what untrusted *data* can become — `javascript:` URLs blocked at the DOM, `</script>` breakouts escaped, CSRF + CSP helpers built in.

Now on npm.

▶️ https://clarity-js.com/ai

```
npm create clarity@latest
```

Early & experimental. Building in public.

### Option B — thread
**1/**
Two questions every AI-driven UI has to answer:
1. What is the agent allowed to touch?
2. What can untrusted data turn into once it hits the DOM?

Clarity.js v0.7.0 now answers both. Live on npm 👇

**2/**
Permissions (already there): mark any field `ai:readable`, `ai:actionable`, or `ai:forbidden` — enforced at runtime, not as a comment.

**3/**
New in v0.7.0 — the security half:
• `javascript:`/`vbscript:` URLs blocked in href/src at setAttribute time
• `</script>` + U+2028/2029 breakouts escaped in SSR state
• CSP nonce builders + CSRF (timing-safe, double-submit)
• a security audit log that mirrors the AI audit log

**4/**
Also shipped: scoped slots that actually work, with `let:` destructuring —
`let:{ id, name }`, `let:[a, b]`, multiple positional bindings — plus template
type checking that flags undeclared names in your render blocks.

**5/**
```
npm i @ozsarman/clarityjs
npm create clarity@latest
```
261/261 tests green, ~13 KB runtime. Early and experimental — building in public.
▶️ https://clarity-js.com/ai
(Unrelated to Microsoft Clarity the analytics tool.)

---

## LinkedIn

### English
**An AI agent driving your UI raises two security questions — most frameworks answer neither.**

First: what is the agent allowed to touch? Second: what can untrusted data become once it reaches the DOM? Clarity.js now answers both.

The permission model has been there: declare at the component level what an agent may read (`ai:readable`), act on (`ai:actionable`), or never touch (`ai:forbidden`), enforced at runtime with a typed error and an audit trail.

**v0.7.0** adds the matching security layer: `javascript:`/`vbscript:` URLs are neutralised the moment they reach an `href`/`src` attribute; server-rendered state can no longer break out of a `<script>` tag; and there are built-in CSP nonce builders and a timing-safe CSRF helper — all dependency-free, with a security audit log that mirrors the AI one. This release also makes scoped slots work end-to-end (with `let:` destructuring) and adds template type checking that flags undeclared identifiers in render blocks.

🔗 Live demo: https://clarity-js.com/ai
📦 `npm create clarity@latest`
🌐 https://clarity-js.com

Early and experimental — building in public, and I'd value feedback from anyone working on agentic systems or AI-driven interfaces.

(Note: unrelated to Microsoft Clarity, the analytics product.)

### Türkçe
**AI ajanının sürdüğü bir arayüz iki güvenlik sorusu doğurur — çoğu framework ikisine de cevap vermez.**

Birincisi: ajan neye dokunabilir? İkincisi: güvenilmeyen veri DOM'a ulaştığında neye dönüşebilir? Clarity.js artık ikisini de yanıtlıyor.

İzin modeli zaten vardı: bir ajanın neyi okuyabileceğini (`ai:readable`), neye aksiyon alabileceğini (`ai:actionable`) ve neye asla dokunamayacağını (`ai:forbidden`) component seviyesinde tanımlıyorsun; runtime'da typed hata ve audit kaydıyla enforce ediliyor.

**v0.7.0** eşlik eden güvenlik katmanını ekliyor: `javascript:`/`vbscript:` URL'leri `href`/`src` attribute'una ulaştığı anda nötrleniyor; sunucuda render edilen state artık bir `<script>` etiketinden kaçamıyor; dahili CSP nonce üreticileri ve timing-safe CSRF yardımcısı var — hepsi dependency-free, AI audit'i yansıtan bir güvenlik audit log'u ile. Bu sürüm ayrıca scoped slot'ları uçtan uca çalışır hale getiriyor (`let:` destructuring ile) ve render bloklarında tanımsız identifier'ları yakalayan template type checking ekliyor.

🔗 Demo: https://clarity-js.com/ai
📦 `npm create clarity@latest`
🌐 https://clarity-js.com

Henüz erken ve deneysel — açıkta geliştiriyorum; özellikle agentic sistemler veya AI-driven arayüzler üzerine çalışanların geri bildirimine değer veririm.

(Not: analytics ürünü Microsoft Clarity ile ilgisi yoktur.)

---

## Instagram

### Caption (EN)
Two questions for any AI-driven UI: what can the agent touch, and what can untrusted data become? 🤖🔒

Clarity.js v0.7.0 answers both — component-level AI permissions PLUS a built-in security layer (blocks `javascript:` URLs, escapes `</script>` breakouts, CSRF + CSP helpers).

Now on npm. Early & experimental, building in public.

▶️ clarity-js.com/ai

#javascript #webdev #aiagents #appsec #frontend #opensource #buildinpublic #ai #devtools #uiframework

### Caption (TR)
AI sürücülü her arayüz için iki soru: ajan neye dokunabilir, güvenilmeyen veri neye dönüşebilir? 🤖🔒

Clarity.js v0.7.0 ikisini de yanıtlıyor — component seviyesinde AI izinleri ARTI dahili güvenlik katmanı (`javascript:` URL engeli, `</script>` kaçış koruması, CSRF + CSP).

Artık npm'de. Erken ve deneysel, açıkta geliştiriliyor.

▶️ clarity-js.com/ai

#javascript #webdev #yapayzeka #guvenlik #frontend #opensource #ai #devtools #kodlama
