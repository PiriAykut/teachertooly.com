# Free Teacher Tools: mobil kumanda uygulaması planı

Tarih: 2026-12-04. Kod okunarak hazırlandı; hiçbir şey çalıştırılmadı.

## 1. Hedef

Telefon, akıllı tahtanın kumandası olur:

- Tahtayla QR ya da 8 haneli kodla eşleşir.
- Tahtadaki bütün bileşenleri listeler, ekler, düzenler, taşır, siler.
- Değişiklikler iki yönlü ve anlık olur: tahta, telefon ve diğer eşleşen cihazlar.
- YouTube, tarayıcı ve diğer uygulamalardaki "Paylaş" menüsünde görünür. Paylaşılan içerik uygun bileşenle tahtaya kendiliğinden eklenir.
- Paylaşılan hiçbir içerik kaybolmaz.

## 2. Mevcut durum (planı belirleyen bulgular)

Eşleştirme altyapısı var (`pair/*` uçları, `src/pair.js`, `useBoardMirror.js`). Katılma ve temel yönetim sunucu değişmeden yapılabilir. Eksikler:

| # | Eksik | Etkisi |
| --- | --- | --- |
| 1 | Eşleştirme kodu git'te izlenmiyor görünüyor; canlıda olup olmadığı kontrol edilmedi | Önce commit ve yayın gerekir |
| 2 | Araçlar tekil: tek `tool:video`, tek `tool:web` | İkinci YouTube paylaşımı ilkinin yerine geçer |
| 3 | Sunucuya dosya yükleme yok; PDF, ses, video eşitlenmiyor | PDF paylaşımı bugün imkânsız |
| 4 | Tahta ölçüsü yayınlanmıyor; konumlar ham piksel | Telefon mini harita çizemez, güvenli yerleştiremez |
| 5 | Tahta listesi ve etkin tahta yalnızca cihazda | Telefondan tahta değiştirilemez |
| 6 | Komut kanalı yok | Video oynat/duraklat, PDF sayfası, tahtayı temizle yapılamaz |
| 7 | `sync` yanıtı hangi anahtarın kabul edildiğini söylemiyor; 3000 anahtar üstü sessizce atlanıyor | "Asla kaçırma" garantisi verilemez |
| 8 | Protokol sürümü yok; araç verileri ham React durumu | Web'de bir değişiklik uygulamayı bozabilir |
| 9 | Hız sınırı cihaz başına 150/dk, IP başına 1500/dk | Sürükleme seyreltilmeli; okul ağında IP sınırı dolabilir |

## 3. Teknoloji

- React Native, Expo (prebuild + dev client), TypeScript. Sürümler ifav ile aynı: Expo 57, RN 0.86, React 19.2.
- Durum: Zustand. Kalıcı veri: `expo-sqlite`. Cihaz kimliği ve sır: `expo-secure-store`.
- QR: `expo-camera`. Gezinme: React Navigation.
- Dil: web'deki 13 dil, `ar` ve `ur` sağdan sola.
- Derleme ve yayın: EAS. Android önce, iOS ardından.

### Klasör yapısı

```
.mobile/
  PLAN.md
  app.config.ts
  eas.json
  modules/share-inbox/      yerel Expo modülü (Kotlin + Swift)
  plugins/                  manifest ve iOS uzantı eklentileri
  src/
    pair/                   QR, kod, oda, cihazlar
    sync/                   protokol istemcisi, giden kutusu, soket
    board/                  anahtar şemaları (tip + doğrulama), durum
    components/<tür>/       her bileşenin kumanda ekranı
    share/                  gelen kutusu işleyici, içerik sınıflandırma
    screens/ navigation/ i18n/ theme/
```

## 4. Eşleştirme

