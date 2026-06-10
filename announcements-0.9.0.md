# Clarity.js 0.9.0 — X (Twitter) launch thread

Copy-paste, one tweet per block. English (primary) + Turkish variant below.

---

## 🇬🇧 English thread

**1/6**
Clarity.js 0.9.0 is out 🚀

An AI-native, permission-aware UI framework. Compiled, signal-based, no virtual DOM.

Components declare what AI agents may read, act on, and never touch — and it now ships compile-time security no other framework has.

🧵👇
`npm i @ozsarman/clarityjs`

**2/6**
"Permission-aware" is the core idea:

```
ai:readable   = [name, email]
ai:actionable = [upgrade]
ai:forbidden  = [apiKey, balance]
```

An AI agent reads & acts only within these bounds — enforced at runtime, every move audited.

**3/6**
The 0.9.0 headline → `clarity build --secure`:

🔒 ai:forbidden values are stripped at COMPILE time → secrets never reach the bundle (verified 3→0)
🚫 leak linter: a forbidden field used in render() FAILS the build
🛡️ XSS guard: innerHTML / javascript: / eval become build errors

React/Vue can't do this at build time.

**4/6**
Also new & native:

⚡ `--minify` — AST identifier shortening (~24% smaller)
🎭 `--obfuscate` — mask signal/handler names, public API stays intact
🧾 tamper-evident signed audit (clarity-ai) — a hash chain detects ANY edited/removed log entry

**5/6**
Dogfooded: my entire personal site is built 100% in Clarity.

🔗 https://ozdemirsarman.com

Framework, docs & live demos:
🔗 https://clarity-js.com

Source (GitLab):
🔗 https://gitlab.com/ozsarman/clarity.js

**6/6**
Try it in 30 seconds:

```
npm i @ozsarman/clarityjs
npx clarity build app.clarity --secure
```

Feedback & stars very welcome 🙏

#JavaScript #WebDev #AI #AIagents #OpenSource #frontend #clarityjs #buildinpublic

---

## 🇹🇷 Türkçe thread (alternatif)

**1/6**
Clarity.js 0.9.0 çıktı 🚀

AI-native, izin-farkında (permission-aware) bir UI framework. Derlenen, signal tabanlı, virtual DOM yok.

Bileşenler AI ajanlarının neyi okuyabileceğini, neyi yapabileceğini ve neye asla dokunamayacağını bildirir — ve artık başka hiçbir framework'te olmayan derleme-zamanı güvenlik geliyor.

🧵👇
`npm i @ozsarman/clarityjs`

**2/6**
Temel fikir "izin-farkındalık":

```
ai:readable   = [name, email]
ai:actionable = [upgrade]
ai:forbidden  = [apiKey, balance]
```

AI ajanı yalnızca bu sınırlar içinde okur ve eylem yapar — runtime'da zorlanır, her hareket denetlenir.

**3/6**
0.9.0'ın yıldızı → `clarity build --secure`:

🔒 ai:forbidden değerler DERLEMEDE silinir → sırlar bundle'a hiç girmez (3→0 doğrulandı)
🚫 leak linter: render()'da forbidden alan kullanılırsa build HATA verir
🛡️ XSS guard: innerHTML / javascript: / eval derleme hatası olur

React/Vue bunu derleme anında yapamaz.

**4/6**
Yine yeni & native:

⚡ `--minify` — AST identifier kısaltma (~%24 küçülme)
🎭 `--obfuscate` — signal/handler adlarını maskele, public API korunur
🧾 sabotaj-korumalı imzalı audit (clarity-ai) — hash zinciri herhangi bir düzenlenmiş/silinmiş kaydı yakalar

**5/6**
Kendi ürünümle test ettim: kişisel sitemin tamamı %100 Clarity ile yapıldı.

🔗 https://ozdemirsarman.com

Framework, dokümanlar & canlı demolar:
🔗 https://clarity-js.com

Kaynak (GitLab):
🔗 https://gitlab.com/ozsarman/clarity.js

**6/6**
30 saniyede dene:

```
npm i @ozsarman/clarityjs
npx clarity build app.clarity --secure
```

Geri bildirim & yıldız çok makbule geçer 🙏

#JavaScript #WebDev #AI #AIagents #OpenSource #frontend #clarityjs #buildinpublic
