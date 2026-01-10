const express = require('express');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const { authenticateToken, requirePermission, logActivity } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/customers
// @desc    Lấy danh sách khách hàng
// @access  Private
router.get('/', authenticateToken, requirePermission('customers', 'read'), async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      membershipTier,
      isVip,
      isActive,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build query
    let query = {};
    
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search } },
        { email: { $regex: search, $options: 'i' } },
        { customerCode: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (membershipTier) {
      query.membershipTier = membershipTier;
    }
    
    if (isVip !== undefined) {
      query.isVip = isVip === 'true';
    }
    
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Sort
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const customers = await Customer.find(query)
      .populate('createdBy', 'fullName username')
      .populate('updatedBy', 'fullName username')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Customer.countDocuments(query);

    res.json({
      success: true,
      data: {
        customers,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách khách hàng'
    });
  }
});

// @route   GET /api/customers/:id
// @desc    Lấy thông tin khách hàng theo ID
// @access  Private
router.get('/:id', authenticateToken, requirePermission('customers', 'read'), async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id)
      .populate('createdBy', 'fullName username')
      .populate('updatedBy', 'fullName username')
      .populate('referral.referredBy', 'firstName lastName customerCode')
      .populate('referral.referredCustomers.customer', 'firstName lastName customerCode');

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy khách hàng'
      });
    }

    // Get recent orders
    const recentOrders = await Order.find({ customer: customer._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('orderNumber totalAmount status createdAt');

    res.json({
      success: true,
      data: { 
        customer,
        recentOrders
      }
    });

  } catch (error) {
    console.error('Get customer error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy thông tin khách hàng'
    });
  }
});

// @route   GET /api/customers/phone/:phone
// @desc    Tìm khách hàng theo số điện thoại
// @access  Private
router.get('/phone/:phone', authenticateToken, requirePermission('customers', 'read'), async (req, res) => {
  try {
    const customer = await Customer.findByPhone(req.params.phone);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy khách hàng với số điện thoại này'
      });
    }

    res.json({
      success: true,
      data: { customer }
    });

  } catch (error) {
    console.error('Get customer by phone error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tìm khách hàng theo số điện thoại'
    });
  }
});

// @route   GET /api/customers/code/:code
// @desc    Tìm khách hàng theo mã khách hàng
// @access  Private
router.get('/code/:code', authenticateToken, requirePermission('customers', 'read'), async (req, res) => {
  try {
    const customer = await Customer.findByCode(req.params.code);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy khách hàng với mã này'
      });
    }

    res.json({
      success: true,
      data: { customer }
    });

  } catch (error) {
    console.error('Get customer by code error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tìm khách hàng theo mã'
    });
  }
});

// @route   POST /api/customers
// @desc    Tạo khách hàng mới
// @access  Private
router.post('/', 
  authenticateToken, 
  requirePermission('customers', 'create'),
  logActivity('create', 'customer'),
  async (req, res) => {
    try {
      const customerData = {
        ...req.body,
        createdBy: req.user.id
      };

      const customer = new Customer(customerData);
      await customer.save();

      await customer.populate('createdBy', 'fullName username');

      res.status(201).json({
        success: true,
        message: 'Tạo khách hàng thành công',
        data: { customer }
      });

    } catch (error) {
      console.error('Create customer error:', error);
      
      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        return res.status(400).json({
          success: false,
          message: `${field === 'phone' ? 'Số điện thoại' : 'Email'} đã tồn tại`
        });
      }
      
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
        message: 'Lỗi server khi tạo khách hàng'
      });
    }
  }
);

// @route   PUT /api/customers/:id
// @desc    Cập nhật thông tin khách hàng
// @access  Private
router.put('/:id', 
  authenticateToken, 
  requirePermission('customers', 'update'),
  logActivity('update', 'customer'),
  async (req, res) => {
    try {
      const updateData = {
        ...req.body,
        updatedBy: req.user.id
      };

      const customer = await Customer.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true, runValidators: true }
      ).populate('createdBy updatedBy', 'fullName username');

      if (!customer) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy khách hàng'
        });
      }

      res.json({
        success: true,
        message: 'Cập nhật khách hàng thành công',
        data: { customer }
      });

    } catch (error) {
      console.error('Update customer error:', error);
      
      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        return res.status(400).json({
          success: false,
          message: `${field === 'phone' ? 'Số điện thoại' : 'Email'} đã tồn tại`
        });
      }

      res.status(500).json({
        success: false,
        message: 'Lỗi server khi cập nhật khách hàng'
      });
    }
  }
);

