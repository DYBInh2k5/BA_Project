const express = require('express');
const User = require('../models/User');
const { authenticateToken, requireRole, requirePermission, logActivity } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/users
// @desc    Lấy danh sách người dùng
// @access  Private (Admin/Manager only)
router.get('/', 
  authenticateToken, 
  requireRole('admin', 'manager'), 
  async (req, res) => {
    try {
      const {
        page = 1,
        limit = 20,
        role,
        isActive,
        search,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = req.query;

      // Build query
      let query = {};
      
      if (role) {
        query.role = role;
      }
      
      if (isActive !== undefined) {
        query.isActive = isActive === 'true';
      }
      
      if (search) {
        query.$or = [
          { username: { $regex: search, $options: 'i' } },
          { fullName: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ];
      }

      // Pagination
      const skip = (parseInt(page) - 1) * parseInt(limit);
      
      // Sort
      const sortOptions = {};
      sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

      const users = await User.find(query)
        .select('-password -loginAttempts -lockUntil')
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit));

      const total = await User.countDocuments(query);

      res.json({
        success: true,
        data: {
          users,
          pagination: {
            current: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
            total,
            limit: parseInt(limit)
          }
        }
      });

    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi lấy danh sách người dùng'
      });
    }
  }
);

// @route   GET /api/users/:id
// @desc    Lấy thông tin người dùng theo ID
// @access  Private
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    // Chỉ admin hoặc chính user đó mới xem được
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền xem thông tin người dùng này'
      });
    }

    const user = await User.findById(req.params.id)
      .select('-password -loginAttempts -lockUntil');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    res.json({
      success: true,
      data: { user }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy thông tin người dùng'
    });
  }
});

// @route   POST /api/users
// @desc    Tạo người dùng mới
// @access  Private (Admin only)
router.post('/', 
  authenticateToken, 
  requireRole('admin'),
  logActivity('create', 'user'),
  async (req, res) => {
    try {
      const { username, email, password, fullName, role, phone } = req.body;

      // Kiểm tra user đã tồn tại
      const existingUser = await User.findOne({
        $or: [{ username }, { email }]
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Tên đăng nhập hoặc email đã tồn tại'
        });
      }

      // Tạo user mới với permissions mặc định
      const defaultPermissions = User.getDefaultPermissions(role);

      const user = new User({
        username,
        email,
        password,
        fullName,
        role,
        phone,
        permissions: defaultPermissions
      });

      await user.save();

      res.status(201).json({
        success: true,
        message: 'Tạo người dùng thành công',
        data: {
          user: {
            id: user._id,
            username: user.username,
            email: user.email,
            fullName: user.fullName,
            role: user.role,
            phone: user.phone,
            isActive: user.isActive,
            permissions: user.permissions
          }
        }
      });

    } catch (error) {
      console.error('Create user error:', error);
      
      if (error.name === 'ValidationError') {
        const errors = Object.values(error.errors).map(e => e.message);
        return res.status(400).json({
          success: false,
          message: 'Dữ liệu không hợp lệ',
          errors
        });
      }

      res.status(500).json({
        success: false,
        message: 'Lỗi server khi tạo người dùng'
      });
    }
  }
);

// @route   PUT /api/users/:id
// @desc    Cập nhật thông tin người dùng
// @access  Private
router.put('/:id', 
  authenticateToken,
  logActivity('update', 'user'),
  async (req, res) => {
    try {
      // Chỉ admin hoặc chính user đó mới cập nhật được
      if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
        return res.status(403).json({
          success: false,
          message: 'Không có quyền cập nhật thông tin người dùng này'
        });
      }

      const updateData = { ...req.body };
      
      // Chỉ admin mới được thay đổi role và permissions
      if (req.user.role !== 'admin') {
        delete updateData.role;
        delete updateData.permissions;
        delete updateData.isActive;
      }

      // Không cho phép cập nhật password qua route này
      delete updateData.password;

      const user = await User.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true, runValidators: true }
      ).select('-password -loginAttempts -lockUntil');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy người dùng'
        });
      }

      res.json({
        success: true,
        message: 'Cập nhật thông tin thành công',
        data: { user }
      });

    } catch (error) {
      console.error('Update user error:', error);
      
      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        return res.status(400).json({
          success: false,
          message: `${field === 'username' ? 'Tên đăng nhập' : 'Email'} đã tồn tại`
        });
      }

      res.status(500).json({
        success: false,
        message: 'Lỗi server khi cập nhật thông tin'
      });
    }
  }
);

