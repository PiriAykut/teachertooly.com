# TeacherTooly — Yol Haritası Ve Durum

Son güncelleme: 1 Ocak 2027. Mimari ve komutlar: [TEACHERTOOLY-HANDOFF.md](TEACHERTOOLY-HANDOFF.md).

"Tamamlandı": araç çalışıyor, menüde, kaydediliyor, geri alınıyor, eşli ekrana yansıyor, telefondan kumanda ediliyor, yönetici kapatabiliyor ve `npm test` içindeki testlerden geçiyor. Hiçbiri gerçek bir akıllı tahtada ya da gerçek telefonda denenmedi.

## Ortak altyapı

| İş | Durum | Nasıl doğrulandı |
|---|---|---|
| Üç renkli logo, modül geçişi, geri/ileri, doğrudan adres | Tamamlandı | `shell.e2e` |
| Ortak tahta: Board, Lab ve Studio'da eklenenler bölüm değişince ekranda kalır | Tamamlandı | `shell.e2e`, `pair.e2e` |
| Türe göre gizle/göster (varsayılan: hepsi görünür) | Tamamlandı | `shell.e2e` |
| Modüle özel menü, arama, "Tüm Araçlar" | Tamamlandı | `shell.e2e` |
| Ayarların araç bazında yana alınması | Tamamlandı | `shell.e2e`; metin yazılan eski araçlarda (isim listesi, oyunlar) yok |
| Tek satırda sürüklenen seçenekler | Tamamlandı | `shell.e2e` |
| Kademe filtresi (Okul Öncesi, İlkokul, Ortaokul, Lise) | Tamamlandı | `shell.e2e` |
| 3B modeller (`kit/Scene.jsx`) | Tamamlandı | Yazılımla çizen başsız tarayıcıda; gerçek tahtada hız ölçülmedi |
| Cihazda kayıt, eski tahtaların korunması | Tamamlandı | `shell.e2e`, `steps.test` ve araç testleri |
| Geri al/ileri al, sunum kilidi, çok sayfalı PDF | Tamamlandı | `shell.e2e`. Tahta geneli geri alma eşleşme açıkken kapalı |
| Telefon kumandası (yeni araçların hepsi) | Tamamlandı | Uçtan uca yalnızca kesir aracıyla (`pair.e2e`, taklit telefon); diğerlerinin düğme listeleri `tools.test` ile, mobil 44 test |
| Telefon kumandası: Kamera, Ses Kaydı, Yerel Medya, Rozetler, Yapay Zekâ Asistanı | Tamamlandı | `pair.e2e` ile taklit telefon, kamera ve mikrofonla; dosya seçimi ve rozet düzenleme yalnızca tahtada |
| Yansıtma, "Yalnızca İzleme" rolü | Tamamlandı | `pair.e2e`, PHPUnit |
| Yönetici "Modüller Ve Araçlar" sayfası | Tamamlandı | `pair.e2e`, PHPUnit, görüntüyle bakıldı |
| Araçların SEO sayfaları ve site haritası | Tamamlandı | PHPUnit; derlenmiş sitede `/tools` ve `sitemap.xml` 200 döndü, araç sayfaları tek tek açılıp bakılmadı |
| Canlı oturumlar | Tamamlandı | `live.e2e`, PHPUnit. Kısa aralıklı sorgulama kullanır |
| Öğretmen kütüphanesi ve onay ekranı | Tamamlandı | PHPUnit; dolu listeyle arayüz görülmedi |
| Yeni metinlerin 15 dile çevirisi | Kısmen | Türkçe ve İngilizce var, öbür diller İngilizceye düşer |
| Canlı veritabanına geçişler | Bekliyor | Dağıtımda çalışır |

## Board (12 yeni araç; eski araçların hepsi duruyor)

