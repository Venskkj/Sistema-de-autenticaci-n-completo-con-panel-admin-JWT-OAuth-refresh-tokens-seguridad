// update-database.js
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'data', 'auth.db');

console.log('========================================');
console.log('  ACTUALIZANDO BASE DE DATOS');
console.log('========================================');
console.log('');

if (!fs.existsSync(DB_PATH)) {
    console.log('❌ Base de datos no encontrada en:', DB_PATH);
    console.log('💡 Ejecuta primero el servidor para crear la base de datos');
    process.exit(1);
}

const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('❌ Error conectando a SQLite:', err.message);
        process.exit(1);
    }
    console.log('✅ Conectado a la base de datos');
    updateDatabase();
});

function updateDatabase() {
    db.serialize(() => {
        console.log('📋 Verificando columnas de la tabla users...');
        
        db.all("PRAGMA table_info(users)", (err, columns) => {
            if (err) {
                console.error('❌ Error:', err.message);
                db.close();
                process.exit(1);
            }
            
            const columnNames = columns.map(c => c.name);
            console.log('📊 Columnas actuales:', columnNames.join(', '));
            console.log('');
            
            const columnsToAdd = [
                { name: 'avatar', type: 'TEXT' },
                { name: 'lastLoginIp', type: 'TEXT' },
                { name: 'lastLoginCountry', type: 'TEXT' },
                { name: 'lastLoginCity', type: 'TEXT' },
                { name: 'lastLoginDevice', type: 'TEXT' },
                { name: 'lastLoginBrowser', type: 'TEXT' },
                { name: 'createdIp', type: 'TEXT' },
                { name: 'createdCountry', type: 'TEXT' },
                { name: 'createdCity', type: 'TEXT' },
                { name: 'createdDevice', type: 'TEXT' },
                { name: 'createdBrowser', type: 'TEXT' },
                { name: 'createdOs', type: 'TEXT' }
            ];
            
            let addedCount = 0;
            
            columnsToAdd.forEach(col => {
                if (!columnNames.includes(col.name)) {
                    console.log(`➕ Agregando columna: ${col.name} (${col.type})`);
                    db.run(`ALTER TABLE users ADD COLUMN ${col.name} ${col.type}`, (err) => {
                        if (err) {
                            console.error(`❌ Error agregando ${col.name}:`, err.message);
                        } else {
                            console.log(`✅ Columna ${col.name} agregada`);
                            addedCount++;
                        }
                    });
                } else {
                    console.log(`⏭️ Columna ${col.name} ya existe`);
                }
            });
            
            setTimeout(() => {
                console.log('');
                console.log(`✅ ${addedCount} columnas agregadas`);
                console.log('');
                console.log('========================================');
                console.log('  ✅ ACTUALIZACIÓN COMPLETADA');
                console.log('========================================');
                db.close();
            }, 2000);
        });
    });
}