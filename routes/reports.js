const express = require('express');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Expense = require('../models/Expense');
const { authenticateToken, requirePermission } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/reports/sales
// @desc    Báo cáo doanh thu bán hàng
// @access  Private
router.get('/sales', authenticateToken, requirePermission('reports', 'read'), async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      groupBy = 'day', // day, week, month, year
      cashier,
      paymentMethod,
      format = 'json' // json, excel, pdf
    } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Ngày bắt đầu và kết thúc là bắt buộc'
      });
    }

    // Build query
    let query = {
      status: 'completed',
      createdAt: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    };

    if (cashier) query.cashier = cashier;
    if (paymentMethod) query.paymentMethod = paymentMethod;

    // Aggregation pipeline
    let groupStage = {};
    let dateFormat = '';

    switch (groupBy) {
      case 'day':
        dateFormat = '%Y-%m-%d';
        break;
      case 'week':
        dateFormat = '%Y-%U';
        break;
      case 'month':
        dateFormat = '%Y-%m';
        break;
      case 'year':
        dateFormat = '%Y';
        break;
    }

    groupStage = {
      _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
      totalRevenue: { $sum: '$totalAmount' },
      totalOrders: { $sum: 1 },
      averageOrderValue: { $avg: '$totalAmount' },
      totalItems: { $sum: '$totalItems' }
    };

    const salesData = await Order.aggregate([
      { $match: query },
      { $group: groupStage },
      { $sort: { _id: 1 } }
    ]);

    // Overall summary
    const summary = await Order.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalOrders: { $sum: 1 },
          averageOrderValue: { $avg: '$totalAmount' },
          totalItems: { $sum: '$totalItems' }
        }
      }
    ]);

    // Payment method breakdown
    const paymentBreakdown = await Order.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          revenue: { $sum: '$totalAmount' }
        }
      },
      { $sort: { revenue: -1 } }
    ]);

    // Top selling products
    const topProducts = await Order.aggregate([
      { $match: query },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productCode',
          productName: { $first: '$items.productName' },
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: '$items.totalPrice' }
        }
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 10 }
    ]);

    const reportData = {
      period: { startDate, endDate, groupBy },
      summary: summary[0] || {
        totalRevenue: 0,
        totalOrders: 0,
        averageOrderValue: 0,
        totalItems: 0
      },
      salesData,
      paymentBreakdown,
      topProducts
    };

    // Return different formats
    if (format === 'excel') {
      return generateSalesExcel(res, reportData);
    } else if (format === 'pdf') {
      return generateSalesPDF(res, reportData);
    }

    res.json({
      success: true,
      data: reportData
    });

  } catch (error) {
    console.error('Sales report error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tạo báo cáo doanh thu'
    });
  }
});

