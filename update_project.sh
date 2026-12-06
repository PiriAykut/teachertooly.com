#!/bin/bash

# teachertooly.com sunucusunda çalışır (ifav.app/update_project.sh ile aynı yapı).
# Kullanım: sunucuda ./update_project.sh

APP_DIR=/var/www/teachertooly.com

# Proje dizinine git
cd "$APP_DIR" || exit 1

# Git dizinini güvenli olarak işaretle (gerekiyorsa)
git config --global --add safe.directory "$APP_DIR"

# Eski commit'i al (composer dosyaları değişiklik kontrolü için)
OLD_COMMIT=$(git rev-parse HEAD 2>/dev/null)

# Git güncellemelerini fetch ve reset et
git fetch --all
git reset --hard origin/main

# Yeni commit'i al
NEW_COMMIT=$(git rev-parse HEAD 2>/dev/null)

# composer.json veya composer.lock değiştiyse (ya da vendor yoksa) paketleri kur
if [ ! -d vendor ]; then
    echo "vendor yok, composer install çalıştırılıyor..."
    composer install --no-dev --optimize-autoloader
elif [ -n "$OLD_COMMIT" ] && [ -n "$NEW_COMMIT" ]; then
    if git diff --name-only "$OLD_COMMIT" "$NEW_COMMIT" | grep -q "composer.json\|composer.lock"; then
        echo "composer.json veya composer.lock değişmiş, composer install çalıştırılıyor..."
        composer install --no-dev --optimize-autoloader
    else
        echo "composer dosyaları değişmedi, composer install atlanıyor."
    fi
else
    echo "Commit bilgisi alınamadı, composer dosyaları kontrolü atlandı."
fi

# Ön yüz: public/build depoda gelir. public/sw.js ve workbox-*.js depoya girmez (.gitignore);
# sunucuda node varsa ve sw.js yoksa ya da ön yüz dosyaları değiştiyse derlenir.
FRONT_CHANGED=0
if [ -n "$OLD_COMMIT" ] && [ -n "$NEW_COMMIT" ] && git diff --name-only "$OLD_COMMIT" "$NEW_COMMIT" | grep -q "^resources/\|^package\|^vite.config.js\|^scripts/"; then
    FRONT_CHANGED=1
fi
if [ ! -f public/sw.js ] || [ "$FRONT_CHANGED" = "1" ]; then
    if command -v npm >/dev/null 2>&1; then
        echo "Ön yüz derleniyor..."
        npm ci && npm run build
    else
        echo "UYARI: npm yok; public/sw.js (çevrimdışı çalışma) üretilemedi. Derlemeyi yerelde yapıp public/ içeriğini yükleyin."
    fi
fi

# Bekleyen veritabanı migration'larını uygula (izin düzeltmesinden önce: root'un
# oluşturduğu log dosyaları aşağıdaki chown ile www-data'ya geçer).
php artisan migrate --force

# Dosya izinlerini düzelt (yüklenen PDF'ler storage/app/private/pair altında durur)
sudo chown -R www-data:www-data "$APP_DIR/storage"
sudo chmod -R 775 "$APP_DIR/storage"

sudo chown -R www-data:www-data "$APP_DIR/bootstrap"
sudo chmod -R 775 "$APP_DIR/bootstrap"

# Scriptin kendisini çalıştırılabilir yap
chmod +x "$APP_DIR/update_project.sh"

php artisan optimize:clear

# Yapılandırma, rota ve görünüm önbelleği (yayın için)
php artisan config:cache
php artisan route:cache
php artisan view:cache

# WebSocket eşitleme (Yönetim > Eşitleme: WebSocket) kullanılıyorsa servisi yeniden başlat.
# Servis adı sunucuya göre değişir; varsa açın:
# sudo systemctl restart ftt-socket

echo "Güncelleme tamamlandı!"
