const rateLimit = require('express-rate-limit');
const { redisHelpers } = require('../../config/redis');
const { logger } = require('../../config/database');

// Rate limiter basado en memoria (fallback)
const createMemoryLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      error: message || 'Demasiadas solicitudes, por favor intenta más tarde'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
      // Saltar rate limiting para IPs internas (opcional)
      const ip = req.ip;
      return ip === '127.0.0.1' || ip === '::1';
    }
  });
};

// Rate limiter con Redis (mejor para producción)
const createRedisLimiter = (windowMs, max, message) => {
  return async (req, res, next) => {
    try {
      const key = `rate:${req.ip}:${req.path}`;
      const { count, ttl } = await redisHelpers.incrementRateLimit(key, windowMs);
      
      // Configurar headers
      res.setHeader('X-RateLimit-Limit', max);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, max - count));
      res.setHeader('X-RateLimit-Reset', new Date(Date.now() + ttl * 1000).toISOString());

      if (count > max) {
        return res.status(429).json({
          success: false,
          error: message || 'Demasiadas solicitudes, por favor intenta más tarde',
          retryAfter: ttl
        });
      }

      next();
    } catch (error) {
      // Si Redis falla, usar memoria
      logger.warn(`Redis rate limit error: ${error.message}, using memory fallback`);
      return createMemoryLimiter(windowMs, max, message)(req, res, next);
    }
  };
};

// Configuraciones de rate limiting
const rateLimiters = {
  // General: 100 solicitudes por 15 minutos
  general: (windowMs = 15 * 60 * 1000, max = 100) => {
    return process.env.REDIS_URL 
      ? createRedisLimiter(windowMs, max)
      : createMemoryLimiter(windowMs, max);
  },

  // Login: 5 intentos por 15 minutos
  login: (windowMs = 15 * 60 * 1000, max = 5) => {
    return process.env.REDIS_URL
      ? createRedisLimiter(windowMs, max, 'Demasiados intentos de login')
      : createMemoryLimiter(windowMs, max, 'Demasiados intentos de login');
  },

  // Registro: 3 intentos por hora
  register: (windowMs = 60 * 60 * 1000, max = 3) => {
    return process.env.REDIS_URL
      ? createRedisLimiter(windowMs, max, 'Demasiados intentos de registro')
      : createMemoryLimiter(windowMs, max, 'Demasiados intentos de registro');
  },

  // Refresh: 10 solicitudes por hora
  refresh: (windowMs = 60 * 60 * 1000, max = 10) => {
    return process.env.REDIS_URL
      ? createRedisLimiter(windowMs, max, 'Demasiados intentos de refresh')
      : createMemoryLimiter(windowMs, max, 'Demasiados intentos de refresh');
  },

  // API general: 1000 solicitudes por hora
  api: (windowMs = 60 * 60 * 1000, max = 1000) => {
    return process.env.REDIS_URL
      ? createRedisLimiter(windowMs, max)
      : createMemoryLimiter(windowMs, max);
  }
};

// Middleware personalizado con configuración dinámica
const rateLimiter = (type = 'general', options = {}) => {
  const limiter = rateLimiters[type];
  if (!limiter) {
    logger.warn(`Rate limiter type "${type}" not found, using general`);
    return rateLimiters.general();
  }
  
  const { windowMs, max } = options;
  return limiter(windowMs, max);
};

module.exports = {
  rateLimiter,
  rateLimiters,
  createRedisLimiter,
  createMemoryLimiter
};