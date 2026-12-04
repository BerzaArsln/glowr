# Glowr

Yüz analizi, kişiye özel glow-up rutini, AI koç ve ilerleme takibi sunan mobil uygulama (iOS ve Android).

**Web sürümü:** https://berzaarsln.github.io/glowr/

- **Uygulama:** Expo SDK 58, Expo Router, TypeScript
- **Sunucu:** `server/`: Node.js + Claude API (yüz analizi, koç sohbeti, hesap silme)
- **Tasarım:** koyu tema, "Neon Mint" paleti (`src/theme.ts`)

## Özellikler

| Bölüm | Ne yapar |
|---|---|
| **Tarama** | Önden + isteğe bağlı yandan fotoğraf. 12 ölçüm, genel ve potansiyel puan, yüz şekli, göz açısı, cilt tipi ve sorunları, saç tipi |
| **Sonuçlar** | Ölçüm detayları ("neden bu puan", "nasıl geliştirirsin"), önceki taramaya göre +/- değişim, saç modeli ve ürün önerileri, paylaşma |
| **Bugün** | 30 günlük program (haftalık odak), sabah / gün içi / akşam görevleri, seri, su ve uyku takibi, günün ipucu, haftalık tarama hatırlatması |
| **Koç** | Analiz sonuçlarını bilen AI koç; öneri soruları; her ölçüm ve rehberden "Koça sor" |
| **İlerleme** | Her ölçüm için grafik, sürüklemeli önce/sonra karşılaştırma, ölçüm değişimleri, 28 günlük takvim, haftalık su ve uyku, tüm geçmiş taramalar |
| **Rehber** | 12 kısa yazı: cilt bakımı, güneş kremi, akne, saç modeli, sakal ve kaş, duruş, uyku, beslenme, fotoğraf, göz altı, stil, özgüven |
| **Profil** | 12 rozet, istatistikler, bildirim ayarları, abonelik, profili düzenleme, tüm verileri silme |
| **Hesap** (isteğe bağlı) | E-posta kodu ile giriş, otomatik bulut yedeği, yedekten geri yükleme, hesap silme |
| **Pro** | $150/yıl veya $20/ay, RevenueCat ile |

## Hızlı başlangıç (demo modu)

Sunucu olmadan, örnek puanlarla ve hazır koç cevaplarıyla tüm akışı denemek için:

```bash
npm install
npx expo start
```

