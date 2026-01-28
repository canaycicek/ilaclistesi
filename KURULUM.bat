@echo off
chcp 65001 >nul
cls
echo ╔════════════════════════════════════════════════════════════╗
echo ║     BASIT KURULUM - Ilac Dolabi Yonetim Sistemi          ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo Bu script CMD kullanarak kuracak (PowerShell degil)
echo.

REM PATH'e Node.js ekle
set "PATH=%PATH%;C:\Program Files\nodejs\"

echo [1/4] Node.js kontrol ediliyor...
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [HATA] Node.js bulunamadi!
    echo Lutfen Node.js yukleyin: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

node --version
echo [OK] Node.js bulundu!
echo.

echo [2/4] Bagimliliklari yukleniyor...
echo (Bu 2-3 dakika surebilir, lutfen bekleyin...)
echo.

call npm install

if %errorlevel% neq 0 (
    echo.
    echo [HATA] Bagimliliklari yuklenemedi!
    echo.
    echo Lutfen YENI bir CMD penceresi acin (Yonetici olarak) ve tekrar deneyin.
    echo.
    pause
    exit /b 1
)

echo.
echo [OK] Bagimliliklari yuklendi!
echo.

echo [3/4] Veritabani olusturuluyor...

call node database.js

if %errorlevel% neq 0 (
    echo.
    echo [HATA] Veritabani olusturulamadi!
    echo.
    pause
    exit /b 1
)

echo [OK] Veritabani olusturuldu!
echo.

echo [4/4] Ornek Excel dosyasi olusturuluyor...
if exist "sample-data\create-sample-excel.js" (
    call node sample-data\create-sample-excel.js
)
echo.

echo ╔════════════════════════════════════════════════════════════╗
echo ║                 KURULUM TAMAMLANDI!                       ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo Simdi sunucuyu baslatmak icin herhangi bir tusa basin...
pause >nul

cls
echo ╔════════════════════════════════════════════════════════════╗
echo ║              SUNUCU BASLATILIYOR...                       ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo Tarayicinizda acmak icin:
echo.
echo    http://localhost:3000
echo.
echo Giris bilgileri:
echo    Kullanici: doktor
echo    Sifre:     doktor123
echo.
echo Durdurmak icin CTRL+C basin
echo ════════════════════════════════════════════════════════════
echo.

call npm start
