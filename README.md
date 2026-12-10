# TeacherTooly (teachertooly.com)

Tek proje: Laravel (API + sayfalar) ve tarayıcıda çalışan React (`resources/js`).

- Geliştirme: `php artisan serve` ve ayrı bir terminalde `npm run dev`; site http://127.0.0.1:8000.
- Yayın: `composer install --no-dev`, `npm ci`, `npm run build`, `php artisan migrate --force`; web kökü `public/`. `.env` içinde `APP_ENV=production`, `SEO_URL`, `FTT_SITE_URL`, `FTT_ALLOWED_ORIGINS`.
- SEO: sayfa etiketleri `config/seo.php`, schema.org ve site haritası `SiteController`, araç sayfaları `/tools`. Araç metinleri uygulamanın İngilizce metinlerinden üretilir (`scripts/seo-data.mjs`).
- Adresler: `/` tanıtım sayfası (Blade, `?lang=`), `/board` akıllı tahta (React). Eski `/about` ve `/smartboard` bunlara yönlenir.
- Aşağıdaki API notlarında geçen adresler aynı alan adındaki `/api` altındadır.

# api.teachertooly.com

teachertooly.com için hesap, sınıf listeleri, eşitleme, Pro planı, kullanım kayıtları ve yönetim analizleri servisi. Laravel 13, Sanctum, PHP 8.3.

## Kod düzeni (ifav ile aynı)

| Yol | Görev |
| --- | --- |
| `routes/api/<alan>.php` | `POST /{slug}` → ilgili controller |
| `app/Http/Controllers/Api/<Alan>Controller.php` | `run()`: adresin son parçasını `api_<işlem>` metoduna yönlendirir |
| `app/Code/Repositories/<Alan>Class.php` | İş kuralları; her `api_` metodu `ResultClass` döner |
| `app/Code/Tools/` | `Read` (istek okuma), `ResultClass`, `General` |
| `app/Http/Middleware/Project/` | `ProjectAuth`, `ProjectAdmin` |
| `app/Models/` | `auth/Users`, `Documents`, `Classrooms`, `Students` |

Yeni uç eklemek için ilgili `<Alan>Class` içine `api_<işlem>` metodu yazmak yeterlidir.

ifav'dan bilerek alınmayanlar: `Read` içindeki `eval` ve kelime silme, `ProjectSecurity` içerik temizliği (eşitlenen veriyi ve öğrenci adlarını bozar), veritabanı tabanlı çeviri (`message` bir koddur, metne site çevirir).

## İstek ve yanıt

Her uç `POST /api/<alan>/<işlem>`, gövde JSON (`GET /api/health` hariç). Oturum: `Authorization: Bearer <token>`.

```json
{ "status": false, "message": "wrong_login", "data": null }
```

- İş hataları HTTP 200 ile döner.
- Oturum yoksa ya da bitmişse yanıtta `relogin: true` bulunur.
- Hız sınırı aşılırsa HTTP 429 döner.

