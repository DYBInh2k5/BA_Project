const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  voucherNumber: {
    type: String,
    required: true,
    unique: true
  },
  title: {
    type: String,
    required: [true, 'Nội dung chi phí là bắt buộc'],
    trim: true,
    maxlength: 200
  },
  category: {
    type: String,
    required: true,
    enum: ['rent', 'utilities', 'payroll', 'marketing', 'logistics', 'maintenance', 'supplies', 'other']
  },
  amount: {
    type: Number,
    required: [true, 'Số tiền là bắt buộc'],
    min: [1, 'Số tiền phải lớn hơn 0']
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'transfer', 'card'],
    default: 'transfer'
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'paid'],
    default: 'paid'
  },
  expenseDate: {
    type: Date,
    default: Date.now
  },
  notes: {
    type: String,
    maxlength: 500
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdByName: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

expenseSchema.pre('validate', function(next) {
  if (!this.voucherNumber) {
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    this.voucherNumber = `EXP${d}${Date.now().toString().slice(-4)}`;
  }
  next();
});

expenseSchema.index({ expenseDate: -1 });
expenseSchema.index({ category: 1 });

module.exports = mongoose.models.Expense || mongoose.model('Expense', expenseSchema);
