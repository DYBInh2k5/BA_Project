const express = require('express');
const Expense = require('../models/Expense');
const { authenticateToken, requirePermission, logActivity } = require('../middleware/auth');

const router = express.Router();

// GET /api/expenses
router.get('/', authenticateToken, requirePermission('reports', 'read'), async (req, res) => {
  try {
    const { category, startDate, endDate, limit = 50 } = req.query;
    const query = {};
    if (category) query.category = category;
    if (startDate || endDate) {
      query.expenseDate = {};
      if (startDate) query.expenseDate.$gte = new Date(startDate);
      if (endDate) query.expenseDate.$lte = new Date(endDate);
    }

    const expenses = await Expense.find(query).sort({ expenseDate: -1 }).limit(parseInt(limit));
    const totalAmount = expenses.reduce((s, e) => s + e.amount, 0);

    res.json({ success: true, data: { expenses, totalAmount } });
  } catch (error) {
    console.error('Get expenses error:', error);
    res.status(500).json({ success: false, message: 'Lỗi lấy danh sách phiếu chi' });
  }
});

// POST /api/expenses
router.post('/', authenticateToken, requirePermission('reports', 'read'), logActivity('create', 'expense'), async (req, res) => {
  try {
    const { title, category, amount, paymentMethod, expenseDate, notes } = req.body;
    const expense = await Expense.create({
      title,
      category,
      amount: Number(amount),
      paymentMethod: paymentMethod || 'transfer',
      expenseDate: expenseDate || new Date(),
      notes,
      status: 'paid',
      createdBy: req.user.id,
      createdByName: req.user.fullName
    });
    res.status(201).json({ success: true, message: 'Đã lập phiếu chi thành công', data: { expense } });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message || 'Lỗi tạo phiếu chi' });
  }
});

// DELETE /api/expenses/:id
router.delete('/:id', authenticateToken, requirePermission('users', 'delete'), logActivity('delete', 'expense'), async (req, res) => {
  try {
    const exp = await Expense.findByIdAndDelete(req.params.id);
    if (!exp) return res.status(404).json({ success: false, message: 'Không tìm thấy phiếu chi' });
    res.json({ success: true, message: 'Đã xóa phiếu chi' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi xóa phiếu chi' });
  }
});

module.exports = router;
