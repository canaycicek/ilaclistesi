const cron = require('node-cron');
const { db } = require('../database');
const { getDaysDifference, determineMedicineStatus } = require('../utils/helpers');
const { sendNotification } = require('../services/notificationService');

// Helper to promisify database calls
const dbAll = (sql, params) => new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows));
});

const dbRun = (sql, params) => new Promise((resolve, reject) => {
    db.run(sql, params, function (err) { err ? reject(err) : resolve(this); });
});

/**
 * Günlük otomatik kontrol görevi
 * Her gün saat 09:00'da çalışır
 */
function startDailyChecks() {
    cron.schedule('0 9 * * *', () => {
        console.log('\n🔍 Günlük otomatik kontrol başlatıldı...', new Date().toLocaleString('tr-TR'));
        runDailyChecks();
    });

    console.log('⏰ Günlük otomatik kontrol zamanlandı (Her gün 09:00)');
}

/**
 * Kontrolleri çalıştır
 */
async function runDailyChecks() {
    try {
        const medicines = await dbAll('SELECT * FROM medicines', []);

        let expiringCount = 0;
        let lowStockCount = 0;

        for (const medicine of medicines) {
            const daysUntilExpiry = getDaysDifference(medicine.expiration_date);
            const currentStatus = determineMedicineStatus(medicine);

            // Son Kullanma Tarihi Kontrolü (30 gün veya daha az)
            if (daysUntilExpiry <= 30 && daysUntilExpiry >= 0 && currentStatus === 'expiring_soon') {
                const details = `Kalan süre: ${daysUntilExpiry} gün. Lütfen yeni stok temin edin.`;
                await sendNotification(medicine.id, 'expiration', medicine.name, details);
                expiringCount++;
            }

            // Kritik Stok Kontrolü (1 kutu veya daha az)
            if (medicine.box_count <= 1 && currentStatus === 'critical_stock') {
                const details = `Kalan kutu sayısı: ${medicine.box_count}. Acilen yeni stok gerekli!`;
                await sendNotification(medicine.id, 'low_stock', medicine.name, details);
                lowStockCount++;
            }

            // Durumu güncelle
            if (medicine.status !== currentStatus) {
                await dbRun('UPDATE medicines SET status = ? WHERE id = ?', [currentStatus, medicine.id]);
            }
        }

        console.log(`✅ Günlük kontrol tamamlandı:`);
        console.log(`   - SKT yaklaşan: ${expiringCount} ilaç`);
        console.log(`   - Kritik stok: ${lowStockCount} ilaç`);
        console.log(`   - Toplam kontrol edilen: ${medicines.length} ilaç\n`);
    } catch (error) {
        console.error('❌ Günlük kontrol hatası:', error);
    }
}

/**
 * Manuel kontrol (test amaçlı)
 */
function runManualCheck() {
    console.log('\n🔍 Manuel kontrol başlatıldı...');
    runDailyChecks();
}

module.exports = {
    startDailyChecks,
    runManualCheck
};