| Uç | Gövde | `data` |
| --- | --- | --- |
| `auth/register` | `email, password, name?, locale?, device?` | `token, user` |
| `auth/login` | `email, password, device?` | `token, user` |
| `auth/forgot` | `email, locale?` | |
| `auth/reset` | `email, token, password` | `token, user` |
| `authprivate/logout` | | |
| `profile/info`, `profile/pro_request` | | `user` |
| `profile/save` | `name?, locale?` | `user` |
| `profile/password` | `current_password, password` | |
| `profile/email` | `email, current_password` | `user` |
| `profile/delete` | | |
| `classes/list` | | `classes, active, version` |
| `classes/save` | `classes: [{id, name, names}], active` | `classes, active, version` |
| `sync/list` | | `documents` |
| `sync/get`, `sync/delete` | `key` | `document` (get) |
| `sync/save` | `key, data, encrypted?, base_version?` | `document` |
| `contact/send` (oturumsuz) | `name, email, subject, message, locale?, website` (boş kalmalı) | |
| `admin/messages` | `status?: new\|open\|answered\|closed, search?, page?` | `messages, page, pages, found, stats` |
| `admin/message` | `id` (yeni mesajı okundu yapar) | `message` |
| `admin/message_reply` | `id, body` | `message` |
| `admin/message_status` | `id, status` | `message` |
| `admin/message_delete` | `id` | |
| `admin/users` | `search?, plan?: pro\|free\|requested\|admin, sort?, page?` | `users, page, pages, found, stats` |
| `admin/user_add` | `email, password, name?, plan?, pro_until?, locale?` | `user` |
| `admin/user_plan` | `id, plan, pro_until?` | `user` |
| `admin/user_password` | `id, password` | `user` |
| `admin/user_role` | `id, is_admin` | `user` |
| `admin/licenses` | `state?: active\|expiring\|expired\|cancelled, search?, page?` | `licenses, page, pages, found, stats` |
| `admin/license_cancel` | `id` | |
| `admin/user_signout`, `admin/user_delete` | `id` | `user` (signout) |
| `track/events` (oturumsuz da) | `visitor_id, session_id, timezone?, langcode?, screen?, referrer?, events: [{uid, tool, event: open|close|view, at, duration?}]` | `accepted` |
| `admin/dashboard` | `from?, to?, audience?: all|guest|user, tool?, country?` | toplamlar, günlük, araçlar, ülke, şehir, cihaz, saat |
| `analytics/summary` | `from?, to?` | `unit, totals, previous, series, tools, hours, devices, year, classroom` |
| `analytics/history` | `from?, to?` | `items` |
| `analytics/history_add` | `items: [{uid, tool, kind, name, link?, file?, at}]` | |
| `analytics/history_delete` | `item` ya da `all: true` | |
| `admin/logs` | aynı süzgeçler + `search?, page?, export?` | `logs, page, pages, found` |
| `admin/tools`, `admin/tool_save`, `admin/tool_delete` | `id?, code, name, category?, description?` | `tools` |
| `subscriptionhook/plan` + `X-FTT-Secret` | `email, plan, pro_until?` | `user` |
| `pair/info`, `pair/create` | `device_id, secret, title?` | `room` |
| `pair/join` | `device_id, secret, code, title?` | `room` |
| `pair/rename` | `device_id, secret, id, title` | `room` |
| `pair/remove`, `pair/new_code` (yalnızca kod sahibi) | `device_id, secret, id?` | `room` |
| `pair/leave` | `device_id, secret` | `room` (boş) |
| `pair/upload` (multipart) | `device_id, secret, file` (PDF, en çok 25 MB) | `file` |
| `pair/file` | `device_id, secret, file` | PDF'in kendisi |
| `pair/sync` | `device_id, secret, since, all?, changes: [{key, value\|null}]` | `seq, more, now, changes` |

Hata kodları: `login_required`, `forbidden`, `invalid_action`, `bad_request`, `bad_email`, `weak_password`, `email_taken`, `wrong_login`, `wrong_password`, `bad_link`, `bad_key`, `not_found`, `conflict`, `pro_required`, `too_large`, `too_many`, `is_admin`, `code_taken`, `mail_failed`, `own_account`, `bad_code`, `room_full`, `not_paired`, `bad_file`, `failed`.

Yüklenen PDF'ler `storage/app/private/pair/<oda>` altındadır ve oda silinince silinir. Sunucuda PHP `upload_max_filesize` en az `25M`, `post_max_size` en az `28M` olmalı (`public/.user.ini`; nginx'te ayrıca `client_max_body_size 28M`).

Plan her değiştiğinde (panel, ödeme kancası, `ftt:plan`) `licenses` tablosuna kayıt düşer: önceki lisans kapanır, Pro ise yenisi açılır. Yönetici `admin/user_add` içinde `is_admin` ile ya da `admin/user_role` ile tanımlanır; kimse kendi yetkisini kaldıramaz. İlk yönetici `ftt:admin` komutuyla yapılır.

