const express = require('express');
const Supplier = require('../models/Supplier');
const { authenticateToken, requirePermission, logActivity } = require('../middleware/auth');

const router = express.Router();

// GET /api/suppliers
router.get('/', authenticateToken, requirePermission('inventory', 'read'), async (req, res) => {
  try {
    const { search, isActive } = req.query;
    const query = {};
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const suppliers = await Supplier.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: { suppliers } });
  } catch (error) {
    console.error('Get suppliers error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách nhà cung cấp' });
  }
});

// POST /api/suppliers
router.post('/', authenticateToken, requirePermission('inventory', 'create'), logActivity('create', 'supplier'), async (req, res) => {
  try {
    const { code, name, contactPerson, phone, email, address, taxCode, paymentTerms, notes } = req.body;
    const supplier = await Supplier.create({
      code: code || `SUP${Date.now().toString().slice(-6)}`,
      name,
      contactPerson,
      phone,
      email,
      address,
      taxCode,
      paymentTerms,
      notes,
      createdBy: req.user.id
    });
    res.status(201).json({ success: true, message: 'Thêm nhà cung cấp thành công', data: { supplier } });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Mã nhà cung cấp đã tồn tại' });
    }
    res.status(400).json({ success: false, message: error.message || 'Dữ liệu không hợp lệ' });
  }
});

// PUT /api/suppliers/:id
router.put('/:id', authenticateToken, requirePermission('inventory', 'update'), logActivity('update', 'supplier'), async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy nhà cung cấp' });
    }
    res.json({ success: true, message: 'Cập nhật nhà cung cấp thành công', data: { supplier } });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message || 'Lỗi cập nhật nhà cung cấp' });
  }
});

// DELETE /api/suppliers/:id
router.delete('/:id', authenticateToken, requirePermission('inventory', 'delete'), logActivity('delete', 'supplier'), async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy nhà cung cấp' });
    }
    res.json({ success: true, message: 'Đã ngừng hợp tác nhà cung cấp' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server khi xóa nhà cung cấp' });
  }
});

module.exports = router;