- Tahta (web) oda sahibidir, telefon katılır. Böylece telefonun içeriği tahtanın üzerine yazmaz.
- QR içeriği bugün `https://<site>/pair?code=12345678`. Uygulama içi tarayıcı kodu bu adresten ayıklar.
- Telefon kamerasıyla okutulunca uygulamanın açılması için App Links / Universal Links: web `public/.well-known/` altına `assetlinks.json` ve `apple-app-site-association`.
- Elle kod girişi: `pair/join`. Oturum açan kullanıcı `pair/info` ile hesabın odasına kendiliğinden katılır.
- Ekranlar: bağlan, bağlı cihazlar (çevrimiçi durumu), ayrıl, eşitlemeyi duraklat.
- Bilinmesi gerekenler: bir cihaz aynı anda tek odadadır, oda en çok 20 cihazdır, sahip ayrılırsa oda silinir.

## 5. Eşitleme motoru

`src/pair.js` kuralları TypeScript'e taşınır:

- Anahtar/değer; anahtar başına son yazan kazanır; `null` silme demektir.
- Yeni öğe kimliği: `room.me * 1000000 + n`. `n` kalıcı saklanır.
- Giden kutusunda bekleyen anahtar için gelen değer uygulanmaz.
- İlk açılışta ve odayı yeniden okurken `all: true`; `more` bitene kadar sayfalanır.
- Zaman hesapları `serverNow` ile yapılır.

Mobilde eklenenler:

- Giden kutusu SQLite'ta durur; uygulama kapansa da kaybolmaz.
- `panels` gibi tek dizi olan anahtarlarda "değer" değil "niyet" saklanır ("video panelini aç"). Gönderim anında en güncel diziye uygulanır; başka cihazın açtığı panel silinmez.
- Boyut gönderimden önce denetlenir (değer başına en çok 1,4 milyon karakter). Görseller küçültülür.
- Ön planda WebSocket (yönetici panelinden açılır, `php artisan ftt:socket` gerekir), yoksa 1 sn yoklama. React Native'in gönderdiği Origin başlığı sunucu denetimine takılabilir: ilk hafta denenecek.
- Sürükleme sırasında en çok saniyede 2 gönderim; parmak kalkınca son değer.
- Uygulama öne gelince `since` değerinden devam eder.

Gecikme hedefi: soketle 1 saniyenin altında, yoklamayla 1–2 saniye.

### Local-first

- Her değişiklik önce telefona yazılır ve hemen görünür; sunucu beklenmez.
- Odanın son kopyası telefonda tutulur; internet yokken ve yeniden açılışta tahta görünür. Bağlantı gelince tam okuma yapılır, odada artık olmayanlar silinir.
- Eşleşmeden de öğe eklenir ve araç seçilir; eşleşince bu telefonun kimlik aralığına alınıp gönderilir.
- Ayrılınca eski odanın içeriği telefondan silinir. Eşleşme dışarıdan koparsa, gönderilememiş kendi öğeleri taslak olarak kalır.

### Dil

Web'deki 13 dil ilk aşamadan itibaren. Ortak sözcükler `scripts/gen-words.mjs` ile web'den üretilir, uygulamaya özel olanlar `src/i18n/app.ts` içinde. Varsayılan telefonun dili; Cihazlar ekranından değiştirilir. `ar` ve `ur` sağdan sola.

## 6. Bileşen yönetimi

Ana ekran: tahtadaki bileşenlerin canlı listesi, artı düğmesi ve tahta ölçüsü gelince mini harita.

| Grup | İçerik | Telefonda yapılacaklar |
| --- | --- | --- |
| Tahta nesneleri | yazı, not, çıkartma, şekil, bağlantı, görsel | ekle, düzenle, taşı, boyutlandır, sil |
| Tahta ayarları | arka plan, trafik ışığı, perde, cetvel, açıölçer, spot | aç/kapat, ayarla |
| Medya | video, web, müzik, QR | bağlantı gir, aç/kapat |
| Süre | zamanlayıcı, kronometre, saat, mola, metronom | başlat, durdur, süre |
| Sınıf | isim listesi, çark, grup, oturma, yoklama, anket, ders akışı | düzenle, çalıştır |
| Oyunlar | bulmaca, kelime avı, adam asmaca, kartlar, eşleştirme, tombala, çark, isim-şehir, yarışma | içerik gir, tur yönet |

