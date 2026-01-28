@echo off
chcp 65001 >nul
cls

echo ╔════════════════════════════════════════════════════════════╗
echo ║         SUNUCU BASLAT - Ilac Dolabi Sistemi              ║
echo ╚════════════════════════════════════════════════════════════╝
echo.

REM Tam yolu kullan
set "NODEJS=C:\Program Files\nodejs"
set "PATH=%NODEJS%;%PATH%"

echo Sunucu baslatiliyor...
echo.
echo Tarayicinizda acmak icin:
echo    http://localhost:3000
echo.
echo Giris bilgileri:
echo    Kullanici: doktor
echo    Sifre:     doktor123
echo.
echo Durdurmak icin CTRL+C basin
echo ════════════════════════════════════════════════════════════
echo.

"%NODEJS%\node.exe" server.js

if %errorlevel% neq 0 (
    echo.
    echo [HATA] Sunucu baslatılamadi!
    echo.
    echo Olasi nedenler:
    echo 1. Bagimliliklari henuz yuklenmemis olabilir
    echo 2. Port 3000 zaten kullaniliyor olabilir
    echo.
    echo Cozum: ONCE-BU-CALISTIR.bat dosyasini calistirin
    echo.
    pause
)
