const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: [true, 'Sản phẩm là bắt buộc']
  },
  productCode: {
    type: String,
    required: true
  },
  productName: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: [true, 'Số lượng là bắt buộc'],
    min: [1, 'Số lượng phải lớn hơn 0']
  },
  unitPrice: {
    type: Number,
    required: [true, 'Đơn giá là bắt buộc'],
    min: [0, 'Đơn giá phải lớn hơn hoặc bằng 0']
  },
  totalPrice: {
    type: Number,
    required: true
  },
  discount: {
    type: Number,
    default: 0,
    min: [0, 'Giảm giá phải lớn hơn hoặc bằng 0']
  },
  taxRate: {
    type: Number,
    default: 0.1
  },
  taxAmount: {
    type: Number,
    default: 0
  }
});

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true,
    unique: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    default: null
  },
  customerInfo: {
    name: {
      type: String,
      default: 'Khách lẻ'
    },
    phone: {
      type: String,
      match: [/^[0-9]{10,11}$/, 'Số điện thoại không hợp lệ']
    },
    email: {
      type: String,
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email không hợp lệ']
    }
  },
  items: [orderItemSchema],
  subtotal: {
    type: Number,
    required: true,
    min: [0, 'Tổng tiền phải lớn hơn hoặc bằng 0']
  },
  discountAmount: {
    type: Number,
    default: 0,
    min: [0, 'Số tiền giảm giá phải lớn hơn hoặc bằng 0']
  },
  discountPercent: {
    type: Number,
    default: 0,
    min: [0, 'Phần trăm giảm giá phải lớn hơn hoặc bằng 0'],
    max: [100, 'Phần trăm giảm giá không được quá 100%']
  },
  taxAmount: {
    type: Number,
    default: 0,
    min: [0, 'Tiền thuế phải lớn hơn hoặc bằng 0']
  },
  totalAmount: {
    type: Number,
    required: true,
    min: [0, 'Tổng tiền phải lớn hơn hoặc bằng 0']
  },
  paymentMethod: {
    type: String,
    required: [true, 'Phương thức thanh toán là bắt buộc'],
    enum: {
      values: ['cash', 'card', 'transfer', 'ewallet', 'mixed'],
      message: 'Phương thức thanh toán phải là: cash, card, transfer, ewallet, hoặc mixed'
    }
  },
  paymentDetails: {
    cashAmount: {
      type: Number,
      default: 0
    },
    cardAmount: {
      type: Number,
      default: 0
    },
    transferAmount: {
      type: Number,
      default: 0
    },
    ewalletAmount: {
      type: Number,
      default: 0
    },
    changeAmount: {
      type: Number,
      default: 0
    },
    cardTransactionId: {
      type: String
    },
    transferReference: {
      type: String
    }
  },
  promotion: {
    code: {
      type: String,
      uppercase: true
    },
    name: {
      type: String
    },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed', 'fixed_amount', 'buy_x_get_y', 'free_shipping']
    },
    discountValue: {
      type: Number
    }
  },
  status: {
    type: String,
    enum: {
      values: ['pending', 'confirmed', 'processing', 'completed', 'cancelled', 'refunded'],
      message: 'Trạng thái đơn hàng không hợp lệ'
    },
    default: 'pending'
  },
  notes: {
    type: String,
    maxlength: [500, 'Ghi chú không được quá 500 ký tự']
  },
  cashier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Nhân viên thu ngân là bắt buộc']
  },
  cashierName: {
    type: String,
    required: true
  },
  receiptPrinted: {
    type: Boolean,
    default: false
  },
  receiptNumber: {
    type: String
  },
  refundInfo: {
    refundedAt: {
      type: Date
    },
    refundedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    refundAmount: {
      type: Number
    },
    refundReason: {
      type: String
    }
  },
  completedAt: {
    type: Date
  },
  cancelledAt: {
    type: Date
  },
  metadata: {
    source: {
      type: String,
      enum: ['pos', 'online', 'mobile'],
      default: 'pos'
    },
    deviceId: {
      type: String
    },
    sessionId: {
      type: String
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ customer: 1 });
orderSchema.index({ cashier: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'customerInfo.phone': 1 });
orderSchema.index({ 'promotion.code': 1 });

// Virtual for total items count
orderSchema.virtual('totalItems').get(function() {
  if (!Array.isArray(this.items)) return 0;
  return this.items.reduce((total, item) => total + item.quantity, 0);
});

// Virtual for profit calculation
orderSchema.virtual('profit').get(function() {
  // This would need product cost prices to calculate accurately
  // For now, return estimated profit based on 30% margin
  return this.totalAmount * 0.3;
});