- Her anahtar için tip ve doğrulayıcı yazılır. Tanınmayan alan korunur, tanınmayan anahtar yok sayılır.
- Kamera, mikrofon, ses kaydı ve yerel medya yalnızca aç/kapat ve taşı olarak yönetilir.
- Çizim (`ink`) tek PNG olarak taşınır; telefondan çizim ilk sürümde yok, yalnızca temizleme.

## 7. Paylaşım menüsü

### ifav'dan alınacaklar ve değişecekler

ifav'ın Android teslim yolu iyi sağlamlaştırılmış. Ancak içerik kullanıcı "Kaydet"e basana kadar yalnızca bellekte duruyor. Süreç ölürse, ikinci paylaşım gelirse ya da gezinme denemeleri tükenirse kayboluyor. Ayrıca `text/plain` dışındaki metinler ve çoklu paylaşım işlenmiyor.

Bu uygulamada kural: **önce diske yaz, sonra işle.** Hazır kütüphane ve `node_modules` yamaları yerine küçük bir yerel modül (`modules/share-inbox`) yazılır.

### Android

1. React Native yüklemeyen ayrı bir `ShareReceiverActivity`: `ACTION_SEND` ve `ACTION_SEND_MULTIPLE`.
2. `EXTRA_TEXT`, `EXTRA_SUBJECT`, `EXTRA_TITLE` okunur; dosyalar `filesDir/inbox/` altına kopyalanır (önbelleğe değil).
3. Her teslim ayrı kayıt: `<uuid>.json`, geçici ada yazılıp yeniden adlandırılır.
4. Kayıt bittikten sonra ana uygulama açılır. Uygulama yalnızca gelen kutusunu okur; intent'e güvenmez.
5. Kopyalanamayan içerik için kullanıcıya o anda hata gösterilir.

### iOS

