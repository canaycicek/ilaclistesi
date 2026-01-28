const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { calculateTotalPills, determineMedicineStatus, getDaysDifference } = require('../utils/helpers');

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
 * GET /api/medicines
 */
router.get('/', async (req, res) => {
    try {
        const { search, filter } = req.query;
        let sql = `SELECT *, (box_count * pills_per_box + pills_in_current_box) as total_pills FROM medicines`;
        let params = [];

        if (search) {
            sql += ` WHERE name LIKE ?`;
            params.push(`%${search}%`);
        }

        sql += ` ORDER BY name ASC`;

        let medicines = await dbAll(sql, params);

        if (filter && filter !== 'all') {
            medicines = medicines.filter(m => m.status === filter);
        }

        medicines = medicines.map(m => ({
            ...m,
            total_pills: calculateTotalPills(m),
            days_until_expiry: getDaysDifference(m.expiration_date)
        }));

        res.json({ success: true, data: medicines, count: medicines.length });
    } catch (error) {
        console.error('İlaçları getirme hatası:', error);
        res.status(500).json({ success: false, message: 'İlaçlar getirilirken bir hata oluştu' });
    }
});

/**
 * GET /api/medicines/:id
 */
router.get('/:id', async (req, res) => {
    try {
        const medicine = await dbGet('SELECT * FROM medicines WHERE id = ?', [req.params.id]);

        if (!medicine) {
            return res.status(404).json({ success: false, message: 'İlaç bulunamadı' });
        }

        medicine.total_pills = calculateTotalPills(medicine);
        medicine.days_until_expiry = getDaysDifference(medicine.expiration_date);

        const logs = await dbAll('SELECT * FROM logs WHERE medicine_id = ? ORDER BY timestamp DESC', [medicine.id]);

        res.json({ success: true, data: { medicine, logs } });
    } catch (error) {
        console.error('İlaç getirme hatası:', error);
        res.status(500).json({ success: false, message: 'İlaç getirilirken bir hata oluştu' });
    }
});

/**
 * POST /api/medicines
 */
router.post('/', async (req, res) => {
    try {
        const { name, box_count, pills_per_box, expiration_date } = req.body;

        if (!name || !box_count || !pills_per_box || !expiration_date) {
            return res.status(400).json({ success: false, message: 'Tüm alanlar gerekli' });
        }

        const existing = await dbGet('SELECT * FROM medicines WHERE name = ?', [name.trim()]);

        if (existing) {
            const newBoxCount = existing.box_count + parseInt(box_count);
            const newStatus = determineMedicineStatus({ ...existing, box_count: newBoxCount });

            await dbRun(
                'UPDATE medicines SET box_count = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                [newBoxCount, newStatus, existing.id]
            );

            await dbRun(
                'INSERT INTO logs (medicine_id, action, quantity, notes) VALUES (?, ?, ?, ?)',
                [existing.id, 'added', parseInt(box_count), `${box_count} kutu eklendi`]
            );

            const updated = await dbGet('SELECT * FROM medicines WHERE id = ?', [existing.id]);
            res.json({ success: true, message: `${name} ilacına ${box_count} kutu eklendi`, data: updated });
        } else {
            const status = determineMedicineStatus({
                box_count: parseInt(box_count),
                pills_per_box: parseInt(pills_per_box),
                pills_in_current_box: parseInt(pills_per_box),
                expiration_date
            });

            const result = await dbRun(
                'INSERT INTO medicines (name, box_count, pills_per_box, pills_in_current_box, expiration_date, status) VALUES (?, ?, ?, ?, ?, ?)',
                [name.trim(), parseInt(box_count), parseInt(pills_per_box), parseInt(pills_per_box), expiration_date, status]
            );

            await dbRun(
                'INSERT INTO logs (medicine_id, action, quantity, notes) VALUES (?, ?, ?, ?)',
                [result.lastID, 'added', parseInt(box_count), 'Yeni ilaç eklendi']
            );

            const newMedicine = await dbGet('SELECT * FROM medicines WHERE id = ?', [result.lastID]);
            res.json({ success: true, message: `${name} ilacı başarıyla eklendi`, data: newMedicine });
        }
    } catch (error) {
        console.error('İlaç ekleme hatası:', error);
        res.status(500).json({ success: false, message: 'İlaç eklenirken bir hata oluştu' });
    }
});

/**
 * PUT /api/medicines/:id/dispense
 */
router.put('/:id/dispense', async (req, res) => {
    try {
        const medicine = await dbGet('SELECT * FROM medicines WHERE id = ?', [req.params.id]);

        if (!medicine) {
            return res.status(404).json({ success: false, message: 'İlaç bulunamadı' });
        }

        let { box_count, pills_in_current_box, pills_per_box } = medicine;

        if (box_count <= 0 && pills_in_current_box <= 0) {
            return res.status(400).json({ success: false, message: 'Stokta ilaç kalmadı!' });
        }

        pills_in_current_box--;

        if (pills_in_current_box <= 0) {
            if (box_count > 0) {
                box_count--;
                if (box_count > 0) {
                    pills_in_current_box = pills_per_box;
                } else {
                    pills_in_current_box = 0;
                }
            } else {
                pills_in_current_box = 0;
            }
        }

        const newStatus = determineMedicineStatus({ ...medicine, box_count, pills_in_current_box });

        await dbRun(
            'UPDATE medicines SET box_count = ?, pills_in_current_box = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [box_count, pills_in_current_box, newStatus, medicine.id]
        );

        await dbRun(
            'INSERT INTO logs (medicine_id, action, quantity, notes) VALUES (?, ?, ?, ?)',
            [medicine.id, 'dispensed', 1, 'İlaç verildi']
        );

        const updatedMedicine = await dbGet('SELECT * FROM medicines WHERE id = ?', [medicine.id]);
        updatedMedicine.total_pills = calculateTotalPills(updatedMedicine);

        res.json({ success: true, message: 'İlaç başarıyla verildi', data: updatedMedicine });
    } catch (error) {
        console.error('İlaç verme hatası:', error);
        res.status(500).json({ success: false, message: 'İlaç verilirken bir hata oluştu' });
    }
});

