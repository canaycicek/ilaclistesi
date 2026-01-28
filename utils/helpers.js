/**
 * Yardımcı fonksiyonlar
 */

/**
 * Tarih farkını hesaplar (gün olarak)
 */
function getDaysDifference(dateString) {
    const targetDate = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    targetDate.setHours(0, 0, 0, 0);

    const diffTime = targetDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
}

/**
 * Toplam ilaç sayısını hesaplar
 */
function calculateTotalPills(medicine) {
    const fullBoxes = (medicine.box_count - 1) * medicine.pills_per_box;
    const currentBox = medicine.pills_in_current_box;
    return Math.max(0, fullBoxes + currentBox);
}

/**
 * İlaç durumunu belirler
 */
function determineMedicineStatus(medicine) {
    const daysUntilExpiry = getDaysDifference(medicine.expiration_date);
    const totalPills = calculateTotalPills(medicine);

    // Tükendi kontrolü
    if (medicine.box_count <= 0) {
        return 'out_of_stock';
    }

    // Kritik stok kontrolü (1 kutu veya daha az)
    if (medicine.box_count <= 1) {
        return 'critical_stock';
    }

    // SKT kontrolü (30 gün veya daha az)
    if (daysUntilExpiry <= 30 && daysUntilExpiry >= 0) {
        return 'expiring_soon';
    }

    // Süresi geçmiş
    if (daysUntilExpiry < 0) {
        return 'expired';
    }

    return 'normal';
}

/**
 * Tarihi YYYY-MM-DD formatına çevirir
 */
function formatDate(date) {
    if (typeof date === 'string') {
        // Eğer zaten YYYY-MM-DD formatındaysa olduğu gibi döndür
        if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return date;
        }
        date = new Date(date);
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

/**
 * Excel tarih seri numarasını JS tarihine çevirir
 */
function excelDateToJSDate(serial) {
    // Excel tarihi 1900-01-01'den itibaren gün sayısıdır
    const utc_days = Math.floor(serial - 25569);
    const utc_value = utc_days * 86400;
    const date_info = new Date(utc_value * 1000);

    return new Date(date_info.getFullYear(), date_info.getMonth(), date_info.getDate());
}

/**
 * MM/YY formatındaki tarihi parse eder (örn: "09/26" -> "2026-09-01")
 */
function parseMonthYearDate(dateString) {
    if (typeof dateString !== 'string') {
        return null;
    }

    // MM/YY formatı (örn: "09/26")
    const match = dateString.match(/^(\d{1,2})\/(\d{2})$/);
    if (match) {
        const month = parseInt(match[1]);
        const year = 2000 + parseInt(match[2]); // 26 -> 2026

        if (month >= 1 && month <= 12) {
            // Ayın son günü olarak ayarla (SKT genelde ayın sonu)
            const lastDay = new Date(year, month, 0).getDate();
            return new Date(year, month - 1, lastDay);
        }
    }

    return null;
}

/**
 * Durum rengini döndürür
 */
function getStatusColor(status) {
    const colors = {
        'normal': '#10b981',
        'critical_stock': '#f59e0b',
        'expiring_soon': '#cb5fce',
        'expired': '#7f1d1d',
        'out_of_stock': '#ef4444'
    };
    return colors[status] || '#6b7280';
}

/**
 * Durum metnini döndürür
 */
function getStatusText(status) {
    const texts = {
        'normal': 'Normal',
        'critical_stock': 'Kritik Stok',
        'expiring_soon': 'SKT Yaklaşıyor',
        'expired': 'Süresi Geçti',
        'out_of_stock': 'Tükendi'
    };
    return texts[status] || 'Bilinmiyor';
}

/**
 * Yerel IP adresini bulur
 */
function getLocalIpAddress() {
    const os = require('os');
    const interfaces = os.networkInterfaces();

    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            // IPv4 ve dahili olmayan adresleri bul
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }

    return 'localhost';
}

module.exports = {
    getDaysDifference,
    calculateTotalPills,
    determineMedicineStatus,
    formatDate,
    excelDateToJSDate,
    parseMonthYearDate,
    getStatusColor,
    getStatusText,
    getLocalIpAddress
};