Telefonuna **Expo Go** uygulamasını kur ve terminaldeki QR kodu okut.
(Bildirimler ve gerçek ödeme Expo Go'da çalışmaz; bunlar için development build gerekir: `npx expo run:ios` / `run:android`.)

## Gerçek analizi ve koçu açmak

1. Sunucuyu başlat:
   ```bash
   cd server
   npm install
   cp .env.example .env        # ANTHROPIC_API_KEY değerini doldur
   npm run dev
   ```
   Kendi bilgisayarında `ant auth login` ile tarayıcıdan giriş yapabilirsin (anahtar gerekmez) ya da
   https://platform.claude.com adresinden bir API anahtarı alıp `.env`'e yazabilirsin.
2. Uygulama klasöründe `.env` oluştur:
   ```bash
   cp .env.example .env        # EXPO_PUBLIC_API_URL = bilgisayarının yerel IP'si + :8787
   ```
3. `npx expo start` ile uygulamayı yeniden başlat.

> API anahtarı **asla** uygulamanın içine konmaz; uygulama yalnızca senin sunucunla konuşur.

### Sunucuyu yayınlamak

`server/Dockerfile` ve kökteki `render.yaml` hazır. Render.com'da: **New > Blueprint** > bu depo. Gizli değerleri panelde gir.
Railway, Fly.io gibi Docker çalıştıran her servis de olur. Sonra `EXPO_PUBLIC_API_URL`'i yeni adresle güncelle.

Sunucu uç noktaları: `GET /health`, `POST /analyze`, `POST /coach`, `DELETE /account`.

## Web sitesi (GitHub Pages)

`.github/workflows/pages.yml`, `main` dalına her gönderimde web sürümünü derleyip yayınlar.

1. Depo > **Settings > Pages > Source: GitHub Actions**.
2. Site adresi: `https://<kullanıcı-adı>.github.io/<depo-adı>/`
3. Gerçek analiz ve koç için: sunucuyu yayınla (yukarıda), sonra depo > **Settings > Secrets and variables > Actions > Variables**
   bölümüne `GLOWR_API_URL` = sunucu adresi ekle ve iş akışını yeniden çalıştır. Boş bırakırsan site demo modunda çalışır.
   Sunucuda `CORS_ORIGIN=https://<kullanıcı-adı>.github.io` yap.
4. İsteğe bağlı hesap sistemi için `SUPABASE_URL` ve `SUPABASE_ANON_KEY` değişkenleri.

Web sitesinde kamera çalışır, veriler kişinin kendi tarayıcısında saklanır. Gerçek ödeme yalnızca mobil uygulamadadır;
web'de Pro ödeme alınmadan açılır. Site herkese açıksa sunucudaki `RATE_LIMIT_PER_HOUR` ve `COACH_LIMIT_PER_HOUR` değerlerini düşük tut
ya da `REQUIRE_AUTH=true` ile girişi zorunlu yap; her analiz Claude API hesabından ücretlendirilir.

## Hesap ve yedekleme (isteğe bağlı, Supabase)

1. supabase.com'da proje aç. **Authentication > Email Templates > Magic Link** şablonuna `{{ .Token }}` ekle (kod e-postada görünsün).
2. **SQL Editor**'da `supabase/schema.sql` dosyasını çalıştır (kullanıcı başına tek satır, satır düzeyinde güvenlik açık).
3. Uygulama `.env`: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
4. Sunucu `.env`: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (hesap silme için; yalnızca sunucuda).
   `REQUIRE_AUTH=true` yaparsan sunucu giriş yapmamış istekleri reddeder ve sınırları kullanıcı başına uygular.

Bu değerler yoksa Profil'deki Hesap bölümü gizlenir, veriler yalnızca cihazda kalır. Fotoğraflar yedeğe girmez, cihazda kalır.

## Gerçek ödeme (RevenueCat)

1. App Store Connect ve Google Play Console'da iki abonelik: `glowr_pro_yearly` (150 USD/yıl), `glowr_pro_monthly` (20 USD/ay).
2. RevenueCat'te ikisini `pro` entitlement'ına bağla; `default` offering'e Annual ve Monthly paket olarak ekle.
3. Uygulama `.env`: `EXPO_PUBLIC_REVENUECAT_IOS_KEY`, `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`.
4. İsteğe bağlı, sunucu `.env`: `REVENUECAT_SECRET_KEY`. Girişli kullanıcılarda Pro'ya göre günlük tarama ve koç sınırı uygulanır.

Mağaza fiyatları ödeme ekranında yerel para birimiyle gösterilir. Anahtar yoksa geliştirme sırasında sahte satın alma çalışır;
yayın sürümünde (anahtar yokken) satın alma kapalıdır, böylece yanlışlıkla bedava Pro açılmaz.

## Bildirimler

Telefonda planlanır, sunucu gerekmez: her gün seçilen saatte rutin hatırlatması, Pazar 11:00'de haftalık tarama hatırlatması.
İzin ilk taramadan sonra istenir; Profil > Bildirimler'den değiştirilebilir.

## Klasör yapısı

```
src/
  app/                   Ekranlar (Expo Router)
    index.tsx            Karşılama
    onboarding.tsx       Kişiselleştirme anketi (profil düzenlemede de kullanılır)
    scan.tsx             Kamera ile önden + yandan tarama
    analyzing.tsx        Analiz animasyonu
    metric/[key].tsx     Ölçüm detayı
    history/[id].tsx     Geçmiş bir taramanın sonuçları
    guides/              Rehber listesi ve yazılar
    profile.tsx          Profil, rozetler, ayarlar
    account.tsx          Giriş, yedekleme, hesap silme
    paywall.tsx          Glowr Pro
    (tabs)/              Bugün · Sonuçlar · Tara · Koç · İlerleme
  components/            Arayüz parçaları, ikonlar, ResultsView
  lib/
    analyze.ts           Analiz: sunucu > (önizlemede) Claude > demo
    coach.ts             Koç: sunucu > (önizlemede) Claude > demo
    prompts.ts           Önizlemede Claude'a giden talimatlar (sunucudakiyle aynı)
    store.tsx            Tüm uygulama durumu, seri, rozetler
    persist.ts           Telefonda kayıt (AsyncStorage + fotoğraflar belge klasöründe)
    persist.web.ts       Web önizlemesinde kişiye özel bulut kaydı
    auth.ts              Supabase giriş ve yedek
    purchases.ts         RevenueCat (purchases.web.ts: önizleme için sahte)
    notifications.ts     Yerel bildirimler (notifications.web.ts: web'de kapalı)
    content.ts           Rehberler, günün ipuçları, 30 günlük program
    badges.ts            Rozet kuralları
    claude-bridge.ts     claude.ai önizlemesine özel köprü (mobilde etkisiz)
    types.ts             Ortak tipler, ücretsiz/Pro sınırları
server/
  src/index.ts           HTTP sunucu ve yönlendirme
  src/analyze.ts         Yüz analizi (Claude, yapılandırılmış JSON)
  src/coach.ts           Koç sohbeti (Claude)
  src/auth.ts            Supabase doğrulama, RevenueCat Pro kontrolü
  src/limits.ts          Saatlik ve günlük kullanım sınırları
  Dockerfile
supabase/schema.sql      Yedek tablosu ve güvenlik kuralları
render.yaml              Sunucuyu Render'a kurma
```

## Ücretsiz / Pro

| | Ücretsiz | Pro |
|---|---|---|
| Genel + potansiyel puan, yüz analizi | ✓ | ✓ |
| Ölçümler (12) | Çene hattı, cilt, göz bölgesi | Tamamı + detay sayfaları |
| Saç modeli ve ürün önerileri | — | ✓ |
| Günlük görev | 3 | Tamamı (6-8) |
| AI koç | Günde 3 mesaj | Günde 60 mesaj |
| İlerleme grafiği | Genel + 3 ücretsiz ölçüm | Tüm ölçümler |
| Rehber | 6 yazı | 12 yazı |

Sınırlar `src/lib/types.ts` (`FREE_METRICS`, `FREE_TASKS`, `FREE_COACH_MESSAGES`) ve `src/lib/content.ts` (`free`) içinde.

## Yayına çıkmadan önce yapılacaklar

- [ ] **Sunucuyu yayınla** ve `EXPO_PUBLIC_API_URL`'i güncelle.
- [ ] **Ödeme:** yukarıdaki RevenueCat adımları; development build ile sandbox satın alımını dene.
- [ ] **Hesap:** Supabase'i kur, sunucuda `REQUIRE_AUTH=true` yap (kötüye kullanıma karşı).
- [ ] **Gizlilik politikası, kullanım koşulları, destek e-postası:** `src/lib/links.ts`. Yüz fotoğrafı hassas veridir:
      KVKK/GDPR açık rızası, saklama süresi ve silme seçeneği (uygulamada "Tüm verilerimi sil" ve "Hesabımı sil" var).
- [ ] `app.json` içindeki `com.yourcompany.glowr` paket adını kendi adınla değiştir.
- [ ] Mağaza görselleri ve açıklaması; yaş sınırı 18+.
- [ ] Birden fazla sunucu örneği çalıştıracaksan `server/src/limits.ts`'deki bellek içi sınırları Redis'e taşı.

## Mağazaya gönderme

```bash
npx eas-cli@latest build --platform all
npx eas-cli@latest submit
```
