#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Clarity.js v0.3.0 — Git Commit + Tag Script
# macOS Terminal'den çalıştırın:
#   cd ~/Documents/Claude/Projects/GENEL_MERAK_EDILEN_DEGERLENDIRILEN_KONULAR/clarity-js
#   bash git-commit-v0.3.0.sh
# ─────────────────────────────────────────────────────────────────────────────

set -e
cd "$(dirname "$0")"

# Temizlik: kalan lock dosyalarını sil
rm -f .git/index.lock .git/packed-refs.lock .git/refs/heads/master.lock .git/HEAD.lock 2>/dev/null || true
find .git/objects -name "tmp_obj_*" -delete 2>/dev/null || true
find .git/objects -name "*.bak" -delete 2>/dev/null || true

echo "✓ Lock dosyaları temizlendi"

# Tüm değişiklikleri stage et
git add -A
echo "✓ Dosyalar stage edildi ($(git diff --cached --name-only | wc -l | tr -d ' ') dosya)"

# Commit oluştur
git commit -m "$(cat <<'COMMIT_MSG'
feat: v0.2 → v0.3 — Phase 1 DX Foundation (Vue 3 seviyesi geliştirici deneyimi)

Bu commit, v0.1'den bu yana yapılan tüm geliştirmeleri kapsamaktadır.
Clarity.js artık Vue 3 ile kıyaslanabilir bir geliştirici deneyimi sunuyor.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CORE LANGUAGE & RUNTIME
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• Context API (createContext / useContext / <Provider>)
  - Symbol tabanlı context token'lar; stack ile dinamik kapsam (dynamic scoping)
  - Sinyal değerler otomatik açılıyor; iç içe Provider desteği
  - <Provider ctx={...} value={...}> DSL direktifi codegen'e eklendi
  - useContext() sinyal değerlerini unwrap eder → efektler reaktif kalmaya devam eder

• reactive() yardımcısı
  - Vue 3 reactive() ile birebir API uyumluluğu
  - Proxy tabanlı; her anahtar bir sinyal ile destekleniyor
  - Yeni anahtar ekleme: önce okunduğunda "pending signal" oluşturulur,
    yazıldığında gerçek sinyale terfi ettirilir → efektler her zaman tetiklenir
  - __clarity_signals__ ile alt katman sinyallere erişim (DevTools/test)

• onMount / onCleanup yaşam döngüsü kancaları
  - _withComponent(renderFn) ile component bazlı kanca kayıt sistemi
  - Duck-typing ile hem gerçek DOM Node hem test mock'ları destekleniyor
  - Birden fazla onMount/onCleanup çağrısı biriktirilip sırayla çalıştırılıyor

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ROUTER GELİŞTİRMELERİ
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• İç içe rotalar ve <Outlet>
  - <Outlet /> basit modda comment anchor (clarity:outlet) döndürür
  - Gelişmiş mod: routes[] dizisi ile açık rota tanımı ve fallback desteği
  - <Route> codegen'e guard ve exact parametreleri eklendi

• Rota guard'ları (beforeEnter / removeGuard)
  - beforeEnter(pattern?, guardFn) → guard ID döndürür
  - removeGuard(id) → kaydı siler
  - navigate() async hale getirildi; _runGuards() tüm guard'ları sırayla çalıştırır
  - Guard false döndürürse ya da redirect string verirse navigasyon engellenir

• routeParams sinyali
  - :paramAdi şeklindeki URL segmentlerini otomatik çıkartır
  - navigateReplace() eklendi (history.replaceState benzeri)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
VS CODE EKLENTİSİ + LSP (vscode-clarity)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• TextMate grameri (syntaxes/clarity.tmLanguage.json)
• Kod parçacıkları (snippets/clarity.code-snippets) — 22 snippet
• LSP Sunucusu: gerçek zamanlı hata tespiti, hover, tamamlama, tanıma gitme
• Komutlar: clarity.compileFile, clarity.showAST, clarity.generateTypes
• Durum çubuğu: "⚡ Clarity" öğesi

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ESLINT PLUGİNİ (eslint-plugin-clarity)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• no-unused-state, no-missing-key, valid-event-modifier, no-effect-in-render
• Düz config (flat/recommended) ve eski config desteği

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TYPESCRIPT PROP ÇIKARIMI İYİLEŞTİRMELERİ
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• ClarityContext<T> arayüzü her .d.ts dosyasına ekleniyor
• Props arayüzü: default değeri olmayanlar zorunlu (T), olanlar isteğe bağlı (T?)
• Sıfır parametreli component'lar için de Props arayüzü üretiliyor

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TEST DURUMU
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

86/86 test geçiyor ✓

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
COMMIT_MSG
)"

echo "✓ Commit oluşturuldu: $(git rev-parse --short HEAD)"

# Annotated tag oluştur
git tag -a "v0.3.0" -m "$(cat <<'TAG_MSG'
Clarity.js v0.3.0 — Phase 1: DX Foundation

Yayın tarihi: 2026-04-20

Bu sürüm, Vue 3 ile kıyaslanabilir bir geliştirici deneyimi (DX) hedefiyle
tasarlanmış birinci fazı tamamlamaktadır.

YENİ ÖZELLİKLER:
  • Context API (createContext / useContext / <Provider>)
  • reactive() yardımcısı (Vue 3 uyumlu)
  • onMount / onCleanup yaşam döngüsü kancaları
  • Rota guard'ları (beforeEnter / removeGuard)
  • İç içe rotalar + <Outlet>
  • routeParams sinyali
  • VS Code eklentisi + LSP sunucusu
  • ESLint eklentisi (4 kural)
  • TypeScript prop zorunluluk/isteğe bağlılık ayrımı

ÖNCEKİ SÜRÜMLERDE GELİŞTİRİLENLER (v0.1→v0.2):
  ref, store, fragment, CSS kapsülleme, isimli slotlar,
  portal, olay modifier'ları, spread props, keyed list,
  async state, lazy/Suspense, dinamik component, error boundary,
  HMR sunucusu, esbuild derleme hattı, GitHub Actions CI

TEST: 86/86 ✓

KIRILMA DEĞİŞİKLİKLERİ:
  • navigate() artık async
  • Default değersiz prop'lar artık zorunlu TypeScript tipi
  • <list> key özelliği artık zorunlu

SONRAKI: Phase 2 — SSR/SSG, Storybook, i18n, DevTools (v0.4, 2026 Q3)
TAG_MSG
)"

echo "✓ Tag oluşturuldu: v0.3.0"
echo ""
echo "=== Sonuç ==="
git log --oneline -4
echo ""
git tag -v v0.3.0 2>/dev/null | head -8 || git show v0.3.0 --no-patch | head -8
echo ""
echo "✓ Tamamlandı! 'git push && git push --tags' ile GitHub'a gönderin."
