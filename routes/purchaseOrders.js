const express = require('express');
const PurchaseOrder = require('../models/PurchaseOrder');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const InventoryMovement = require('../models/InventoryMovement');
const { authenticateToken, requirePermission, logActivity } = require('../middleware/auth');

const router = express.Router();

// GET /api/purchase-orders
router.get('/', authenticateToken, requirePermission('inventory', 'read'), async (req, res) => {
  try {
    const { status, supplier, page = 1, limit = 30 } = req.query;
    const query = {};
    if (status) query.status = status;
    if (supplier) query.supplier = supplier;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [orders, total] = await Promise.all([
      PurchaseOrder.find(query)
        .populate('supplier', 'code name phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      PurchaseOrder.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        purchaseOrders: orders,
        pagination: { current: parseInt(page), pages: Math.ceil(total / parseInt(limit)), total }
      }
    });
  } catch (error) {
    console.error('Get purchase orders error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách đơn nhập hàng' });
  }
});

// POST /api/purchase-orders
router.post('/', authenticateToken, requirePermission('inventory', 'create'), logActivity('create', 'purchase_order'), async (req, res) => {
  try {
    const { supplierId, items, taxAmount = 0, expectedDate, notes } = req.body;
    if (!supplierId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Nhà cung cấp và danh sách sản phẩm là bắt buộc' });
    }

    const supplier = await Supplier.findById(supplierId);
    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy nhà cung cấp' });
    }

    const poItems = [];
    for (const row of items) {
      const product = await Product.findById(row.product);
      if (!product) {
        return res.status(400).json({ success: false, message: `Sản phẩm không tồn tại: ${row.product}` });
      }
      const qty = Number(row.quantity);
      const unitCost = row.unitCost !== undefined ? Number(row.unitCost) : product.costPrice;
      poItems.push({
        product: product._id,
        productCode: product.code,
        productName: product.name,
        quantity: qty,
        unitCost,
        totalCost: qty * unitCost
      });
    }

    const po = await PurchaseOrder.create({
      supplier: supplier._id,
      supplierName: supplier.name,
      items: poItems,
      taxAmount: Number(taxAmount || 0),
      expectedDate: expectedDate || undefined,
      notes,
      status: 'ordered',
      createdBy: req.user.id,
      createdByName: req.user.fullName
    });

    res.status(201).json({ success: true, message: 'Tạo đơn đặt hàng NCC thành công', data: { purchaseOrder: po } });
  } catch (error) {
    console.error('Create PO error:', error);
    res.status(400).json({ success: false, message: error.message || 'Lỗi tạo đơn đặt hàng' });
  }
});

// POST /api/purchase-orders/:id/receive - Goods Receipt + Weighted Average Cost
router.post('/:id/receive', authenticateToken, requirePermission('inventory', 'update'), logActivity('receive', 'purchase_order'), async (req, res) => {
  try {
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn nhập hàng' });
    }
    if (po.status !== 'ordered' && po.status !== 'draft') {
      return res.status(400).json({ success: false, message: 'Chỉ có thể nhận hàng cho đơn đang ở trạng thái Chờ nhập' });
    }

    for (const item of po.items) {
      const product = await Product.findById(item.product);
      if (!product) continue;

      const oldStock = product.currentStock;
      const oldCost = product.costPrice;
      const recvQty = item.quantity;
      const totalQty = oldStock + recvQty;

      // Weighted Average Cost (COGS)
      if (totalQty > 0) {
        product.costPrice = Math.round(((oldStock * oldCost) + (recvQty * item.unitCost)) / totalQty);
      }
      product.updatedBy = req.user.id;
      await product.updateStock(recvQty, 'add');

      item.receivedQuantity = recvQty;

      await InventoryMovement.create({
        product: product._id,
        productCode: product.code,
        productName: product.name,
        type: 'in',
        quantity: recvQty,
        previousStock: oldStock,
        newStock: product.currentStock,
        unitCost: item.unitCost,
        totalCost: recvQty * item.unitCost,
        supplier: po.supplierName,
        reference: po.poNumber,
        reason: `Nhập kho theo đơn mua ${po.poNumber}`,
        performedBy: req.user.id,
        performedByName: req.user.fullName
      });
    }

    po.status = 'received';
    po.receivedAt = new Date();
    po.receivedBy = req.user.id;
    await po.save();

    res.json({ success: true, message: `Đã nhận hàng & cập nhật giá vốn bình quân cho ${po.poNumber}`, data: { purchaseOrder: po } });
  } catch (error) {
    console.error('Receive PO error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi nhận hàng' });
  }
});

// PUT /api/purchase-orders/:id/pay
router.put('/:id/pay', authenticateToken, requirePermission('inventory', 'update'), logActivity('pay', 'purchase_order'), async (req, res) => {
  try {
    const po = await PurchaseOrder.findByIdAndUpdate(req.params.id, { paymentStatus: 'paid' }, { new: true });
    if (!po) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn nhập hàng' });
    res.json({ success: true, message: 'Đã thanh toán công nợ NCC', data: { purchaseOrder: po } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi cập nhật thanh toán PO' });
  }
});

module.exports = router;