// @route   DELETE /api/users/:id
// @desc    Vô hiệu hóa người dùng
// @access  Private (Admin only)
router.delete('/:id', 
  authenticateToken, 
  requireRole('admin'),
  logActivity('delete', 'user'),
  async (req, res) => {
    try {
      if (req.user.id === req.params.id) {
        return res.status(400).json({
          success: false,
          message: 'Không thể vô hiệu hóa tài khoản của chính mình'
        });
      }

      const user = await User.findByIdAndUpdate(
        req.params.id,
        { isActive: false },
        { new: true }
      ).select('-password');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy người dùng'
        });
      }

      res.json({
        success: true,
        message: 'Vô hiệu hóa người dùng thành công'
      });

    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi vô hiệu hóa người dùng'
      });
    }
  }
);

// @route   PUT /api/users/:id/activate
// @desc    Kích hoạt lại người dùng
// @access  Private (Admin only)
router.put('/:id/activate', 
  authenticateToken, 
  requireRole('admin'),
  logActivity('activate', 'user'),
  async (req, res) => {
    try {
      const user = await User.findByIdAndUpdate(
        req.params.id,
        { 
          isActive: true,
          $unset: { lockUntil: 1, loginAttempts: 1 }
        },
        { new: true }
      ).select('-password');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy người dùng'
        });
      }

      res.json({
        success: true,
        message: 'Kích hoạt người dùng thành công',
        data: { user }
      });

    } catch (error) {
      console.error('Activate user error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi kích hoạt người dùng'
      });
    }
  }
);

// @route   PUT /api/users/:id/reset-password
// @desc    Reset mật khẩu người dùng
// @access  Private (Admin only)
router.put('/:id/reset-password', 
  authenticateToken, 
  requireRole('admin'),
  logActivity('reset_password', 'user'),
  async (req, res) => {
    try {
      const { newPassword } = req.body;

      if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Mật khẩu mới phải có ít nhất 6 ký tự'
        });
      }

      const user = await User.findById(req.params.id);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy người dùng'
        });
      }

      user.password = newPassword;
      user.loginAttempts = 0;
      user.lockUntil = undefined;
      await user.save();

      res.json({
        success: true,
        message: 'Reset mật khẩu thành công'
      });

    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi reset mật khẩu'
      });
    }
  }
);

// @route   PUT /api/users/:id/permissions
// @desc    Cập nhật quyền người dùng
// @access  Private (Admin only)
router.put('/:id/permissions', 
  authenticateToken, 
  requireRole('admin'),
  logActivity('update_permissions', 'user'),
  async (req, res) => {
    try {
      const { permissions } = req.body;

      if (!permissions || !Array.isArray(permissions)) {
        return res.status(400).json({
          success: false,
          message: 'Danh sách quyền không hợp lệ'
        });
      }

      const user = await User.findByIdAndUpdate(
        req.params.id,
        { permissions },
        { new: true, runValidators: true }
      ).select('-password');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy người dùng'
        });
      }

      res.json({
        success: true,
        message: 'Cập nhật quyền thành công',
        data: { 
          permissions: user.permissions 
        }
      });

    } catch (error) {
      console.error('Update permissions error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi cập nhật quyền'
      });
    }
  }
);

