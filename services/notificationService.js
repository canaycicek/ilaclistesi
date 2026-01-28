const nodemailer = require('nodemailer');
const { db } = require('../database');
require('dotenv').config();

// Helper to promisify database calls
const dbGet = (sql, params) => new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => err ? reject(err) : resolve(row));
});

const dbRun = (sql, params) => new Promise((resolve, reject) => {
    db.run(sql, params, function (err) { err ? reject(err) : resolve(this); });
});

// SMTP Transporter
let transporter = null;

if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransporter({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    });
    console.log('📧 E-posta servisi yapılandırıldı');
} else {
    console.log('⚠️  E-posta servisi yapılandırılmadı (.env dosyasında SMTP ayarları eksik)');
}

/**
 * Bildirim gönder (web + e-posta)
 */
async function sendNotification(medicineId, type, medicineName, details) {
    try {
        // Web bildirimi (veritabanına kaydet)
        const message = type === 'expiration'
            ? `⚠️ ${medicineName} - Son kullanma tarihi yaklaşıyor! ${details}`
            : `🚨 ${medicineName} - Kritik stok seviyesi! ${details}`;

        // Aynı bildirim zaten varsa tekrar ekleme
        const existing = await dbGet(
            'SELECT * FROM notifications WHERE medicine_id = ? AND type = ? AND is_read = 0',
            [medicineId, type]
        );

        if (!existing) {
            await dbRun(
                'INSERT INTO notifications (medicine_id, type, message) VALUES (?, ?, ?)',
                [medicineId, type, message]
            );
            console.log(`📬 Web bildirimi oluşturuldu: ${medicineName}`);
        }

        // E-posta gönder (eğer yapılandırılmışsa)
        if (transporter && process.env.NOTIFICATION_EMAIL) {
            const subject = type === 'expiration'
                ? `⚠️ SKT Uyarısı: ${medicineName}`
                : `🚨 Kritik Stok Uyarısı: ${medicineName}`;

            const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: ${type === 'expiration' ? '#f59e0b' : '#ef4444'};">
            ${subject}
          </h2>
          <p><strong>İlaç Adı:</strong> ${medicineName}</p>
          <p><strong>Detaylar:</strong> ${details}</p>
          <p style="color: #666; font-size: 14px;">
            Bu otomatik bir bildirimdir. İlaç Dolabı Yönetim Sistemi tarafından gönderilmiştir.
          </p>
          <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
          <p style="font-size: 12px; color: #999;">
            Tarih: ${new Date().toLocaleString('tr-TR')}
          </p>
        </div>
      `;

            await transporter.sendMail({
                from: `"İlaç Dolabı Sistemi" <${process.env.SMTP_USER}>`,
                to: process.env.NOTIFICATION_EMAIL,
                subject: subject,
                html: html
            });

            console.log(`📧 E-posta gönderildi: ${process.env.NOTIFICATION_EMAIL}`);
        }
    } catch (error) {
        console.error('❌ Bildirim gönderme hatası:', error);
    }
}

module.exports = {
    sendNotification
};