/**
 * PUT /api/medicines/:id/add-box
 * Manuel olarak 1 kutu ekler
 */
router.put('/:id/add-box', async (req, res) => {
    try {
        const medicine = await dbGet('SELECT * FROM medicines WHERE id = ?', [req.params.id]);

        if (!medicine) {
            return res.status(404).json({ success: false, message: 'İlaç bulunamadı' });
        }

        const newBoxCount = medicine.box_count + 1;

        // Eğer daha önce tükendiyse ve yeni kutu eklendiyse, pills_in_current_box'ı da güncelle
        let newPillsInCurrentBox = medicine.pills_in_current_box;
        if (medicine.box_count === 0 && medicine.pills_in_current_box === 0) {
            newPillsInCurrentBox = medicine.pills_per_box;
        }

        const newStatus = determineMedicineStatus({
            ...medicine,
            box_count: newBoxCount,
            pills_in_current_box: newPillsInCurrentBox
        });

        await dbRun(
            'UPDATE medicines SET box_count = ?, pills_in_current_box = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [newBoxCount, newPillsInCurrentBox, newStatus, medicine.id]
        );

        await dbRun(
            'INSERT INTO logs (medicine_id, action, quantity, notes) VALUES (?, ?, ?, ?)',
            [medicine.id, 'added', 1, '1 kutu manuel eklendi']
        );

        const updatedMedicine = await dbGet('SELECT * FROM medicines WHERE id = ?', [medicine.id]);
        updatedMedicine.total_pills = calculateTotalPills(updatedMedicine);

        res.json({ success: true, message: '1 kutu başarıyla eklendi', data: updatedMedicine });
    } catch (error) {
        console.error('Kutu ekleme hatası:', error);
        res.status(500).json({ success: false, message: 'Kutu eklenirken bir hata oluştu' });
    }
});

/**
 * GET /api/dashboard
 */
router.get('/stats/dashboard', async (req, res) => {
    try {
        const medicines = await dbAll('SELECT * FROM medicines', []);

        const stats = {
            total_medicines: medicines.length,
            total_pills: medicines.reduce((sum, m) => sum + calculateTotalPills(m), 0),
            expiring_soon: medicines.filter(m => m.status === 'expiring_soon' || m.status === 'expired').length,
            critical_stock: medicines.filter(m => m.status === 'critical_stock').length,
            out_of_stock: medicines.filter(m => m.status === 'out_of_stock').length,
            normal: medicines.filter(m => m.status === 'normal').length
        };

        const recentLogs = await dbAll('SELECT * FROM logs ORDER BY timestamp DESC LIMIT 10', []);
        const unreadNotifications = await dbAll(
            `SELECT n.*, m.name as medicine_name FROM notifications n JOIN medicines m ON n.medicine_id = m.id WHERE n.is_read = 0 ORDER BY n.created_at DESC`,
            []
        );

        res.json({ success: true, data: { stats, recentLogs, unreadNotifications } });
    } catch (error) {
        console.error('Dashboard verileri hatası:', error);
        res.status(500).json({ success: false, message: 'Dashboard verileri getirilirken bir hata oluştu' });
    }
});

/**
 * GET /api/notifications
 */
router.get('/notifications/unread', async (req, res) => {
    try {
        const notifications = await dbAll(
            `SELECT n.*, m.name as medicine_name FROM notifications n JOIN medicines m ON n.medicine_id = m.id WHERE n.is_read = 0 ORDER BY n.created_at DESC`,
            []
        );

        res.json({ success: true, data: notifications, count: notifications.length });
    } catch (error) {
        console.error('Bildirimler getirme hatası:', error);
        res.status(500).json({ success: false, message: 'Bildirimler getirilirken bir hata oluştu' });
    }
});

/**
 * PUT /api/notifications/:id/read
 */
router.put('/notifications/:id/read', async (req, res) => {
    try {
        await dbRun('UPDATE notifications SET is_read = 1 WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Bildirim okundu olarak işaretlendi' });
    } catch (error) {
        console.error('Bildirim güncelleme hatası:', error);
        res.status(500).json({ success: false, message: 'Bildirim güncellenirken bir hata oluştu' });
    }
});

/**
 * PUT /api/notifications/read-all
 */
router.put('/notifications/read-all', async (req, res) => {
    try {
        await dbRun('UPDATE notifications SET is_read = 1', []);
        res.json({ success: true, message: 'Tüm bildirimler okundu olarak işaretlendi' });
    } catch (error) {
        console.error('Bildirimler güncelleme hatası:', error);
        res.status(500).json({ success: false, message: 'Bildirimler güncellenirken bir hata oluştu' });
    }
});

module.exports = router;
