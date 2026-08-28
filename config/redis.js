// config/redis.js
const redis = require('redis');
const { logger } = require('./database');

let redisClient = null;

const connectRedis = async () => {
  try {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    
    redisClient = redis.createClient({
      url: redisUrl,
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            logger.error('❌ Redis: máximo de reconexiones alcanzado');
            return new Error('Redis connection failed');
          }
          logger.warn(`⚠️ Redis: reconectando... intento ${retries}`);
          return Math.min(retries * 100, 3000);
        },
        timeout: 5000
      }
    });

    redisClient.on('error', (err) => {
      logger.error(`❌ Error de Redis: ${err.message}`);
    });

    redisClient.on('connect', () => {
      logger.info('✅ Redis conectado');
    });

    redisClient.on('reconnecting', () => {
      logger.warn('⚠️ Redis reconectando...');
    });

    redisClient.on('ready', () => {
      logger.info('✅ Redis listo para usar');
    });

    redisClient.on('end', () => {
      logger.warn('⚠️ Conexión Redis cerrada');
    });

    await redisClient.connect();
    return redisClient;
  } catch (error) {
    logger.error(`❌ Error conectando a Redis: ${error.message}`);
    // No lanzar error para que el servidor pueda iniciar sin Redis
    return null;
  }
};

// Funciones auxiliares para Redis
const redisHelpers = {
  // Guardar token en blacklist
  blacklistToken: async (token, expiresIn = 3600) => {
    if (!redisClient) return false;
    try {
      await redisClient.setEx(`blacklist:${token}`, expiresIn, 'true');
      return true;
    } catch (error) {
      logger.error(`Error blacklisting token: ${error.message}`);
      return false;
    }
  },

  // Verificar si token está en blacklist
  isTokenBlacklisted: async (token) => {
    if (!redisClient) return false;
    try {
      const result = await redisClient.get(`blacklist:${token}`);
      return result === 'true';
    } catch (error) {
      logger.error(`Error checking blacklist: ${error.message}`);
      return false;
    }
  },

  // Almacenar sesión de usuario
  storeUserSession: async (userId, sessionData, ttl = 3600) => {
    if (!redisClient) return false;
    try {
      await redisClient.setEx(`session:${userId}`, ttl, JSON.stringify(sessionData));
      return true;
    } catch (error) {
      logger.error(`Error storing session: ${error.message}`);
      return false;
    }
  },

  // Obtener sesión de usuario
  getUserSession: async (userId) => {
    if (!redisClient) return null;
    try {
      const data = await redisClient.get(`session:${userId}`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error(`Error getting session: ${error.message}`);
      return null;
    }
  },

  // Eliminar sesión
  deleteUserSession: async (userId) => {
    if (!redisClient) return false;
    try {
      await redisClient.del(`session:${userId}`);
      return true;
    } catch (error) {
      logger.error(`Error deleting session: ${error.message}`);
      return false;
    }
  },

  // Rate limiting con Redis
  incrementRateLimit: async (key, windowMs) => {
    if (!redisClient) return { count: 0, ttl: 0 };
    try {
      const current = await redisClient.incr(`rate:${key}`);
      if (current === 1) {
        await redisClient.expire(`rate:${key}`, Math.ceil(windowMs / 1000));
      }
      const ttl = await redisClient.ttl(`rate:${key}`);
      return { count: current, ttl: ttl > 0 ? ttl : 0 };
    } catch (error) {
      logger.error(`Error rate limiting: ${error.message}`);
      return { count: 0, ttl: 0 };
    }
  },

  // Limpiar datos de un usuario
  clearUserData: async (userId) => {
    if (!redisClient) return false;
    try {
      const keys = await redisClient.keys(`*:${userId}*`);
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
      return true;
    } catch (error) {
      logger.error(`Error clearing user data: ${error.message}`);
      return false;
    }
  },

  // Verificar conexión
  isConnected: () => {
    return redisClient && redisClient.isOpen;
  }
};

// Función para cerrar conexión
const disconnectRedis = async () => {
  try {
    if (redisClient) {
      await redisClient.quit();
      redisClient = null;
      logger.info('✅ Redis desconectado correctamente');
    }
  } catch (error) {
    logger.error(`❌ Error al desconectar Redis: ${error.message}`);
  }
};

module.exports = { 
  connectRedis, 
  disconnectRedis, 
  redisClient, 
  redisHelpers 
};