// @route   DELETE /api/customers/:id
// @desc    Vô hiệu hóa khách hàng
// @access  Private
router.delete('/:id', 
  authenticateToken, 
  requirePermission('customers', 'delete'),
  logActivity('delete', 'customer'),
  async (req, res) => {
    try {
      const customer = await Customer.findByIdAndUpdate(
        req.params.id,
        { 
          isActive: false,
          updatedBy: req.user.id
        },
        { new: true }
      );

      if (!customer) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy khách hàng'
        });
      }

      res.json({
        success: true,
        message: 'Vô hiệu hóa khách hàng thành công'
      });

    } catch (error) {
      console.error('Delete customer error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi vô hiệu hóa khách hàng'
      });
    }
  }
);

// @route   POST /api/customers/:id/redeem-points
// @desc    Đổi điểm tích lũy
// @access  Private
router.post('/:id/redeem-points', 
  authenticateToken, 
  requirePermission('customers', 'update'),
  logActivity('redeem_points', 'customer'),
  async (req, res) => {
    try {
      const { points, reason } = req.body;

      if (!points || points <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Số điểm đổi phải lớn hơn 0'
        });
      }

      const customer = await Customer.findById(req.params.id);

      if (!customer) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy khách hàng'
        });
      }

      if (customer.loyaltyPoints < points) {
        return res.status(400).json({
          success: false,
          message: 'Không đủ điểm tích lũy'
        });
      }

      await customer.redeemPoints(points);

      // Log redemption (có thể lưu vào collection riêng)
      console.log(`Points redeemed: ${customer.customerCode} - ${points} points for ${reason || 'N/A'}`);

      res.json({
        success: true,
        message: 'Đổi điểm thành công',
        data: {
          pointsRedeemed: points,
          remainingPoints: customer.loyaltyPoints,
          reason
        }
      });

    } catch (error) {
      console.error('Redeem points error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi đổi điểm'
      });
    }
  }
);

// @route   POST /api/customers/:id/blacklist
// @desc    Đưa khách hàng vào blacklist
// @access  Private
router.post('/:id/blacklist', 
  authenticateToken, 
  requirePermission('customers', 'update'),
  logActivity('blacklist', 'customer'),
  async (req, res) => {
    try {
      const { reason } = req.body;

      if (!reason) {
        return res.status(400).json({
          success: false,
          message: 'Lý do blacklist là bắt buộc'
        });
      }

      const customer = await Customer.findById(req.params.id);

      if (!customer) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy khách hàng'
        });
      }

      await customer.blacklist(reason, req.user.id);

      res.json({
        success: true,
        message: 'Đưa khách hàng vào blacklist thành công',
        data: {
          blacklisted: customer.blacklisted
        }
      });

    } catch (error) {
      console.error('Blacklist customer error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi blacklist khách hàng'
      });
    }
  }
);

// @route   POST /api/customers/:id/remove-blacklist
// @desc    Gỡ khách hàng khỏi blacklist
// @access  Private
router.post('/:id/remove-blacklist', 
  authenticateToken, 
  requirePermission('customers', 'update'),
  logActivity('remove_blacklist', 'customer'),
  async (req, res) => {
    try {
      const customer = await Customer.findById(req.params.id);

      if (!customer) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy khách hàng'
        });
      }

      await customer.removeFromBlacklist();

      res.json({
        success: true,
        message: 'Gỡ khách hàng khỏi blacklist thành công'
      });

    } catch (error) {
      console.error('Remove blacklist error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi gỡ blacklist'
      });
    }
  }
);

