// Este archivo es opcional, podemos usar el modelo embebido en User
const mongoose = require('mongoose');

const RefreshTokenSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  token: {
    type: String,
    required: true,
    unique: true
  },
  deviceId: {
    type: String,
    required: true
  },
  ip: String,
  userAgent: String,
  expiresAt: {
    type: Date,
    required: true
  },
  revoked: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Índices
RefreshTokenSchema.index({ token: 1 });
RefreshTokenSchema.index({ userId: 1, revoked: 1 });
RefreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Método para verificar si token está expirado
RefreshTokenSchema.methods.isExpired = function() {
  return this.expiresAt < new Date();
};

// Método para verificar si token es válido
RefreshTokenSchema.methods.isValid = function() {
  return !this.revoked && !this.isExpired();
};

module.exports = mongoose.model('RefreshToken', RefreshTokenSchema);