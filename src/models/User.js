const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email es requerido'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Email inválido']
  },
  password: {
    type: String,
    required: [true, 'Password es requerido'],
    minlength: [8, 'Password debe tener al menos 8 caracteres'],
    select: false // No incluir en consultas por defecto
  },
  name: {
    type: String,
    required: [true, 'Nombre es requerido'],
    trim: true,
    maxlength: [50, 'Nombre no puede exceder 50 caracteres']
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'moderator'],
    default: 'user'
  },
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  lastLogin: Date,
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: Date,
  refreshTokens: [{
    token: String,
    deviceId: String,
    expiresAt: Date,
    createdAt: {
      type: Date,
      default: Date.now
    },
    revoked: {
      type: Boolean,
      default: false
    }
  }],
  activeSessions: [{
    sessionId: String,
    deviceId: String,
    ip: String,
    userAgent: String,
    lastActivity: Date,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  profile: {
    avatar: String,
    bio: String,
    phone: String,
    address: String
  },
  preferences: {
    language: {
      type: String,
      default: 'es'
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'system'
    },
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      }
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  deletedAt: Date // Soft delete
}, {
  timestamps: true
});

// Índices para mejorar performance
UserSchema.index({ email: 1 });
UserSchema.index({ 'refreshTokens.token': 1 });
UserSchema.index({ 'activeSessions.sessionId': 1 });
UserSchema.index({ emailVerificationToken: 1 });
UserSchema.index({ passwordResetToken: 1 });
UserSchema.index({ deletedAt: 1 });

// Middleware pre-save para hashear password
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Método para comparar password
UserSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Método para verificar si la cuenta está bloqueada
UserSchema.methods.isLocked = function() {
  if (!this.lockUntil) return false;
  return this.lockUntil > Date.now();
};

// Método para incrementar intentos de login
UserSchema.methods.incrementLoginAttempts = async function() {
  this.loginAttempts += 1;
  
  if (this.loginAttempts >= 5) {
    this.lockUntil = new Date(Date.now() + 30 * 60 * 1000); // Bloquear 30 minutos
  }
  
  await this.save();
};

// Método para resetear intentos de login
UserSchema.methods.resetLoginAttempts = async function() {
  this.loginAttempts = 0;
  this.lockUntil = null;
  await this.save();
};

// Método para agregar refresh token
UserSchema.methods.addRefreshToken = function(token, deviceId, expiresAt) {
  this.refreshTokens.push({
    token,
    deviceId,
    expiresAt,
    createdAt: new Date()
  });
  return this.save();
};

// Método para revocar refresh token
UserSchema.methods.revokeRefreshToken = async function(token) {
  const refreshToken = this.refreshTokens.find(rt => rt.token === token);
  if (refreshToken) {
    refreshToken.revoked = true;
    await this.save();
    return true;
  }
  return false;
};

// Método para limpiar tokens expirados
UserSchema.methods.cleanExpiredTokens = async function() {
  const now = new Date();
  this.refreshTokens = this.refreshTokens.filter(rt => 
    !rt.revoked && rt.expiresAt > now
  );
  await this.save();
};

// Método para agregar sesión activa
UserSchema.methods.addActiveSession = function(sessionId, deviceId, ip, userAgent) {
  this.activeSessions.push({
    sessionId,
    deviceId,
    ip,
    userAgent,
    lastActivity: new Date(),
    createdAt: new Date()
  });
  return this.save();
};

// Método para remover sesión
UserSchema.methods.removeSession = async function(sessionId) {
  this.activeSessions = this.activeSessions.filter(s => s.sessionId !== sessionId);
  await this.save();
};

// Método para actualizar última actividad
UserSchema.methods.updateLastActivity = async function(sessionId) {
  const session = this.activeSessions.find(s => s.sessionId === sessionId);
  if (session) {
    session.lastActivity = new Date();
    await this.save();
    return true;
  }
  return false;
};

// Método para soft delete
UserSchema.methods.softDelete = async function() {
  this.deletedAt = new Date();
  await this.save();
};

// Método para restaurar usuario
UserSchema.methods.restore = async function() {
  this.deletedAt = null;
  await this.save();
};

// Virtual para edad
UserSchema.virtual('age').get(function() {
  if (!this.profile.birthDate) return null;
  const age = Math.floor((Date.now() - this.profile.birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
  return age;
});

module.exports = mongoose.model('User', UserSchema);