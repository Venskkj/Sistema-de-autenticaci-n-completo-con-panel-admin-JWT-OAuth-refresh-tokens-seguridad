// check-db.js
const { db, logger, checkDatabase } = require('./config/database-sqlite');

console.log('========================================');
console.log('  VERIFICANDO BASE DE DATOS');
console.log('========================================');
console.log('');

// Verificar tablas
db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, tables) => {
    if (err) {
        console.error('Error:', err);
        return;
    }
    console.log('📋 Tablas en la base de datos:');
    tables.forEach(table => {
        console.log(`   - ${table.name}`);
    });
    console.log('');
});

// Contar usuarios
db.get("SELECT COUNT(*) as count FROM users", (err, row) => {
    if (err) {
        console.error('Error:', err);
        return;
    }
    console.log(`👥 Usuarios registrados: ${row.count}`);
    console.log('');
});

// Mostrar usuarios
db.all("SELECT id, email, name, createdAt FROM users WHERE deletedAt IS NULL", (err, rows) => {
    if (err) {
        console.error('Error:', err);
        return;
    }
    console.log('📊 Lista de usuarios:');
    if (rows.length === 0) {
        console.log('   No hay usuarios registrados');
    } else {
        rows.forEach(user => {
            const date = user.createdAt ? new Date(user.createdAt * 1000).toLocaleString() : 'Fecha desconocida';
            console.log(`   - ${user.email} (${user.name}) - Creado: ${date}`);
        });
    }
    console.log('');
});

console.log('========================================');
console.log('📍 Ubicación de la base de datos:');
console.log(`   ${require('path').join(__dirname, 'data/auth.db')}`);
console.log('========================================');

// Cerrar conexión
setTimeout(() => {
    db.close(() => {
        console.log('✅ Conexión cerrada');
    });
}, 1000);