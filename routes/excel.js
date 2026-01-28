const express = require('express');
const router = express.Router();
const multer = require('multer');
const xlsx = require('xlsx');
const path = require('path');
const { db } = require('../database');
const { formatDate, excelDateToJSDate, parseMonthYearDate, determineMedicineStatus, calculateTotalPills } = require('../utils/helpers');

const storage = multer.memoryStorage();
const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (ext !== '.xlsx' && ext !== '.xls') {
            return cb(new Error('Sadece Excel dosyaları yüklenebilir (.xlsx veya .xls)'));
        }
        cb(null, true);
    }
});

// Helper to promisify database calls
const dbGet = (sql, params) => new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => err ? reject(err) : resolve(row));
});

const dbAll = (sql, params) => new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows));
});

const dbRun = (sql, params) => new Promise((resolve, reject) => {
    db.run(sql, params, function (err) { err ? reject(err) : resolve(this); });
});

/**
 * POST /api/excel/upload
 */
router.post('/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Dosya yüklenmedi' });
        }

        const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const data = xlsx.utils.sheet_to_json(sheet);

        if (data.length === 0) {
            return res.status(400).json({ success: false, message: 'Excel dosyası boş' });
        }

        console.log(`\n📊 Excel Yükleme Başladı: ${data.length} satır bulundu\n`);

        let addedCount = 0;
        let updatedCount = 0;
        const errors = [];

        for (let index = 0; index < data.length; index++) {
            const row = data[index];

            // Only log first 3 rows to avoid spam
            if (index < 3) {
                console.log(`\n--- Satır ${index + 2} ---`);
                console.log('Row keys:', Object.keys(row));
            }

            try {
                // Support multiple column name variations - SAFE LOOKUP for 0 support
                const getName = (r) => r['İlacın Adı'] || r['İLAÇ ADI'] || r['İlaç Adı'] || r['Ilacin Adi'] || r['ilacin adi'] || r['Ilaç Adi'];
                const getBoxCount = (r) => {
                    const keys = ['Kutu Adeti', 'KUTU SAYISI', 'Kutu Sayısı', 'Kutu Adedi', 'kutu adeti'];
                    for (let key of keys) if (r[key] !== undefined && r[key] !== null && r[key] !== '') return r[key];
                    return undefined;
                };
                const getPillsPerBox = (r) => {
                    const keys = ['Kutunun İçindeki İlaç Adeti', 'KUTU İÇİ', 'Kutu İçi', 'Kutunun Icindeki Ilac Adedi', 'İlaç Adedi'];
                    for (let key of keys) if (r[key] !== undefined && r[key] !== null && r[key] !== '') return r[key];
                    return undefined;
                };
                const getExpirationDate = (r) => r['Son Kullanma Tarihi'] || r['SON KULLANMA TARİHİ'] || r['SKT'] || r['skt'];

                const name = getName(row);
                const boxCount = getBoxCount(row);
                const pillsPerBox = getPillsPerBox(row);
                let expirationDate = getExpirationDate(row);

                if (index < 3) {
                    console.log(`  Name: ${name || 'BULUNAMADI'}`);
                    console.log(`  BoxCount: ${boxCount || 'BULUNAMADI'}`);
                    console.log(`  PillsPerBox: ${pillsPerBox || 'BULUNAMADI'}`);
                    console.log(`  ExpirationDate: ${expirationDate || 'BULUNAMADI'}`);
                }

                if (!name) {
                    errors.push(`Satır ${index + 2}: İlaç adı eksik`);
                    console.log(`  ❌ İlaç adı eksik - SKIP`);
                    continue;
                }

                if (boxCount === undefined || boxCount === null || boxCount === '') {
                    errors.push(`Satır ${index + 2}: Kutu sayısı eksik`);
                    continue;
                }

                if (pillsPerBox === undefined || pillsPerBox === null || pillsPerBox === '') {
                    errors.push(`Satır ${index + 2}: Kutu içindeki ilaç adedi eksik`);
                    continue;
                }

                if (!expirationDate) {
                    errors.push(`Satır ${index + 2}: Son kullanma tarihi eksik`);
                    continue;
                }

                // Parse expiration date - try multiple formats
                if (typeof expirationDate === 'number') {
                    // Excel serial number
                    expirationDate = formatDate(excelDateToJSDate(expirationDate));
                    console.log(`📅 Tarih (sayı): ${expirationDate} (${name})`);
                } else if (typeof expirationDate === 'string') {
                    console.log(`📅 Tarih (string): "${expirationDate}" (${name})`);
                    // Try MM/YY format first (e.g., "09/26")
                    const parsedDate = parseMonthYearDate(expirationDate);
                    if (parsedDate) {
                        expirationDate = formatDate(parsedDate);
                        console.log(`✅ MM/YY format parsed: ${expirationDate}`);
                    } else {
                        // Try standard date parsing
                        expirationDate = formatDate(new Date(expirationDate));
                        console.log(`✅ Standard format parsed: ${expirationDate}`);
                    }
                }

                const existing = await dbGet('SELECT * FROM medicines WHERE name = ?', [name.trim()]);

                if (existing) {
                    const newBoxCount = existing.box_count + parseInt(boxCount);
                    const newStatus = determineMedicineStatus({ ...existing, box_count: newBoxCount });

                    await dbRun(
                        'UPDATE medicines SET box_count = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                        [newBoxCount, newStatus, existing.id]
                    );

                    await dbRun(
                        'INSERT INTO logs (medicine_id, action, quantity, notes) VALUES (?, ?, ?, ?)',
                        [existing.id, 'uploaded', parseInt(boxCount), 'Excel yükleme ile eklendi']
                    );

                    updatedCount++;
                } else {
                    const status = determineMedicineStatus({
                        box_count: parseInt(boxCount),
                        pills_per_box: parseInt(pillsPerBox),
                        pills_in_current_box: parseInt(pillsPerBox),
                        expiration_date: expirationDate
                    });

                    const result = await dbRun(
                        'INSERT INTO medicines (name, box_count, pills_per_box, pills_in_current_box, expiration_date, status) VALUES (?, ?, ?, ?, ?, ?)',
                        [name.trim(), parseInt(boxCount), parseInt(pillsPerBox), parseInt(pillsPerBox), expirationDate, status]
                    );

                    await dbRun(
                        'INSERT INTO logs (medicine_id, action, quantity, notes) VALUES (?, ?, ?, ?)',
                        [result.lastID, 'uploaded', parseInt(boxCount), 'Excel yükleme ile eklendi']
                    );

                    addedCount++;
                }
            } catch (error) {
                const errorMsg = `Satır ${index + 2}: ${error.message}`;
                errors.push(errorMsg);
                console.log(`❌ ${errorMsg}`);
            }
        }

        console.log(`\n📊 İşlem Sonucu:`);
        console.log(`  ✅ Eklenen: ${addedCount}`);
        console.log(`  🔄 Güncellenen: ${updatedCount}`);
        console.log(`  ❌ Hata: ${errors.length}`);

        if (errors.length > 0) {
            console.log(`\n⚠️ Hatalar:`);
            errors.forEach(err => console.log(`  - ${err}`));
        }

        res.json({
            success: true,
            message: 'Excel dosyası başarıyla yüklendi',
            data: {
                total: data.length,
                added: addedCount,
                updated: updatedCount,
                errors: errors.length > 0 ? errors : null
            }
        });
    } catch (error) {
        console.error('Excel yükleme hatası:', error);
        res.status(500).json({ success: false, message: 'Excel dosyası yüklenirken bir hata oluştu: ' + error.message });
    }
});