| Araç | Kimlik | Durum | Not |
|---|---|---|---|
| Çalışma Modu | `workmode` | Tamamlandı |  |
| Takım Puan Tablosu | `scoreboard` | Tamamlandı |  |
| Sınıf Görevleri | `classjobs` | Tamamlandı |  |
| Ödül Kavanozu | `rewardjar` | Tamamlandı |  |
| Katılım Takibi | `participation` | Tamamlandı |  |
| Duygu Yoklaması | `moodcheck` | Tamamlandı |  |
| Öğrenci Sırası | `studentqueue` | Tamamlandı |  |
| Ödev Panosu | `homework` | Tamamlandı |  |
| Etkinliğe Geri Sayım | `eventcountdown` | Tamamlandı |  |
| İstasyon Rotasyonu | `stations` | Tamamlandı |  |
| Günün Sorusu | `dailyquestion` | Tamamlandı |  |
| Turnuva Ve Fikstür | `tournament` | Tamamlandı | Üçüncülük maçı ve ikili averaj yok |

## Lab (141 araç)

### Matematik

| Araç | Kimlik | Durum | Not |
|---|---|---|---|
| Kesir Laboratuvarı | `fractions` | Tamamlandı | Çarpma, bölme, adımlar ve ondalık/yüzde dahil |
| Sayı Doğrusu | `numberline` | Tamamlandı |  |
| Onluk Taban Blokları | `basten` | Tamamlandı |  |
| Denklem Terazisi | `balance` | Tamamlandı |  |
| Çarpım Tablosu | `multiplication` | Tamamlandı |  |
| Abaküs | `abacus` | Tamamlandı |  |
| Yüzlük Tablo | `hundred` | Tamamlandı |  |
| Para ile İşlem | `money` | Tamamlandı |  |
| Saat Öğrenme | `mathclock` | Tamamlandı |  |
| Dört İşlem Basamakları | `arithmetic` | Tamamlandı |  |
| Birim Dönüştürücü | `units` | Tamamlandı |  |
| Olasılık Laboratuvarı | `probability` | Tamamlandı |  |
| Fonksiyon Grafiği | `functions` | Tamamlandı |  |
| Cebir Karoları | `algebratiles` | Tamamlandı |  |
| İstatistik Laboratuvarı | `statistics` | Tamamlandı |  |
| Çarpanlar Ve Asal Sayılar | `factors` | Tamamlandı |  |
| Birim Çember | `trigonometry` | Tamamlandı |  |
| Sayma Ve Onluk Kart | `counting` | Tamamlandı |  |
| Örüntüler | `pattern` | Tamamlandı |  |
| Limit, Türev Ve İntegral | `calculus` | Tamamlandı |  |
| Vektörler | `vectors` | Tamamlandı |  |
| Mantık Ve Önermeler | `logic` | Tamamlandı |  |

### Geometri

| Araç | Kimlik | Durum | Not |
|---|---|---|---|
| Geometri Tahtası | `geoboard` | Kısmen | kare ve üçgen düzen var; daire düzeni ve simetri/döndürme yok |
| Pergel Ve Açıölçer | `compass` | Tamamlandı |  |
| Dinamik Geometri | `construction` | Tamamlandı |  |
| 3B Cisimler | `solids` | Tamamlandı |  |
| Tangram Ve Örüntü | `tangram` | Tamamlandı |  |
| Pisagor Teoremi | `pythagoras` | Tamamlandı |  |
| Dönüşüm Geometrisi | `transformations` | Tamamlandı |  |
| Alan Ve Çevre | `areaperimeter` | Tamamlandı |  |
| Birim Küpler Ve Görünümler | `isometric` | Tamamlandı |  |

### Fizik

| Araç | Kimlik | Durum | Not |
|---|---|---|---|
| Elektrik Devresi | `circuit` | Tamamlandı |  |
| Hareket Ve Atış | `motion` | Tamamlandı |  |
| Kaldıraç Ve Basit Makineler | `lever` | Tamamlandı |  |
| Işık Laboratuvarı | `light` | Tamamlandı |  |
| Mıknatıs Laboratuvarı | `magnet` | Tamamlandı |  |
| Ses Dalgası | `soundwave` | Tamamlandı | Ses çıkışı dinlenmedi; şiddet sınırı testli |
| Yoğunluk Ve Yüzme | `density` | Tamamlandı |  |
| Ölçme İstasyonu | `measurement` | Tamamlandı |  |
| Sıvı Basıncı | `liquidpressure` | Tamamlandı |  |
| Hidrolik Pres | `hydraulic` | Tamamlandı |  |
| Kuvvet Ve Sürtünme | `forces` | Tamamlandı |  |
| Sarkaç | `pendulum` | Tamamlandı |  |
| Yay Ve Esneklik | `spring` | Tamamlandı |  |
| Enerji Dönüşümü | `energyramp` | Tamamlandı |  |
| Çarpışma Ve Momentum | `collision` | Tamamlandı |  |
| Serbest Düşme | `freefall` | Tamamlandı |  |
| Makara Ve Dişliler | `pulleys` | Tamamlandı |  |
| Isı Aktarımı | `heattransfer` | Tamamlandı |  |
| Dalga Leğeni | `waves` | Tamamlandı |  |
| Ohm Yasası | `ohmslaw` | Tamamlandı |  |
| Statik Elektrik | `staticelectricity` | Tamamlandı |  |
| Elektromıknatıs Ve Jeneratör | `generator` | Tamamlandı |  |
| Işık Renkleri | `colorlight` | Tamamlandı |  |
| Çembersel Hareket | `circularmotion` | Tamamlandı |  |
| Elektrik Alanı | `electricfield` | Tamamlandı |  |
| Fotoelektrik Olay | `photoelectric` | Tamamlandı |  |

