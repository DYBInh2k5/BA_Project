const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Promotion = require('../models/Promotion');
const { authenticateToken, requirePermission, logActivity } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/orders
// @desc    Lấy danh sách đơn hàng
// @access  Private
router.get('/', authenticateToken, requirePermission('sales', 'read'), async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      cashier,
      customer,
      startDate,
      endDate,
      paymentMethod,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build query
    let query = {};
    
    if (status) {
      query.status = status;
    }
    
    if (cashier) {
      query.cashier = cashier;
    }
    
    if (customer) {
      query.customer = customer;
    }
    
    if (paymentMethod) {
      query.paymentMethod = paymentMethod;
    }
    
    // Date range filter
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Sort
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const orders = await Order.find(query)
      .populate('customer', 'firstName lastName phone email membershipTier')
      .populate('cashier', 'fullName username')
      .populate('items.product', 'name code category')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách đơn hàng'
    });
  }
});

// @route   GET /api/orders/:id
// @desc    Lấy thông tin đơn hàng theo ID
// @access  Private
router.get('/:id', authenticateToken, requirePermission('sales', 'read'), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'firstName lastName phone email membershipTier loyaltyPoints')
      .populate('cashier', 'fullName username')
      .populate('items.product', 'name code category images');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng'
      });
    }

    res.json({
      success: true,
      data: { order }
    });

  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy thông tin đơn hàng'
    });
  }
});

// @route   GET /api/orders/number/:orderNumber
// @desc    Lấy đơn hàng theo số đơn hàng
// @access  Private
router.get('/number/:orderNumber', authenticateToken, requirePermission('sales', 'read'), async (req, res) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber })
      .populate('customer', 'firstName lastName phone email')
      .populate('cashier', 'fullName username')
      .populate('items.product', 'name code category');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng với số này'
      });
    }

    res.json({
      success: true,
      data: { order }
    });

  } catch (error) {
    console.error('Get order by number error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tìm đơn hàng theo số'
    });
  }
});

// @route   POST /api/orders
// @desc    Tạo đơn hàng mới
// @access  Private
router.post('/', 
  authenticateToken, 
  requirePermission('sales', 'create'),
  logActivity('create', 'order'),
  async (req, res) => {
    try {
      const { items, customer, customerInfo, paymentMethod, paymentDetails, promotion, notes } = req.body;

      // Validate items
      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Đơn hàng phải có ít nhất một sản phẩm'
        });
      }

      // Validate and process items
      const processedItems = [];
      let subtotal = 0;

      for (const item of items) {
        const product = await Product.findById(item.product);
        
        if (!product) {
          return res.status(400).json({
            success: false,
            message: `Không tìm thấy sản phẩm với ID: ${item.product}`
          });
        }

        if (!product.isActive) {
          return res.status(400).json({
            success: false,
            message: `Sản phẩm ${product.name} đã ngừng kinh doanh`
          });
        }

        if (product.availableStock < item.quantity) {
          return res.status(400).json({
            success: false,
            message: `Không đủ tồn kho cho sản phẩm ${product.name}. Còn lại: ${product.availableStock}`
          });
        }

        const itemTotal = item.quantity * product.sellingPrice;
        const taxAmount = itemTotal * (product.taxRate || 0.1);

        processedItems.push({
          product: product._id,
          productCode: product.code,
          productName: product.name,
          quantity: item.quantity,
          unitPrice: product.sellingPrice,
          totalPrice: itemTotal,
          taxRate: product.taxRate || 0.1,
          taxAmount: taxAmount
        });

        subtotal += itemTotal;
      }

      // Create order
      const orderData = {
        orderNumber: Order.generateOrderNumber(),
        items: processedItems,
        subtotal,
        cashier: req.user.id,
        cashierName: req.user.fullName,
        paymentMethod,
        paymentDetails: paymentDetails || {},
        notes,
        status: 'pending'
      };

      // Add customer info
      if (customer) {
        orderData.customer = customer;
      } else if (customerInfo) {
        orderData.customerInfo = customerInfo;
      }

      // Apply promotion if provided
      let discountAmount = 0;
      if (promotion) {
        const promoCode = (typeof promotion === 'string' ? promotion : promotion.code || '').toUpperCase().trim();
        if (promoCode) {
          const promoDoc = await Promotion.findOne({ code: promoCode });
          const now = new Date();
          if (!promoDoc || !promoDoc.isActive || now < promoDoc.startDate || now > promoDoc.endDate) {
            return res.status(400).json({
              success: false,
              message: 'Mã khuyến mãi không hợp lệ hoặc đã hết hạn'
            });
          }
          if (promoDoc.usageLimit && promoDoc.usageCount >= promoDoc.usageLimit) {
            return res.status(400).json({
              success: false,
              message: 'Mã khuyến mãi đã hết lượt sử dụng'
            });
          }
          if (promoDoc.minOrderAmount && subtotal < promoDoc.minOrderAmount) {
            return res.status(400).json({
              success: false,
              message: `Đơn hàng tối thiểu ${promoDoc.minOrderAmount} để áp dụng mã này`
            });
          }

          if (promoDoc.type === 'percentage') {
            discountAmount = (subtotal * promoDoc.discountValue) / 100;
            if (promoDoc.maxDiscountAmount) {
              discountAmount = Math.min(discountAmount, promoDoc.maxDiscountAmount);
            }
          } else if (promoDoc.type === 'fixed_amount') {
            discountAmount = promoDoc.discountValue;
          }

          orderData.discountAmount = discountAmount;
          orderData.promotion = {
            code: promoDoc.code,
            name: promoDoc.name,
            discountType: promoDoc.type,
            discountValue: promoDoc.discountValue
          };

          promoDoc.usageCount += 1;
          await promoDoc.save();
        }
      }

      const order = new Order(orderData);
      await order.save();

      // Populate order for response
      await order.populate([
        { path: 'customer', select: 'firstName lastName phone email' },
        { path: 'cashier', select: 'fullName username' },
        { path: 'items.product', select: 'name code category' }
      ]);

      res.status(201).json({
        success: true,
        message: 'Tạo đơn hàng thành công',
        data: { order }
      });

    } catch (error) {
      console.error('Create order error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi tạo đơn hàng'
      });
    }
  }
);

