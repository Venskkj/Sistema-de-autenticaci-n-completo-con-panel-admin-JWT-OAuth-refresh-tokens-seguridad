// src/server.js
const app = require('../app');
const { logger } = require('../config/database-sqlite');  // <--- RUTA CORRECTA

const PORT = process.env.PORT || 3000;

const startServer = () => {
    try {
        const server = app.listen(PORT, () => {
            logger.info(`🚀 Servidor ejecutándose en http://localhost:${PORT}`);
            logger.info(`📡 Modo: ${process.env.NODE_ENV || 'development'}`);
            logger.info(`🗄️  Base de datos: SQLite (data/auth.db)`);
            logger.info(`📊 Health check: http://localhost:${PORT}/health`);
        });

        const shutdown = () => {
            logger.info('🛑 Cerrando servidor...');
            server.close(() => {
                logger.info('✅ Servidor cerrado');
                process.exit(0);
            });
        };

        process.on('SIGTERM', shutdown);
        process.on('SIGINT', shutdown);

        process.on('uncaughtException', (error) => {
            logger.error(`❌ Error no capturado: ${error.stack}`);
        });

        process.on('unhandledRejection', (reason) => {
            logger.error(`❌ Promesa no manejada: ${reason}`);
        });

    } catch (error) {
        logger.error(`❌ Error al iniciar servidor: ${error.message}`);
        process.exit(1);
    }
};

startServer();

module.exports = app;