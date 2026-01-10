const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  customerCode: {
    type: String,
    unique: true,
    uppercase: true,
    trim: true
  },
  firstName: {
    type: String,
    required: [true, 'Tên là bắt buộc'],
    trim: true,
    maxlength: [50, 'Tên không được quá 50 ký tự']
  },
  lastName: {
    type: String,
    required: [true, 'Họ là bắt buộc'],
    trim: true,
    maxlength: [50, 'Họ không được quá 50 ký tự']
  },
  phone: {
    type: String,
    required: [true, 'Số điện thoại là bắt buộc'],
    unique: true,
    match: [/^[0-9]{10,11}$/, 'Số điện thoại không hợp lệ']
  },
  email: {
    type: String,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email không hợp lệ']
  },
  dateOfBirth: {
    type: Date,
    validate: {
      validator: function(date) {
        return !date || date < new Date();
      },
      message: 'Ngày sinh phải trước ngày hiện tại'
    }
  },
  gender: {
    type: String,
    enum: {
      values: ['male', 'female', 'other'],
      message: 'Giới tính phải là: male, female, hoặc other'
    }
  },
  address: {
    street: {
      type: String,
      trim: true,
      maxlength: [200, 'Địa chỉ không được quá 200 ký tự']
    },
    ward: {
      type: String,
      trim: true,
      maxlength: [100, 'Phường/Xã không được quá 100 ký tự']
    },
    district: {
      type: String,
      trim: true,
      maxlength: [100, 'Quận/Huyện không được quá 100 ký tự']
    },
    city: {
      type: String,
      trim: true,
      maxlength: [100, 'Thành phố không được quá 100 ký tự']
    },
    zipCode: {
      type: String,
      trim: true,
      match: [/^[0-9]{5,6}$/, 'Mã bưu điện không hợp lệ']
    }
  },
  membershipTier: {
    type: String,
    enum: {
      values: ['bronze', 'silver', 'gold', 'platinum', 'diamond'],
      message: 'Hạng thành viên không hợp lệ'
    },
    default: 'bronze'
  },
  loyaltyPoints: {
    type: Number,
    default: 0,
    min: [0, 'Điểm tích lũy phải lớn hơn hoặc bằng 0']
  },
  totalSpent: {
    type: Number,
    default: 0,
    min: [0, 'Tổng chi tiêu phải lớn hơn hoặc bằng 0']
  },
  totalOrders: {
    type: Number,
    default: 0,
    min: [0, 'Tổng đơn hàng phải lớn hơn hoặc bằng 0']
  },
  averageOrderValue: {
    type: Number,
    default: 0,
    min: [0, 'Giá trị đơn hàng trung bình phải lớn hơn hoặc bằng 0']
  },
  lastOrderDate: {
    type: Date
  },
  firstOrderDate: {
    type: Date
  },
  preferences: {
    preferredCategories: [{
      type: String,
      enum: ['food', 'beverage', 'electronics', 'clothing', 'books', 'health', 'other']
    }],
    preferredBrands: [{
      type: String,
      trim: true
    }],
    communicationChannel: {
      type: String,
      enum: ['email', 'sms', 'phone', 'none'],
      default: 'email'
    },
    language: {
      type: String,
      enum: ['vi', 'en'],
      default: 'vi'
    }
  },
  notes: {
    type: String,
    maxlength: [1000, 'Ghi chú không được quá 1000 ký tự']
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  isVip: {
    type: Boolean,
    default: false
  },
  blacklisted: {
    isBlacklisted: {
      type: Boolean,
      default: false
    },
    reason: {
      type: String
    },
    blacklistedAt: {
      type: Date
    },
    blacklistedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  socialMedia: {
    facebook: {
      type: String,
      trim: true
    },
    instagram: {
      type: String,
      trim: true
    },
    zalo: {
      type: String,
      trim: true
    }
  },
  referral: {
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer'
    },
    referralCode: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true
    },
    referredCustomers: [{
      customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer'
      },
      referredAt: {
        type: Date,
        default: Date.now
      }
    }]
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
customerSchema.index({ phone: 1 });
customerSchema.index({ email: 1 });
customerSchema.index({ customerCode: 1 });
customerSchema.index({ membershipTier: 1 });
customerSchema.index({ totalSpent: -1 });
customerSchema.index({ lastOrderDate: -1 });
customerSchema.index({ firstName: 'text', lastName: 'text' });

