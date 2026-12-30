const mongoose = require('mongoose');

const inventoryMovementSchema = new mongoose.Schema({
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
  type: {
    type: String,
    required: [true, 'Loại giao dịch kho là bắt buộc'],
    enum: {
      values: ['in', 'out', 'adjustment', 'stocktake', 'return'],
      message: 'Loại giao dịch phải là: in, out, adjustment, stocktake, hoặc return'
    }
  },
  quantity: {
    type: Number,
    required: [true, 'Số lượng là bắt buộc']
  },
  previousStock: {
    type: Number,
    required: true,
    min: 0
  },
  newStock: {
    type: Number,
    required: true,
    min: 0
  },
  unitCost: {
    type: Number,
    default: 0,
    min: 0
  },
  totalCost: {
    type: Number,
    default: 0,
    min: 0
  },
  supplier: {
    type: String,
    trim: true
  },
  batchNumber: {
    type: String,
    trim: true
  },
  reference: {
    type: String,
    trim: true
  },
  reason: {
    type: String,
    trim: true,
    maxlength: [300, 'Lý do không được quá 300 ký tự']
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Ghi chú không được quá 500 ký tự']
  },
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  performedByName: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

inventoryMovementSchema.index({ product: 1, createdAt: -1 });
inventoryMovementSchema.index({ type: 1, createdAt: -1 });
inventoryMovementSchema.index({ createdAt: -1 });

module.exports = mongoose.models.InventoryMovement || mongoose.model('InventoryMovement', inventoryMovementSchema);