// @route   PUT /api/orders/:id/confirm
// @desc    Xác nhận đơn hàng và xử lý thanh toán
// @access  Private
router.put('/:id/confirm', 
  authenticateToken, 
  requirePermission('sales', 'update'),
  logActivity('confirm', 'order'),
  async (req, res) => {
    try {
      const { paymentDetails } = req.body;

      const order = await Order.findById(req.params.id);

      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy đơn hàng'
        });
      }

      if (order.status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Chỉ có thể xác nhận đơn hàng đang chờ xử lý'
        });
      }

      // Reserve stock for all items
      for (const item of order.items) {
        const product = await Product.findById(item.product);
        
        if (product.availableStock < item.quantity) {
          return res.status(400).json({
            success: false,
            message: `Không đủ tồn kho cho sản phẩm ${item.productName}`
          });
        }

        await product.reserveStock(item.quantity);
      }

      // Process payment
      await order.processPayment({
        method: order.paymentMethod,
        details: paymentDetails || order.paymentDetails
      });

      // Update stock after successful payment
      for (const item of order.items) {
        const product = await Product.findById(item.product);
        await product.updateStock(item.quantity, 'subtract');
        await product.releaseReservedStock(item.quantity);
      }

      // Update customer stats if customer exists
      if (order.customer) {
        const customer = await Customer.findById(order.customer);
        if (customer) {
          await customer.addPurchase(order.totalAmount);
        }
      }

      await order.populate([
        { path: 'customer', select: 'firstName lastName phone email' },
        { path: 'cashier', select: 'fullName username' }
      ]);

      res.json({
        success: true,
        message: 'Xác nhận đơn hàng thành công',
        data: { order }
      });

    } catch (error) {
      console.error('Confirm order error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi xác nhận đơn hàng'
      });
    }
  }
);

// @route   PUT /api/orders/:id/cancel
// @desc    Hủy đơn hàng
// @access  Private
router.put('/:id/cancel', 
  authenticateToken, 
  requirePermission('sales', 'update'),
  logActivity('cancel', 'order'),
  async (req, res) => {
    try {
      const { reason } = req.body;

      const order = await Order.findById(req.params.id);

      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy đơn hàng'
        });
      }

      if (!['pending', 'confirmed'].includes(order.status)) {
        return res.status(400).json({
          success: false,
          message: 'Không thể hủy đơn hàng ở trạng thái này'
        });
      }

      // Release reserved stock if order was confirmed
      if (order.status === 'confirmed') {
        for (const item of order.items) {
          const product = await Product.findById(item.product);
          await product.releaseReservedStock(item.quantity);
        }
      }

      await order.cancel(reason);

      res.json({
        success: true,
        message: 'Hủy đơn hàng thành công',
        data: { order }
      });

    } catch (error) {
      console.error('Cancel order error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi hủy đơn hàng'
      });
    }
  }
);