// @route   GET /api/customers/reports/vip
// @desc    Lấy danh sách khách hàng VIP
// @access  Private
router.get('/reports/vip', authenticateToken, requirePermission('customers', 'read'), async (req, res) => {
  try {
    const vipCustomers = await Customer.findVipCustomers()
      .select('customerCode firstName lastName phone email totalSpent membershipTier loyaltyPoints lastOrderDate');

    res.json({
      success: true,
      data: {
        customers: vipCustomers,
        count: vipCustomers.length
      }
    });

  } catch (error) {
    console.error('Get VIP customers error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách khách hàng VIP'
    });
  }
});

// @route   GET /api/customers/reports/inactive
// @desc    Lấy danh sách khách hàng không hoạt động
// @access  Private
router.get('/reports/inactive', authenticateToken, requirePermission('customers', 'read'), async (req, res) => {
  try {
    const { days = 90 } = req.query;
    
    const inactiveCustomers = await Customer.findInactiveCustomers(parseInt(days))
      .select('customerCode firstName lastName phone email lastOrderDate daysSinceLastOrder totalSpent');

    res.json({
      success: true,
      data: {
        customers: inactiveCustomers,
        count: inactiveCustomers.length,
        criteria: `Không mua hàng trong ${days} ngày`
      }
    });

  } catch (error) {
    console.error('Get inactive customers error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách khách hàng không hoạt động'
    });
  }
});

// @route   GET /api/customers/reports/birthday
// @desc    Lấy danh sách khách hàng sinh nhật
// @access  Private
router.get('/reports/birthday', authenticateToken, requirePermission('customers', 'read'), async (req, res) => {
  try {
    const { month, day } = req.query;
    
    if (!month) {
      return res.status(400).json({
        success: false,
        message: 'Tháng sinh là bắt buộc'
      });
    }

    const birthdayCustomers = await Customer.getBirthdayCustomers(
      parseInt(month), 
      day ? parseInt(day) : null
    ).select('customerCode firstName lastName phone email dateOfBirth membershipTier');

    res.json({
      success: true,
      data: {
        customers: birthdayCustomers,
        count: birthdayCustomers.length,
        criteria: day ? `Sinh nhật ${day}/${month}` : `Sinh nhật tháng ${month}`
      }
    });

  } catch (error) {
    console.error('Get birthday customers error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách khách hàng sinh nhật'
    });
  }
});

// @route   GET /api/customers/search/:query
// @desc    Tìm kiếm khách hàng
// @access  Private
router.get('/search/:query', authenticateToken, requirePermission('customers', 'read'), async (req, res) => {
  try {
    const { query } = req.params;
    const { limit = 10 } = req.query;

    const customers = await Customer.searchCustomers(query)
      .select('customerCode firstName lastName phone email membershipTier totalSpent')
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: {
        customers,
        query,
        count: customers.length
      }
    });

  } catch (error) {
    console.error('Search customers error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tìm kiếm khách hàng'
    });
  }
});

// @route   GET /api/customers/stats/overview
// @desc    Thống kê tổng quan khách hàng
// @access  Private
router.get('/stats/overview', authenticateToken, requirePermission('customers', 'read'), async (req, res) => {
  try {
    const totalCustomers = await Customer.countDocuments({ isActive: true });
    const vipCustomers = await Customer.countDocuments({ isVip: true, isActive: true });
    const newCustomersThisMonth = await Customer.countDocuments({
      isActive: true,
      createdAt: {
        $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      }
    });

    // Membership tier distribution
    const tierStats = await Customer.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$membershipTier', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Top customers by spending
    const topCustomers = await Customer.getTopCustomers(5);

    const stats = {
      totalCustomers,
      vipCustomers,
      newCustomersThisMonth,
      vipPercentage: totalCustomers > 0 ? ((vipCustomers / totalCustomers) * 100).toFixed(2) : 0,
      tierDistribution: tierStats,
      topCustomers: topCustomers.map(c => ({
        id: c._id,
        name: c.fullName,
        code: c.customerCode,
        totalSpent: c.totalSpent,
        membershipTier: c.membershipTier
      }))
    };

    res.json({
      success: true,
      data: { stats }
    });

  } catch (error) {
    console.error('Get customer stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy thống kê khách hàng'
    });
  }
});

module.exports = router;