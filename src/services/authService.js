// src/services/authService.js
const User = require('../models/UserSQLite');
const JWTService = require('./jwtService');
const DetectIP = require('./DetectIP');
const { logger } = require('../../config/database-sqlite');
const crypto = require('crypto');

class AuthService {
    async register(userData, req) {
        try {
            const { email, password, name } = userData;

            const existingUser = await User.findByEmail(email.toLowerCase());
            if (existingUser) {
                return { success: false, error: 'El email ya está registrado' };
            }

            const ipInfo = await DetectIP.getFullInfo(req);
            
            const user = await User.create({
                email: email.toLowerCase(),
                password,
                name,
                createdIp: ipInfo.ip,
                createdCountry: ipInfo.country,
                createdCity: ipInfo.city,
                createdDevice: ipInfo.deviceType,
                createdBrowser: ipInfo.browser,
                createdOs: ipInfo.os,
                createdAt: Math.floor(Date.now() / 1000)
            });

            logger.info(`Usuario registrado: ${user.email} desde IP: ${ipInfo.ip}`);

            return {
                success: true,
                data: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role || 'user',
                    createdAt: user.createdAt || Math.floor(Date.now() / 1000),
                    createdIp: ipInfo.ip,
                    createdCountry: ipInfo.country,
                    createdCity: ipInfo.city,
                    createdDevice: ipInfo.deviceType,
                    createdBrowser: ipInfo.browser,
                    createdOs: ipInfo.os
                }
            };
        } catch (error) {
            logger.error(`Error en registro: ${error.message}`);
            return { success: false, error: 'Error al registrar usuario' };
        }
    }

    async login(email, password, req) {
        try {
            const user = await User.findByEmail(email.toLowerCase());
            if (!user) {
                return { success: false, error: 'Credenciales inválidas' };
            }

            const isPasswordValid = await User.comparePassword(password, user.password);
            if (!isPasswordValid) {
                await User.incrementLoginAttempts(email);
                return { success: false, error: 'Credenciales inválidas' };
            }

            await User.resetLoginAttempts(email);

            const ipInfo = await DetectIP.getFullInfo(req);

            const deviceId = crypto.randomBytes(16).toString('hex');
            const tokenPair = JWTService.generateTokenPair(user.id, user.email, deviceId, user.role);

            await User.saveRefreshToken({
                userId: user.id,
                token: tokenPair.refreshToken,
                deviceId: deviceId,
                ip: ipInfo.ip,
                userAgent: ipInfo.userAgent,
                expiresAt: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60
            });

            const sessionId = crypto.randomBytes(32).toString('hex');
            await User.saveSession({
                userId: user.id,
                sessionId: sessionId,
                deviceId: deviceId,
                ip: ipInfo.ip,
                userAgent: ipInfo.userAgent
            });

            await User.update(user.id, {
                lastLogin: Math.floor(Date.now() / 1000),
                lastLoginIp: ipInfo.ip,
                lastLoginCountry: ipInfo.country,
                lastLoginCity: ipInfo.city,
                lastLoginDevice: ipInfo.deviceType,
                lastLoginBrowser: ipInfo.browser
            });

            await User.saveLoginHistory({
                userId: user.id,
                ip: ipInfo.ip,
                country: ipInfo.country,
                city: ipInfo.city,
                device: ipInfo.deviceType,
                browser: ipInfo.browser,
                os: ipInfo.os,
                loginTime: Math.floor(Date.now() / 1000),
                success: 1
            });

            logger.info(`Usuario logueado: ${user.email} desde IP: ${ipInfo.ip}`);

            return {
                success: true,
                data: {
                    user: {
                        id: user.id,
                        email: user.email,
                        name: user.name,
                        role: user.role,
                        avatar: user.avatar || null,
                        createdAt: user.createdAt || Math.floor(Date.now() / 1000),
                        createdIp: user.createdIp || 'No registrada',
                        createdCountry: user.createdCountry || 'No registrado',
                        createdCity: user.createdCity || 'No registrado',
                        createdDevice: user.createdDevice || 'No registrado',
                        createdBrowser: user.createdBrowser || 'No registrado',
                        createdOs: user.createdOs || 'No registrado',
                        lastLogin: Math.floor(Date.now() / 1000),
                        lastLoginIp: ipInfo.ip,
                        lastLoginCountry: ipInfo.country,
                        lastLoginCity: ipInfo.city,
                        lastLoginDevice: ipInfo.deviceType,
                        lastLoginBrowser: ipInfo.browser
                    },
                    tokens: {
                        accessToken: tokenPair.accessToken,
                        refreshToken: tokenPair.refreshToken,
                        expiresIn: tokenPair.expiresIn
                    },
                    sessionId
                }
            };
        } catch (error) {
            logger.error(`Error en login: ${error.message}`);
            return { success: false, error: 'Error al iniciar sesión' };
        }
    }

    async getProfile(userId) {
        try {
            const user = await User.findById(userId);
            if (!user) {
                return { success: false, error: 'Usuario no encontrado' };
            }
            delete user.password;
            return { success: true, data: user };
        } catch (error) {
            logger.error(`Error en perfil: ${error.message}`);
            return { success: false, error: 'Error al obtener perfil' };
        }
    }

    async changePassword(userId, currentPassword, newPassword) {
        try {
            const user = await User.findById(userId);
            if (!user) {
                return { success: false, error: 'Usuario no encontrado' };
            }

            const isValid = await User.comparePassword(currentPassword, user.password);
            if (!isValid) {
                return { success: false, error: 'Contraseña actual incorrecta' };
            }

            const bcrypt = require('bcryptjs');
            const salt = await bcrypt.genSalt(12);
            const hashedPassword = await bcrypt.hash(newPassword, salt);
            
            await User.update(userId, { password: hashedPassword });

            logger.info(`Contraseña cambiada para: ${user.email}`);
            return { success: true, message: 'Contraseña actualizada exitosamente' };
        } catch (error) {
            logger.error(`Error en cambio de contraseña: ${error.message}`);
            return { success: false, error: 'Error al cambiar contraseña' };
        }
    }

    async updateAvatar(userId, avatarUrl) {
        try {
            await User.update(userId, { avatar: avatarUrl });
            return { success: true, message: 'Avatar actualizado correctamente' };
        } catch (error) {
            logger.error(`Error actualizando avatar: ${error.message}`);
            return { success: false, error: 'Error al actualizar avatar' };
        }
    }

    async updateProfile(userId, updateData) {
        try {
            const user = await User.findById(userId);
            if (!user) {
                return { success: false, error: 'Usuario no encontrado' };
            }

            const allowedFields = ['name', 'email'];
            const update = {};
            
            for (const field of allowedFields) {
                if (updateData[field] !== undefined) {
                    update[field] = updateData[field];
                }
            }

            if (update.email && update.email !== user.email) {
                const existingUser = await User.findByEmail(update.email);
                if (existingUser) {
                    return { success: false, error: 'Email ya está en uso' };
                }
            }

            await User.update(userId, update);
            
            logger.info(`Perfil actualizado para: ${user.email}`);
            return { success: true, message: 'Perfil actualizado correctamente' };
        } catch (error) {
            logger.error(`Error actualizando perfil: ${error.message}`);
            return { success: false, error: 'Error al actualizar perfil' };
        }
    }

    // ========================================
    // NUEVO MÉTODO: OBTENER HISTORIAL DE LOGIN
    // ========================================
    async getLoginHistory(userId) {
        try {
            const history = await User.getLoginHistory(userId, 50);
            return { success: true, data: history };
        } catch (error) {
            logger.error(`Error en getLoginHistory: ${error.message}`);
            return { success: false, error: 'Error al obtener historial' };
        }
    }
}

module.exports = new AuthService();