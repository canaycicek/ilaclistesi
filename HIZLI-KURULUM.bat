@echo off
chcp 65001 >nul
cls
echo ╔════════════════════════════════════════════════════════════╗
echo ║         HIZLI KURULUM - Ilac Dolabi Sistemi              ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo Node.js kurulduktan sonra sistemin calisabilmesi icin
echo YENI bir terminal acmaniz gerekir.
echo.
echo Bu script otomatik olarak:
echo  1. Yeni bir PowerShell penceresi acac ak
echo  2. Bagimliliklari yukleyecek
echo  3. Veritabanini olusturacak
echo  4. Sunucuyu baslatacak
echo.
echo Devam etmek icin bir tusa basin...
pause >nul

REM Yeni PowerShell penceresi ac ve komutlari calistir
powershell -Command "Start-Process powershell -ArgumentList '-NoExit', '-Command', 'cd ''c:\Users\canma\.gemini\antigravity\scratch\İlaç Listesi''; Write-Host ''Bagimliliklari yukleniyor...'' -ForegroundColor Yellow; npm install; if ($LASTEXITCODE -eq 0) { Write-Host ''Veritabani olusturuluyor...'' -ForegroundColor Yellow; node database.js; if ($LASTEXITCODE -eq 0) { Write-Host ''Sunucu baslatiliyor...'' -ForegroundColor Green; npm start } else { Write-Host ''HATA: Veritabani olusturulamadi!'' -ForegroundColor Red; Read-Host ''Devam etmek icin Enter basin'' } } else { Write-Host ''HATA: Bagimliliklari yuklenemedi!'' -ForegroundColor Red; Read-Host ''Devam etmek icin Enter basin'' }' -Verb RunAs"

echo.
echo Yeni bir PowerShell penceresi acildi.
echo Bu pencereyi kapatabilirsiniz.
echo.
pause
