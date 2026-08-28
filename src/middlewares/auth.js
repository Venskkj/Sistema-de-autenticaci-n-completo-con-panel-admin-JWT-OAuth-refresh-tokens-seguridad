// src/middlewares/auth.js
const JWTService = require('../services/jwtService');
const { logger } = require('../../config/database-sqlite');

const authMiddleware = {
    verifyToken: async (req, res, next) => {
        try {
            const authHeader = req.headers.authorization;

            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                return res.status(401).json({
                    success: false,
                    error: 'Token de autenticación requerido'
                });
            }

            const token = authHeader.split(' ')[1];
            const decoded = JWTService.verifyAccessToken(token);

            req.user = {
                id: decoded.userId,
                email: decoded.email,
                role: decoded.role || 'user'
            };

            next();
        } catch (error) {
            logger.error(`Auth middleware error: ${error.message}`);
            return res.status(401).json({
                success: false,
                error: 'Token inválido o expirado'
            });
        }
    },

    authorize: (roles = []) => {
        return (req, res, next) => {
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    error: 'Usuario no autenticado'
                });
            }

            if (roles.length === 0) {
                return next();
            }

            if (!roles.includes(req.user.role)) {
                return res.status(403).json({
                    success: false,
                    error: 'Acceso denegado. Se requiere rol: ' + roles.join(', ')
                });
            }

            next();
        };
    }
};

module.exports = authMiddleware;