### Kimya

| Araç | Kimlik | Durum | Not |
|---|---|---|---|
| Maddenin Halleri | `matter` | Tamamlandı |  |
| Periyodik Tablo | `periodic` | Tamamlandı |  |
| Molekül Oluşturucu | `molecule` | Tamamlandı |  |
| Gaz Basıncı | `gaslaw` | Tamamlandı |  |
| Atom Kurucu | `atom` | Tamamlandı |  |
| Kimyasal Bağlar | `bonding` | Tamamlandı |  |
| Tepkime Denkleştirme | `equations` | Tamamlandı |  |
| Deney Masası | `reactions` | Tamamlandı |  |
| Asit Ve Baz | `acidbase` | Tamamlandı |  |
| Titrasyon | `titration` | Tamamlandı |  |
| Çözelti Ve Çözünürlük | `solution` | Tamamlandı |  |
| Tepkime Hızı | `reactionrate` | Tamamlandı |  |
| Karışımları Ayırma | `separation` | Tamamlandı |  |
| Elektroliz Ve Pil | `electrolysis` | Tamamlandı |  |
| Alev Testi | `flametest` | Tamamlandı |  |
| Galvanik Pil | `galvanic` | Tamamlandı |  |
| Organik Moleküller | `organic` | Tamamlandı |  |

### Biyoloji

| Araç | Kimlik | Durum | Not |
|---|---|---|---|
| İnsan Vücudu | `anatomy` | Tamamlandı |  |
| Hücre Gezgini | `cell` | Tamamlandı |  |
| Sanal Mikroskop | `microscope` | Tamamlandı | Çizim örnekler; gerçek mikroskop görüntüsü değil, araçta yazıyor |
| Fotosentez | `photosynthesis` | Tamamlandı |  |
| Kalp Ve Dolaşım | `heart` | Tamamlandı |  |
| Solunum | `breathing` | Tamamlandı |  |
| Sindirim Yolculuğu | `digestion` | Tamamlandı |  |
| DNA Ve Protein | `dna` | Tamamlandı |  |
| Kalıtım Ve Çaprazlama | `genetics` | Tamamlandı |  |
| Mitoz Ve Mayoz | `celldivision` | Tamamlandı |  |
| Difüzyon Ve Osmoz | `osmosis` | Tamamlandı |  |
| Bitki Büyütme Deneyi | `plantgrowth` | Tamamlandı |  |
| Besin Ağı | `foodweb` | Tamamlandı |  |
| Av Ve Avcı | `population` | Tamamlandı |  |
| Yaşam Döngüsü | `lifecycle` | Tamamlandı |  |
| Enzimler | `enzyme` | Tamamlandı |  |
| Doğal Seçilim | `naturalselection` | Tamamlandı |  |

### Yer Ve Gökyüzü

| Araç | Kimlik | Durum | Not |
|---|---|---|---|
| Güneş Sistemi | `solarsystem` | Tamamlandı |  |
| Su Döngüsü | `watercycle` | Tamamlandı |  |
| Ay'ın Evreleri Ve Tutulmalar | `moonphases` | Tamamlandı |  |
| Mevsimler | `seasons` | Tamamlandı |  |
| Yanardağ | `volcano` | Tamamlandı |  |
| Deprem | `earthquake` | Tamamlandı |  |
| Levha Hareketleri | `plates` | Tamamlandı |  |
| Kayaç Döngüsü | `rockcycle` | Tamamlandı |  |
| Hava Laboratuvarı | `weatherlab` | Tamamlandı |  |
| Sera Etkisi | `greenhouse` | Tamamlandı |  |

