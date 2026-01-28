const express = require('express');
const session = require('express-session');
const path = require('path');
require('dotenv').config();

const { initializeDatabase } = require('./database');
const { startDailyChecks } = require('./jobs/scheduler');
const { getLocalIpAddress } = require('./utils/helpers');

// Routes
const authRoutes = require('./routes/auth');
const medicineRoutes = require('./routes/medicines');
const excelRoutes = require('./routes/excel');

// Middleware
const { isAuthenticated } = require('./middleware/auth');

// Express app oluştur
const app = express();
const PORT = process.env.PORT || 3000;

// Trust Proxy (Render/Heroku/Cloudflare gibi platformlar için gerekli)
app.set('trust proxy', 1);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session yapılandırması
app.use(session({
    secret: process.env.SESSION_SECRET || 'ilac-dolabi-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // HTTPS kullanıyorsanız true yapın
        maxAge: 24 * 60 * 60 * 1000 // 24 saat
    }
}));

// IMPORTANT: Public assets MUST come BEFORE protected routes!

// Public login page and its assets (no auth required)
app.get('/login.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Public static files for login (CSS, JS)
app.use('/css', express.static(path.join(__dirname, 'public', 'css')));
app.use('/js', express.static(path.join(__dirname, 'public', 'js')));

// Ana sayfa - REQUIRES authentication
app.get('/', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/medicines', isAuthenticated, medicineRoutes);
app.use('/api/excel', isAuthenticated, excelRoutes);

// Manuel kontrol endpoint'i (test için)
app.post('/api/run-check', isAuthenticated, (req, res) => {
    const { runManualCheck } = require('./jobs/scheduler');
    runManualCheck();
    res.json({
        success: true,
        message: 'Manuel kontrol başlatıldı'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Sayfa bulunamadı'
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Hata:', err);
    res.status(500).json({
        success: false,
        message: err.message || 'Sunucu hatası'
    });
});

// Veritabanını başlat ve sunucuyu çalıştır
initializeDatabase();

app.listen(PORT, '0.0.0.0', () => {
    const localIp = getLocalIpAddress();

    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║        İLAÇ DOLABI YÖNETİM SİSTEMİ - BAŞLATILDI          ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    console.log(`🌐 Yerel erişim:       http://localhost:${PORT}`);
    console.log(`🌐 Ağ erişimi:         http://${localIp}:${PORT}`);
    console.log(`\n📱 Revir bilgisayarından bağlanmak için:`);
    console.log(`   👉 http://${localIp}:${PORT}\n`);
    console.log(`🔐 Varsayılan giriş:`);
    console.log(`   Kullanıcı adı: doktor`);
    console.log(`   Şifre:         doktor123\n`);
    console.log('─────────────────────────────────────────────────────────────');

    // Günlük kontrolleri başlat
    startDailyChecks();

    console.log('\n✅ Sunucu hazır!\n');
});
