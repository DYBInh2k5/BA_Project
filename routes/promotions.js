const express = require('express');
const Promotion = require('../models/Promotion');
const { authenticateToken, requirePermission, logActivity } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/promotions
// @desc    Lấy danh sách khuyến mãi
// @access  Private
router.get('/', authenticateToken, requirePermission('promotions', 'read'), async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      type,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build query
    let query = {};
    
    if (search) {
      query.$or = [
        { code: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (type) {
      query.type = type;
    }

    // Status filter
    const now = new Date();
    if (status) {
      switch (status) {
        case 'active':
          query.isActive = true;
          query.startDate = { $lte: now };
          query.endDate = { $gte: now };
          break;
        case 'scheduled':
          query.isActive = true;
          query.startDate = { $gt: now };
          break;
        case 'expired':
          query.endDate = { $lt: now };
          break;
        case 'inactive':
          query.isActive = false;
          break;
      }
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Sort
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const promotions = await Promotion.find(query)
      .populate('createdBy', 'fullName username')
      .populate('updatedBy', 'fullName username')
      .populate('applicableProducts', 'code name')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Promotion.countDocuments(query);

    res.json({
      success: true,
      data: {
        promotions,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get promotions error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách khuyến mãi'
    });
  }
});

// @route   GET /api/promotions/:id
// @desc    Lấy thông tin khuyến mãi theo ID
// @access  Private
router.get('/:id', authenticateToken, requirePermission('promotions', 'read'), async (req, res) => {
  try {
    const promotion = await Promotion.findById(req.params.id)
      .populate('createdBy', 'fullName username')
      .populate('updatedBy', 'fullName username')
      .populate('applicableProducts', 'code name category sellingPrice');

    if (!promotion) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy khuyến mãi'
      });
    }

    res.json({
      success: true,
      data: { promotion }
    });

  } catch (error) {
    console.error('Get promotion error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy thông tin khuyến mãi'
    });
  }
});

// @route   GET /api/promotions/code/:code
// @desc    Lấy khuyến mãi theo mã
// @access  Private
router.get('/code/:code', authenticateToken, requirePermission('promotions', 'read'), async (req, res) => {
  try {
    const promotion = await Promotion.findOne({ 
      code: req.params.code.toUpperCase(),
      isActive: true 
    }).populate('applicableProducts', 'code name category');

    if (!promotion) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy mã khuyến mãi hoặc mã đã hết hạn'
      });
    }

    // Check if promotion is currently valid
    const now = new Date();
    if (now < promotion.startDate || now > promotion.endDate) {
      return res.status(400).json({
        success: false,
        message: 'Mã khuyến mãi chưa có hiệu lực hoặc đã hết hạn'
      });
    }

    // Check usage limit
    if (promotion.usageLimit && promotion.usageCount >= promotion.usageLimit) {
      return res.status(400).json({
        success: false,
        message: 'Mã khuyến mãi đã hết lượt sử dụng'
      });
    }

    res.json({
      success: true,
      data: { promotion }
    });

  } catch (error) {
    console.error('Get promotion by code error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi kiểm tra mã khuyến mãi'
    });
  }
});

// @route   POST /api/promotions
// @desc    Tạo khuyến mãi mới
// @access  Private
router.post('/', 
  authenticateToken, 
  requirePermission('promotions', 'create'),
  logActivity('create', 'promotion'),
  async (req, res) => {
    try {
      const promotionData = {
        ...req.body,
        createdBy: req.user.id
      };

      const promotion = new Promotion(promotionData);
      await promotion.save();

      await promotion.populate([
        { path: 'createdBy', select: 'fullName username' },
        { path: 'applicableProducts', select: 'code name' }
      ]);

      res.status(201).json({
        success: true,
        message: 'Tạo khuyến mãi thành công',
        data: { promotion }
      });

    } catch (error) {
      console.error('Create promotion error:', error);
      
      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          message: 'Mã khuyến mãi đã tồn tại'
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
        message: 'Lỗi server khi tạo khuyến mãi'
      });
    }
  }
);

// @route   PUT /api/promotions/:id
// @desc    Cập nhật khuyến mãi
// @access  Private
router.put('/:id', 
  authenticateToken, 
  requirePermission('promotions', 'update'),
  logActivity('update', 'promotion'),
  async (req, res) => {
    try {
      const updateData = {
        ...req.body,
        updatedBy: req.user.id
      };

      const promotion = await Promotion.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true, runValidators: true }
      ).populate([
        { path: 'createdBy updatedBy', select: 'fullName username' },
        { path: 'applicableProducts', select: 'code name' }
      ]);

      if (!promotion) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy khuyến mãi'
        });
      }

      res.json({
        success: true,
        message: 'Cập nhật khuyến mãi thành công',
        data: { promotion }
      });

    } catch (error) {
      console.error('Update promotion error:', error);
      
      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          message: 'Mã khuyến mãi đã tồn tại'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Lỗi server khi cập nhật khuyến mãi'
      });
    }
  }
);

