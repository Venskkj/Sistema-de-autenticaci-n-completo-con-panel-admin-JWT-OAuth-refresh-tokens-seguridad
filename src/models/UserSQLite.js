// src/models/UserSQLite.js
const { dbHelpers } = require('../../config/database-sqlite');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

class User {
    static async findByEmail(email) {
        return await dbHelpers.getUserByEmail(email);
    }

    static async findById(id) {
        return await dbHelpers.getUserById(id);
    }

    static async getAllUsers() {
        return await dbHelpers.getAllUsers();
    }

    static async create(userData) {
        const { email, password, name, role = 'user', avatar, 
                createdIp, createdCountry, createdCity, createdDevice, 
                createdBrowser, createdOs, createdAt } = userData;
        const id = uuidv4();
        
        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = {
            id,
            email: email.toLowerCase(),
            password: hashedPassword,
            name,
            role,
            avatar: avatar || null,
            createdIp: createdIp || null,
            createdCountry: createdCountry || null,
            createdCity: createdCity || null,
            createdDevice: createdDevice || null,
            createdBrowser: createdBrowser || null,
            createdOs: createdOs || null,
            createdAt: createdAt || Math.floor(Date.now() / 1000)
        };

        return await dbHelpers.createUser(user);
    }

    static async update(id, data) {
        return await dbHelpers.updateUser(id, data);
    }

    static async comparePassword(plainPassword, hashedPassword) {
        return await bcrypt.compare(plainPassword, hashedPassword);
    }

    static async saveRefreshToken(tokenData) {
        return await dbHelpers.saveRefreshToken(tokenData);
    }

    static async getRefreshToken(token) {
        return await dbHelpers.getRefreshToken(token);
    }

    static async revokeRefreshToken(token) {
        return await dbHelpers.revokeRefreshToken(token);
    }

    static async saveSession(sessionData) {
        return await dbHelpers.saveActiveSession(sessionData);
    }

    static async getSessions(userId) {
        return await dbHelpers.getActiveSessions(userId);
    }

    static async deleteSession(sessionId) {
        return await dbHelpers.deleteActiveSession(sessionId);
    }

    static async deleteAllSessions(userId) {
        return await dbHelpers.deleteAllSessions(userId);
    }

    static async incrementLoginAttempts(email) {
        return await dbHelpers.incrementLoginAttempts(email);
    }

    static async resetLoginAttempts(email) {
        return await dbHelpers.resetLoginAttempts(email);
    }

    static async softDelete(id) {
        return await dbHelpers.softDeleteUser(id);
    }

    static async saveLoginHistory(data) {
        return await dbHelpers.saveLoginHistory(data);
    }

    static async getLoginHistory(userId, limit) {
        return await dbHelpers.getLoginHistory(userId, limit);
    }
}

module.exports = User;