### Coğrafya Ve Tarih

| Araç | Kimlik | Durum | Not |
|---|---|---|---|
| Dünya Haritası | `worldmap` | Kısmen | ülke düzeyi var, Türkiye il sınırları yok (açık lisanslı veri gerekir) |
| 3B Dünya | `globe` | Tamamlandı |  |
| Zaman Çizelgesi | `timeline` | Tamamlandı |  |
| Soy Ağacı | `familytree` | Tamamlandı |  |
| Eş Yükselti Eğrileri | `contour` | Tamamlandı |  |
| İklim Grafiği | `climate` | Tamamlandı | Aylık değerler Wikipedia tablolarıyla karşılaştırıldı, yaklaşık |
| Saat Dilimleri | `timezones` | Tamamlandı |  |
| Nüfus Piramidi | `populationpyramid` | Tamamlandı | Başlangıç yaş oranları kaynaktan doğrulanmadı |
| Harita Becerileri | `mapskills` | Tamamlandı |  |
| Ekonomi: Bütçe, Arz Ve Talep | `market` | Tamamlandı |  |

### Dil Ve Okuryazarlık

| Araç | Kimlik | Durum | Not |
|---|---|---|---|
| Hece Ve Ses | `syllables` | Tamamlandı |  |
| Cümle Kurucu | `sentences` | Tamamlandı |  |
| Okuma Hızı | `readingspeed` | Tamamlandı |  |
| Dinle Ve Söyle | `speech` | Tamamlandı | Gerçek mikrofon ve sesle denenmedi |
| El Yazısı Çalışması | `handwriting` | Tamamlandı |  |
| Sınıf Sözlüğü | `dictionary` | Tamamlandı |  |
| Hikâye Çarkı | `storymaker` | Tamamlandı |  |
| Kök Ve Ekler | `wordbuilder` | Tamamlandı |  |
| Noktalama Atölyesi | `punctuation` | Tamamlandı |  |
| Resimli Sözcükler | `picturewords` | Tamamlandı |  |
| İngilizce Zamanlar | `tenses` | Tamamlandı |  |
| Şiir İnceleme | `poetry` | Tamamlandı |  |

### Kodlama Ve Bilişim

| Araç | Kimlik | Durum | Not |
|---|---|---|---|
| Robot Kodlama | `robot` | Tamamlandı | İç içe döngü yok |
| Mantık Kapıları | `logicgates` | Tamamlandı | Telefondan kapılar taşınamaz, yalnızca bağlanır |
| İkilik Sayılar | `binary` | Tamamlandı | Harflerde Ğ, İ, ı, Ş yok |
| Sıralama Algoritmaları | `sortalgo` | Tamamlandı |  |
| Şifreleme | `cipher` | Tamamlandı | Mors sesi dinlenmedi |

### Müzik Ve Sanat

| Araç | Kimlik | Durum | Not |
|---|---|---|---|
| Piyano | `piano` | Tamamlandı | Ses dinlenmedi |
| Nota Okuma | `notereading` | Tamamlandı | Ses dinlenmedi |
| Ritim Makinesi | `rhythm` | Tamamlandı | Ses dinlenmedi |
| Renk Çemberi | `colorwheel` | Tamamlandı |  |
| Simetri Çizimi | `symmetry` | Tamamlandı |  |
| Perspektif Çizimi | `perspective` | Tamamlandı |  |

### Görsel Öğrenme

| Araç | Kimlik | Durum | Not |
|---|---|---|---|
| Zihin Haritası | `mindmap` | Tamamlandı |  |
| Akış Şeması | `flowchart` | Tamamlandı |  |
| Venn Şeması | `venn` | Tamamlandı |  |
| Resim Etiketleme | `imagelabel` | Tamamlandı |  |
| Sıralama | `sequence` | Tamamlandı |  |
| Sınıflandırma | `sorting` | Tamamlandı |  |
| Hikâye Panosu | `story` | Tamamlandı |  |