// @route   GET /api/reports/inventory
// @desc    Báo cáo tồn kho
// @access  Private
router.get('/inventory', authenticateToken, requirePermission('reports', 'read'), async (req, res) => {
  try {
    const { category, location, stockStatus, format = 'json' } = req.query;

    let query = { isActive: true };
    if (category) query.category = category;
    if (location) query['location.warehouse'] = location;

    // Stock status filter
    if (stockStatus) {
      switch (stockStatus) {
        case 'low_stock':
          query.$expr = { $lte: ['$currentStock', '$minStockLevel'] };
          break;
        case 'out_of_stock':
          query.currentStock = 0;
          break;
        case 'overstock':
          query.$expr = { $gte: ['$currentStock', '$maxStockLevel'] };
          break;
      }
    }

    const products = await Product.find(query)
      .select('code name category currentStock minStockLevel maxStockLevel costPrice sellingPrice location')
      .sort({ category: 1, name: 1 });

    // Calculate inventory metrics
    const totalProducts = products.length;
    const totalStockValue = products.reduce((sum, p) => sum + (p.currentStock * p.costPrice), 0);
    const totalRetailValue = products.reduce((sum, p) => sum + (p.currentStock * p.sellingPrice), 0);

    // Category breakdown
    const categoryBreakdown = await Product.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$category',
          productCount: { $sum: 1 },
          totalStock: { $sum: '$currentStock' },
          stockValue: { $sum: { $multiply: ['$currentStock', '$costPrice'] } }
        }
      },
      { $sort: { stockValue: -1 } }
    ]);

    // Stock status summary
    const stockStatusSummary = {
      inStock: await Product.countDocuments({
        ...query,
        currentStock: { $gt: 0 },
        $expr: { $gt: ['$currentStock', '$minStockLevel'] }
      }),
      lowStock: await Product.countDocuments({
        ...query,
        $expr: { $lte: ['$currentStock', '$minStockLevel'] }
      }),
      outOfStock: await Product.countDocuments({
        ...query,
        currentStock: 0
      })
    };

    const reportData = {
      summary: {
        totalProducts,
        totalStockValue,
        totalRetailValue,
        potentialProfit: totalRetailValue - totalStockValue
      },
      stockStatusSummary,
      categoryBreakdown,
      products: products.map(p => ({
        code: p.code,
        name: p.name,
        category: p.category,
        currentStock: p.currentStock,
        minStockLevel: p.minStockLevel,
        maxStockLevel: p.maxStockLevel,
        stockStatus: p.stockStatus,
        costPrice: p.costPrice,
        sellingPrice: p.sellingPrice,
        stockValue: p.currentStock * p.costPrice,
        location: p.location
      }))
    };

    if (format === 'excel') {
      return generateInventoryExcel(res, reportData);
    }

    res.json({
      success: true,
      data: reportData
    });

  } catch (error) {
    console.error('Inventory report error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tạo báo cáo tồn kho'
    });
  }
});

// @route   GET /api/reports/customers
// @desc    Báo cáo khách hàng
// @access  Private
router.get('/customers', authenticateToken, requirePermission('reports', 'read'), async (req, res) => {
  try {
    const { membershipTier, startDate, endDate, format = 'json' } = req.query;

    let query = { isActive: true };
    if (membershipTier) query.membershipTier = membershipTier;

    const customers = await Customer.find(query)
      .select('customerCode firstName lastName phone email membershipTier totalSpent totalOrders loyaltyPoints lastOrderDate createdAt')
      .sort({ totalSpent: -1 });

    // Customer statistics
    const totalCustomers = customers.length;
    const totalSpent = customers.reduce((sum, c) => sum + c.totalSpent, 0);
    const averageSpentPerCustomer = totalCustomers > 0 ? totalSpent / totalCustomers : 0;

    // Membership tier breakdown
    const tierBreakdown = await Customer.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$membershipTier',
          count: { $sum: 1 },
          totalSpent: { $sum: '$totalSpent' },
          averageSpent: { $avg: '$totalSpent' }
        }
      },
      { $sort: { totalSpent: -1 } }
    ]);

    // New customers in period
    let newCustomers = 0;
    if (startDate && endDate) {
      newCustomers = await Customer.countDocuments({
        ...query,
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      });
    }

    // Top customers
    const topCustomers = customers.slice(0, 20);

    const reportData = {
      summary: {
        totalCustomers,
        totalSpent,
        averageSpentPerCustomer,
        newCustomers: startDate && endDate ? newCustomers : null
      },
      tierBreakdown,
      topCustomers: topCustomers.map(c => ({
        code: c.customerCode,
        name: c.fullName,
        phone: c.phone,
        email: c.email,
        membershipTier: c.membershipTier,
        totalSpent: c.totalSpent,
        totalOrders: c.totalOrders,
        loyaltyPoints: c.loyaltyPoints,
        lastOrderDate: c.lastOrderDate,
        daysSinceLastOrder: c.daysSinceLastOrder
      }))
    };

    if (format === 'excel') {
      return generateCustomerExcel(res, reportData);
    }

    res.json({
      success: true,
      data: reportData
    });

  } catch (error) {
    console.error('Customer report error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tạo báo cáo khách hàng'
    });
  }
});

