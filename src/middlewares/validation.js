const Joi = require('joi');

// Esquemas de validación
const schemas = {
  register: Joi.object({
    email: Joi.string()
      .email({ tlds: { allow: false } })
      .required()
      .messages({
        'string.email': 'Email inválido',
        'any.required': 'Email es requerido'
      }),
    password: Joi.string()
      .min(8)
      .max(30)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .required()
      .messages({
        'string.min': 'Password debe tener al menos 8 caracteres',
        'string.max': 'Password no puede exceder 30 caracteres',
        'string.pattern.base': 'Password debe incluir mayúscula, minúscula, número y carácter especial',
        'any.required': 'Password es requerido'
      }),
    name: Joi.string()
      .min(2)
      .max(50)
      .required()
      .messages({
        'string.min': 'Nombre debe tener al menos 2 caracteres',
        'string.max': 'Nombre no puede exceder 50 caracteres',
        'any.required': 'Nombre es requerido'
      }),
    confirmPassword: Joi.string()
      .valid(Joi.ref('password'))
      .required()
      .messages({
        'any.only': 'Las contraseñas no coinciden',
        'any.required': 'Confirmar password es requerido'
      })
  }),

  login: Joi.object({
    email: Joi.string()
      .email({ tlds: { allow: false } })
      .required()
      .messages({
        'string.email': 'Email inválido',
        'any.required': 'Email es requerido'
      }),
    password: Joi.string()
      .required()
      .messages({
        'any.required': 'Password es requerido'
      }),
    deviceId: Joi.string()
      .optional()
  }),

  refresh: Joi.object({
    refreshToken: Joi.string()
      .required()
      .messages({
        'any.required': 'Refresh token es requerido'
      })
  }),

  changePassword: Joi.object({
    currentPassword: Joi.string()
      .required()
      .messages({
        'any.required': 'Contraseña actual es requerida'
      }),
    newPassword: Joi.string()
      .min(8)
      .max(30)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .required()
      .messages({
        'string.min': 'Password debe tener al menos 8 caracteres',
        'string.max': 'Password no puede exceder 30 caracteres',
        'string.pattern.base': 'Password debe incluir mayúscula, minúscula, número y carácter especial',
        'any.required': 'Nueva contraseña es requerida'
      }),
    confirmNewPassword: Joi.string()
      .valid(Joi.ref('newPassword'))
      .required()
      .messages({
        'any.only': 'Las contraseñas no coinciden',
        'any.required': 'Confirmar nueva contraseña es requerido'
      })
  }),

  updateProfile: Joi.object({
    name: Joi.string()
      .min(2)
      .max(50)
      .optional(),
    email: Joi.string()
      .email({ tlds: { allow: false } })
      .optional(),
    profile: Joi.object({
      avatar: Joi.string().uri().optional(),
      bio: Joi.string().max(500).optional(),
      phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).optional(),
      address: Joi.string().max(200).optional()
    }).optional(),
    preferences: Joi.object({
      language: Joi.string().valid('es', 'en', 'pt').optional(),
      theme: Joi.string().valid('light', 'dark', 'system').optional(),
      notifications: Joi.object({
        email: Joi.boolean().optional(),
        push: Joi.boolean().optional()
      }).optional()
    }).optional()
  }),

  forgotPassword: Joi.object({
    email: Joi.string()
      .email({ tlds: { allow: false } })
      .required()
      .messages({
        'string.email': 'Email inválido',
        'any.required': 'Email es requerido'
      })
  }),

  resetPassword: Joi.object({
    token: Joi.string()
      .required()
      .messages({
        'any.required': 'Token es requerido'
      }),
    newPassword: Joi.string()
      .min(8)
      .max(30)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .required()
      .messages({
        'string.min': 'Password debe tener al menos 8 caracteres',
        'string.max': 'Password no puede exceder 30 caracteres',
        'string.pattern.base': 'Password debe incluir mayúscula, minúscula, número y carácter especial',
        'any.required': 'Nueva contraseña es requerida'
      }),
    confirmPassword: Joi.string()
      .valid(Joi.ref('newPassword'))
      .required()
      .messages({
        'any.only': 'Las contraseñas no coinciden',
        'any.required': 'Confirmar contraseña es requerido'
      })
  })
};

// Middleware de validación
const validate = (schema) => {
  return async (req, res, next) => {
    try {
      const validated = await schemas[schema].validateAsync(req.body, {
        abortEarly: false,
        stripUnknown: true
      });
      req.body = validated;
      next();
    } catch (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        error: 'Error de validación',
        errors
      });
    }
  };
};

// Validación de parámetros de URL
const validateParams = (schema) => {
  return async (req, res, next) => {
    try {
      const validated = await schema.validateAsync(req.params);
      req.params = validated;
      next();
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: 'Parámetros inválidos',
        details: error.details
      });
    }
  };
};

// Validación de query params
const validateQuery = (schema) => {
  return async (req, res, next) => {
    try {
      const validated = await schema.validateAsync(req.query);
      req.query = validated;
      next();
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: 'Query params inválidos',
        details: error.details
      });
    }
  };
};

module.exports = {
  validate,
  validateParams,
  validateQuery,
  schemas
};