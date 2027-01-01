# TeacherTooly — Devir Notu

Kapsamın kaynağı: `TeacherTooly-Claude-Code-Tam-Kapsam-V2.md` (proje sahibinde). Durum tablosu: [TEACHERTOOLY-ROADMAP.md](TEACHERTOOLY-ROADMAP.md). Yeni araç yazma kuralları: [MODULE-TOOLS.md](MODULE-TOOLS.md).

## Mimari

- **Tek uygulama.** Laravel 13 API + Blade, React 18 + Vite (`resources/js`), Dexie + localStorage. Board, Lab ve Studio aynı `SmartBoard.jsx` sayfasının üç hâlidir; ikinci bir kopya yoktur.
- **Kayıt defteri:** `resources/js/modules/registry.js`. Her aracın kimliği, modülü, grubu, ikonu ve genişliği burada. Menü, arama, favoriler, yönetici sayfası, telefon uygulaması ve SEO sayfaları bu listeden beslenir.
- **Adlar:** `resources/js/modules/names.js` ([Türkçe, İngilizce]; diğer diller `resources/js/words/<dil>.json` sözlüğünden gelir).
- **Çeviriler:** Araç metinleri kodda Türkçe ve İngilizce durur; öteki 13 dil İngilizce metne göre `resources/js/words/<dil>.json` içindedir ve yalnızca o dil seçilince yüklenir. Eksikleri `tests/js/words.test.mjs` söyler. Hazır örnek içerikler (sorular, okuma parçaları, çalışma kâğıdı örnekleri) Türkçe dışındaki dillerde İngilizcedir.
- **Araç iskeleti:** `resources/js/modules/kit/`. `useTool` bir aracın durumunu saklar (`ftt-t-<id>`), geri alır, eşli ekranlara yansıtır ve telefon komutlarını denetleyerek uygular. Gizli içerikli Studio araçları `secret: true` ile yalnızca `view()` çıktısını yansıtır.
- **Araç dosyaları:** `modules/board`, `modules/lab`, `modules/studio`, `modules/live`. Hepsi ayrı parça olarak, açılınca yüklenir (`loaders.js`).
- **Tahtalar:** `boardStore.js` (Dexie v3: `works`, `questions` eklendi; eski tablolar aynen duruyor). Üç modül aynı tahtaları, aynı öğeleri ve aynı açık araçları gösterir; modül yalnızca araç listesini, araç çubuğunu ve rengi değiştirir.
- **Göster/gizle:** `modules/Layers.jsx`. Öğeler türüne göre (`data-layer`) yalnızca görünüşte gizlenir; varsayılan hiçbir şey gizli değildir. Yeni eklenen öğenin türü kendiliğinden görünür olur, seçim sekme kapanınca unutulur, eşli ekranlara `tool:layers` ile gider.
- **Ses çıkışı:** eşleşen ekranlardan yalnızca birinden ses çıkar (`sound.js`, seçim kuralı `soundTarget.js`): seçilen cihaz (`sound:out`), yoksa sınıf tahtası. Yeni bir ses kaynağı `ctx.destination` yerine `outlet(ctx)`'e bağlanır; yalnızca o cihazın bildiği ses `relay()` ile aktarılır. Sınama: `PART=sound node tests/js/pair.e2e.mjs`.
- **Geri al/ileri al:** `boardSteps.js`. Eşleşme açıkken kapalıdır, çünkü başka cihazın yaptığını geri alabilirdi.
- **Görünürlük:** sunucuda `app/Code/Services/Visibility.php`, istemcide `modules/visibility.js`. İstemci son bilinen kopyayı saklar; çevrimdışıyken o geçerlidir.
- **Canlı oturum:** `LiveClass.php` + `modules/live/core.js`. Kısa aralıklı sorgulama kullanır; yeni bir WebSocket servisi yoktur. Öğrenci sayfası `/join`.
- **Kütüphane ve yapay zekâ:** `LibraryClass.php`, `AssistantClass.php`, `Services/Assistant.php`. Yapay zekâ anahtarı yalnızca sunucudadır (`ANTHROPIC_API_KEY`); boşsa araç kapalı olduğunu söyler, diğer her şey çalışır.
- **Telefon uygulaması (`.mobile`):** `BoardsBar.tsx` modül seçimi, `ToolRemote.tsx` bütün yeni araçların ortak kumandası. Listeler `node scripts/gen-words.mjs` ile web kaynağından üretilir.

## Telefon kumandası sözleşmesi

| Anahtar | Yön | İçerik |
|---|---|---|
| `meta:boards` | tahta → telefon | tahtalar, `module`, `modules`, `off` |
| `remote:<id>` | tahta → telefon | `{ controls: [...] }` (button, step, choice, toggle, text, info) |
| `cmd:tool` | telefon → tahta | `{ id, at, tool, action, value }` |
| `ack:tool` | tahta → telefon | `{ id, ok, error }` |
| `cmd:board` | telefon → tahta | `action: "module"`, `board: "lab"` |

Kamera, Ses Kaydı, Yerel Medya ve Rozetler de bu sözleşmeyi kullanır (`useRemoteTool`). Yapay Zekâ Asistanı'nda istek, onay telefonda ya da tahtada verilmeden gönderilemez.

Tahta; 30 saniyeden eski, tekrarlanan, listede olmayan, kapalı ya da aralık dışı komutu uygulamaz. "Yalnızca İzleme" rolündeki cihazın yazması sunucuda reddedilir.

## Eski kimlikler

