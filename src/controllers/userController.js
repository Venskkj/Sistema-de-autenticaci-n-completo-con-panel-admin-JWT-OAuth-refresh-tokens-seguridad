const User = require('../models/User');
const { logger } = require('../../config/database');

class UserController {
  // Obtener todos los usuarios (admin)
  async getUsers(req, res) {
    try {
      const { page = 1, limit = 10, search, role } = req.query;
      
      const query = { deletedAt: null };
      
      if (search) {
        query.$or = [
          { email: { $regex: search, $options: 'i' } },
          { name: { $regex: search, $options: 'i' } }
        ];
      }
      
      if (role) {
        query.role = role;
      }

      const skip = (page - 1) * limit;
      
      const [users, total] = await Promise.all([
        User.find(query)
          .select('-password -refreshTokens -emailVerificationToken -passwordResetToken')
          .skip(skip)
          .limit(parseInt(limit))
          .sort({ createdAt: -1 })
          .lean(),
        User.countDocuments(query)
      ]);

      res.json({
        success: true,
        data: {
          users,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / limit)
          }
        }
      });
    } catch (error) {
      logger.error(`Get users controller error: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Error al obtener usuarios'
      });
    }
  }

  // Obtener usuario por ID (admin)
  async getUserById(req, res) {
    try {
      const { id } = req.params;
      
      const user = await User.findById(id)
        .select('-password -refreshTokens -emailVerificationToken -passwordResetToken')
        .lean();

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'Usuario no encontrado'
        });
      }

      res.json({
        success: true,
        data: user
      });
    } catch (error) {
      logger.error(`Get user by id controller error: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Error al obtener usuario'
      });
    }
  }

  // Actualizar usuario (admin)
  async updateUser(req, res) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      
      // Campos permitidos para admin
      const allowedFields = ['name', 'email', 'role', 'profile', 'preferences'];
      const update = {};
      
      for (const field of allowedFields) {
        if (updateData[field] !== undefined) {
          update[field] = updateData[field];
        }
      }

      // Si se actualiza el email, verificar que no esté en uso
      if (update.email) {
        const existingUser = await User.findOne({ 
          email: update.email,
          _id: { $ne: id }
        });
        if (existingUser) {
          return res.status(409).json({
            success: false,
            error: 'Email ya está en uso'
          });
        }
      }

      const user = await User.findByIdAndUpdate(
        id,
        { $set: update },
        { new: true, runValidators: true }
      ).select('-password -refreshTokens -emailVerificationToken -passwordResetToken');

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'Usuario no encontrado'
        });
      }

      res.json({
        success: true,
        data: user
      });
    } catch (error) {
      logger.error(`Update user controller error: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Error al actualizar usuario'
      });
    }
  }

  // Eliminar usuario (admin - hard delete)
  async deleteUser(req, res) {
    try {
      const { id } = req.params;
      
      const user = await User.findById(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'Usuario no encontrado'
        });
      }

      await user.remove();
      
      res.json({
        success: true,
        message: 'Usuario eliminado permanentemente'
      });
    } catch (error) {
      logger.error(`Delete user controller error: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Error al eliminar usuario'
      });
    }
  }

  // Restaurar usuario (admin)
  async restoreUser(req, res) {
    try {
      const { id } = req.params;
      
      const user = await User.findById(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'Usuario no encontrado'
        });
      }

      await user.restore();
      
      res.json({
        success: true,
        message: 'Usuario restaurado exitosamente'
      });
    } catch (error) {
      logger.error(`Restore user controller error: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Error al restaurar usuario'
      });
    }
  }

  // Obtener estadísticas (admin)
  async getStats(req, res) {
    try {
      const [
        totalUsers,
        activeUsers,
        verifiedUsers,
        todayRegistrations,
        lastMonthRegistrations
      ] = await Promise.all([
        User.countDocuments({ deletedAt: null }),
        User.countDocuments({ 
          deletedAt: null,
          lastLogin: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
        }),
        User.countDocuments({ 
          deletedAt: null,
          isEmailVerified: true
        }),
        User.countDocuments({
          deletedAt: null,
          createdAt: { $gte: new Date().setHours(0, 0, 0, 0) }
        }),
        User.countDocuments({
          deletedAt: null,
          createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
        })
      ]);

      // Usuarios por rol
      const usersByRole = await User.aggregate([
        { $match: { deletedAt: null } },
        { $group: { _id: '$role', count: { $sum: 1 } } }
      ]);

      res.json({
        success: true,
        data: {
          totalUsers,
          activeUsers,
          verifiedUsers,
          todayRegistrations,
          lastMonthRegistrations,
          usersByRole
        }
      });
    } catch (error) {
      logger.error(`Get stats controller error: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Error al obtener estadísticas'
      });
    }
  }
}

module.exports = new UserController();