// Virtual for full name
customerSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`.trim();
});

// Virtual for full address
customerSchema.virtual('fullAddress').get(function() {
  const parts = [
    this.address?.street,
    this.address?.ward,
    this.address?.district,
    this.address?.city
  ].filter(Boolean);
  return parts.join(', ');
});

// Virtual for age
customerSchema.virtual('age').get(function() {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
});

// Virtual for customer lifetime value
customerSchema.virtual('lifetimeValue').get(function() {
  return this.totalSpent;
});

// Virtual for days since last order
customerSchema.virtual('daysSinceLastOrder').get(function() {
  if (!this.lastOrderDate) return null;
  const today = new Date();
  const diffTime = Math.abs(today - this.lastOrderDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Pre-save middleware
customerSchema.pre('save', function(next) {
  // Auto-generate customer code if not provided
  if (!this.customerCode) {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const random = Math.random().toString(36).substr(2, 4).toUpperCase();
    this.customerCode = `CUS${year}${month}${random}`;
  }
  
  // Calculate average order value
  if (this.totalOrders > 0) {
    this.averageOrderValue = this.totalSpent / this.totalOrders;
  }
  
  // Update membership tier based on total spent
  this.updateMembershipTier();
  
  // Generate referral code if not exists
  if (!this.referral.referralCode) {
    this.referral.referralCode = this.generateReferralCode();
  }
  
  next();
});

// Instance methods
customerSchema.methods.updateMembershipTier = function() {
  const spent = this.totalSpent;
  
  if (spent >= 50000000) { // 50M VND
    this.membershipTier = 'diamond';
    this.isVip = true;
  } else if (spent >= 20000000) { // 20M VND
    this.membershipTier = 'platinum';
    this.isVip = true;
  } else if (spent >= 10000000) { // 10M VND
    this.membershipTier = 'gold';
    this.isVip = true;
  } else if (spent >= 5000000) { // 5M VND
    this.membershipTier = 'silver';
  } else {
    this.membershipTier = 'bronze';
  }
};

customerSchema.methods.addPurchase = function(orderAmount) {
  this.totalSpent += orderAmount;
  this.totalOrders += 1;
  this.lastOrderDate = new Date();
  
  if (!this.firstOrderDate) {
    this.firstOrderDate = new Date();
  }
  
  // Add loyalty points (1 point per 1000 VND)
  const pointsEarned = Math.floor(orderAmount / 1000);
  this.loyaltyPoints += pointsEarned;
  
  this.updateMembershipTier();
  return this.save();
};

customerSchema.methods.redeemPoints = function(points) {
  if (this.loyaltyPoints < points) {
    throw new Error('Không đủ điểm tích lũy');
  }
  
  this.loyaltyPoints -= points;
  return this.save();
};

customerSchema.methods.generateReferralCode = function() {
  const name = this.firstName.substring(0, 2).toUpperCase();
  const phone = this.phone.slice(-4);
  const random = Math.random().toString(36).substr(2, 2).toUpperCase();
  return `${name}${phone}${random}`;
};

customerSchema.methods.addReferral = function(referredCustomerId) {
  this.referral.referredCustomers.push({
    customer: referredCustomerId,
    referredAt: new Date()
  });
  
  // Add bonus points for referral
  this.loyaltyPoints += 1000; // 1000 points bonus
  
  return this.save();
};

customerSchema.methods.blacklist = function(reason, blacklistedBy) {
  this.blacklisted = {
    isBlacklisted: true,
    reason,
    blacklistedAt: new Date(),
    blacklistedBy
  };
  this.isActive = false;
  return this.save();
};

customerSchema.methods.removeFromBlacklist = function() {
  this.blacklisted = {
    isBlacklisted: false,
    reason: null,
    blacklistedAt: null,
    blacklistedBy: null
  };
  this.isActive = true;
  return this.save();
};

// Static methods
customerSchema.statics.findByPhone = function(phone) {
  return this.findOne({ phone });
};

customerSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: email.toLowerCase() });
};

customerSchema.statics.findByCode = function(code) {
  return this.findOne({ customerCode: code.toUpperCase() });
};

customerSchema.statics.findVipCustomers = function() {
  return this.find({ isVip: true, isActive: true }).sort({ totalSpent: -1 });
};

customerSchema.statics.findByMembershipTier = function(tier) {
  return this.find({ membershipTier: tier, isActive: true });
};

customerSchema.statics.findInactiveCustomers = function(days = 90) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  
  return this.find({
    isActive: true,
    lastOrderDate: { $lt: cutoffDate }
  });
};

customerSchema.statics.searchCustomers = function(query) {
  return this.find({
    $and: [
      { isActive: true },
      {
        $or: [
          { firstName: { $regex: query, $options: 'i' } },
          { lastName: { $regex: query, $options: 'i' } },
          { phone: { $regex: query } },
          { email: { $regex: query, $options: 'i' } },
          { customerCode: { $regex: query, $options: 'i' } }
        ]
      }
    ]
  });
};

customerSchema.statics.getTopCustomers = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ totalSpent: -1 })
    .limit(limit);
};

customerSchema.statics.getBirthdayCustomers = function(month, day) {
  return this.find({
    isActive: true,
    dateOfBirth: {
      $exists: true,
      $ne: null
    },
    $expr: {
      $and: [
        { $eq: [{ $month: '$dateOfBirth' }, month] },
        day ? { $eq: [{ $dayOfMonth: '$dateOfBirth' }, day] } : {}
      ].filter(Boolean)
    }
  });
};

module.exports = mongoose.model('Customer', customerSchema);