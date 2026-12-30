const express = require('express');
const Product = require('../models/Product');
const InventoryMovement = require('../models/InventoryMovement');
const { authenticateToken, requirePermission, logActivity } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/inventory
// @desc    Lấy danh sách tồn kho sản phẩm
// @access  Private
router.get('/', authenticateToken, requirePermission('inventory', 'read'), async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      stockStatus,
      search,
      sortBy = 'currentStock',
      sortOrder = 'asc'
    } = req.query;

    const query = { isActive: true };
    if (category) query.category = category;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { barcode: { $regex: search, $options: 'i' } }
      ];
    }

    if (stockStatus === 'out_of_stock') {
      query.currentStock = 0;
    } else if (stockStatus === 'low_stock') {
      query.$expr = {
        $and: [
          { $gt: ['$currentStock', 0] },
          { $lte: ['$currentStock', '$minStockLevel'] }
        ]
      };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOptions = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    const [products, total] = await Promise.all([
      Product.find(query)
        .select('code name category unit currentStock reservedStock minStockLevel maxStockLevel costPrice sellingPrice location supplier')
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit)),
      Product.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        items: products,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get inventory error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách tồn kho'
    });
  }
});

// @route   GET /api/inventory/alerts
// @desc    Cảnh báo sản phẩm tồn kho thấp hoặc hết hàng
// @access  Private
router.get('/alerts', authenticateToken, requirePermission('inventory', 'read'), async (req, res) => {
  try {
    const lowStockProducts = await Product.findLowStock()
      .select('code name category currentStock reservedStock minStockLevel location supplier')
      .sort({ currentStock: 1 });

    const outOfStock = lowStockProducts.filter(p => p.currentStock === 0);
    const lowStock = lowStockProducts.filter(p => p.currentStock > 0);

    res.json({
      success: true,
      data: {
        summary: {
          totalAlerts: lowStockProducts.length,
          outOfStockCount: outOfStock.length,
          lowStockCount: lowStock.length
        },
        outOfStock,
        lowStock
      }
    });
  } catch (error) {
    console.error('Get inventory alerts error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy cảnh báo tồn kho'
    });
  }
});

// @route   GET /api/inventory/valuation
// @desc    Báo cáo định giá tồn kho
// @access  Private
router.get('/valuation', authenticateToken, requirePermission('inventory', 'read'), async (req, res) => {
  try {
    const byCategory = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          productCount: { $sum: 1 },
          totalUnits: { $sum: '$currentStock' },
          totalCostValue: { $sum: { $multiply: ['$currentStock', '$costPrice'] } },
          totalRetailValue: { $sum: { $multiply: ['$currentStock', '$sellingPrice'] } }
        }
      },
      { $sort: { totalCostValue: -1 } }
    ]);

    const totals = byCategory.reduce(
      (acc, cat) => {
        acc.productCount += cat.productCount;
        acc.totalUnits += cat.totalUnits;
        acc.totalCostValue += cat.totalCostValue;
        acc.totalRetailValue += cat.totalRetailValue;
        return acc;
      },
      { productCount: 0, totalUnits: 0, totalCostValue: 0, totalRetailValue: 0 }
    );
    totals.potentialProfit = totals.totalRetailValue - totals.totalCostValue;

    res.json({
      success: true,
      data: {
        summary: totals,
        byCategory
      }
    });
  } catch (error) {
    console.error('Inventory valuation error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tính định giá tồn kho'
    });
  }
});

