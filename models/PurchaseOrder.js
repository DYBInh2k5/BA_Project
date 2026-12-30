const mongoose = require('mongoose');

const poItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productCode: { type: String, required: true },
  productName: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  receivedQuantity: { type: Number, default: 0, min: 0 },
  unitCost: { type: Number, required: true, min: 0 },
  totalCost: { type: Number, required: true, min: 0 }
});

const purchaseOrderSchema = new mongoose.Schema({
  poNumber: {
    type: String,
    required: true,
    unique: true
  },
  supplier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Supplier',
    required: true
  },
  supplierName: { type: String, required: true },
  items: [poItemSchema],
  subtotal: { type: Number, required: true, min: 0 },
  taxAmount: { type: Number, default: 0, min: 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['draft', 'ordered', 'received', 'cancelled'],
    default: 'ordered'
  },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'paid'],
    default: 'unpaid'
  },
  expectedDate: { type: Date },
  receivedAt: { type: Date },
  notes: { type: String, maxlength: 500 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdByName: { type: String, required: true },
  receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, {
  timestamps: true
});

purchaseOrderSchema.pre('validate', function(next) {
  if (!this.poNumber) {
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    this.poNumber = `PO${d}${Date.now().toString().slice(-5)}`;
  }
  if (Array.isArray(this.items)) {
    this.items.forEach((item) => {
      item.totalCost = (item.quantity || 0) * (item.unitCost || 0);
    });
    this.subtotal = this.items.reduce((s, i) => s + (i.totalCost || 0), 0);
    this.totalAmount = this.subtotal + (this.taxAmount || 0);
  }
  next();
});

purchaseOrderSchema.index({ poNumber: 1 });
purchaseOrderSchema.index({ createdAt: -1 });

module.exports = mongoose.models.PurchaseOrder || mongoose.model('PurchaseOrder', purchaseOrderSchema);
