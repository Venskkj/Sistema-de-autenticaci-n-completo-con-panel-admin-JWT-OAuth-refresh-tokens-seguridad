// src/routes/authRoutes.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middlewares/auth');

// ========================================
// RUTAS PÚBLICAS
// ========================================
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/special/create', adminController.createUserSpecial);

// ========================================
// RUTAS PROTEGIDAS (requieren autenticación)
// ========================================
router.get('/profile', authMiddleware.verifyToken, authController.getProfile);
router.put('/profile', authMiddleware.verifyToken, authController.updateProfile);
router.post('/logout', authMiddleware.verifyToken, authController.logout);
router.post('/change-password', authMiddleware.verifyToken, authController.changePassword);
router.get('/history', authMiddleware.verifyToken, authController.getLoginHistory);

// ========================================
// RUTA PARA SUBIR AVATAR (Solo base64 - SIN MULTER)
// ========================================
router.post('/avatar', 
    authMiddleware.verifyToken, 
    authController.updateAvatar
);

module.exports = router;