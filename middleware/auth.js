/**
 * Authentication middleware
 */

function isAuthenticated(req, res, next) {
    console.log('🔐 Auth Check:', {
        path: req.path,
        hasSession: !!req.session,
        userId: req.session?.userId,
        sessionID: req.sessionID
    });

    if (req.session && req.session.userId) {
        return next();
    }

    // API istekleri için 401 döndür
    if (req.path.startsWith('/api/')) {
        console.log('❌ API Auth Failed for:', req.path);
        return res.status(401).json({
            success: false,
            message: 'Oturum açmanız gerekiyor'
        });
    }

    // HTML sayfaları için login'e yönlendir
    console.log('↩️ Redirecting to login from:', req.path);
    res.redirect('/login.html');
}

module.exports = {
    isAuthenticated
};
