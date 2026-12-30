const express = require('express');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Promotion = require('../models/Promotion');
const Supplier = require('../models/Supplier');
const Order = require('../models/Order');
const InventoryMovement = require('../models/InventoryMovement');
const PurchaseOrder = require('../models/PurchaseOrder');
const Shift = require('../models/Shift');
const Expense = require('../models/Expense');
const StoreSetting = require('../models/StoreSetting');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /api/seed - Populate realistic sample data for demo/testing
router.post('/', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const existingProducts = await Product.countDocuments();
    if (existingProducts > 0 && !req.body?.force) {
      return res.json({
        success: true,
        message: 'Hệ thống đã có dữ liệu. Bỏ qua tạo dữ liệu mẫu.',
        data: { seeded: false }
      });
    }

    const sampleSuppliers = [
      { code: 'SUP001', name: 'Công ty TNHH Nước Giải Khát Việt', contactPerson: 'Trần Minh Tuấn', phone: '0901234567', email: 'sales@ngkviet.vn', address: 'Q.1, TP.HCM', paymentTerms: 'net30', createdBy: req.user.id },
      { code: 'SUP002', name: 'Nhà Phân Phối Thực Phẩm Sạch', contactPerson: 'Lê Thị Hoa', phone: '0912345678', email: 'hoa@tpsach.vn', address: 'Q.7, TP.HCM', paymentTerms: 'net15', createdBy: req.user.id },
      { code: 'SUP003', name: 'TechGear Việt Nam', contactPerson: 'Nguyễn Hoàng Nam', phone: '0987654321', email: 'b2b@techgear.vn', address: 'Q.3, TP.HCM', paymentTerms: 'cod', createdBy: req.user.id }
    ];

    for (const sup of sampleSuppliers) {
      await Supplier.findOneAndUpdate({ code: sup.code }, sup, { upsert: true, new: true });
    }

    const sampleProducts = [
      { code: 'BEV001', name: 'Coca Cola 330ml', category: 'beverage', unit: 'bottle', costPrice: 8000, sellingPrice: 15000, currentStock: 120, minStockLevel: 20, barcode: '8935049500117', location: { warehouse: 'MAIN', shelf: 'A1', position: '01' }, supplier: { name: 'Công ty TNHH Nước Giải Khát Việt', contact: '0901234567' }, createdBy: req.user.id },
      { code: 'BEV002', name: 'Cà phê sữa đá Highlands 235ml', category: 'beverage', unit: 'bottle', costPrice: 14000, sellingPrice: 25000, currentStock: 65, minStockLevel: 15, barcode: '8935049500124', location: { warehouse: 'MAIN', shelf: 'A1', position: '02' }, supplier: { name: 'Công ty TNHH Nước Giải Khát Việt', contact: '0901234567' }, createdBy: req.user.id },
      { code: 'BEV003', name: 'Trà xanh Matcha Nhật Bản', category: 'beverage', unit: 'bottle', costPrice: 11000, sellingPrice: 19000, currentStock: 8, minStockLevel: 15, barcode: '8935049500131', location: { warehouse: 'MAIN', shelf: 'A2', position: '01' }, createdBy: req.user.id },
      { code: 'FOOD001', name: 'Bánh mì Sandwich bơ tỏi', category: 'food', unit: 'pack', costPrice: 18000, sellingPrice: 32000, currentStock: 40, minStockLevel: 10, barcode: '8935049500216', location: { warehouse: 'MAIN', shelf: 'B1', position: '01' }, supplier: { name: 'Nhà Phân Phối Thực Phẩm Sạch', contact: '0912345678' }, createdBy: req.user.id },
      { code: 'FOOD002', name: 'Hạt điều rang muối 200g', category: 'food', unit: 'box', costPrice: 45000, sellingPrice: 79000, currentStock: 5, minStockLevel: 10, barcode: '8935049500223', location: { warehouse: 'MAIN', shelf: 'B2', position: '03' }, createdBy: req.user.id },
      { code: 'ELEC001', name: 'Cáp sạc nhanh USB-C 100W', category: 'electronics', unit: 'piece', costPrice: 95000, sellingPrice: 185000, currentStock: 35, minStockLevel: 8, barcode: '8935049500315', location: { warehouse: 'MAIN', shelf: 'C1', position: '01' }, supplier: { name: 'TechGear Việt Nam', contact: '0987654321' }, createdBy: req.user.id },
      { code: 'ELEC002', name: 'Chuột không dây Silent Pro', category: 'electronics', unit: 'piece', costPrice: 190000, sellingPrice: 350000, currentStock: 22, minStockLevel: 5, barcode: '8935049500322', location: { warehouse: 'MAIN', shelf: 'C1', position: '02' }, createdBy: req.user.id },
      { code: 'BOOK001', name: 'Sổ tay kế hoạch doanh nghiệp', category: 'books', unit: 'piece', costPrice: 35000, sellingPrice: 68000, currentStock: 50, minStockLevel: 10, barcode: '8935049500414', location: { warehouse: 'MAIN', shelf: 'D1', position: '01' }, createdBy: req.user.id }
    ];

    const createdProducts = [];
    for (const prod of sampleProducts) {
      const p = await Product.findOneAndUpdate({ code: prod.code }, prod, { upsert: true, new: true });
      createdProducts.push(p);
    }

    const sampleCustomers = [
      { firstName: 'An', lastName: 'Nguyễn Văn', phone: '0909111222', email: 'an.nguyen@example.com', membershipTier: 'gold', loyaltyPoints: 650, totalSpent: 12500000, totalOrders: 14, createdBy: req.user.id },
      { firstName: 'Bình', lastName: 'Trần Thị', phone: '0909333444', email: 'binh.tran@example.com', membershipTier: 'silver', loyaltyPoints: 240, totalSpent: 4200000, totalOrders: 6, createdBy: req.user.id },
      { firstName: 'Châu', lastName: 'Lê Minh', phone: '0909555666', email: 'chau.le@example.com', membershipTier: 'diamond', loyaltyPoints: 1850, totalSpent: 54000000, totalOrders: 38, createdBy: req.user.id }
    ];

    const createdCustomers = [];
    for (const cust of sampleCustomers) {
      let c = await Customer.findOne({ phone: cust.phone });
      if (!c) {
        c = await Customer.create(cust);
      }
      createdCustomers.push(c);
    }

    const now = new Date();
    const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const samplePromos = [
      { code: 'WELCOME10', name: 'Giảm 10% đơn từ 50K', type: 'percentage', discountValue: 10, maxDiscountAmount: 50000, minOrderAmount: 50000, startDate: now, endDate: nextMonth, usageLimit: 200, createdBy: req.user.id },
      { code: 'VIP30K', name: 'Giảm trực tiếp 30.000đ', type: 'fixed_amount', discountValue: 30000, minOrderAmount: 150000, startDate: now, endDate: nextMonth, usageLimit: 100, createdBy: req.user.id }
    ];

    for (const promo of samplePromos) {
      await Promotion.findOneAndUpdate({ code: promo.code }, promo, { upsert: true, new: true });
    }

    // Create 3 sample completed orders for dashboard charts
    const orderCount = await Order.countDocuments();
    if (orderCount === 0 && createdProducts.length >= 3) {
      const methods = ['cash', 'card', 'transfer'];
      for (let i = 0; i < 3; i++) {
        const prod = createdProducts[i];
        const qty = i + 2;
        const itemTotal = qty * prod.sellingPrice;
        const ord = new Order({
          orderNumber: `ORDDEMO00${i + 1}`,
          customer: createdCustomers[i]?._id,
          items: [{
            product: prod._id,
            productCode: prod.code,
            productName: prod.name,
            quantity: qty,
            unitPrice: prod.sellingPrice,
            totalPrice: itemTotal,
            taxRate: 0.1,
            taxAmount: itemTotal * 0.1
          }],
          paymentMethod: methods[i],
          status: 'completed',
          completedAt: new Date(now.getTime() - i * 86400000),
          cashier: req.user.id,
          cashierName: req.user.fullName
        });
        await ord.save();
      }

      await InventoryMovement.create({
        product: createdProducts[0]._id,
        productCode: createdProducts[0].code,
        productName: createdProducts[0].name,
        type: 'in',
        quantity: 120,
        previousStock: 0,
        newStock: 120,
        unitCost: createdProducts[0].costPrice,
        totalCost: 120 * createdProducts[0].costPrice,
        supplier: 'Công ty TNHH Nước Giải Khát Việt',
        reason: 'Nhập kho đầu kỳ',
        performedBy: req.user.id,
        performedByName: req.user.fullName
      });
    }

    // Seed Purchase Orders, Shifts, Expenses, and Store Settings
    const poCount = await PurchaseOrder.countDocuments();
    const firstSup = await Supplier.findOne({ code: 'SUP001' });
    if (poCount === 0 && firstSup && createdProducts.length >= 2) {
      await PurchaseOrder.create({
        poNumber: `PO${now.toISOString().slice(0, 10).replace(/-/g, '')}001`,
        supplier: firstSup._id,
        supplierName: firstSup.name,
        items: [
          { product: createdProducts[0]._id, productCode: createdProducts[0].code, productName: createdProducts[0].name, quantity: 50, receivedQuantity: 50, unitCost: createdProducts[0].costPrice, totalCost: 50 * createdProducts[0].costPrice },
          { product: createdProducts[1]._id, productCode: createdProducts[1].code, productName: createdProducts[1].name, quantity: 30, receivedQuantity: 30, unitCost: createdProducts[1].costPrice, totalCost: 30 * createdProducts[1].costPrice }
        ],
        status: 'received',
        paymentStatus: 'paid',
        receivedAt: now,
        notes: 'Đơn nhập hàng định kỳ tháng hiện tại',
        createdBy: req.user.id,
        createdByName: req.user.fullName,
        receivedBy: req.user.id
      });
    }

    const expCount = await Expense.countDocuments();
    if (expCount === 0) {
      await Expense.insertMany([
        { voucherNumber: `EXP${now.toISOString().slice(0, 10).replace(/-/g, '')}01`, title: 'Tiền thuê mặt bằng cửa hàng tháng này', category: 'rent', amount: 15000000, paymentMethod: 'transfer', createdBy: req.user.id, createdByName: req.user.fullName },
        { voucherNumber: `EXP${now.toISOString().slice(0, 10).replace(/-/g, '')}02`, title: 'Chi phí điện nước & Internet', category: 'utilities', amount: 2450000, paymentMethod: 'transfer', createdBy: req.user.id, createdByName: req.user.fullName },
        { voucherNumber: `EXP${now.toISOString().slice(0, 10).replace(/-/g, '')}03`, title: 'Vật tư in hóa đơn & túi đóng gói', category: 'supplies', amount: 850000, paymentMethod: 'cash', createdBy: req.user.id, createdByName: req.user.fullName }
      ]);
    }

    const shiftCount = await Shift.countDocuments();
    if (shiftCount === 0) {
      await Shift.create({
        shiftNumber: `SHF${now.toISOString().slice(0, 10).replace(/-/g, '')}01`,
        registerName: 'Quầy Thu Ngân #1',
        cashier: req.user.id,
        cashierName: req.user.fullName,
        status: 'open',
        openingCash: 2000000,
        expectedCash: 2000000,
        notes: 'Ca sáng tiêu chuẩn'
      });
    }

    await StoreSetting.findOneAndUpdate({ key: 'default' }, { $setOnInsert: { key: 'default' } }, { upsert: true });

    res.status(201).json({
      success: true,
      message: 'Đã khởi tạo dữ liệu mẫu thành công!',
      data: {
        seeded: true,
        products: createdProducts.length,
        customers: createdCustomers.length,
        suppliers: sampleSuppliers.length,
        promotions: samplePromos.length
      }
    });
  } catch (error) {
    console.error('Seed error:', error);
    res.status(500).json({ success: false, message: 'Lỗi khi tạo dữ liệu mẫu: ' + error.message });
  }
});

module.exports = router;