// Pre-validate middleware to ensure calculated fields exist before validation
orderSchema.pre('validate', function(next) {
  // Auto-generate order number if not provided
  if (!this.orderNumber) {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const timeStr = Date.now().toString().slice(-6);
    this.orderNumber = `ORD${dateStr}${timeStr}`;
  }

  // Ensure item totals are calculated
  if (Array.isArray(this.items)) {
    this.items.forEach(item => {
      if (item.totalPrice === undefined || item.totalPrice === null) {
        item.totalPrice = (item.quantity || 0) * (item.unitPrice || 0) - (item.discount || 0);
      }
      if (!item.taxAmount && item.totalPrice > 0 && (item.taxRate ?? 0.1) > 0) {
        item.taxAmount = item.totalPrice * (item.taxRate ?? 0.1);
      }
    });
  }

  // Calculate totals
  this.subtotal = (this.items || []).reduce((sum, item) => sum + (item.totalPrice || 0), 0);
  this.taxAmount = (this.items || []).reduce((sum, item) => sum + (item.taxAmount || 0), 0);

  // Apply discount
  if (this.discountPercent > 0) {
    this.discountAmount = (this.subtotal * this.discountPercent) / 100;
  }

  this.totalAmount = Math.max(0, this.subtotal - (this.discountAmount || 0) + this.taxAmount);

  next();
});

// Pre-save middleware
orderSchema.pre('save', function(next) {
  // Set completion timestamp
  if (this.status === 'completed' && !this.completedAt) {
    this.completedAt = new Date();
  }

  // Set cancellation timestamp
  if (this.status === 'cancelled' && !this.cancelledAt) {
    this.cancelledAt = new Date();
  }

  next();
});

// Pre-save middleware for order items
orderItemSchema.pre('save', function(next) {
  // Calculate total price for item
  this.totalPrice = this.quantity * this.unitPrice - this.discount;
  
  // Calculate tax amount
  this.taxAmount = this.totalPrice * this.taxRate;
  
  next();
});

// Static methods
orderSchema.statics.generateOrderNumber = function() {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const timeStr = Date.now().toString().slice(-6);
  return `ORD${dateStr}${timeStr}`;
};

orderSchema.statics.findByDateRange = function(startDate, endDate) {
  return this.find({
    createdAt: {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    }
  }).sort({ createdAt: -1 });
};

orderSchema.statics.findByCustomer = function(customerId) {
  return this.find({ customer: customerId }).sort({ createdAt: -1 });
};

orderSchema.statics.findByCashier = function(cashierId) {
  return this.find({ cashier: cashierId }).sort({ createdAt: -1 });
};

orderSchema.statics.getTodayOrders = function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  return this.find({
    createdAt: {
      $gte: today,
      $lt: tomorrow
    }
  }).sort({ createdAt: -1 });
};

orderSchema.statics.getRevenueByDateRange = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        status: 'completed',
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      }
    },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: '$totalAmount' },
        totalOrders: { $sum: 1 },
        averageOrderValue: { $avg: '$totalAmount' }
      }
    }
  ]);
};

// Instance methods
orderSchema.methods.addItem = function(productData, quantity, unitPrice) {
  const existingItem = this.items.find(item => 
    item.product.toString() === productData._id.toString()
  );
  
  if (existingItem) {
    existingItem.quantity += quantity;
    existingItem.totalPrice = existingItem.quantity * existingItem.unitPrice;
  } else {
    this.items.push({
      product: productData._id,
      productCode: productData.code,
      productName: productData.name,
      quantity,
      unitPrice,
      totalPrice: quantity * unitPrice,
      taxRate: productData.taxRate || 0.1
    });
  }
  
  return this.save();
};

orderSchema.methods.removeItem = function(productId) {
  this.items = this.items.filter(item => 
    item.product.toString() !== productId.toString()
  );
  return this.save();
};

orderSchema.methods.applyPromotion = function(promotionData) {
  this.promotion = {
    code: promotionData.code,
    name: promotionData.name,
    discountType: promotionData.discountType,
    discountValue: promotionData.discountValue
  };
  
  if (promotionData.discountType === 'percentage') {
    this.discountPercent = promotionData.discountValue;
  } else if (promotionData.discountType === 'fixed') {
    this.discountAmount = promotionData.discountValue;
  }
  
  return this.save();
};

orderSchema.methods.processPayment = function(paymentData) {
  this.paymentMethod = paymentData.method;
  this.paymentDetails = paymentData.details;
  this.status = 'completed';
  this.completedAt = new Date();
  
  return this.save();
};

orderSchema.methods.cancel = function(reason) {
  this.status = 'cancelled';
  this.cancelledAt = new Date();
  this.notes = reason || this.notes;
  
  return this.save();
};

orderSchema.methods.refund = function(refundData) {
  this.status = 'refunded';
  this.refundInfo = {
    refundedAt: new Date(),
    refundedBy: refundData.refundedBy,
    refundAmount: refundData.amount || this.totalAmount,
    refundReason: refundData.reason
  };
  
  return this.save();
};

module.exports = mongoose.model('Order', orderSchema);