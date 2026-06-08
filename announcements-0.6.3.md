# Clarity.js v0.6.3 — Launch Announcements

**Positioning:** AI permission-aware UI framework. NOT "another React alternative." Lead with the AI permission model (`ai:readable`, `ai:actionable`, `ai:forbidden`). Honest framing: early / experimental / building in public.

**Facts to keep accurate**
- Live on npm: `npm i @ozsarman/clarityjs` (v0.6.3) · `npm create clarity@latest` (create-clarity v0.1.3)
- Site live: https://clarity-js.com
- Live demo: https://clarity-js.com/ai — an AI agent tries to `read('paymentToken')` / `act('leakToken')`, gets a `ClarityAIForbiddenError`, and you watch the audit log block it in real time
- 234/234 tests green · ~11.5KB runtime
- Repo: https://gitlab.com/ozsarman/clarity.js
- Disclaimer: unrelated to Microsoft Clarity (analytics)

---

## X / Twitter

### Option A — single post (recommended)
Most UI frameworks ask: how do I render this?

Clarity.js asks a different question: **what is an AI agent allowed to touch in this UI?**

Mark any field `ai:readable`, `ai:actionable`, or `ai:forbidden` — at the component level. Now live on npm.

▶️ Watch an agent get blocked in real time: https://clarity-js.com/ai

```
npm create clarity@latest
```

Early & experimental. Building in public.

### Option B — thread
**1/**
AI agents are starting to drive real UIs — filling forms, clicking buttons, reading data.

So here's the question almost no framework answers: what is the agent actually *allowed* to do?

I built Clarity.js to answer it. Now live on npm 👇

**2/**
In Clarity.js, permissions are part of the component, not an afterthought:

• `ai:readable` — the agent may read this
• `ai:actionable` — the agent may act on this
• `ai:forbidden` — the agent must never touch this

Enforced at runtime. Not a lint rule. Not a comment.

**3/**
Live demo: an agent tries to read a payment token and leak it.

It hits a `ClarityAIForbiddenError`, and you watch the audit log block it in real time.

▶️ https://clarity-js.com/ai

**4/**
Try it:

```
npm i @ozsarman/clarityjs
# or scaffold a project
npm create clarity@latest
```

234/234 tests green, ~11.5KB runtime.

Early and experimental — building in public. Feedback very welcome.
(Unrelated to Microsoft Clarity the analytics tool.)

---

## LinkedIn

### English
**What is an AI agent allowed to touch in your UI?**

As agents start operating real interfaces — reading data, filling forms, triggering actions — that question stops being theoretical. Most frontend frameworks have no answer for it.

I've been building **Clarity.js**: a permission-aware UI framework where you declare, at the component level, exactly what an AI agent can read, what it can act on, and what it must never touch — `ai:readable`, `ai:actionable`, `ai:forbidden`. These aren't comments or lint rules; they're enforced at runtime, with a typed `ClarityAIForbiddenError` and an audit trail.

It's now live on npm, and there's a working demo: an agent tries to read a payment token and leak it, and you watch the permission engine block it in real time.

🔗 Demo: https://clarity-js.com/ai
📦 `npm create clarity@latest`
🌐 https://clarity-js.com

This is early and experimental — I'm building it in public and would genuinely value your feedback, especially from anyone working on agentic systems or AI-driven interfaces.

(Note: unrelated to Microsoft Clarity, the analytics product.)

### Türkçe
**Bir AI ajanının arayüzünüzde neye dokunmasına izin var?**

Ajanlar gerçek arayüzleri kullanmaya başladıkça — veri okumak, form doldurmak, aksiyon tetiklemek — bu soru teorik olmaktan çıkıyor. Çoğu frontend framework'ün buna bir cevabı yok.

Bir süredir **Clarity.js** geliştiriyorum: bir AI ajanının neyi okuyabileceğini, neye aksiyon alabileceğini ve neye asla dokunamayacağını component seviyesinde tanımladığınız, permission-aware bir UI framework'ü — `ai:readable`, `ai:actionable`, `ai:forbidden`. Bunlar yorum ya da lint kuralı değil; runtime'da gerçekten enforce ediliyor, typed bir `ClarityAIForbiddenError` ve audit kaydıyla birlikte.

Artık npm'de yayında ve çalışan bir demo var: bir ajan bir ödeme token'ını okuyup sızdırmaya çalışıyor, permission engine'in onu gerçek zamanlı engellediğini izliyorsunuz.

🔗 Demo: https://clarity-js.com/ai
📦 `npm create clarity@latest`
🌐 https://clarity-js.com

Henüz erken ve deneysel — açıkta (building in public) geliştiriyorum ve özellikle agentic sistemler veya AI-driven arayüzler üzerine çalışan herkesin geri bildirimine değer veririm.

(Not: analytics ürünü Microsoft Clarity ile ilgisi yoktur.)

---

## Instagram

### Caption (EN)
What is an AI agent allowed to touch in your UI? 🤖🔒

Clarity.js lets you mark every field `ai:readable`, `ai:actionable`, or `ai:forbidden` — and actually enforces it. In the live demo, an agent tries to leak a payment token and gets blocked in real time.

Now live on npm. Early & experimental, building in public.

▶️ Demo + install: clarity-js.com/ai
🌐 clarity-js.com

#javascript #webdev #aiagents #frontend #opensource #buildinpublic #ai #devtools #coding #uiframework

### Caption (TR)
Bir AI ajanının arayüzünde neye dokunmasına izin var? 🤖🔒

Clarity.js ile her alanı `ai:readable`, `ai:actionable` veya `ai:forbidden` olarak işaretliyorsun — ve framework bunu gerçekten enforce ediyor. Canlı demoda bir ajan ödeme token'ını sızdırmaya çalışıyor ve gerçek zamanlı engelleniyor.

Artık npm'de. Erken ve deneysel, açıkta geliştiriliyor.

▶️ Demo + kurulum: clarity-js.com/ai
🌐 clarity-js.com

#javascript #webdev #yapayzeka #frontend #opensource #yazilim #ai #devtools #kodlama

### On-image text ideas (carousel / reel)
- Slide 1: "What can an AI agent touch in your UI?"
- Slide 2: `ai:readable` · `ai:actionable` · `ai:forbidden`
- Slide 3: Agent tries to leak a payment token →
- Slide 4: 🚫 ClarityAIForbiddenError — blocked & logged
- Slide 5: Now live on npm · clarity-js.com/ai
