const mongoose = require('mongoose');

const promotionSchema = new mongoose.Schema({
  code: {
    type: String,
    required: [true, 'Mã khuyến mãi là bắt buộc'],
    unique: true,
    uppercase: true,
    trim: true,
    match: [/^[A-Z0-9]{3,20}$/, 'Mã khuyến mãi chỉ chứa chữ hoa và số, 3-20 ký tự']
  },
  name: {
    type: String,
    required: [true, 'Tên chương trình là bắt buộc'],
    trim: true,
    maxlength: [200, 'Tên chương trình không được quá 200 ký tự']
  },
  description: {
    type: String,
    maxlength: [1000, 'Mô tả không được quá 1000 ký tự']
  },
  type: {
    type: String,
    required: [true, 'Loại khuyến mãi là bắt buộc'],
    enum: {
      values: ['percentage', 'fixed_amount', 'buy_x_get_y', 'free_shipping'],
      message: 'Loại khuyến mãi không hợp lệ'
    }
  },
  discountValue: {
    type: Number,
    required: [true, 'Giá trị giảm giá là bắt buộc'],
    min: [0, 'Giá trị giảm giá phải lớn hơn hoặc bằng 0']
  },
  maxDiscountAmount: {
    type: Number,
    min: [0, 'Số tiền giảm tối đa phải lớn hơn hoặc bằng 0']
  },
  minOrderAmount: {
    type: Number,
    default: 0,
    min: [0, 'Giá trị đơn hàng tối thiểu phải lớn hơn hoặc bằng 0']
  },
  startDate: {
    type: Date,
    required: [true, 'Ngày bắt đầu là bắt buộc']
  },
  endDate: {
    type: Date,
    required: [true, 'Ngày kết thúc là bắt buộc'],
    validate: {
      validator: function(date) {
        return date > this.startDate;
      },
      message: 'Ngày kết thúc phải sau ngày bắt đầu'
    }
  },
  usageLimit: {
    type: Number,
    min: [1, 'Giới hạn sử dụng phải lớn hơn 0']
  },
  usageCount: {
    type: Number,
    default: 0,
    min: [0, 'Số lần sử dụng phải lớn hơn hoặc bằng 0']
  },
  usageLimitPerCustomer: {
    type: Number,
    min: [1, 'Giới hạn sử dụng per khách hàng phải lớn hơn 0']
  },
  applicableProducts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  }],
  applicableCategories: [{
    type: String,
    enum: ['food', 'beverage', 'electronics', 'clothing', 'books', 'health', 'other']
  }],
  customerTiers: [{
    type: String,
    enum: ['bronze', 'silver', 'gold', 'platinum', 'diamond']
  }],
  isActive: {
    type: Boolean,
    default: true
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

promotionSchema.index({ code: 1 });
promotionSchema.index({ startDate: 1, endDate: 1 });
promotionSchema.index({ isActive: 1 });

promotionSchema.virtual('status').get(function() {
  const now = new Date();
  if (!this.isActive) return 'inactive';
  if (now < this.startDate) return 'scheduled';
  if (now > this.endDate) return 'expired';
  if (this.usageLimit && this.usageCount >= this.usageLimit) return 'exhausted';
  return 'active';
});

promotionSchema.virtual('remainingUses').get(function() {
  if (!this.usageLimit) return null;
  return Math.max(0, this.usageLimit - this.usageCount);
});

module.exports = mongoose.models.Promotion || mongoose.model('Promotion', promotionSchema);