// @route   GET /api/reports/dashboard
// @desc    Dashboard tổng quan
// @access  Private
router.get('/dashboard', authenticateToken, requirePermission('reports', 'read'), async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);

    // Today's sales
    const todaySales = await Order.aggregate([
      {
        $match: {
          status: 'completed',
          createdAt: { $gte: today, $lt: tomorrow }
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalOrders: { $sum: 1 },
          averageOrderValue: { $avg: '$totalAmount' }
        }
      }
    ]);

    // This month's sales
    const monthSales = await Order.aggregate([
      {
        $match: {
          status: 'completed',
          createdAt: { $gte: thisMonth, $lt: nextMonth }
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalOrders: { $sum: 1 }
        }
      }
    ]);

    // Inventory alerts
    const lowStockCount = await Product.countDocuments({
      isActive: true,
      $expr: { $lte: ['$currentStock', '$minStockLevel'] }
    });

    const outOfStockCount = await Product.countDocuments({
      isActive: true,
      currentStock: 0
    });

    // Customer stats
    const totalCustomers = await Customer.countDocuments({ isActive: true });
    const vipCustomers = await Customer.countDocuments({ isVip: true, isActive: true });

    // Recent orders
    const recentOrders = await Order.find({ status: 'completed' })
      .populate('customer', 'firstName lastName')
      .populate('cashier', 'fullName')
      .sort({ createdAt: -1 })
      .limit(10)
      .select('orderNumber totalAmount paymentMethod createdAt');

    // Sales trend (last 7 days)
    const salesTrend = await Order.aggregate([
      {
        $match: {
          status: 'completed',
          createdAt: {
            $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Top 5 selling products
    const topProducts = await Order.aggregate([
      { $match: { status: 'completed' } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productCode',
          name: { $first: '$items.productName' },
          totalQty: { $sum: '$items.quantity' },
          totalRevenue: { $sum: '$items.totalPrice' }
        }
      },
      { $sort: { totalRevenue: -1 } },
      { $limit: 5 }
    ]);

    const dashboard = {
      todaySales: todaySales[0] || { totalRevenue: 0, totalOrders: 0, averageOrderValue: 0 },
      monthSales: monthSales[0] || { totalRevenue: 0, totalOrders: 0 },
      inventory: {
        lowStockCount,
        outOfStockCount,
        alertLevel: lowStockCount + outOfStockCount > 10 ? 'high' : 
                   lowStockCount + outOfStockCount > 5 ? 'medium' : 'low'
      },
      customers: {
        total: totalCustomers,
        vip: vipCustomers,
        vipPercentage: totalCustomers > 0 ? ((vipCustomers / totalCustomers) * 100).toFixed(1) : 0
      },
      recentOrders,
      salesTrend,
      topProducts
    };

    res.json({
      success: true,
      data: dashboard
    });

  } catch (error) {
    console.error('Dashboard report error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tạo dashboard'
    });
  }
});

// @route   GET /api/reports/pnl
// @desc    Báo cáo Lãi / Lỗ (Profit & Loss Statement)
// @access  Private
router.get('/pnl', authenticateToken, requirePermission('reports', 'read'), async (req, res) => {
  try {
    const startDate = req.query.startDate ? new Date(req.query.startDate) : new Date(Date.now() - 30 * 86400000);
    const endDate = req.query.endDate ? new Date(req.query.endDate) : new Date(Date.now() + 86400000);

    const orders = await Order.find({
      status: 'completed',
      createdAt: { $gte: startDate, $lte: endDate }
    }).populate('items.product', 'costPrice');

    let grossSales = 0;
    let totalDiscounts = 0;
    let totalTax = 0;
    let netRevenue = 0;
    let cogs = 0;

    for (const o of orders) {
      grossSales += o.subtotal || 0;
      totalDiscounts += o.discountAmount || 0;
      totalTax += o.taxAmount || 0;
      netRevenue += o.totalAmount || 0;
      for (const item of o.items || []) {
        const unitCost = item.product?.costPrice || 0;
        cogs += unitCost * (item.quantity || 0);
      }
    }

    const expenses = await Expense.find({
      expenseDate: { $gte: startDate, $lte: endDate }
    });
    const operatingExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);

    const grossProfit = (grossSales - totalDiscounts) - cogs;
    const netProfit = grossProfit - operatingExpenses;
    const revenueExTax = Math.max(1, grossSales - totalDiscounts);

    res.json({
      success: true,
      data: {
        period: { startDate, endDate },
        orderCount: orders.length,
        expenseCount: expenses.length,
        grossSales,
        totalDiscounts,
        totalTax,
        netRevenue,
        cogs,
        grossProfit,
        operatingExpenses,
        netProfit,
        grossMarginPct: Number(((grossProfit / revenueExTax) * 100).toFixed(1)),
        netMarginPct: Number(((netProfit / revenueExTax) * 100).toFixed(1))
      }
    });
  } catch (error) {
    console.error('P&L report error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi tính báo cáo lãi lỗ' });
  }
});