// @route   DELETE /api/promotions/:id
// @desc    Vô hiệu hóa khuyến mãi
// @access  Private
router.delete('/:id', 
  authenticateToken, 
  requirePermission('promotions', 'delete'),
  logActivity('delete', 'promotion'),
  async (req, res) => {
    try {
      const promotion = await Promotion.findByIdAndUpdate(
        req.params.id,
        { 
          isActive: false,
          updatedBy: req.user.id
        },
        { new: true }
      );

      if (!promotion) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy khuyến mãi'
        });
      }

      res.json({
        success: true,
        message: 'Vô hiệu hóa khuyến mãi thành công'
      });

    } catch (error) {
      console.error('Delete promotion error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi vô hiệu hóa khuyến mãi'
      });
    }
  }
);

// @route   POST /api/promotions/:id/apply
// @desc    Áp dụng khuyến mãi cho đơn hàng
// @access  Private
router.post('/:id/apply', 
  authenticateToken, 
  requirePermission('promotions', 'read'),
  async (req, res) => {
    try {
      const { orderAmount, items, customerId } = req.body;

      const promotion = await Promotion.findById(req.params.id)
        .populate('applicableProducts', 'code');

      if (!promotion) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy khuyến mãi'
        });
      }

      // Validate promotion
      const now = new Date();
      if (!promotion.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Khuyến mãi đã bị vô hiệu hóa'
        });
      }

      if (now < promotion.startDate || now > promotion.endDate) {
        return res.status(400).json({
          success: false,
          message: 'Khuyến mãi chưa có hiệu lực hoặc đã hết hạn'
        });
      }

      if (promotion.usageLimit && promotion.usageCount >= promotion.usageLimit) {
        return res.status(400).json({
          success: false,
          message: 'Khuyến mãi đã hết lượt sử dụng'
        });
      }

      // Check minimum order amount
      if (orderAmount < promotion.minOrderAmount) {
        return res.status(400).json({
          success: false,
          message: `Đơn hàng tối thiểu ${promotion.minOrderAmount.toLocaleString('vi-VN')} VND`
        });
      }

      // Check applicable products/categories
      if (promotion.applicableProducts.length > 0 || promotion.applicableCategories.length > 0) {
        const applicableProductIds = promotion.applicableProducts.map(p => p._id.toString());
        const hasApplicableItems = items.some(item => 
          applicableProductIds.includes(item.productId) ||
          promotion.applicableCategories.includes(item.category)
        );

        if (!hasApplicableItems) {
          return res.status(400).json({
            success: false,
            message: 'Khuyến mãi không áp dụng cho sản phẩm trong đơn hàng'
          });
        }
      }

      // Calculate discount
      let discountAmount = 0;
      
      switch (promotion.type) {
        case 'percentage':
          discountAmount = (orderAmount * promotion.discountValue) / 100;
          if (promotion.maxDiscountAmount) {
            discountAmount = Math.min(discountAmount, promotion.maxDiscountAmount);
          }
          break;
        case 'fixed_amount':
          discountAmount = promotion.discountValue;
          break;
        case 'buy_x_get_y':
          // Logic for buy X get Y (simplified)
          discountAmount = 0; // Would need more complex logic
          break;
        case 'free_shipping':
          discountAmount = 0; // Shipping discount
          break;
      }

      discountAmount = Math.min(discountAmount, orderAmount);

      res.json({
        success: true,
        message: 'Áp dụng khuyến mãi thành công',
        data: {
          promotion: {
            id: promotion._id,
            code: promotion.code,
            name: promotion.name,
            type: promotion.type,
            discountValue: promotion.discountValue
          },
          discountAmount,
          finalAmount: orderAmount - discountAmount
        }
      });

    } catch (error) {
      console.error('Apply promotion error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi áp dụng khuyến mãi'
      });
    }
  }
);

// @route   POST /api/promotions/:id/use
// @desc    Sử dụng khuyến mãi (tăng usage count)
// @access  Private
router.post('/:id/use', 
  authenticateToken, 
  requirePermission('promotions', 'update'),
  async (req, res) => {
    try {
      const promotion = await Promotion.findByIdAndUpdate(
        req.params.id,
        { $inc: { usageCount: 1 } },
        { new: true }
      );

      if (!promotion) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy khuyến mãi'
        });
      }

      res.json({
        success: true,
        message: 'Đã ghi nhận sử dụng khuyến mãi',
        data: {
          usageCount: promotion.usageCount,
          remainingUses: promotion.remainingUses
        }
      });

    } catch (error) {
      console.error('Use promotion error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi ghi nhận sử dụng khuyến mãi'
      });
    }
  }
);

// @route   GET /api/promotions/reports/usage
// @desc    Báo cáo sử dụng khuyến mãi
// @access  Private
router.get('/reports/usage', authenticateToken, requirePermission('promotions', 'read'), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let query = {};
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const promotions = await Promotion.find(query)
      .select('code name type discountValue usageCount usageLimit startDate endDate status')
      .sort({ usageCount: -1 });

    const summary = {
      totalPromotions: promotions.length,
      activePromotions: promotions.filter(p => p.status === 'active').length,
      totalUsage: promotions.reduce((sum, p) => sum + p.usageCount, 0),
      mostUsed: promotions[0] || null
    };

    res.json({
      success: true,
      data: {
        promotions,
        summary
      }
    });

  } catch (error) {
    console.error('Promotion usage report error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tạo báo cáo sử dụng khuyến mãi'
    });
  }
});

module.exports = router;