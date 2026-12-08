# Google Play'e yüklenecek AAB dosyasını üretir. İlk çalıştırmada yükleme anahtarını da
# oluşturur ve şifresini size sorar.
$ErrorActionPreference = "Stop"
$app = Split-Path $PSScriptRoot
$dir = Join-Path $app "keystore"
$key = Join-Path $dir "upload.keystore"
$secret = Join-Path $dir "password.txt"
$keytool = if ($env:JAVA_HOME) { Join-Path $env:JAVA_HOME "bin\keytool.exe" } else { "keytool" }

if (-not (Test-Path (Join-Path $app "android"))) { throw "android klasörü yok. Önce: npx expo prebuild -p android" }

if (-not (Test-Path $key)) {
    $first = Read-Host "Yeni yükleme anahtarı için şifre (en az 6 karakter, Türkçe harf olmadan)" -MaskInput
    $again = Read-Host "Aynı şifre tekrar" -MaskInput
    if ($first -cne $again) { throw "Şifreler aynı değil." }
    if ($first.Length -lt 6 -or $first -cmatch "[^\x21-\x7E]") { throw "En az 6 karakter olmalı; boşluk ve Türkçe harf olmamalı." }
    New-Item -ItemType Directory -Force $dir | Out-Null
    # The password goes through the environment, not the command line.
    $env:FTT_KEYPASS = $first
    try {
        & $keytool -genkeypair -keystore $key -storetype PKCS12 -alias upload -keyalg RSA -keysize 2048 -validity 10000 `
            -dname "CN=TeacherTooly, O=NoktaParantez" "-storepass:env" FTT_KEYPASS "-keypass:env" FTT_KEYPASS
        if ($LASTEXITCODE) { throw "Anahtar oluşturulamadı." }
    } finally {
        Remove-Item Env:FTT_KEYPASS
    }
    Set-Content -Path $secret -Value $first -NoNewline
    Write-Host "Anahtar oluşturuldu: $dir"
    Write-Host "Bu klasörü ve şifreyi güvenli bir yere yedekleyin; git'e girmez." -ForegroundColor Yellow
}

$env:EXPO_PUBLIC_API_URL = "https://teachertooly.com"
$env:NODE_ENV = "production"
$stale = Join-Path $app "android\app\build\generated\assets"
if (Test-Path $stale) { Remove-Item -Recurse -Force $stale }
Push-Location (Join-Path $app "android")
try {
    # 32 bit ARM does not build from this folder (ninja), so the bundle is 64 bit only.
    & .\gradlew.bat bundleRelease "-PreactNativeArchitectures=arm64-v8a"
    if ($LASTEXITCODE) { throw "Derleme başarısız." }
} finally {
    Pop-Location
}

$env:FTT_KEYPASS = (Get-Content -Raw $secret).Trim()
try {
    $sha = & $keytool -list -v -keystore $key -alias upload "-storepass:env" FTT_KEYPASS | Select-String "SHA1:"
} finally {
    Remove-Item Env:FTT_KEYPASS
}
Write-Host ""
Write-Host "Yüklenecek dosya: $(Join-Path $app 'android\app\build\outputs\bundle\release\app-release.aab')" -ForegroundColor Green
Write-Host "Yükleme anahtarının $($sha.Line.Trim())"