Board'un bütün eski araç kimlikleri (`timer`, `randomnames`, `groupmaker`, `classclock`…), `ftt-*` kayıt anahtarları ve `/board` adresi değişmedi.

## Veritabanı

Dört yeni geçiş: `database/migrations/2026_12_20_000001..4`. Yalnızca yeni tablo ve sütun ekler, hiçbir şeyi silmez.

**Canlı veritabanında çalıştırılmadı.** `.env` canlı veritabanına bağlı bir tüneldir; yerelde `test_` öneki olmadan `php artisan migrate` çalıştırmayın. Canlıya `update_project.sh` ile, dağıtım sırasında uygulanır. Geçişler dağıtımda çalışmadan önce canlı oturum, kütüphane, yönetici araç sayfası ve izleme rolü sunucuda çalışmaz.

## Yapılandırma

`.env.example` içindeki yeni satırlar: `ANTHROPIC_API_KEY` ve yanındaki sınırlar. Kullanılan model (Claude Opus 5.6) Anthropic tarafında 30 günlük veri saklama ister.

## Komutlar

```
npm run dev                     # kayıt ve SEO verisini üretir, Vite'ı 5184 portunda açar
npm run build
npm test                        # tests/js/*.test.mjs
php vendor/bin/phpunit          # yalnızca test_ tabloları; aynı anda iki kez çalıştırmayın
npx vite --config tests/js/app.config.js   # Laravel'siz uygulama, port 5198
node tests/js/shell.e2e.mjs     # modül geçişi, geri/ileri, geri al, kilit, PDF, dar ekran, RTL, türe göre gizleme
                                # PART=board|tools|edges ile üçe bölünür, aynı anda çalışabilir
node tests/js/live.e2e.mjs      # öğretmen + iki öğrenci (üstündeki nota bakın)
cd .mobile && npm run typecheck && npm test
```

Eşleşme ve derlenmiş site testleri için korumalı sunucu (yalnızca `test_` tablolarını kullanır, `php artisan serve` kullanmayın: öneki iletmez):

```
php -S 127.0.0.1:8377 -t public tests/js/server.php
TT_API=http://127.0.0.1:8377 npx vite --config tests/js/app.config.js
PART=tools node tests/js/pair.e2e.mjs      # tahta + ikinci ekran + telefon + yönetici anahtarı
PART=screens node tests/js/pair.e2e.mjs    # modül geçişi + Yalnızca İzleme
PART=look node tests/js/pair.e2e.mjs       # yakınlaştırma ve gezdirme: telefon, tahta, izleyen ekran
PART=record node tests/js/pair.e2e.mjs     # kamera ve ses kaydı; media, badges, assistant parçaları da var (ayrı sunucularla aynı anda çalışabilir)
TT_APP=http://127.0.0.1:8377 node tests/js/shell.e2e.mjs   # derlenmiş dosyalarla
```

Yarıda kesilen `pair.e2e` test tablolarında satır bırakır: `php tests/js/fixtures.php drop <oda> <kullanıcı>`.

## Son doğrulama (1 Ocak 2027)

Son genişletmeden (141 Lab aracı, 3B modeller) sonra `tests/js/*.test.mjs` dosyalarının hepsi (`tools.test` bölümler hâlinde), mobil 44 test ve tip denetimi, `npm run build` ve derlenmiş dosyalarla `shell.e2e` geçti. Gezdirmenin yansıtılması, telefondan gezdirme ve fonksiyon tuşlarından sonra bunlara ek olarak `pair.e2e` (tools, screens, look), `live.e2e` mobil 47 test ve PHPUnit de geçti (PHPUnit dosyaları aynı örnek e-postayı kullanır; yan yana çalıştırılırsa kilitlenme hatası verir). Telefondaki dokunma hareketleri gerçek cihazda denenmedi. `npm run lint` değişiklikten önce de olan hataları gösterir.

## Riskler

- Geçişler canlıda çalışmadan yeni sunucu kodu yayınlanırsa canlı oturum ve kütüphane hata verir; ikisi birlikte dağıtılmalı.
- Gizlilik sayfası canlı oturum, kütüphane ve yapay zekâyı henüz anlatmıyor; metin bilinçli olarak değiştirilmedi.
- `composer audit` eski paketlerde 39 uyarı veriyor (12 paket); bu işten önce de vardı.
- `useTool` ile yazılan bir araç izleyen ekranda cihazın kendi kaydına yazmaz; yeni araçlar `localStorage`'a doğrudan yazmamalı.
- Araç, dili kelime karşılaştırarak anlamamalı: `w.lang` kullanılır (`tools.test` denetler).

## Bir sonraki adım

1. Değişiklikleri gözden geçirip işle (henüz commit yok), sonra `update_project.sh` ile dağıt.
2. Gerçek telefon ve akıllı tahtada şu zinciri dene: Board → Lab kesir → telefondan pay → Studio sınav → ikinci ekranda cevap görünmüyor.
3. Ardından ROADMAP'teki "Yapılmadı" listesi. Başlangıç noktası: cevap kartı taraması, `resources/js/modules/studio/Answercards.jsx` ve mevcut `pages/CameraTool.jsx`. Bitiş ölçütü: görüntü cihazdan çıkmadan okunan kart öğrenci listesinde görünür ve elle düzeltilebilir.

Devam istemi: "docs/TEACHERTOOLY-ROADMAP.md, docs/TEACHERTOOLY-HANDOFF.md ve docs/MODULE-TOOLS.md dosyalarını oku; 'Yapılmadı' ve 'Kısmen' satırlarını sırayla, aynı araç iskeletiyle tamamla; her birini test et ve tabloyu güncelle."
