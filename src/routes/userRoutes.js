// src/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');

// Todas las rutas requieren autenticación
router.use(authMiddleware.verifyToken);

// Ruta para obtener todos los usuarios (solo para admin)
// Por ahora solo devolvemos un mensaje
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Lista de usuarios - Implementación pendiente'
  });
});

// Ruta para obtener estadísticas
router.get('/stats', (req, res) => {
  res.json({
    success: true,
    message: 'Estadísticas - Implementación pendiente'
  });
});

// Ruta para obtener un usuario por ID
router.get('/:id', (req, res) => {
  res.json({
    success: true,
    message: `Usuario ${req.params.id} - Implementación pendiente`
  });
});

module.exports = router;