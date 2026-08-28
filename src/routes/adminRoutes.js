// src/routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middlewares/auth');

// Todas las rutas requieren autenticación y rol admin
router.use(authMiddleware.verifyToken);
router.use(authMiddleware.authorize(['admin']));

// Rutas de administración
router.get('/users', adminController.getAllUsers);
router.get('/stats', adminController.getStats);
router.get('/users/:userId/history', adminController.getUserLoginHistory);
router.put('/users/role', adminController.changeUserRole);
router.delete('/users/:userId', adminController.deleteUser);

module.exports = router;