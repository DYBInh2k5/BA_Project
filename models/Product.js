const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  code: {
    type: String,
    required: [true, 'Mã sản phẩm là bắt buộc'],
    unique: true,
    uppercase: true,
    trim: true,
    match: [/^[A-Z0-9]{3,20}$/, 'Mã sản phẩm chỉ chứa chữ hoa và số, 3-20 ký tự']
  },
  name: {
    type: String,
    required: [true, 'Tên sản phẩm là bắt buộc'],
    trim: true,
    maxlength: [200, 'Tên sản phẩm không được quá 200 ký tự']
  },
  description: {
    type: String,
    maxlength: [1000, 'Mô tả không được quá 1000 ký tự']
  },
  category: {
    type: String,
    required: [true, 'Danh mục là bắt buộc'],
    enum: {
      values: ['food', 'beverage', 'electronics', 'clothing', 'books', 'health', 'other'],
      message: 'Danh mục phải là: food, beverage, electronics, clothing, books, health, hoặc other'
    }
  },
  brand: {
    type: String,
    trim: true,
    maxlength: [100, 'Thương hiệu không được quá 100 ký tự']
  },
  unit: {
    type: String,
    required: [true, 'Đơn vị tính là bắt buộc'],
    enum: {
      values: ['piece', 'kg', 'gram', 'liter', 'ml', 'box', 'pack', 'bottle'],
      message: 'Đơn vị tính không hợp lệ'
    }
  },
  costPrice: {
    type: Number,
    required: [true, 'Giá vốn là bắt buộc'],
    min: [0, 'Giá vốn phải lớn hơn hoặc bằng 0']
  },
  sellingPrice: {
    type: Number,
    required: [true, 'Giá bán là bắt buộc'],
    min: [0, 'Giá bán phải lớn hơn 0']
  },
  taxRate: {
    type: Number,
    default: 0.1, // 10% VAT
    min: [0, 'Thuế suất phải lớn hơn hoặc bằng 0'],
    max: [1, 'Thuế suất phải nhỏ hơn hoặc bằng 100%']
  },
  barcode: {
    type: String,
    unique: true,
    sparse: true, // Allow null values but ensure uniqueness when present
    match: [/^[0-9]{8,13}$/, 'Mã vạch phải có 8-13 chữ số']
  },
  images: [{
    url: {
      type: String,
      required: true
    },
    alt: {
      type: String,
      default: ''
    },
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  specifications: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    value: {
      type: String,
      required: true,
      trim: true
    }
  }],
  weight: {
    type: Number,
    min: [0, 'Trọng lượng phải lớn hơn hoặc bằng 0']
  },
  dimensions: {
    length: { type: Number, min: 0 },
    width: { type: Number, min: 0 },
    height: { type: Number, min: 0 }
  },
  expiryDate: {
    type: Date,
    validate: {
      validator: function(date) {
        return !date || date > new Date();
      },
      message: 'Ngày hết hạn phải sau ngày hiện tại'
    }
  },
  minStockLevel: {
    type: Number,
    default: 10,
    min: [0, 'Mức tồn kho tối thiểu phải lớn hơn hoặc bằng 0']
  },
  maxStockLevel: {
    type: Number,
    min: [0, 'Mức tồn kho tối đa phải lớn hơn hoặc bằng 0']
  },
  currentStock: {
    type: Number,
    default: 0,
    min: [0, 'Tồn kho hiện tại phải lớn hơn hoặc bằng 0']
  },
  reservedStock: {
    type: Number,
    default: 0,
    min: [0, 'Tồn kho đặt trước phải lớn hơn hoặc bằng 0']
  },
  location: {
    warehouse: {
      type: String,
      default: 'MAIN'
    },
    shelf: {
      type: String,
      trim: true
    },
    position: {
      type: String,
      trim: true
    }
  },
  supplier: {
    name: {
      type: String,
      trim: true
    },
    contact: {
      type: String,
      trim: true
    },
    email: {
      type: String,
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email nhà cung cấp không hợp lệ']
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isDiscontinued: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  seoTitle: {
    type: String,
    maxlength: [60, 'SEO title không được quá 60 ký tự']
  },
  seoDescription: {
    type: String,
    maxlength: [160, 'SEO description không được quá 160 ký tự']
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

// Indexes for better performance
productSchema.index({ code: 1 });
productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ category: 1 });
productSchema.index({ barcode: 1 });
productSchema.index({ isActive: 1 });
productSchema.index({ currentStock: 1 });
productSchema.index({ 'supplier.name': 1 });

// Virtual for available stock (current - reserved)
productSchema.virtual('availableStock').get(function() {
  return Math.max(0, this.currentStock - this.reservedStock);
});

// Virtual for stock status
productSchema.virtual('stockStatus').get(function() {
  const available = this.availableStock;
  if (available === 0) return 'out_of_stock';
  if (available <= this.minStockLevel) return 'low_stock';
  if (this.maxStockLevel && available >= this.maxStockLevel) return 'overstock';
  return 'in_stock';
});

// Virtual for profit margin
productSchema.virtual('profitMargin').get(function() {
  if (this.costPrice === 0) return 0;
  return ((this.sellingPrice - this.costPrice) / this.costPrice * 100).toFixed(2);
});

// Virtual for primary image
productSchema.virtual('primaryImage').get(function() {
  if (!Array.isArray(this.images) || this.images.length === 0) return null;
  const primary = this.images.find(img => img.isPrimary);
  return primary || this.images[0] || null;
});

// Pre-save middleware
productSchema.pre('save', function(next) {
  // Ensure only one primary image
  if (this.images && this.images.length > 0) {
    let hasPrimary = false;
    this.images.forEach((img, index) => {
      if (img.isPrimary && !hasPrimary) {
        hasPrimary = true;
      } else {
        img.isPrimary = false;
      }
    });
    
    // If no primary image set, make first one primary
    if (!hasPrimary) {
      this.images[0].isPrimary = true;
    }
  }
  
  // Validate max stock level
  if (this.maxStockLevel && this.maxStockLevel < this.minStockLevel) {
    return next(new Error('Mức tồn kho tối đa phải lớn hơn mức tối thiểu'));
  }
  
  next();
});

// Static methods
productSchema.statics.findByCode = function(code) {
  return this.findOne({ code: code.toUpperCase() });
};

productSchema.statics.findLowStock = function() {
  return this.find({
    isActive: true,
    $expr: { $lte: ['$currentStock', '$minStockLevel'] }
  });
};

productSchema.statics.findByCategory = function(category) {
  return this.find({ category, isActive: true });
};

productSchema.statics.searchProducts = function(query) {
  return this.find({
    $and: [
      { isActive: true },
      {
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { code: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
          { tags: { $in: [new RegExp(query, 'i')] } }
        ]
      }
    ]
  });
};

// Instance methods
productSchema.methods.updateStock = function(quantity, type = 'set') {
  switch (type) {
    case 'add':
      this.currentStock += quantity;
      break;
    case 'subtract':
      this.currentStock = Math.max(0, this.currentStock - quantity);
      break;
    case 'set':
    default:
      this.currentStock = Math.max(0, quantity);
      break;
  }
  return this.save();
};

productSchema.methods.reserveStock = function(quantity) {
  if (this.availableStock < quantity) {
    throw new Error('Không đủ tồn kho để đặt trước');
  }
  this.reservedStock += quantity;
  return this.save();
};

productSchema.methods.releaseReservedStock = function(quantity) {
  this.reservedStock = Math.max(0, this.reservedStock - quantity);
  return this.save();
};

module.exports = mongoose.model('Product', productSchema);