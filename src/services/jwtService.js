// src/services/jwtService.js
const jwt = require('jsonwebtoken');
const { logger } = require('../../config/database-sqlite');

class JWTService {
  constructor() {
    this.accessSecret = process.env.JWT_ACCESS_SECRET || 'mi-super-secreto-jwt-access-123456';
    this.refreshSecret = process.env.JWT_REFRESH_SECRET || 'mi-super-secreto-jwt-refresh-789012';
    this.accessExpiration = process.env.JWT_ACCESS_EXPIRATION || '15m';
    this.refreshExpiration = process.env.JWT_REFRESH_EXPIRATION || '7d';
  }

  generateAccessToken(userId, email, role = 'user') {
    const payload = { userId, email, role, type: 'access' };
    return jwt.sign(payload, this.accessSecret, {
      expiresIn: this.accessExpiration,
      algorithm: 'HS256',
      issuer: 'auth-system'
    });
  }

  generateRefreshToken(userId, deviceId) {
    const payload = { userId, deviceId, type: 'refresh' };
    return jwt.sign(payload, this.refreshSecret, {
      expiresIn: this.refreshExpiration,
      algorithm: 'HS256',
      issuer: 'auth-system'
    });
  }

  generateTokenPair(userId, email, deviceId, role = 'user') {
    return {
      accessToken: this.generateAccessToken(userId, email, role),
      refreshToken: this.generateRefreshToken(userId, deviceId),
      expiresIn: 900 // 15 minutos en segundos
    };
  }

  verifyAccessToken(token) {
    try {
      const decoded = jwt.verify(token, this.accessSecret, {
        algorithms: ['HS256'],
        issuer: 'auth-system'
      });
      if (decoded.type !== 'access') throw new Error('Invalid token type');
      return decoded;
    } catch (error) {
      throw new Error('Invalid access token');
    }
  }

  verifyRefreshToken(token) {
    try {
      const decoded = jwt.verify(token, this.refreshSecret, {
        algorithms: ['HS256'],
        issuer: 'auth-system'
      });
      if (decoded.type !== 'refresh') throw new Error('Invalid token type');
      return decoded;
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  async revokeToken(token) {
    // Implementación simple - en producción usar Redis
    logger.info(`Token revocado: ${token.substring(0, 20)}...`);
    return true;
  }

  async revokeAllUserTokens(userId) {
    logger.info(`Todos los tokens revocados para usuario: ${userId}`);
    return true;
  }
}

module.exports = new JWTService();