// @route   GET /api/inventory/movements
// @desc    Lịch sử nhập/xuất/điều chỉnh kho
// @access  Private
router.get('/movements', authenticateToken, requirePermission('inventory', 'read'), async (req, res) => {
  try {
    const { page = 1, limit = 20, product, type, startDate, endDate } = req.query;

    const query = {};
    if (product) query.product = product;
    if (type) query.type = type;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [movements, total] = await Promise.all([
      InventoryMovement.find(query)
        .populate('product', 'code name unit')
        .populate('performedBy', 'username fullName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      InventoryMovement.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        movements,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get inventory movements error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy lịch sử kho'
    });
  }
});

// @route   POST /api/inventory/stock-in
// @desc    Nhập hàng vào kho (REQ-007)
// @access  Private
router.post(
  '/stock-in',
  authenticateToken,
  requirePermission('inventory', 'create'),
  logActivity('stock_in', 'inventory'),
  async (req, res) => {
    try {
      const { productId, quantity, unitCost, supplier, batchNumber, reference, notes } = req.body;

      if (!productId || !quantity || Number(quantity) <= 0) {
        return res.status(400).json({
          success: false,
          message: 'productId và quantity (> 0) là bắt buộc'
        });
      }

      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy sản phẩm'
        });
      }

      const qty = Number(quantity);
      const previousStock = product.currentStock;
      const cost = unitCost !== undefined ? Number(unitCost) : product.costPrice;

      if (unitCost !== undefined && Number(unitCost) >= 0) {
        product.costPrice = Number(unitCost);
      }
      product.updatedBy = req.user.id;
      await product.updateStock(qty, 'add');

      const movement = await InventoryMovement.create({
        product: product._id,
        productCode: product.code,
        productName: product.name,
        type: 'in',
        quantity: qty,
        previousStock,
        newStock: product.currentStock,
        unitCost: cost,
        totalCost: qty * cost,
        supplier: supplier || product.supplier?.name,
        batchNumber,
        reference,
        reason: 'Nhập hàng vào kho',
        notes,
        performedBy: req.user.id,
        performedByName: req.user.fullName
      });

      res.status(201).json({
        success: true,
        message: 'Nhập kho thành công',
        data: { product, movement }
      });
    } catch (error) {
      console.error('Stock-in error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi nhập kho'
      });
    }
  }
);

// @route   POST /api/inventory/stock-out
// @desc    Xuất hàng từ kho (REQ-008)
// @access  Private
router.post(
  '/stock-out',
  authenticateToken,
  requirePermission('inventory', 'update'),
  logActivity('stock_out', 'inventory'),
  async (req, res) => {
    try {
      const { productId, quantity, reference, reason, notes } = req.body;

      if (!productId || !quantity || Number(quantity) <= 0) {
        return res.status(400).json({
          success: false,
          message: 'productId và quantity (> 0) là bắt buộc'
        });
      }

      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy sản phẩm'
        });
      }

      const qty = Number(quantity);
      if (product.availableStock < qty) {
        return res.status(400).json({
          success: false,
          message: `Không đủ tồn kho khả dụng. Hiện có: ${product.availableStock}`
        });
      }

      const previousStock = product.currentStock;
      product.updatedBy = req.user.id;
      await product.updateStock(qty, 'subtract');

      const movement = await InventoryMovement.create({
        product: product._id,
        productCode: product.code,
        productName: product.name,
        type: 'out',
        quantity: qty,
        previousStock,
        newStock: product.currentStock,
        unitCost: product.costPrice,
        totalCost: qty * product.costPrice,
        reference,
        reason: reason || 'Xuất hàng khỏi kho',
        notes,
        performedBy: req.user.id,
        performedByName: req.user.fullName
      });

      res.json({
        success: true,
        message: 'Xuất kho thành công',
        data: { product, movement }
      });
    } catch (error) {
      console.error('Stock-out error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi xuất kho'
      });
    }
  }
);

// @route   POST /api/inventory/adjustment
// @desc    Điều chỉnh / kiểm kê tồn kho
// @access  Private
router.post(
  '/adjustment',
  authenticateToken,
  requirePermission('inventory', 'update'),
  logActivity('adjust', 'inventory'),
  async (req, res) => {
    try {
      const { productId, newQuantity, type = 'adjustment', reason, notes } = req.body;

      if (!productId || newQuantity === undefined || Number(newQuantity) < 0) {
        return res.status(400).json({
          success: false,
          message: 'productId và newQuantity (>= 0) là bắt buộc'
        });
      }

      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy sản phẩm'
        });
      }

      const previousStock = product.currentStock;
      const targetStock = Number(newQuantity);
      const diff = targetStock - previousStock;

      product.updatedBy = req.user.id;
      await product.updateStock(targetStock, 'set');

      const movementType = type === 'stocktake' ? 'stocktake' : 'adjustment';
      const movement = await InventoryMovement.create({
        product: product._id,
        productCode: product.code,
        productName: product.name,
        type: movementType,
        quantity: Math.abs(diff),
        previousStock,
        newStock: product.currentStock,
        unitCost: product.costPrice,
        totalCost: Math.abs(diff) * product.costPrice,
        reason: reason || (movementType === 'stocktake' ? 'Kiểm kê định kỳ' : 'Điều chỉnh tồn kho'),
        notes,
        performedBy: req.user.id,
        performedByName: req.user.fullName
      });

      res.json({
        success: true,
        message: 'Điều chỉnh tồn kho thành công',
        data: { product, movement }
      });
    } catch (error) {
      console.error('Inventory adjustment error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi điều chỉnh tồn kho'
      });
    }
  }
);

module.exports = router;
