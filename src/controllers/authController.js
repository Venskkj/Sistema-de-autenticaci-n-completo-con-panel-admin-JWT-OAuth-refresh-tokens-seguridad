// src/controllers/authController.js
const AuthService = require('../services/authService');
const { logger } = require('../../config/database-sqlite');

class AuthController {
    async register(req, res) {
        try {
            const { email, password, name } = req.body;

            if (!email || !password || !name) {
                return res.status(400).json({
                    success: false,
                    error: 'Email, password y nombre son requeridos'
                });
            }

            if (password.length < 8) {
                return res.status(400).json({
                    success: false,
                    error: 'La contraseña debe tener al menos 8 caracteres'
                });
            }

            const result = await AuthService.register({ email, password, name }, req);

            if (!result.success) {
                return res.status(400).json(result);
            }

            res.status(201).json(result);
        } catch (error) {
            logger.error(`Error en register controller: ${error.message}`);
            res.status(500).json({
                success: false,
                error: 'Error en el registro'
            });
        }
    }

    async login(req, res) {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                return res.status(400).json({
                    success: false,
                    error: 'Email y password son requeridos'
                });
            }

            const result = await AuthService.login(email, password, req);

            if (!result.success) {
                return res.status(401).json(result);
            }

            res.json(result);
        } catch (error) {
            logger.error(`Error en login controller: ${error.message}`);
            res.status(500).json({
                success: false,
                error: 'Error en el login'
            });
        }
    }

    async getProfile(req, res) {
        try {
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    error: 'Usuario no autenticado'
                });
            }

            const result = await AuthService.getProfile(userId);

            if (!result.success) {
                return res.status(404).json(result);
            }

            res.json(result);
        } catch (error) {
            logger.error(`Error en getProfile: ${error.message}`);
            res.status(500).json({
                success: false,
                error: 'Error al obtener perfil'
            });
        }
    }

    async changePassword(req, res) {
        try {
            const userId = req.user?.id;
            const { currentPassword, newPassword } = req.body;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    error: 'Usuario no autenticado'
                });
            }

            if (!currentPassword || !newPassword) {
                return res.status(400).json({
                    success: false,
                    error: 'Contraseña actual y nueva son requeridas'
                });
            }

            if (newPassword.length < 8) {
                return res.status(400).json({
                    success: false,
                    error: 'La nueva contraseña debe tener al menos 8 caracteres'
                });
            }

            const result = await AuthService.changePassword(userId, currentPassword, newPassword);

            if (!result.success) {
                return res.status(400).json(result);
            }

            res.json(result);
        } catch (error) {
            logger.error(`Error en changePassword: ${error.message}`);
            res.status(500).json({
                success: false,
                error: 'Error al cambiar contraseña'
            });
        }
    }

    // ========================================
    // ACTUALIZAR AVATAR - SOLO BASE64 (SIN MULTER)
    // ========================================
    async updateAvatar(req, res) {
        try {
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    error: 'Usuario no autenticado'
                });
            }

            const { avatar } = req.body;

            if (!avatar) {
                return res.status(400).json({
                    success: false,
                    error: 'No se recibió ninguna imagen'
                });
            }

            // Validar que sea una imagen base64 válida
            if (!avatar.startsWith('data:image/')) {
                return res.status(400).json({
                    success: false,
                    error: 'Formato de imagen inválido'
                });
            }

            const result = await AuthService.updateAvatar(userId, avatar);

            if (!result.success) {
                return res.status(400).json(result);
            }

            res.json({
                success: true,
                message: 'Avatar actualizado correctamente',
                avatarUrl: avatar
            });
        } catch (error) {
            logger.error(`Error en updateAvatar: ${error.message}`);
            res.status(500).json({
                success: false,
                error: 'Error al actualizar avatar'
            });
        }
    }

    async updateProfile(req, res) {
        try {
            const userId = req.user?.id;
            const { name, email } = req.body;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    error: 'Usuario no autenticado'
                });
            }

            const result = await AuthService.updateProfile(userId, { name, email });

            if (!result.success) {
                return res.status(400).json(result);
            }

            res.json(result);
        } catch (error) {
            logger.error(`Error en updateProfile: ${error.message}`);
            res.status(500).json({
                success: false,
                error: 'Error al actualizar perfil'
            });
        }
    }

    async getLoginHistory(req, res) {
        try {
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    error: 'Usuario no autenticado'
                });
            }

            const result = await AuthService.getLoginHistory(userId);

            if (!result.success) {
                return res.status(400).json(result);
            }

            res.json(result);
        } catch (error) {
            logger.error(`Error en getLoginHistory: ${error.message}`);
            res.status(500).json({
                success: false,
                error: 'Error al obtener historial'
            });
        }
    }

    async logout(req, res) {
        try {
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    error: 'Usuario no autenticado'
                });
            }

            res.json({
                success: true,
                message: 'Sesión cerrada correctamente'
            });
        } catch (error) {
            logger.error(`Error en logout: ${error.message}`);
            res.status(500).json({
                success: false,
                error: 'Error al cerrar sesión'
            });
        }
    }
}

module.exports = new AuthController();