// @route   GET /api/users/roles/permissions
// @desc    Lấy danh sách quyền mặc định theo role
// @access  Private (Admin only)
router.get('/roles/permissions', 
  authenticateToken, 
  requireRole('admin'),
  async (req, res) => {
    try {
      const roles = ['admin', 'manager', 'cashier', 'warehouse'];
      const rolePermissions = {};

      roles.forEach(role => {
        rolePermissions[role] = User.getDefaultPermissions(role);
      });

      res.json({
        success: true,
        data: { rolePermissions }
      });

    } catch (error) {
      console.error('Get role permissions error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi lấy danh sách quyền'
      });
    }
  }
);

// @route   GET /api/users/stats/overview
// @desc    Thống kê tổng quan người dùng
// @access  Private (Admin only)
router.get('/stats/overview', 
  authenticateToken, 
  requireRole('admin'),
  async (req, res) => {
    try {
      const totalUsers = await User.countDocuments();
      const activeUsers = await User.countDocuments({ isActive: true });
      const lockedUsers = await User.countDocuments({ 
        lockUntil: { $exists: true, $gt: new Date() }
      });

      // Role distribution
      const roleStats = await User.aggregate([
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 },
            active: { 
              $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
            }
          }
        },
        { $sort: { count: -1 } }
      ]);

      // Recent logins
      const recentLogins = await User.find({ 
        lastLogin: { $exists: true }
      })
      .select('username fullName role lastLogin')
      .sort({ lastLogin: -1 })
      .limit(10);

      const stats = {
        totalUsers,
        activeUsers,
        lockedUsers,
        inactiveUsers: totalUsers - activeUsers,
        roleDistribution: roleStats,
        recentLogins
      };

      res.json({
        success: true,
        data: { stats }
      });

    } catch (error) {
      console.error('Get user stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi lấy thống kê người dùng'
      });
    }
  }
);

// @route   POST /api/users/bulk-action
// @desc    Thực hiện hành động hàng loạt
// @access  Private (Admin only)
router.post('/bulk-action', 
  authenticateToken, 
  requireRole('admin'),
  logActivity('bulk_action', 'users'),
  async (req, res) => {
    try {
      const { userIds, action, data } = req.body;

      if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Danh sách người dùng không hợp lệ'
        });
      }

      if (!action) {
        return res.status(400).json({
          success: false,
          message: 'Hành động không được chỉ định'
        });
      }

      let updateData = {};
      let message = '';

      switch (action) {
        case 'activate':
          updateData = { 
            isActive: true,
            $unset: { lockUntil: 1, loginAttempts: 1 }
          };
          message = 'Kích hoạt người dùng thành công';
          break;
        case 'deactivate':
          updateData = { isActive: false };
          message = 'Vô hiệu hóa người dùng thành công';
          break;
        case 'unlock':
          updateData = { 
            $unset: { lockUntil: 1, loginAttempts: 1 }
          };
          message = 'Mở khóa người dùng thành công';
          break;
        case 'update_role':
          if (!data.role) {
            return res.status(400).json({
              success: false,
              message: 'Role mới là bắt buộc'
            });
          }
          updateData = { 
            role: data.role,
            permissions: User.getDefaultPermissions(data.role)
          };
          message = 'Cập nhật role thành công';
          break;
        default:
          return res.status(400).json({
            success: false,
            message: 'Hành động không hợp lệ'
          });
      }

      // Không cho phép thao tác trên chính mình
      const filteredUserIds = userIds.filter(id => id !== req.user.id);

      const result = await User.updateMany(
        { _id: { $in: filteredUserIds } },
        updateData
      );

      res.json({
        success: true,
        message,
        data: {
          matched: result.matchedCount,
          modified: result.modifiedCount,
          skipped: userIds.length - filteredUserIds.length
        }
      });

    } catch (error) {
      console.error('Bulk action error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi thực hiện hành động hàng loạt'
      });
    }
  }
);

module.exports = router;