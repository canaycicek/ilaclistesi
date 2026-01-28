# İlaç Dolabı Yönetim Sistemi 💊

Şirket revirlerinde kullanılmak üzere geliştirilmiş, modern ve kullanıcı dostu ilaç stok yönetim sistemi.

## 🌟 Özellikler

### ✅ Temel Özellikler
- **Excel Entegrasyonu**: Excel dosyası yükleme ve indirme
- **Akıllı Stok Yönetimi**: Kutu ve ilaç bazında stok takibi
- **Otomatik Kontroller**: Günlük SKT ve stok kontrolü
- **Bildirim Sistemi**: Web ve e-posta bildirimleri
- **Modern Arayüz**: Responsive, dark mode destekli tasarım
- **Güvenli Giriş**: Session tabanlı kullanıcı doğrulama

### 📊 Dashboard
- Toplam ilaç sayısı
- Toplam ilaç adedi
- SKT yaklaşan ilaç sayısı
- Kritik stok uyarıları

### 🔍 Arama ve Filtreleme
- İlaç adına göre arama
- Durum bazlı filtreleme (Normal, SKT Yaklaşıyor, Kritik Stok)
- Gerçek zamanlı güncelleme

## 🚀 Kurulum

### Gereksinimler
- Node.js (v16 veya üzeri)
- NPM veya Yarn

### Adımlar

1. **Bağımlılıkları Yükleyin**
```bash
npm install
```

2. **Ortam Değişkenlerini Ayarlayın** (Opsiyonel)
```bash
# .env dosyasını düzenleyin
# E-posta bildirimleri için SMTP ayarlarını yapılandırın
```

3. **Sunucuyu Başlatın**
```bash
npm start
```

Geliştirme modunda (otomatik yeniden başlatma):
```bash
npm run dev
```

4. **Tarayıcıda Açın**
```
Yerel: http://localhost:3000
Ağ:   http://[BİLGİSAYARINIZIN-IP]:3000
```

## 🔐 Giriş Bilgileri

**Varsayılan Kullanıcı:**
- Kullanıcı adı: `doktor`
- Şifre: `doktor123`

> ⚠️ **ÖNEMLİ**: Üretim ortamında mutlaka şifreyi değiştirin!

## 📁 Excel Dosya Formatı

Excel dosyanız şu sütunlara sahip olmalıdır:

| İlacın Adı | Kutu Adeti | Kutunun İçindeki İlaç Adedi | Son Kullanma Tarihi |
|------------|------------|----------------------------|-------------------|
| Parasetamol | 5 | 20 | 2026-12-31 |
| Aspirin | 3 | 30 | 2026-06-15 |

**Not**: Örnek Excel dosyası `sample-data/ornek-ilac-listesi.xlsx` dosyasında bulunmaktadır.

## 🌐 Yerel Ağda Kullanım

### Adım 1: IP Adresinizi Öğrenin

Sunucu başladığında IP adresinizi göreceksiniz:
```
🌐 Ağ erişimi: http://192.168.1.50:3000
```

### Adım 2: Revir Bilgisayarından Bağlanın

Revir bilgisayarında bir tarayıcı açın ve:
```
http://[SİZİN-IP-ADRESİNİZ]:3000
```

**Örnek**: `http://192.168.1.50:3000`

### Önemli Notlar
- Her iki bilgisayar da **aynı WiFi/ağda** olmalıdır
- Sunucu bilgisayarı **çalışır durumda** olmalıdır
- Güvenlik duvarı **3000 portunu** engellememelidir

## ⏰ Otomatik Kontroller

Sistem her gün **saat 09:00**'da otomatik olarak:

1. **SKT Kontrolü**: 30 gün veya daha az süre kalan ilaçları tespit eder
2. **Stok Kontrolü**: 1 kutu veya daha az kalan ilaçları tespit eder
3. **Bildirim Gönderimi**: Web ve e-posta bildirimleri gönderir

