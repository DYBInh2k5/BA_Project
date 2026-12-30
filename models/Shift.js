const mongoose = require('mongoose');

const shiftSchema = new mongoose.Schema({
  shiftNumber: {
    type: String,
    required: true,
    unique: true
  },
  registerName: {
    type: String,
    default: 'Quầy Thu Ngân #1'
  },
  cashier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  cashierName: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['open', 'closed'],
    default: 'open'
  },
  openedAt: {
    type: Date,
    default: Date.now
  },
  closedAt: {
    type: Date
  },
  openingCash: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  cashSales: { type: Number, default: 0 },
  cardSales: { type: Number, default: 0 },
  transferSales: { type: Number, default: 0 },
  ewalletSales: { type: Number, default: 0 },
  totalSales: { type: Number, default: 0 },
  orderCount: { type: Number, default: 0 },
  expectedCash: { type: Number, default: 0 },
  actualCash: { type: Number },
  variance: { type: Number, default: 0 },
  notes: { type: String, maxlength: 500 }
}, {
  timestamps: true
});

shiftSchema.pre('validate', function(next) {
  if (!this.shiftNumber) {
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    this.shiftNumber = `SHF${d}${Date.now().toString().slice(-4)}`;
  }
  next();
});

shiftSchema.index({ status: 1, openedAt: -1 });

module.exports = mongoose.models.Shift || mongoose.model('Shift', shiftSchema);
