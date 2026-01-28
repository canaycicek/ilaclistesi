@echo off
chcp 65001 >nul
cls

echo ╔════════════════════════════════════════════════════════════╗
echo ║   ILK KURULUM - Bagimliliklari Yukle ve Veritabani Olustur║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo Bu dosyayi sadece BIR KEZ calistirin!
echo.
echo Yapilacaklar:
echo  [1] Node modulleri yuklenecek (2-3 dakika)
echo  [2] Veritabani olusturulacak
echo  [3] Ornek Excel dosyasi olusturulacak
echo.
pause

REM Tam yolu kullan
set "NODEJS=C:\Program Files\nodejs"
set "PATH=%NODEJS%;%PATH%"

echo.
echo ════════════════════════════════════════════════════════════
echo [1/3] BAGIMLILIKLARI YUKLENIYOR...
echo (Bu islem 2-3 dakika surebilir, lutfen BEKLEYIN!)
echo ════════════════════════════════════════════════════════════
echo.

"%NODEJS%\npm.cmd" install

if %errorlevel% neq 0 (
    echo.
    echo [HATA] Bagimliliklari yuklenemedi!
    echo.
    echo Lutfen:
    echo 1. Internete bagli oldugunuzdan emin olun
    echo 2. Antivirüs yazilimini gecici olarak kapatmayi deneyin
    echo 3. Yonetici olarak calistirmayi deneyin (Sag tik - Yonetici olarak calistir)
    echo.
    pause
    exit /b 1
)

echo.
echo [OK] Bagimliliklari basariyla yuklendi!
echo.

echo ════════════════════════════════════════════════════════════
echo [2/3] VERITABANI OLUSTURULUYOR...
echo ════════════════════════════════════════════════════════════
echo.

"%NODEJS%\node.exe" database.js

if %errorlevel% neq 0 (
    echo.
    echo [HATA] Veritabani olusturulamadi!
    pause
    exit /b 1
)

echo.
echo [OK] Veritabani basariyla olusturuldu!
echo.

echo ════════════════════════════════════════════════════════════
echo [3/3] ORNEK EXCEL OLUSTURULUYOR...
echo ════════════════════════════════════════════════════════════
echo.

if exist "sample-data\create-sample-excel.js" (
    "%NODEJS%\node.exe" sample-data\create-sample-excel.js
    echo [OK] Ornek Excel olusturuldu!
) else (
    echo [UYARI] Ornek Excel scripti bulunamadi, atlanıyor...
)

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║              KURULUM TAMAMLANDI!                          ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo Artik sistemі baslatabilirsiniz.
echo.
echo Sunucu baslatmak icin:
echo    SUNUCU-BASLAT.bat dosyasina cift tiklayın
echo.
pause
