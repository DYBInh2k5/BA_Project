const express = require('express');
const StoreSetting = require('../models/StoreSetting');
const { authenticateToken, requireRole, logActivity } = require('../middleware/auth');

const router = express.Router();

// GET /api/settings
router.get('/', authenticateToken, async (req, res) => {
  try {
    let settings = await StoreSetting.findOne({ key: 'default' });
    if (!settings) {
      settings = await StoreSetting.create({ key: 'default' });
    }
    res.json({ success: true, data: { settings } });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ success: false, message: 'Lỗi lấy cấu hình cửa hàng' });
  }
});

// PUT /api/settings
router.put('/', authenticateToken, requireRole('admin', 'manager'), logActivity('update', 'settings'), async (req, res) => {
  try {
    const allowed = ['storeName', 'taxCode', 'phone', 'email', 'address', 'defaultTaxRate', 'loyaltyEarnRate', 'loyaltyRedeemValue', 'lowStockThreshold', 'receiptFooter'];
    const update = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) update[k] = req.body[k];
    });

    const settings = await StoreSetting.findOneAndUpdate(
      { key: 'default' },
      { $set: update },
      { upsert: true, new: true, runValidators: true }
    );
    res.json({ success: true, message: 'Đã lưu cấu hình cửa hàng', data: { settings } });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message || 'Lỗi lưu cấu hình' });
  }
});

module.exports = router;