**Yönetim paneli uygulamadan ayrıdır:** `/admin` kendi sayfasını ve paketini (`resources/js/admin.jsx`) yükler; içinde tahta, ziyaret kaydı, eşleştirme, reklam ve Google girişi yoktur. Kendi giriş ekranı vardır (`adminauth/login`, yalnız e-posta ve şifre; 10 dakikada 5 deneme). Aldığı anahtar 12 saat geçerlidir, yalnız `admin/*` adreslerinde çalışır; uygulamanın anahtarı da panelde çalışmaz. Girişler ve reddedilen denemeler log dosyasına yazılır. Yönetici kendi şifresini paneldeki **Profil** penceresinden değiştirir (`admin/password {current_password, password}`); diğer oturumları kapanır.

Yeni bir hesap açıldığında (kayıt formu, Google ya da panelden ekleme) etkin yöneticilerin her birine e-posta gider (`NewUserNotice`).

**İletişim:** tahtadaki zarf düğmesinden girişsiz de yazılır (`contact/send`). Giriş yapmışken yazılan mesaj hesaba bağlanır; kullanıcı durumunu ve yanıtları `contact/mine` ile görür. Her yeni mesaj yöneticilere e-postayla gider.

**Analizler:** Bugün, dün, bu hafta, bu ay, bu yıl, son 7/30/90 gün ya da iki tarih arası. Tek gün saat saat, üç aya kadar gün gün, daha uzunu ay ay çizilir. `admin/dashboard` kullanımın yanında yeni hesap, mesaj, yanıt, lisans ve eşleşen cihazları da sayar (`activity`). `{user: id}` ile tek bir hesap izlenir; panelde kullanıcıya tıklamak ayrıntılarını açar (`admin/user_detail`).

## Kurumsal REST API (`/api/v1`)

Kurumsal paketin sahibi profilindeki **REST API** kartından anahtar üretir (en çok 5; `orders/keys`, `orders/key_add {name}`, `orders/key_delete {id}`). Anahtar `Authorization: Bearer ttk_…` ile gönderilir ve pakette yeri olan tüm öğretmenlerin verisine erişir. Paket bitince 403 döner, yenilenince aynı anahtar çalışır. Sunucuda yalnızca anahtarın özeti tutulur (`api_keys`).

| Uç | İş |
| --- | --- |
| `GET teachers`, `GET classes` | paketteki öğretmenler ve sınıfları |
| `GET`, `PUT teachers/{id}/classes/{sınıf}` | sınıf ve öğrencileri; PUT yoksa oluşturur |
| `GET`, `PUT teachers/{id}/classes/{sınıf}/students` | öğrenci listesi |
| `GET attendance`, `GET analytics` | yoklama kayıtları ve toplamlar |

Hatalar HTTP koduyla döner (401, 403, 404, 422, 429). Kullanıcıya dönük dokümantasyon `/api-docs` (`?lang=tr`), dosyası `resources/views/api-docs.blade.php`; uçlar değişince güncellenmeli.

## İletişim formu

- Tanıtım sayfasındaki form `contact_messages` tablosuna yazılır; etkin her yöneticiye ayrı bir e-posta gider (yanıt adresi gönderen kişidir). E-posta gitmese de mesaj kayıtlı kalır, hata günlüğe düşer.
- Yönetim panelinde **Mesajlar** sekmesi (`/admin?tab=messages`): okuma, e-postayla yanıtlama, kapatma, silme. Posta gönderilemezse yanıt kaydedilmez.
- Hız sınırı: IP başına 10 dakikada 5, günde 30 mesaj.
- E-posta için `.env` içinde `MAIL_*` ayarlanmalı (`MAIL_MAILER=log` yalnızca günlüğe yazar) ve en az bir yönetici olmalı.

## Sunucu sorunları ve local-first

