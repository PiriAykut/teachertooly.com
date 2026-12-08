# Google Play'e yüklenecek AAB dosyasını bu bilgisayarda üretir. İmza anahtarı Expo'dan gelir:
#   npx eas-cli credentials -p android
#   -> production -> credentials.json -> "Download credentials from EAS to credentials.json"
$ErrorActionPreference = "Stop"
$app = Split-Path $PSScriptRoot
$credentials = Join-Path $app "credentials.json"
$keytool = if ($env:JAVA_HOME) { Join-Path $env:JAVA_HOME "bin\keytool.exe" } else { "keytool" }

if (-not (Test-Path (Join-Path $app "android"))) { throw "android klasörü yok. Önce: npx expo prebuild -p android" }
if (-not (Test-Path $credentials)) { throw "credentials.json yok. Önce Expo'daki anahtarı indirin: npx eas-cli credentials -p android" }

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

$key = (Get-Content -Raw $credentials | ConvertFrom-Json).android.keystore
# The password goes through the environment, not the command line.
$env:FTT_KEYPASS = $key.keystorePassword
try {
    $sha = & $keytool -list -v -keystore (Join-Path $app $key.keystorePath) -alias $key.keyAlias "-storepass:env" FTT_KEYPASS | Select-String "SHA1:"
} finally {
    Remove-Item Env:FTT_KEYPASS
}
Write-Host ""
Write-Host "Yüklenecek dosya: $(Join-Path $app 'android\app\build\outputs\bundle\release\app-release.aab')" -ForegroundColor Green
Write-Host "Yükleme anahtarının $($sha.Line.Trim())"
