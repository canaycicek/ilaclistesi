const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { db } = require('../database');

// Helper to promisify database calls
const dbGet = (sql, params) => new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => err ? reject(err) : resolve(row));
});

/**
 * POST /api/login
 */
router.post('/login', async (req, res) => {
    const { username, password } = req.body;

    console.log('🔑 Login attempt:', { username });

    if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Kullanıcı adı ve şifre gerekli' });
    }

    try {
        const user = await dbGet('SELECT * FROM users WHERE username = ?', [username]);

        if (!user) {
            console.log('❌ User not found:', username);
            return res.status(401).json({ success: false, message: 'Kullanıcı adı veya şifre hatalı' });
        }

        const isValidPassword = bcrypt.compareSync(password, user.password_hash);

        if (!isValidPassword) {
            console.log('❌ Invalid password for:', username);
            return res.status(401).json({ success: false, message: 'Kullanıcı adı veya şifre hatalı' });
        }

        req.session.userId = user.id;
        req.session.username = user.username;
        req.session.role = user.role;

        // Explicitly save session before responding
        req.session.save((err) => {
            if (err) {
                console.error('❌ Session save error:', err);
                return res.status(500).json({ success: false, message: 'Session kaydedilemedi' });
            }

            console.log('✅ Login successful:', {
                username: user.username,
                sessionID: req.sessionID,
                userId: req.session.userId
            });

            res.json({
                success: true,
                message: 'Giriş başarılı',
                user: { id: user.id, username: user.username, role: user.role }
            });
        });
    } catch (error) {
        console.error('❌ Login error:', error);
        res.status(500).json({ success: false, message: 'Giriş yapılırken bir hata oluştu' });
    }
});

/**
 * POST /api/logout
 */
router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Çıkış yapılırken bir hata oluştu' });
        }
        res.json({ success: true, message: 'Çıkış başarılı' });
    });
});

/**
 * GET /api/check-auth
 */
router.get('/check-auth', (req, res) => {
    if (req.session && req.session.userId) {
        res.json({
            success: true,
            authenticated: true,
            user: { id: req.session.userId, username: req.session.username, role: req.session.role }
        });
    } else {
        res.json({ success: true, authenticated: false });
    }
});

module.exports = router;