// Helper function to generate Excel for sales report
async function generateSalesExcel(res, data) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Báo cáo Doanh thu');

  // Headers
  worksheet.columns = [
    { header: 'Ngày', key: 'date', width: 15 },
    { header: 'Doanh thu', key: 'revenue', width: 15 },
    { header: 'Số đơn hàng', key: 'orders', width: 15 },
    { header: 'Giá trị TB/đơn', key: 'avgValue', width: 15 }
  ];

  // Add data
  data.salesData.forEach(item => {
    worksheet.addRow({
      date: item._id,
      revenue: item.totalRevenue,
      orders: item.totalOrders,
      avgValue: item.averageOrderValue
    });
  });

  // Set response headers
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=bao-cao-doanh-thu.xlsx');

  await workbook.xlsx.write(res);
  res.end();
}

// Helper function to generate Excel for inventory report
async function generateInventoryExcel(res, data) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Báo cáo Tồn kho');

  worksheet.columns = [
    { header: 'Mã SP', key: 'code', width: 15 },
    { header: 'Tên sản phẩm', key: 'name', width: 30 },
    { header: 'Danh mục', key: 'category', width: 15 },
    { header: 'Tồn kho', key: 'stock', width: 10 },
    { header: 'Tối thiểu', key: 'minStock', width: 10 },
    { header: 'Trạng thái', key: 'status', width: 15 },
    { header: 'Giá vốn', key: 'costPrice', width: 15 },
    { header: 'Giá trị tồn', key: 'stockValue', width: 15 }
  ];

  data.products.forEach(product => {
    worksheet.addRow({
      code: product.code,
      name: product.name,
      category: product.category,
      stock: product.currentStock,
      minStock: product.minStockLevel,
      status: product.stockStatus,
      costPrice: product.costPrice,
      stockValue: product.stockValue
    });
  });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=bao-cao-ton-kho.xlsx');

  await workbook.xlsx.write(res);
  res.end();
}

// Helper function to generate Excel for customer report
async function generateCustomerExcel(res, data) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Báo cáo Khách hàng');

  worksheet.columns = [
    { header: 'Mã KH', key: 'code', width: 15 },
    { header: 'Họ tên', key: 'name', width: 25 },
    { header: 'Điện thoại', key: 'phone', width: 15 },
    { header: 'Email', key: 'email', width: 25 },
    { header: 'Hạng thành viên', key: 'tier', width: 15 },
    { header: 'Tổng chi tiêu', key: 'totalSpent', width: 15 },
    { header: 'Số đơn hàng', key: 'totalOrders', width: 15 },
    { header: 'Điểm tích lũy', key: 'points', width: 15 }
  ];

  data.topCustomers.forEach(customer => {
    worksheet.addRow({
      code: customer.code,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      tier: customer.membershipTier,
      totalSpent: customer.totalSpent,
      totalOrders: customer.totalOrders,
      points: customer.loyaltyPoints
    });
  });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=bao-cao-khach-hang.xlsx');

  await workbook.xlsx.write(res);
  res.end();
}

module.exports = router;