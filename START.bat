@echo off
chcp 65001 >nul
echo ====================================
echo Ilac Dolabi Yonetim Sistemi
echo ====================================
echo.

REM PATH'i yenile (Node.js kurulumundan sonra)
set "PATH=%PATH%;C:\Program Files\nodejs\"

REM Node.js kontrol et
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [HATA] Node.js yuklu degil veya PATH'de degil!
    echo.
    echo Lutfen:
    echo 1. Node.js yukleyin: https://nodejs.org/
    echo 2. Bu pencereyi kapatip YENI bir PowerShell/CMD acin
    echo 3. Tekrar START.bat dosyasina tiklayın
    echo.
    pause
    exit /b 1
)

echo [OK] Node.js bulundu: 
node --version
echo.

REM node_modules var mi kontrol et
if not exist "node_modules" (
    echo [1/3] Bagimliliklari yukleniyor...
    echo (Bu islem ilk seferde 2-3 dakika surebilir)
    echo.
    call npm install
    if %errorlevel% neq 0 (
        echo.
        echo [HATA] Bagimliliklari yuklerken hata olustu!
        echo.
        echo Cozum:
        echo 1. Bu pencereyi kapatın
        echo 2. YENI bir PowerShell acin (Sag tik - Yonetici olarak calistir)
        echo 3. Proje klasorune gidin:
        echo    cd "c:\Users\canma\.gemini\antigravity\scratch\Ilaç Listesi"
        echo 4. npm install komutunu calistirin
        echo.
        pause
        exit /b 1
    )
    echo [OK] Bagimliliklari yuklendi!
) else (
    echo [1/3] Bagimliliklari zaten yuklu.
)

echo.

REM Veritabani var mi kontrol et
if not exist "database.sqlite" (
    echo [2/3] Veritabani olusturuluyor...
    node database.js
    if %errorlevel% neq 0 (
        echo.
        echo [HATA] Veritabani olusturulamadi!
        pause
        exit /b 1
    )
    echo [OK] Veritabani olusturuldu!
) else (
    echo [2/3] Veritabani zaten mevcut.
)

echo.
echo [3/3] Tum hazirliklar tamam!
echo.
echo ====================================
echo Sunucu baslatiliyor...
echo ====================================
echo.
echo Tarayicinizda acmak icin:
echo http://localhost:3000
echo.
echo Kullanici: doktor
echo Sifre: doktor123
echo.
echo Durdurmak icin CTRL+C basin
echo ====================================
echo.

npm start