- Uygulama local-first'tür: tahta `IndexedDB`'de (`boardStore.js`), ayarlar ve listeler `localStorage`'da durur. Sunucu kapalıyken ya da hata verirken öğretmen çalışmaya devam eder, değişiklikler cihazda bekler ve sunucu düzelince eşitlenir. Bu yapı korunmalıdır: hiçbir ekran sunucu yanıtını beklemeden çalışmaz hale getirilmemeli.
- Sunucuda bir hata oluşunca (yakalanan `General::error_message` ya da yakalanmayan istisna) yöneticilere e-posta gider (`AppCodeServicesProblemAlert`). Aynı sorun için en çok 30 dakikada bir, toplamda saatte en çok 6 e-posta (`FTT_ALERT_MINUTES`, `FTT_ALERT_PER_HOUR`). Veritabanı çökmüşse yöneticiler okunamayacağı için `FTT_ALERT_EMAILS` adresleri de alır. Sayaç dosyada tutulur (`FTT_ALERT_CACHE=file`). E-posta gönderilemese bile istek etkilenmez; ayrıntı yalnızca günlüğe yazılır, e-postada SQL ve değerleri yer almaz.

## Cihaz eşleştirme

- Her eşleşmenin 8 haneli, tekil bir kodu vardır; sitede QR olarak `/pair?code=…` adresini taşır. En çok 20 cihaz bağlanır. Giriş gerekmez; girişli kullanıcının eşleşmesi hesabında hatırlanır.
- Cihaz kendini `device_id` + `secret` ile tanıtır (sunucuda yalnızca özeti tutulur).
- Kod sahibi cihaz silebilir, ad değiştirebilir, yeni kod alabilir (diğer tüm bağlantılar düşer). Kod sahibi ayrılırsa eşleşme silinir.
- Site değişikliği yapıldığı anda `pair/sync` ile gönderir. Almak için yoklamada kullanım sırasında 0,4 saniyede, boştayken saniyede (sekme gizliyken 5 saniyede) bir sorar; WebSocket seçiliyse sunucu haber verir. Ortak ekran anahtar/değer kayıtlarıdır; aynı kayıtta son yazan kazanır.
- Değerler şifreli saklanır (`APP_KEY`). Kayıt başına en çok 1,5 MB, eşleşme başına 3000 kayıt.
- Hız sınırı: `join` IP başına dakikada 10; diğerleri cihaz başına 600, IP başına 6000.
- 90 gün kullanılmayan eşleşmeler zamanlanmış görevle silinir (cron gerekir).

### Eşitleme yöntemi: yoklama ya da WebSocket

Yönetici panelinde **Eşitleme** sekmesinden seçilir (`admin/sync_settings`, `admin/sync_settings_save {method: polling|websocket}`). Varsayılan yoklamadır.