// @route   POST /api/orders/:id/refund
// @desc    Hoàn tiền đơn hàng
// @access  Private
router.post('/:id/refund', 
  authenticateToken, 
  requirePermission('sales', 'update'),
  logActivity('refund', 'order'),
  async (req, res) => {
    try {
      const { amount, reason } = req.body;

      const order = await Order.findById(req.params.id);

      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy đơn hàng'
        });
      }

      if (order.status !== 'completed') {
        return res.status(400).json({
          success: false,
          message: 'Chỉ có thể hoàn tiền đơn hàng đã hoàn thành'
        });
      }

      const refundAmount = amount || order.totalAmount;

      if (refundAmount > order.totalAmount) {
        return res.status(400).json({
          success: false,
          message: 'Số tiền hoàn không được vượt quá tổng tiền đơn hàng'
        });
      }

      // Process refund
      await order.refund({
        amount: refundAmount,
        reason,
        refundedBy: req.user.id
      });

      // Return stock if full refund
      if (refundAmount === order.totalAmount) {
        for (const item of order.items) {
          const product = await Product.findById(item.product);
          await product.updateStock(item.quantity, 'add');
        }
      }

      res.json({
        success: true,
        message: 'Hoàn tiền thành công',
        data: { order }
      });

    } catch (error) {
      console.error('Refund order error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi hoàn tiền'
      });
    }
  }
);

// @route   GET /api/orders/today/summary
// @desc    Tóm tắt đơn hàng hôm nay
// @access  Private
router.get('/reports/today', authenticateToken, requirePermission('sales', 'read'), async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayOrders = await Order.find({
      createdAt: {
        $gte: today,
        $lt: tomorrow
      }
    });

    const summary = {
      totalOrders: todayOrders.length,
      completedOrders: todayOrders.filter(o => o.status === 'completed').length,
      pendingOrders: todayOrders.filter(o => o.status === 'pending').length,
      cancelledOrders: todayOrders.filter(o => o.status === 'cancelled').length,
      totalRevenue: todayOrders
        .filter(o => o.status === 'completed')
        .reduce((sum, o) => sum + o.totalAmount, 0),
      averageOrderValue: 0,
      paymentMethods: {}
    };

    if (summary.completedOrders > 0) {
      summary.averageOrderValue = summary.totalRevenue / summary.completedOrders;
    }

    // Payment methods breakdown
    todayOrders
      .filter(o => o.status === 'completed')
      .forEach(order => {
        summary.paymentMethods[order.paymentMethod] = 
          (summary.paymentMethods[order.paymentMethod] || 0) + 1;
      });

    res.json({
      success: true,
      data: { summary }
    });

  } catch (error) {
    console.error('Get today summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy tóm tắt hôm nay'
    });
  }
});

// @route   GET /api/orders/customer/:customerId
// @desc    Lấy lịch sử đơn hàng của khách hàng
// @access  Private
router.get('/customer/:customerId', authenticateToken, requirePermission('sales', 'read'), async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const orders = await Order.findByCustomer(req.params.customerId)
      .populate('cashier', 'fullName username')
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Order.countDocuments({ customer: req.params.customerId });

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get customer orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy lịch sử đơn hàng khách hàng'
    });
  }
});

// @route   PUT /api/orders/:id/print-receipt
// @desc    Đánh dấu đã in hóa đơn
// @access  Private
router.put('/:id/print-receipt', 
  authenticateToken, 
  requirePermission('sales', 'update'),
  async (req, res) => {
    try {
      const order = await Order.findByIdAndUpdate(
        req.params.id,
        { 
          receiptPrinted: true,
          receiptNumber: req.body.receiptNumber || `RC${Date.now()}`
        },
        { new: true }
      );

      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy đơn hàng'
        });
      }

      res.json({
        success: true,
        message: 'Đánh dấu in hóa đơn thành công',
        data: { 
          receiptPrinted: order.receiptPrinted,
          receiptNumber: order.receiptNumber
        }
      });

    } catch (error) {
      console.error('Print receipt error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi đánh dấu in hóa đơn'
      });
    }
  }
);

module.exports = router;