### Manuel Kontrol

Otomatik kontrolü beklemeden manuel olarak da çalıştırabilirsiniz:
- Ana sayfada **"Manuel Kontrol Çalıştır"** butonuna tıklayın

## 📧 E-posta Bildirimleri

E-posta bildirimleri için `.env` dosyasını düzenleyin:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
NOTIFICATION_EMAIL=doktor@sirket.com
```

**Gmail Kullanıyorsanız:**
1. Google hesabınızda "2 Adımlı Doğrulama"yı açın
2. "Uygulama Parolaları" oluşturun
3. Oluşturulan parolayı `SMTP_PASS` ile kullanın

## 📖 Kullanım Kılavuzu

### İlaç Ekleme
1. **"Yeni İlaç Ekle"** butonuna tıklayın
2. Form alanlarını doldurun
3. **"İlaç Ekle"** butonuna tıklayın

### Excel Yükleme
1. **"Excel Yükle"** butonuna tıklayın
2. Excel dosyanızı seçin
3. Sistem otomatik olarak verileri aktaracaktır

### İlaç Verme
1. İlaç satırında **"İlaç Ver"** butonuna tıklayın
2. Onaylayın
3. Stok otomatik olarak güncellenecektir

### Excel'e Aktarma
1. **"Excel'e Aktar"** butonuna tıklayın
2. Dosya otomatik olarak indirilecektir

## 🗂️ Proje Yapısı

```
ilac-dolabi-yonetim-sistemi/
├── public/              # Frontend dosyaları
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   └── app.js
│   ├── index.html
│   └── login.html
├── routes/              # API route'ları
│   ├── auth.js
│   ├── medicines.js
│   └── excel.js
├── middleware/          # Middleware fonksiyonları
│   └── auth.js
├── services/            # Servis katmanı
│   └── notificationService.js
├── jobs/                # Zamanlanmış görevler
│   └── scheduler.js
├── utils/               # Yardımcı fonksiyonlar
│   └── helpers.js
├── sample-data/         # Örnek veriler
│   └── ornek-ilac-listesi.xlsx
├── database.js          # Veritabanı yapılandırması
├── server.js            # Ana sunucu dosyası
├── .env                 # Ortam değişkenleri
├── .env.example         # Ortam değişkenleri şablonu
└── package.json         # Proje bağımlılıkları
```

## 🔧 Yapılandırma

### Port Değiştirme

`.env` dosyasında:
```env
PORT=3000
```

### Session Secret

Güvenlik için session secret'ı değiştirin:
```env
SESSION_SECRET=your-super-secret-key-here
```

## 🚨 Sorun Giderme

### Port zaten kullanımda hatası
```bash
# Farklı bir port kullanın
PORT=3001 npm start
```

### Revir bilgisayarı bağlanamıyor
1. Firewall ayarlarını kontrol edin
2. Her iki bilgisayarın aynı ağda olduğundan emin olun
3. IP adresinin doğru olduğundan emin olun

### E-posta gönderilmiyor
1. SMTP ayarlarının doğru olduğundan emin olun
2. Gmail kullanıyorsanız "Uygulama Parolaları" kullanın
3. Firewall SMTP portunu engellemediğinden emin olun

## 📝 Güncellemeler ve Geliştirme

Sistemi geliştirmek için:

```bash
# Geliştirme modunda çalıştır
npm run dev
```

## 🔒 Güvenlik

- Session tabanlı kimlik doğrulama
- Bcrypt ile şifreli parola saklama
- SQL injection koruması (prepared statements)
- XSS koruması

## 📄 Lisans

MIT License

## 🤝 Destek

Sorularınız için:
- GitHub Issues
- E-posta: [email adresi]

---

**Geliştirici Notu**: Bu sistem revir kullanımı için optimize edilmiştir. Daha büyük ölçekli kullanım için PostgreSQL veya MySQL gibi bir veritabanına geçiş yapabilirsiniz.
