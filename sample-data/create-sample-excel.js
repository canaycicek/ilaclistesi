// Örnek Excel dosyası oluşturma scripti
const XLSX = require('xlsx');
const path = require('path');

// Örnek veri
const sampleData = [
    {
        'İlacın Adı': 'Parasetamol 500mg',
        'Kutu Adeti': 10,
        'Kutunun İçindeki İlaç Adedi': 20,
        'Son Kullanma Tarihi': '2026-12-31'
    },
    {
        'İlacın Adı': 'Aspirin 100mg',
        'Kutu Adeti': 8,
        'Kutunun İçindeki İlaç Adedi': 30,
        'Son Kullanma Tarihi': '2026-06-15'
    },
    {
        'İlacın Adı': 'İbuprofen 400mg',
        'Kutu Adeti': 5,
        'Kutunun İçindeki İlaç Adedi': 20,
        'Son Kullanma Tarihi': '2027-03-20'
    },
    {
        'İlacın Adı': 'Vitamin C 1000mg',
        'Kutu Adeti': 15,
        'Kutunun İçindeki İlaç Adedi': 10,
        'Son Kullanma Tarihi': '2026-09-30'
    },
    {
        'İlacın Adı': 'Antibiyotik (Amoksisilin)',
        'Kutu Adeti': 2,
        'Kutunun İçindeki İlaç Adedi': 14,
        'Son Kullanma Tarihi': '2026-02-28'
    },
    {
        'İlacın Adı': 'Soğuk Algınlığı İlacı',
        'Kutu Adeti': 1,
        'Kutunun İçindeki İlaç Adedi': 12,
        'Son Kullanma Tarihi': '2026-04-10'
    },
    {
        'İlacın Adı': 'Öksürük Şurubu',
        'Kutu Adeti': 6,
        'Kutunun İçindeki İlaç Adedi': 1,
        'Son Kullanma Tarihi': '2026-11-20'
    },
    {
        'İlacın Adı': 'Antasit (Mide İlacı)',
        'Kutu Adeti': 12,
        'Kutunun İçindeki İlaç Adedi': 30,
        'Son Kullanma Tarihi': '2027-01-15'
    }
];

// Workbook oluştur
const wb = XLSX.utils.book_new();

// Worksheet oluştur
const ws = XLSX.utils.json_to_sheet(sampleData);

// Sütun genişliklerini ayarla
ws['!cols'] = [
    { wch: 30 }, // İlacın Adı
    { wch: 12 }, // Kutu Adeti
    { wch: 30 }, // Kutunun İçindeki İlaç Adedi
    { wch: 20 }  // Son Kullanma Tarihi
];

// Worksheet'i workbook'a ekle
XLSX.utils.book_append_sheet(wb, ws, 'İlaç Listesi');

// Dosyayı kaydet
const filePath = path.join(__dirname, 'ornek-ilac-listesi.xlsx');
XLSX.writeFile(wb, filePath);

console.log('✅ Örnek Excel dosyası oluşturuldu:', filePath);
