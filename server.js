const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Quá nhiều requests từ IP này, vui lòng thử lại sau.'
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static files
app.use('/uploads', express.static('uploads'));

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/sales_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ Kết nối MongoDB thành công'))
.catch(err => console.error('❌ Lỗi kết nối MongoDB:', err));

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

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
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

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint không tồn tại'
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server đang chạy trên port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 API URL: http://localhost:${PORT}/api`);
});

module.exports = app;