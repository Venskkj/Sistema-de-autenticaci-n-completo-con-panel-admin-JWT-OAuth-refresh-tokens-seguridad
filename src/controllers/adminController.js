// src/controllers/adminController.js
const AdminService = require('../services/adminService');
const { logger } = require('../../config/database-sqlite');

class AdminController {
    async createUserSpecial(req, res) {
        try {
            const { email, password, name, isAdmin = false } = req.body;

            if (!email || !password || !name) {
                return res.status(400).json({
                    success: false,
                    error: 'Email, password y nombre son requeridos'
                });
            }

            const result = await AdminService.createUserSpecial({ email, password, name, isAdmin }, req);

            if (!result.success) {
                return res.status(400).json(result);
            }

            res.status(201).json(result);
        } catch (error) {
            logger.error(`Error en createUserSpecial: ${error.message}`);
            res.status(500).json({ success: false, error: 'Error al crear usuario' });
        }
    }

    async getAllUsers(req, res) {
        try {
            const result = await AdminService.getAllUsers();
            if (!result.success) {
                return res.status(400).json(result);
            }
            res.json(result);
        } catch (error) {
            logger.error(`Error en getAllUsers: ${error.message}`);
            res.status(500).json({ success: false, error: 'Error al obtener usuarios' });
        }
    }

    async changeUserRole(req, res) {
        try {
            const { userId, role } = req.body;

            if (!userId || !role) {
                return res.status(400).json({
                    success: false,
                    error: 'userId y role son requeridos'
                });
            }

            const result = await AdminService.changeUserRole(userId, role);

            if (!result.success) {
                return res.status(400).json(result);
            }

            res.json(result);
        } catch (error) {
            logger.error(`Error en changeUserRole: ${error.message}`);
            res.status(500).json({ success: false, error: 'Error al cambiar rol' });
        }
    }

    async deleteUser(req, res) {
        try {
            const { userId } = req.params;

            if (!userId) {
                return res.status(400).json({
                    success: false,
                    error: 'userId es requerido'
                });
            }

            const result = await AdminService.deleteUser(userId);

            if (!result.success) {
                return res.status(400).json(result);
            }

            res.json(result);
        } catch (error) {
            logger.error(`Error en deleteUser: ${error.message}`);
            res.status(500).json({ success: false, error: 'Error al eliminar usuario' });
        }
    }

    async getUserLoginHistory(req, res) {
        try {
            const { userId } = req.params;

            if (!userId) {
                return res.status(400).json({
                    success: false,
                    error: 'userId es requerido'
                });
            }

            const result = await AdminService.getUserLoginHistory(userId);

            if (!result.success) {
                return res.status(400).json(result);
            }

            res.json(result);
        } catch (error) {
            logger.error(`Error en getUserLoginHistory: ${error.message}`);
            res.status(500).json({ success: false, error: 'Error al obtener historial' });
        }
    }

    async getStats(req, res) {
        try {
            const result = await AdminService.getStats();

            if (!result.success) {
                return res.status(400).json(result);
            }

            res.json(result);
        } catch (error) {
            logger.error(`Error en getStats: ${error.message}`);
            res.status(500).json({ success: false, error: 'Error al obtener estadísticas' });
        }
    }
}

module.exports = new AdminController();