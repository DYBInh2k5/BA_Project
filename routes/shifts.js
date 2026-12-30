const express = require('express');
const Shift = require('../models/Shift');
const Order = require('../models/Order');
const { authenticateToken, requirePermission, logActivity } = require('../middleware/auth');

const router = express.Router();

async function computeShiftTotals(shift) {
  const orders = await Order.find({
    status: 'completed',
    createdAt: { $gte: shift.openedAt, ...(shift.closedAt ? { $lte: shift.closedAt } : {}) }
  }).select('paymentMethod totalAmount');

  let cashSales = 0;
  let cardSales = 0;
  let transferSales = 0;
  let ewalletSales = 0;

  for (const o of orders) {
    if (o.paymentMethod === 'cash') cashSales += o.totalAmount;
    else if (o.paymentMethod === 'card') cardSales += o.totalAmount;
    else if (o.paymentMethod === 'transfer') transferSales += o.totalAmount;
    else if (o.paymentMethod === 'ewallet') ewalletSales += o.totalAmount;
    else cashSales += o.totalAmount;
  }

  const totalSales = cashSales + cardSales + transferSales + ewalletSales;
  const expectedCash = (shift.openingCash || 0) + cashSales;
  return {
    cashSales,
    cardSales,
    transferSales,
    ewalletSales,
    totalSales,
    orderCount: orders.length,
    expectedCash
  };
}

// GET /api/shifts
router.get('/', authenticateToken, requirePermission('sales', 'read'), async (req, res) => {
  try {
    const shifts = await Shift.find().sort({ openedAt: -1 }).limit(30);
    res.json({ success: true, data: { shifts } });
  } catch (error) {
    console.error('Get shifts error:', error);
    res.status(500).json({ success: false, message: 'Lỗi lấy danh sách ca làm việc' });
  }
});

// GET /api/shifts/current
router.get('/current', authenticateToken, requirePermission('sales', 'read'), async (req, res) => {
  try {
    const current = await Shift.findOne({ status: 'open' }).sort({ openedAt: -1 });
    if (!current) {
      return res.json({ success: true, data: { shift: null } });
    }
    const live = await computeShiftTotals(current);
    res.json({
      success: true,
      data: {
        shift: { ...current.toObject(), ...live }
      }
    });
  } catch (error) {
    console.error('Get current shift error:', error);
    res.status(500).json({ success: false, message: 'Lỗi kiểm tra ca hiện tại' });
  }
});

// POST /api/shifts/open
router.post('/open', authenticateToken, requirePermission('sales', 'create'), logActivity('open', 'shift'), async (req, res) => {
  try {
    const existing = await Shift.findOne({ status: 'open' });
    if (existing) {
      return res.status(400).json({ success: false, message: `Đang có ca mở (${existing.shiftNumber}). Vui lòng đóng ca trước.` });
    }

    const { openingCash = 0, registerName = 'Quầy Thu Ngân #1', notes } = req.body;
    const shift = await Shift.create({
      registerName,
      cashier: req.user.id,
      cashierName: req.user.fullName,
      openingCash: Number(openingCash),
      expectedCash: Number(openingCash),
      notes,
      status: 'open'
    });

    res.status(201).json({ success: true, message: 'Mở ca làm việc thành công', data: { shift } });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message || 'Lỗi mở ca' });
  }
});

// POST /api/shifts/:id/close
router.post('/:id/close', authenticateToken, requirePermission('sales', 'update'), logActivity('close', 'shift'), async (req, res) => {
  try {
    const shift = await Shift.findById(req.params.id);
    if (!shift) return res.status(404).json({ success: false, message: 'Không tìm thấy ca làm việc' });
    if (shift.status === 'closed') return res.status(400).json({ success: false, message: 'Ca làm việc đã đóng' });

    const { actualCash = 0, notes } = req.body;
    shift.closedAt = new Date();
    const totals = await computeShiftTotals(shift);

    shift.cashSales = totals.cashSales;
    shift.cardSales = totals.cardSales;
    shift.transferSales = totals.transferSales;
    shift.ewalletSales = totals.ewalletSales;
    shift.totalSales = totals.totalSales;
    shift.orderCount = totals.orderCount;
    shift.expectedCash = totals.expectedCash;
    shift.actualCash = Number(actualCash);
    shift.variance = shift.actualCash - shift.expectedCash;
    shift.status = 'closed';
    if (notes) shift.notes = notes;
    await shift.save();

    res.json({ success: true, message: 'Đóng ca & đối soát quỹ thành công', data: { shift } });
  } catch (error) {
    console.error('Close shift error:', error);
    res.status(500).json({ success: false, message: 'Lỗi đóng ca làm việc' });
  }
});

module.exports = router;
