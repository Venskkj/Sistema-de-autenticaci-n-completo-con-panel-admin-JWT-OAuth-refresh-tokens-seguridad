// config/database.js
const mongoose = require('mongoose');
const winston = require('winston');
const path = require('path');
const fs = require('fs');

// Crear carpeta de logs si no existe
const logDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// Configurar logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss'
    }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
  ),
  defaultMeta: { service: 'auth-service' },
  transports: [
    new winston.transports.File({ 
      filename: path.join(logDir, 'error.log'), 
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    new winston.transports.File({ 
      filename: path.join(logDir, 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Función para conectar a MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/auth_db', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    logger.info(`✅ MongoDB Conectado: ${conn.connection.host}`);
    
    // Manejar eventos de conexión
    mongoose.connection.on('disconnected', () => {
      logger.warn('⚠️ MongoDB desconectado');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('✅ MongoDB reconectado');
    });

    mongoose.connection.on('error', (err) => {
      logger.error(`❌ Error de MongoDB: ${err.message}`);
    });

    return conn;
  } catch (error) {
    logger.error(`❌ Error conectando a MongoDB: ${error.message}`);
    process.exit(1);
  }
};

// Función para cerrar conexión
const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    logger.info('✅ MongoDB desconectado correctamente');
  } catch (error) {
    logger.error(`❌ Error al desconectar MongoDB: ${error.message}`);
  }
};

module.exports = { 
  connectDB, 
  disconnectDB, 
  logger 
};