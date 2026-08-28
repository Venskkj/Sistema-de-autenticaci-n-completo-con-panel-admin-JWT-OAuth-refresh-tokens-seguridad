// config/database-sqlite.js
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '../data');
const DB_PATH = path.join(dataDir, 'auth.db');

if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const logger = {
    info: (msg) => console.log(`[INFO] ${msg}`),
    error: (msg) => console.log(`[ERROR] ${msg}`)
};

const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        logger.error(`❌ Error conectando a SQLite: ${err.message}`);
        process.exit(1);
    } else {
        logger.info(`✅ SQLite conectado correctamente`);
        createTables();
    }
});

function createTables() {
    db.serialize(() => {
        // Tabla users COMPLETA
        db.run(`
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                name TEXT NOT NULL,
                role TEXT DEFAULT 'user',
                avatar TEXT,
                isEmailVerified INTEGER DEFAULT 0,
                emailVerificationToken TEXT,
                emailVerificationExpires INTEGER,
                passwordResetToken TEXT,
                passwordResetExpires INTEGER,
                createdAt INTEGER,
                updatedAt INTEGER,
                lastLogin INTEGER,
                lastLoginIp TEXT,
                lastLoginCountry TEXT,
                lastLoginCity TEXT,
                lastLoginDevice TEXT,
                lastLoginBrowser TEXT,
                createdIp TEXT,
                createdCountry TEXT,
                createdCity TEXT,
                createdDevice TEXT,
                createdBrowser TEXT,
                createdOs TEXT,
                loginAttempts INTEGER DEFAULT 0,
                lockUntil INTEGER,
                deletedAt INTEGER
            )
        `);

        // Tabla login_history (historial de inicios de sesión)
        db.run(`
            CREATE TABLE IF NOT EXISTS login_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                userId TEXT NOT NULL,
                ip TEXT,
                country TEXT,
                city TEXT,
                device TEXT,
                browser TEXT,
                os TEXT,
                loginTime INTEGER,
                success INTEGER DEFAULT 1,
                FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // Tabla refresh_tokens
        db.run(`
            CREATE TABLE IF NOT EXISTS refresh_tokens (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                userId TEXT NOT NULL,
                token TEXT NOT NULL,
                deviceId TEXT NOT NULL,
                ip TEXT,
                userAgent TEXT,
                expiresAt INTEGER NOT NULL,
                revoked INTEGER DEFAULT 0,
                createdAt INTEGER DEFAULT (strftime('%s', 'now')),
                FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // Tabla active_sessions
        db.run(`
            CREATE TABLE IF NOT EXISTS active_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                userId TEXT NOT NULL,
                sessionId TEXT NOT NULL UNIQUE,
                deviceId TEXT NOT NULL,
                ip TEXT,
                userAgent TEXT,
                lastActivity INTEGER,
                createdAt INTEGER DEFAULT (strftime('%s', 'now')),
                FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // Índices
        db.run(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_login_history_userId ON login_history(userId)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens(token)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_active_sessions_sessionId ON active_sessions(sessionId)`);

        logger.info('✅ Tablas creadas/verificadas');
    });
}

// ========================================
// HELPERS
// ========================================
const dbHelpers = {
    getUserByEmail: (email) => {
        return new Promise((resolve, reject) => {
            db.get('SELECT * FROM users WHERE email = ? AND deletedAt IS NULL', [email], (err, row) => {
                if (err) reject(err);
                resolve(row);
            });
        });
    },

    getUserById: (id) => {
        return new Promise((resolve, reject) => {
            db.get('SELECT * FROM users WHERE id = ? AND deletedAt IS NULL', [id], (err, row) => {
                if (err) reject(err);
                resolve(row);
            });
        });
    },

    getAllUsers: () => {
        return new Promise((resolve, reject) => {
            db.all('SELECT * FROM users WHERE deletedAt IS NULL ORDER BY createdAt DESC', (err, rows) => {
                if (err) reject(err);
                resolve(rows);
            });
        });
    },

    createUser: (user) => {
        return new Promise((resolve, reject) => {
            const { 
                id, email, password, name, role = 'user', avatar,
                createdIp, createdCountry, createdCity, createdDevice, 
                createdBrowser, createdOs, createdAt
            } = user;
            
            db.run(
                `INSERT INTO users (
                    id, email, password, name, role, avatar,
                    createdIp, createdCountry, createdCity, createdDevice, 
                    createdBrowser, createdOs, createdAt
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    id, email, password, name, role, avatar || null,
                    createdIp || null, createdCountry || null, createdCity || null,
                    createdDevice || null, createdBrowser || null, createdOs || null,
                    createdAt || Math.floor(Date.now() / 1000)
                ],
                function(err) {
                    if (err) reject(err);
                    else resolve({ id, email, name, role });
                }
            );
        });
    },

    updateUser: (id, data) => {
        return new Promise((resolve, reject) => {
            const fields = [];
            const values = [];
            
            Object.keys(data).forEach(key => {
                if (key !== 'id' && key !== 'password') {
                    fields.push(`${key} = ?`);
                    values.push(data[key]);
                }
            });
            
            if (fields.length === 0) {
                resolve({ id });
                return;
            }
            
            values.push(id);
            db.run(
                `UPDATE users SET ${fields.join(', ')}, updatedAt = strftime('%s', 'now') WHERE id = ?`,
                values,
                function(err) {
                    if (err) reject(err);
                    else resolve({ id, ...data });
                }
            );
        });
    },

    saveLoginHistory: (data) => {
        return new Promise((resolve, reject) => {
            const { userId, ip, country, city, device, browser, os, loginTime, success = 1 } = data;
            db.run(
                `INSERT INTO login_history (userId, ip, country, city, device, browser, os, loginTime, success)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [userId, ip, country, city, device, browser, os, loginTime || Math.floor(Date.now() / 1000), success],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });
    },

    getLoginHistory: (userId, limit = 20) => {
        return new Promise((resolve, reject) => {
            db.all(
                `SELECT * FROM login_history WHERE userId = ? ORDER BY loginTime DESC LIMIT ?`,
                [userId, limit],
                (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                }
            );
        });
    },

    saveRefreshToken: (tokenData) => {
        return new Promise((resolve, reject) => {
            const { userId, token, deviceId, ip, userAgent, expiresAt } = tokenData;
            db.run(
                `INSERT INTO refresh_tokens (userId, token, deviceId, ip, userAgent, expiresAt) VALUES (?, ?, ?, ?, ?, ?)`,
                [userId, token, deviceId, ip, userAgent, expiresAt],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });
    },

    getRefreshToken: (token) => {
        return new Promise((resolve, reject) => {
            db.get(
                `SELECT * FROM refresh_tokens WHERE token = ? AND revoked = 0 AND expiresAt > strftime('%s', 'now')`,
                [token],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                }
            );
        });
    },

    revokeRefreshToken: (token) => {
        return new Promise((resolve, reject) => {
            db.run(
                `UPDATE refresh_tokens SET revoked = 1 WHERE token = ?`,
                [token],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.changes > 0);
                }
            );
        });
    },

    saveActiveSession: (sessionData) => {
        return new Promise((resolve, reject) => {
            const { userId, sessionId, deviceId, ip, userAgent } = sessionData;
            db.run(
                `INSERT INTO active_sessions (userId, sessionId, deviceId, ip, userAgent, lastActivity) 
                 VALUES (?, ?, ?, ?, ?, strftime('%s', 'now'))`,
                [userId, sessionId, deviceId, ip, userAgent],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });
    },

    getActiveSessions: (userId) => {
        return new Promise((resolve, reject) => {
            db.all(
                `SELECT * FROM active_sessions WHERE userId = ? ORDER BY createdAt DESC`,
                [userId],
                (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                }
            );
        });
    },

    deleteActiveSession: (sessionId) => {
        return new Promise((resolve, reject) => {
            db.run(
                `DELETE FROM active_sessions WHERE sessionId = ?`,
                [sessionId],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.changes > 0);
                }
            );
        });
    },

    deleteAllSessions: (userId) => {
        return new Promise((resolve, reject) => {
            db.run(
                `DELETE FROM active_sessions WHERE userId = ?`,
                [userId],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.changes);
                }
            );
        });
    },

    incrementLoginAttempts: (email) => {
        return new Promise((resolve, reject) => {
            db.run(
                `UPDATE users SET loginAttempts = loginAttempts + 1 WHERE email = ?`,
                [email],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.changes > 0);
                }
            );
        });
    },

    resetLoginAttempts: (email) => {
        return new Promise((resolve, reject) => {
            db.run(
                `UPDATE users SET loginAttempts = 0, lockUntil = NULL WHERE email = ?`,
                [email],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.changes > 0);
                }
            );
        });
    },

    softDeleteUser: (id) => {
        return new Promise((resolve, reject) => {
            db.run(
                `UPDATE users SET deletedAt = strftime('%s', 'now') WHERE id = ?`,
                [id],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.changes > 0);
                }
            );
        });
    },

    // Para admin: cambiar rol de usuario
    updateUserRole: (id, role) => {
        return new Promise((resolve, reject) => {
            db.run(
                `UPDATE users SET role = ? WHERE id = ?`,
                [role, id],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.changes > 0);
                }
            );
        });
    },

    // Para admin: eliminar usuario (hard delete)
    deleteUser: (id) => {
        return new Promise((resolve, reject) => {
            db.run(
                `DELETE FROM users WHERE id = ?`,
                [id],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.changes > 0);
                }
            );
        });
    }
};

module.exports = { db, dbHelpers, logger };