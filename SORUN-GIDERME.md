# ⚠️ İLK KURULUM SORUNU - ÇÖZÜM

## Sorun Ne?

Node.js yeni kurulduğunda, Windows PATH ortam değişkenini güncellemek için terminal/PowerShell'in **yeniden açılması gerekir**.

## ✅ HIZLI ÇÖZÜM (Önerilen)

###  **HIZLI-KURULUM.bat** dosyasına çift tıklayın

Bu dosya:
- ✅ Otomatik olarak yeni bir PowerShell açar
- ✅ Bağımlılıkları yükler
- ✅ Veritabanını oluşturur  
- ✅ Sunucuyu başlatır

---

## 📝 Alternatif: Manuel Çözüm

### 1. YENİ Bir PowerShell Açın

**Yöntem 1:**
- Windows tuşu basın
- "PowerShell" yazın
- **Sağ tık** → "Yönetici olarak çalıştır"

**Yöntem 2:**
- `Win + X` tuşlarına basın
- "Windows PowerShell (Yönetici)" seçin

### 2. Proje Klasörüne Gidin

```powershell
cd "c:\Users\canma\.gemini\antigravity\scratch\İlaç Listesi"
```

### 3. Bağımlılıkları Yükleyin

```powershell
npm install
```

⏱️ Bu işlem 2-3 dakika sürebilir. Bekleyin...

### 4. Veritabanını Oluşturun

```powershell
node database.js
```

✅ "Veritabanı başarıyla başlatıldı" mesajını görmelisiniz.

### 5. Sunucuyu Başlatın

```powershell
npm start
```

### 6. Tarayıcıda Açın

```
http://localhost:3000
```

**Giriş:**
- Kullanıcı: `doktor`
- Şifre: `doktor123`

---

## 🎯 Bundan Sonra

Artık **START.bat** dosyası sorunsuz çalışacaktır! 

Her seferinde START.bat'a çift tıklayarak sistemi başlatabilirsiniz.

---

## 🆘 Hala Sorun mu Var?

Eğer hala hata alıyorsanız:

1. **Node.js'in kurulu olduğundan emin olun:**
   ```powershell
   node --version
   ```
   Sonuç: `v24.13.0` görmelisiniz

2. **npm'in çalıştığından emin olun:**
   ```powershell
   npm --version
   ```

3. **Tüm pencereleri kapatıp bilgisayarı yeniden başlatın**
   - Bazen en basit çözüm bu!

4. **Detaylı hata mesajını kontrol edin**
   - Hata mesajını tam olarak okuyun
   - İnternette aratın veya bana gönderin

---

## 💡 İpucu

Sistemin her zaman çalışır durumda olması için:

### Windows Başlangıcında Otomatik Başlat

1. `Win + R` → `shell:startup` yazın
2. **START.bat** dosyasının kısayolunu bu klasöre taşıyın
3. Bilgisayar her açıldığında sistem otomatik başlayacak

---

**İyi kullanımlar!** 💊
