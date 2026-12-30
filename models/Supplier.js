const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema({
  code: {
    type: String,
    required: [true, 'Mã nhà cung cấp là bắt buộc'],
    unique: true,
    uppercase: true,
    trim: true
  },
  name: {
    type: String,
    required: [true, 'Tên nhà cung cấp là bắt buộc'],
    trim: true,
    maxlength: [200, 'Tên không được quá 200 ký tự']
  },
  contactPerson: {
    type: String,
    trim: true
  },
  phone: {
    type: String,
    required: [true, 'Số điện thoại là bắt buộc'],
    trim: true
  },
  email: {
    type: String,
    lowercase: true,
    trim: true
  },
  address: {
    type: String,
    trim: true
  },
  taxCode: {
    type: String,
    trim: true
  },
  paymentTerms: {
    type: String,
    enum: ['cod', 'net7', 'net15', 'net30', 'net60'],
    default: 'cod'
  },
  notes: {
    type: String,
    maxlength: [500, 'Ghi chú không được quá 500 ký tự']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

supplierSchema.index({ code: 1 });
supplierSchema.index({ name: 'text' });

module.exports = mongoose.models.Supplier || mongoose.model('Supplier', supplierSchema);