/**
 * GET /api/excel/export
 */
router.get('/export', async (req, res) => {
    try {
        const medicines = await dbAll('SELECT * FROM medicines ORDER BY name ASC', []);

        const excelData = medicines.map(m => ({
            'İlacın Adı': m.name,
            'Kutu Adeti': m.box_count,
            'Kutunun İçindeki İlaç Adedi': m.pills_per_box,
            'Mevcut Kutudaki İlaç': m.pills_in_current_box,
            'Toplam İlaç Sayısı': calculateTotalPills(m),
            'Son Kullanma Tarihi': m.expiration_date,
            'Durum': m.status === 'normal' ? 'Normal' :
                m.status === 'critical_stock' ? 'Kritik Stok' :
                    m.status === 'expiring_soon' ? 'SKT Yaklaşıyor' : 'Bilinmiyor',
            'Eklenme Tarihi': m.created_at,
            'Güncellenme Tarihi': m.updated_at
        }));

        const wb = xlsx.utils.book_new();
        const ws = xlsx.utils.json_to_sheet(excelData);

        ws['!cols'] = [
            { wch: 30 },
            { wch: 12 },
            { wch: 25 },
            { wch: 20 },
            { wch: 18 },
            { wch: 18 },
            { wch: 15 },
            { wch: 18 },
            { wch: 18 }
        ];

        xlsx.utils.book_append_sheet(wb, ws, 'İlaçlar');

        const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
        const fileName = `ilac-listesi-${new Date().toISOString().split('T')[0]}.xlsx`;

        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.send(buffer);
    } catch (error) {
        console.error('Excel export hatası:', error);
        res.status(500).json({ success: false, message: 'Excel dosyası oluşturulurken bir hata oluştu' });
    }
});

module.exports = router;