1. Share Extension her paylaşımı App Group içinde ayrı dosya olarak yazar (ifav'daki tek yuva yerine).
2. Uygulamayı açmayı dener. iOS bunu garanti etmez; açılamazsa "Kaydedildi, göndermek için uygulamayı açın" gösterilir.
3. Uygulama her açılışta ve öne gelişte kutuyu tarar.
4. İkinci aşama: uzantının eşleşme varken doğrudan sunucuya göndermesi (kimlik paylaşılan Keychain'de).

### Kayıt yaşam döngüsü

`yeni → sınıflandırıldı → (dosya yüklendi) → gönderildi → onaylandı → silindi`

- Kayıt yalnızca sunucu onayından ya da kullanıcının açıkça silmesinden sonra silinir.
- Öğe anahtarı kayıt işlenirken bir kez üretilir; yeniden deneme aynı anahtarı yazar, çift öğe oluşmaz. Oda değişirse anahtar yenilenir.
- Aynı içeriği bilerek iki kez paylaşmak iki öğe oluşturur (içeriğe göre eleme yok).
- Eşleşme yoksa kayıt bekler, "tahtaya eklenmeyi bekliyor" gösterilir. Eşleşince gönderilir; bir saatten eski kayıtlar için önce sorulur (başka sınıfın tahtası olabilir).
- Giriş ya da onboarding paylaşımı engellemez.
- Her zaman görülebilen bir "Paylaşılanlar" ekranı: durum, yeniden dene, sil.

### Aşama 2 durumu (Android)

Yapıldı: `modules/share-inbox` (alıcı ve gelen kutusu), `src/share/` (sınıflandırma, yaşam döngüsü), Paylaşılanlar sekmesi. Paylaş menüsünde yalnızca `text/*` ve `image/*`; PDF ve diğer dosyalar aşama 3. Sunucu onayı şimdilik başarılı `sync` yanıtı (`accepted/rejected` henüz yok); bu yüzden gönderilen son 50 kayıt saklanır ve yeniden gönderilebilir.

### İçerik → bileşen

| Paylaşılan | Bileşen | Gerekli web işi |
| --- | --- | --- |
| YouTube (watch, youtu.be, shorts, live, başlangıç süresi) | Video | çoklu örnek |
| Spotify | Müzik | çoklu örnek |
| PDF dosyası ya da PDF adresi | PDF | yükleme + adresten açma + çoklu örnek |
| Web adresi | Web gömme; siteler gömmeye izin vermeyebilir, bağlantı kartına çevirme seçeneği | çoklu örnek |
| Görsel | Görsel | yok (küçültülür) |
| Düz metin | Not | yok |
| "Başlık + adres" | Adrese göre bileşen, başlık korunur | yok |
| Ses / video dosyası | Medya | yükleme + yeni bileşen |
| Tanınmayan | Kutuda kalır, kullanıcıya bildirilir | yok |

## 8. Web ve API'de gerekli değişiklikler

1. **Yayın:** eşleştirme kodu commit edilip canlıya alınır.
2. **Çoklu medya bileşeni:** yeni tahta anahtarı `media:<id>` = `{type: youtube|spotify|web|pdf|file, ...içerik, x, y, w, h, title}`. Mevcut tekil araçlar olduğu gibi kalır.
3. **Dosya yükleme:** `POST /api/pair/upload` (cihaz kimliği ile), boyut ve tür sınırı (öneri: 25 MB), oda silinince temizlik, imzalı indirme adresi, CORS.
4. **PDF görüntüleyici:** adresten açma; sayfa ve yakınlaştırma eşitlenir.
5. **Teslim onayı:** `sync` yanıtına `accepted` ve `rejected: [{key, reason}]`.
6. **Tahta bilgisi:** `meta:view` = `{w, h}`, `meta:boards` = `{list, active}`, `meta:protocol` = sürüm.
7. **Komutlar:** `cmd:<ad>` = `{id, at, args}`: tahta değiştir/ekle/sil, oynat/duraklat, PDF sayfası, temizle. `spin` ve `sound` olaylarıyla aynı mantık, eski komut yok sayılır.
8. **Ölçekleme:** konumlar `meta:view` ölçüsüne göre yorumlanır.
9. **Güvenlik (öneri):** yeni cihaz için tahtada onay, yenilenebilir ya da süreli kod.
10. Eşleştirme arayüzünün kalan 11 dile çevrilmesi.

## 9. Aşamalar

| Aşama | İş | Kabul ölçütü |
| --- | --- | --- |
| 0 | Web/API hazırlığı: madde 1, 5, 6 | API testleri geçer, canlıda iki tarayıcı eşleşir |
| 1 | Uygulama iskeleti, eşleştirme, eşitleme motoru | 13 dil; internet ve eşleşme olmadan kullanılır; QR ve kodla bağlanır; not ekleme/silme iki yönde görünür; çevrimdışı değişiklik sonradan gider |
| 2 | Paylaşım gelen kutusu (Android): bağlantı, metin, görsel | Bölüm 10'daki senaryoların hepsi geçer |
| 3 | Çoklu medya, yükleme, PDF (web + API + mobil) | İki YouTube ve bir PDF aynı anda tahtada |
| 4 | Bütün bileşenlerin kumanda ekranları, komutlar, tahta yönetimi | Bölüm 6 tablosu tamam |
| 5 | iOS uzantısı | Aynı senaryolar iOS cihazda geçer |
| 6 | Çevirilerin ana dil denetimi, erişilebilirlik, mağaza hazırlığı | Kapalı test yayını |

Aşama 2 bitince YouTube paylaşımı mevcut tekil video aracına yazar; aşama 3'te `media:<id>` ile çoklu olur. Arada yerine geçen bağlantı "Paylaşılanlar" ekranında saklanır.

**Aşama 3 durumu:** `media:<id>` türleri `youtube | spotify | web | pdf` (genel `file` yok). İndirme, imzalı adres yerine cihaz kimliğiyle `POST /api/pair/file` ile yapılır; tahta PDF'i tarayıcı önbelleğinde de saklar. Adresi `.pdf` olan bağlantı kart olarak kalır. Medya penceresi telefondan eklenir; tahtanın kendisinde ekleme düğmesi yoktur.

**Aşama 4 durumu:** Araca dokununca tahtada açılır ve telefonda kumandası gelir (`src/screens/RemoteSheet.tsx`); araç kumandaları web araçlarının mevcut `tool:*` değerlerini yazar. Perde, cetvel, iletki, trafik ışığı, spot ve çizimi silme Araçlar sekmesindedir. Tahta yönetimi: web sahibi `meta:boards` yayınlar, telefon `cmd:board` ile gösterir, ekler, siler, temizler; eşleşme seçilen tahtaya taşınır (30 sn'den eski komut yok sayılır). Medya ve video/müzik araçları `play:*` ile oynatılıp durdurulur (`time: null` konumu değiştirmez). Bunlar web değişikliği ister. Günün panosu, takvim, saat, tablo, anket, ders programı, hesap makinesi, gürültü ölçer ve resmi bul (yalnız ayarlar) kumandaları `src/screens/MoreRemotes.tsx` içindedir; tahtadaki nesneler `PlaceSheet.tsx` ile taşınır, boyutlandırılır ve şekiller döndürülür (telefon tahta boyutunu bilmediği için sağ/alt sınır yoktur). Eksik kalanlar: kamera, ses kaydedici, yerel medya, PDF görüntüleyici aracı; resmi bul oyununun adımları; cetvel, iletki ve perdeyi taşıma.

## 10. Test

Paylaşım, gerçek cihazda, her tür içerik için:

- Uygulama açık, arka planda, son uygulamalardan atılmış, süreci öldürülmüş, uzun süre kullanılmamış.
- İlk kurulum, oturum kapalı, eşleşme yok, internet yok, sunucu hatası, hız sınırı.
- Art arda hızlı iki ve beş paylaşım; aynı içerik iki kez.
- Gönderim sırasında süreç öldürme (tek öğe oluşmalı).
- Son uygulamalardan yeniden açma (eski paylaşım yinelenmemeli).
- Büyük dosya, bozuk dosya, `text/html`, çoklu dosya.

Eşitleme: iki telefon + bir tahta; aynı öğeyi aynı anda değiştirme; biri çevrimdışıyken silme; sahibin ayrılması; 20 cihaz sınırı.

Otomatik: eşitleme motoru ve sınıflandırıcı için birim testleri; web ile ortak anahtar örnekleri (sözleşme testi).

## 11. Sınırlar ve riskler

- Aynı öğe aynı anda değişirse son yazan kazanır (çizim ve oylar dahil). Alan bazında birleştirme bu planda yok.
- Arka planda anlık bildirim yok; uygulama öne gelince eşitlenir.
- Gömmeye izin vermeyen siteler tahtada boş görünür; bu bir tarayıcı kısıtıdır.
- Telefondan video oynatma kontrolü, web'de YouTube IFrame API'ye geçmeyi gerektirir.
- Eşitlenen değerler sunucuda şifreli, ama uçtan uca değil. Yoklama adları gibi öğrenci verisi için gizlilik bildirimi güncellenmeli.

## 12. Karar bekleyenler (önerilen varsayılanlar)

| Konu | Öneri |
| --- | --- |
| Paket kimliği | `com.noktaparantez.freeteachertools` |
| Çoklu medya bileşeni | Evet (aşama 3) |
| Dosya sınırı | 25 MB; Pro planına bağlanıp bağlanmayacağı sizde |
| Platform sırası | Önce Android |
| Eşleşme yokken paylaşım | Beklet, eşleşince gönder |