## Studio (26 araç)

| Araç | Kimlik | Durum | Not |
|---|---|---|---|
| Sınav Stüdyosu | `quiz` | Tamamlandı |  |
| Cevap Kartları | `answercards` | Kısmen | basılı kart ve elle sayım var, kamera taraması yok |
| Çalışma Kâğıdı | `worksheet` | Tamamlandı |  |
| Matematik Alıştırması | `mathsheet` | Tamamlandı |  |
| Okuma Metni | `readingtext` | Tamamlandı |  |
| Sudoku Oluşturucu | `sudoku` | Tamamlandı |  |
| Labirent Oluşturucu | `maze` | Tamamlandı |  |
| Yazı Çalışma Kâğıdı | `writingsheet` | Tamamlandı |  |
| Yazdırılabilir Kartlar | `printcards` | Tamamlandı |  |
| Takım Bilgi Yarışması | `teamquiz` | Tamamlandı |  |
| Hafıza Kartları | `memory` | Tamamlandı |  |
| Yasaklı Kelime | `wordtaboo` | Tamamlandı |  |
| Ben Kimim? | `whoami` | Tamamlandı |  |
| Hazine Avı | `treasure` | Tamamlandı |  |
| Kaçış Odası | `escaperoom` | Tamamlandı |  |
| Matematik Yarışı | `mathrace` | Tamamlandı |  |
| Sertifika Oluşturucu | `certificate` | Tamamlandı |  |
| Ders Planlayıcı | `lessonplanner` | Tamamlandı |  |
| Canlı Sınav | `livequiz` | Tamamlandı | Sunucuda yeni tabloları ister (dağıtımla gelir) |
| Öğrenci Tahtası | `studentboard` | Tamamlandı | Sunucuda yeni tabloları ister (dağıtımla gelir) |
| Çıkış Kartı | `exitticket` | Tamamlandı | Sunucuda yeni tabloları ister (dağıtımla gelir) |
| Soru Kutusu | `questionbox` | Tamamlandı | Sunucuda yeni tabloları ister (dağıtımla gelir) |
| Hızlı Geri Bildirim | `quickfeedback` | Tamamlandı | Sunucuda yeni tabloları ister (dağıtımla gelir) |
| Kelime Bulutu | `wordcloud` | Tamamlandı | Sunucuda yeni tabloları ister (dağıtımla gelir) |
| Materyal Kütüphanesi | `library` | Tamamlandı | Sunucuda yeni tabloları ister (dağıtımla gelir) |
| Yapay Zekâ Asistanı | `aiassistant` | Kısmen | yapıştırılan metinle çalışır; gerçek API çağrısıyla denenmedi, PDF yükleme ve fotoğraftan metin (OCR) yok |

## Yapılmadı

- Şekil tanıma, el yazısı ve matematik ifadesi tanıma.
- Ders tekrar oynatma.
- Cevap kartlarını kamerayla tarama.
- Türkiye il sınırları.
- Yapay zekâ için PDF yükleme ve fotoğraftan metin çıkarma.
- Kelime treni, halat çekme ve bayrak tahmini oyunları.

## Bilinen sınırlar

- Her araç aynı cihazda bir kez açılabilir; iki kopya yan yana durmaz.
- Koyu tema, ekran okuyucu ve gerçek baskı denenmedi; Arapça yalnızca tahta ve bazı araçlarda görüldü.
- Bazı Lab araçları 360 px genişlikte uzun; kaydırmak gerekir.
- Yeni Lab deneylerinin çoğu kendi genişliğinde 570–790 px yüksek; küçük ekranda kaydırmak gerekir.
- Deneyler öğretim modelidir; basitleştirmeler her aracın ayarlarının altında küçük yazıyla yazar.
- 3B modeller WebGL 2 ister; olmayan cihazda düz çizim görünür.
- Omurilik, gövde ve kol bacak sinirleri, böbrek damarları ve akciğer yüzeyi taramadan değil, ders için eklenmiş sadeleştirilmiş şekillerdir.
- Ülke, element, organ ve deney bilgileri bilgiye dayanarak yazıldı; testler tutarlılığı sınar, kaynağı değil. Yayından önce bir öğretmenin gözden geçirmesi iyi olur.
