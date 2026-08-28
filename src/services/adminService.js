// src/services/adminService.js
const User = require('../models/UserSQLite');
const { dbHelpers } = require('../../config/database-sqlite');
const { logger } = require('../../config/database-sqlite');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const DetectIP = require('./DetectIP');

class AdminService {
    // Crear usuario especial (admin o común)
    async createUserSpecial(userData, req) {
        try {
            const { email, password, name, isAdmin = false } = userData;
            const role = isAdmin ? 'admin' : 'user';

            // Verificar si ya existe
            const existing = await User.findByEmail(email);
            if (existing) {
                return { success: false, error: 'El email ya está registrado' };
            }

            // Obtener información de IP
            const ipInfo = await DetectIP.getFullInfo(req);

            // Hash de la contraseña
            const salt = await bcrypt.genSalt(12);
            const hashedPassword = await bcrypt.hash(password, salt);
            const id = uuidv4();

            const user = {
                id,
                email: email.toLowerCase(),
                password: hashedPassword,
                name,
                role,
                createdIp: ipInfo.ip,
                createdCountry: ipInfo.country,
                createdCity: ipInfo.city,
                createdDevice: ipInfo.deviceType,
                createdBrowser: ipInfo.browser,
                createdOs: ipInfo.os,
                createdAt: Math.floor(Date.now() / 1000)
            };

            await dbHelpers.createUser(user);

            logger.info(`Usuario ${role} creado por API especial: ${email}`);

            return {
                success: true,
                data: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    createdIp: user.createdIp,
                    createdCountry: user.createdCountry,
                    createdCity: user.createdCity
                }
            };
        } catch (error) {
            logger.error(`Error en createUserSpecial: ${error.message}`);
            return { success: false, error: 'Error al crear usuario' };
        }
    }

    // Obtener todos los usuarios
    async getAllUsers() {
        try {
            const users = await dbHelpers.getAllUsers();
            // Remover passwords
            users.forEach(u => delete u.password);
            return { success: true, data: users };
        } catch (error) {
            logger.error(`Error en getAllUsers: ${error.message}`);
            return { success: false, error: 'Error al obtener usuarios' };
        }
    }

    // Cambiar rol de usuario
    async changeUserRole(userId, newRole) {
        try {
            if (!['user', 'admin', 'moderator'].includes(newRole)) {
                return { success: false, error: 'Rol inválido' };
            }

            const user = await User.findById(userId);
            if (!user) {
                return { success: false, error: 'Usuario no encontrado' };
            }

            await dbHelpers.updateUserRole(userId, newRole);
            logger.info(`Rol de usuario ${user.email} cambiado a ${newRole}`);

            return { success: true, message: 'Rol actualizado correctamente' };
        } catch (error) {
            logger.error(`Error en changeUserRole: ${error.message}`);
            return { success: false, error: 'Error al cambiar rol' };
        }
    }

    // Eliminar usuario (hard delete)
    async deleteUser(userId) {
        try {
            const user = await User.findById(userId);
            if (!user) {
                return { success: false, error: 'Usuario no encontrado' };
            }

            await dbHelpers.deleteUser(userId);
            logger.info(`Usuario eliminado: ${user.email}`);

            return { success: true, message: 'Usuario eliminado correctamente' };
        } catch (error) {
            logger.error(`Error en deleteUser: ${error.message}`);
            return { success: false, error: 'Error al eliminar usuario' };
        }
    }

    // Obtener historial de login de un usuario
    async getUserLoginHistory(userId) {
        try {
            const history = await dbHelpers.getLoginHistory(userId);
            return { success: true, data: history };
        } catch (error) {
            logger.error(`Error en getUserLoginHistory: ${error.message}`);
            return { success: false, error: 'Error al obtener historial' };
        }
    }

    // Obtener estadísticas del sistema
    async getStats() {
        try {
            const users = await dbHelpers.getAllUsers();
            const total = users.length;
            const admins = users.filter(u => u.role === 'admin').length;
            const users_count = users.filter(u => u.role === 'user').length;

            // Usuarios de los últimos 7 días
            const last_7_days = users.filter(u => {
                const days = (Date.now() - (u.createdAt || 0) * 1000) / (1000 * 60 * 60 * 24);
                return days <= 7;
            }).length;

            return {
                success: true,
                data: {
                    total_users: total,
                    admins: admins,
                    users: users_count,
                    last_7_days: last_7_days
                }
            };
        } catch (error) {
            logger.error(`Error en getStats: ${error.message}`);
            return { success: false, error: 'Error al obtener estadísticas' };
        }
    }
}

module.exports = new AdminService();