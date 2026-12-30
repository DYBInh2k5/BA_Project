const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // allow rich SPA usage
  message: 'Quá nhiều requests từ IP này, vui lòng thử lại sau.'
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static files
app.use('/uploads', express.static('uploads'));
app.use(express.static('public'));

// Database connection (with serverless caching for Vercel)
const connectDB = async () => {
  if (process.env.NODE_ENV === 'test') return;
  if (mongoose.connection.readyState === 1) return;
  if (!global._mongoosePromise) {
    const uri = process.env.MONGODB_URI || process.env.MONGO_URL || 'mongodb://localhost:27017/sales_management';
    global._mongoosePromise = mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000
    }).then(() => {
      console.log('✅ Kết nối MongoDB thành công');
    }).catch((err) => {
      global._mongoosePromise = null;
      console.error('❌ Lỗi kết nối MongoDB:', err.message);
      throw err;
    });
  }
  await global._mongoosePromise;
};

if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  connectDB().catch(() => {});
}

app.use('/api', async (req, res, next) => {
  if (req.path === '/health' || process.env.NODE_ENV === 'test') return next();
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(503).json({
      success: false,
      message: 'Cơ sở dữ liệu chưa sẵn sàng. Vui lòng cấu hình MONGODB_URI.',
      error: err.message
    });
  }
});

// Routes - Kiểm tra file tồn tại trước khi require
const fs = require('fs');

// Auth routes (bắt buộc)
if (fs.existsSync('./routes/auth.js')) {
  app.use('/api/auth', require('./routes/auth'));
}

// Products routes
if (fs.existsSync('./routes/products.js')) {
  app.use('/api/products', require('./routes/products'));
}

// Orders routes  
if (fs.existsSync('./routes/orders.js')) {
  app.use('/api/orders', require('./routes/orders'));
}

// Inventory routes
if (fs.existsSync('./routes/inventory.js')) {
  app.use('/api/inventory', require('./routes/inventory'));
}

// Customers routes
if (fs.existsSync('./routes/customers.js')) {
  app.use('/api/customers', require('./routes/customers'));
}

// Reports routes
if (fs.existsSync('./routes/reports.js')) {
  app.use('/api/reports', require('./routes/reports'));
}

// Promotions routes
if (fs.existsSync('./routes/promotions.js')) {
  app.use('/api/promotions', require('./routes/promotions'));
}

// Users routes
if (fs.existsSync('./routes/users.js')) {
  app.use('/api/users', require('./routes/users'));
}

// Suppliers routes
if (fs.existsSync('./routes/suppliers.js')) {
  app.use('/api/suppliers', require('./routes/suppliers'));
}

// Audit routes
if (fs.existsSync('./routes/audit.js')) {
  app.use('/api/audit', require('./routes/audit'));
}

// Seed routes
if (fs.existsSync('./routes/seed.js')) {
  app.use('/api/seed', require('./routes/seed'));
}

// Payments routes (Stripe & POS gateways)
if (fs.existsSync('./routes/payments.js')) {
  app.use('/api/payments', require('./routes/payments'));
}

// Purchase Orders routes
if (fs.existsSync('./routes/purchaseOrders.js')) {
  app.use('/api/purchase-orders', require('./routes/purchaseOrders'));
}

// POS Shifts routes
if (fs.existsSync('./routes/shifts.js')) {
  app.use('/api/shifts', require('./routes/shifts'));
}

// Operating Expenses routes
if (fs.existsSync('./routes/expenses.js')) {
  app.use('/api/expenses', require('./routes/expenses'));
}

// Store Settings routes
if (fs.existsSync('./routes/settings.js')) {
  app.use('/api/settings', require('./routes/settings'));
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err.stack);
  
  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu không hợp lệ',
      errors
    });
  }
  
  // Mongoose duplicate key error
  if (err.code === 11000) {
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu đã tồn tại trong hệ thống'
    });
  }
  
  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Token không hợp lệ'
    });
  }
  
  // Default error
  res.status(500).json({
    success: false,
    message: 'Lỗi server nội bộ',
    ...(process.env.NODE_ENV === 'development' && { error: err.message })
  });
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint không tồn tại'
  });
});

// SPA fallback for frontend
const path = require('path');
app.get('*', (req, res) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  res.status(404).json({
    success: false,
    message: 'Endpoint không tồn tại'
  });
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Server đang chạy trên port ${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 API URL: http://localhost:${PORT}/api`);
  });
}

module.exports = app;