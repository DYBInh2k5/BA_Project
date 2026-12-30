const mongoose = require('mongoose');

const storeSettingSchema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true },
  storeName: { type: String, default: 'Ledger & Till Retail Store' },
  taxCode: { type: String, default: '0312345678' },
  phone: { type: String, default: '1900 6868' },
  email: { type: String, default: 'contact@omnretail.vn' },
  address: { type: String, default: '123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh' },
  currency: { type: String, default: 'VND' },
  defaultTaxRate: { type: Number, default: 0.1, min: 0, max: 1 },
  loyaltyEarnRate: { type: Number, default: 10000, min: 1000 }, // 1 point per 10,000 VND
  loyaltyRedeemValue: { type: Number, default: 1000, min: 100 }, // 1 point = 1,000 VND
  lowStockThreshold: { type: Number, default: 10, min: 0 },
  receiptFooter: { type: String, default: 'Cảm ơn quý khách & Hẹn gặp lại!' }
}, {
  timestamps: true
});

module.exports = mongoose.models.StoreSetting || mongoose.model('StoreSetting', storeSettingSchema);