- WebSocket için `php artisan ftt:socket` sürekli çalışmalıdır (yayında systemd/supervisor). Harici paket gerekmez.
- Soket veri taşımaz, yalnızca "yeni değişiklik var" der; veri yine `pair/sync` ile gider. Soket kapalıysa cihazlar yoklamaya döner.
- Ayarlar: `FTT_SOCKET_HOST`, `FTT_SOCKET_PORT` (8090), `FTT_SOCKET_URL` (yayında `wss://…`; web sunucusu TLS'i sonlandırıp bu porta iletir). `Origin`, `FTT_ALLOWED_ORIGINS` ile denetlenir. Aynı anda en çok 200 bağlantı.
- Hız sınırı sayaçları veritabanında değil dosyada tutulur (`CACHE_LIMITER`, varsayılan `file`).


#### İnternet üzerinden hızlı eşitleme

Cihazların aynı ağda olması gerekmez; her şey API üzerinden geçer. Hız için:

- API ile veritabanı aynı sunucuda (ya da aynı veri merkezinde) olmalı: her istek birkaç sorgu yapar.
- Site ve API HTTPS olmalı; `FTT_ALLOWED_ORIGINS` ve `FTT_SITE_URL` canlı adresleri taşımalı.
- `php artisan ftt:socket` systemd/supervisor ile çalışmalı, web sunucusu `wss://` bağlantısını 8090'a iletmeli (`FTT_SOCKET_URL`), yönetici panelinde WebSocket seçilmeli.
- PHP'de OPcache açık olmalı.

## Öğretmen analizleri

`/profile/analytics`: öğretmenin kendi araç kullanımı (gün, ay, yıl ya da iki tarih arası), sınıf rakamları ve kullandığı video, sayfa ve dosyaların geçmişi. Geçmiş (`tool_history`) yalnızca girişli kullanıcıda tutulur; sunucuda yalnızca ad ve bağlantı vardır (şifreli), dosyanın kendisi cihazda kalır. Öğretmen başına en yeni 3000 kayıt saklanır.

## Kullanım kayıtları

- Her ziyaret ve araç açma/kapama `usage_logs` tablosuna yazılır (girişli ve girişsiz). Araca yazılan içerik bu kayda girmez.
- Tanımsız araç kodu `tools` tablosuna otomatik eklenir (en çok 300); yönetim panelinden adlandırılır.
- Konum sırası: CDN başlıkları (`FTT_GEO_HEADERS=true`, yalnızca Cloudflare arkasında), `storage/app/GeoLite2-City.mmdb` (MaxMind'den ayrıca indirilir), yoksa saat diliminden yalnızca ülke. IP'ler dış servise gönderilmez.
- Kayıtlar IP içerir: `FTT_LOG_DAYS` (365) günden eskileri `ftt:prune-logs` siler. Bunun için sunucuda cron gerekir: `* * * * * php artisan schedule:run`.
- Lisans süre takibi (`ftt:licenses`, saatte bir) aynı cron ile çalışır: bitişten 7 gün ve 1 gün önce hatırlatma, bitişte ücretsiz plana geçiş ve bildirim e-postası.
- KVKK/GDPR: sitede IP ve kullanım kaydı tutulduğunu anlatan bir gizlilik bildirimi yayınlanmalı.
- Raporlardaki gün sınırları UTC'dir.

## Kurulum (yerel)

```bash
composer install
cp .env.example .env      # DB_* satırlarına MySQL bilgilerini yazın
php artisan key:generate
php artisan migrate
php artisan serve
php artisan test
```

Her şey tek bir MySQL veritabanında çalışır (SQLite yok, ayrı test veritabanı yok). `php artisan test` aynı veritabanında yalnızca `test_` önekli tabloları kullanır (`phpunit.xml`: `DB_PREFIX=test_`); gerçek tablolara dokunmaz. Her test sonunda geri alınır; `migrate:fresh` hiç çalıştırılmaz. `test_` tabloları ilk koşuda oluşur; istenirse silinebilir.

Sitede `.env.local` içine `VITE_API_URL=http://127.0.0.1:8000` yazın.

## Yayın

1. PHP 8.3+, MySQL; alan adının kök klasörü `public` olmalı.
2. `composer install --no-dev --optimize-autoloader`
3. `.env`: `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, `DB_*`, `MAIL_*`, `FTT_*`
4. `php artisan key:generate` (**yalnızca ilk kurulumda**), `php artisan migrate --force`, `php artisan config:cache`, `php artisan route:cache`
5. Kontrol: `/api/health`
6. Sitede (Vercel) `VITE_API_URL` değerini bu adrese ayarlayın.

Cloudflare adresleri kendiliğinden güvenilir sayılır. Başka bir vekil sunucu ya da CDN kullanılacaksa güvenilen vekiller `TRUSTED_PROXIES` ile tanımlanmalı; aksi halde IP bazlı hız sınırı tüm kullanıcılar için ortak olur.

**`APP_KEY` yedeklenmeli.** Öğrenci adları bu anahtarla şifreli saklanır; anahtar kaybolur ya da değişirse okunamaz. Bu sunucu tarafı şifrelemedir, uçtan uca değildir.

## Komutlar

```bash
php artisan ftt:admin siz@ornek.com            # yönetici yap, hesap yoksa açar (--remove ile geri al)
php artisan ftt:admin siz@ornek.com --password # panel şifresini belirle
php artisan ftt:plan ogretmen@okul.com pro --until=2027-12-31
php artisan ftt:prune-logs --days=365
```
