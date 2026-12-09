# Play abonelik kurulumu (Pro)

Sunucu ve uygulama kodu hazır; aşağıdaki adımlar Play Console ve sunucu ayarıdır.

## 1. Play Console
1. **Ayarlar → Ödeme profili**: satıcı (merchant) hesabını aç, vergi ve banka bilgilerini gir.
2. Faturalandırma izni olan bir AAB'yi (expo-iap ekli sürüm) herhangi bir kanala yükle; yüklenmeden abonelik oluşturulamaz.
3. **Para kazanma → Ürünler → Abonelikler → Abonelik oluştur**
   - Ürün kimliği: `pro` (sunucudaki `FTT_PLAY_PRODUCTS` ile aynı olmalı)
   - Temel plan 1: kimlik `monthly`, otomatik yenilenen, 1 ay
   - Temel plan 2: kimlik `yearly`, otomatik yenilenen, 1 yıl
   - Fiyatları ABD doları gir; diğer ülkelere Play çevirir. Web'deki Pro fiyatıyla aynı tut.
   - Her temel planı **etkinleştir**.
   - Temel plan kimlikleri **tam olarak** `monthly` ve `yearly` olmalı (uygulama onlara bakar).
4. **Para kazanma kurulumu → Gerçek zamanlı geliştirici bildirimleri**: bir Pub/Sub konusu seç/oluştur (örn. `play-rtdn`), tüm abonelik olaylarını aç.
   - Konu için Play'in yayıncı hesabına (`google-play-developer-notifications@system.gserviceaccount.com`) **Pub/Sub Yayıncısı** rolü ver.
   - Pub/Sub'da bir **push aboneliği** oluştur: uç nokta `https://teachertooly.com/api/playhook/notify?secret=<FTT_PLAY_SECRET>`
   - Konsolda "test bildirimi gönder" ile dene.
5. **API erişimi**: Google Cloud'da bir **servis hesabı** oluştur, JSON anahtarı indir. Play Console → Kullanıcılar ve izinler'e bu servis hesabının e-postasını ekle: *Gelir verilerini görüntüle* ve *Siparişleri ve abonelikleri yönet* izinleri. Google Cloud'da **Google Play Android Developer API**'yi etkinleştir.

## 2. Sunucu (.env)
```
FTT_PLAY_SERVICE_ACCOUNT=/güvenli/yol/play-service-account.json   # web kökünün dışında
FTT_PLAY_SECRET=<uzun rastgele metin>
FTT_PLAY_PRODUCTS=pro
```
JSON anahtarı sohbete yapıştırma, depoya koyma. Ardından `php artisan migrate` (yeni tablo: `store_purchases`).

## 3. Test
- Play Console → **Ayarlar → Lisans testi**: test hesaplarını ekle (gerçek para çekilmez, abonelik dakikalar içinde yenilenir/biter).
- Uygulamayı Play'den (kapalı test) kur, giriş yap, ücretsiz planda **Pro** kutusundan satın al.
- Beklenen: web profilinde Pro görünür; test aboneliği iptal edilince süre sonunda Pro kalkar.

## Kurallar
- Uygulamada Pro için web fiyatı veya satın alma bağlantısı gösterme (Play politikası).
- Kurumsal paket yalnızca web'den satılır.
