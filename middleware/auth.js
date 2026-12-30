const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');

// Middleware xác thực JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Token truy cập bị thiếu'
      });
    }
    
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Tìm user và kiểm tra trạng thái
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Token không hợp lệ - Người dùng không tồn tại'
      });
    }
    
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Tài khoản đã bị vô hiệu hóa'
      });
    }
    
    if (user.isLocked) {
      return res.status(401).json({
        success: false,
        message: 'Tài khoản đã bị khóa tạm thời'
      });
    }
    
    // Attach user to request
    req.user = user;
    next();
    
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Token không hợp lệ'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token đã hết hạn'
      });
    }
    
    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi xác thực'
    });
  }
};

// Middleware kiểm tra quyền theo vai trò
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Chưa xác thực'
      });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    next();
  };
};

// Middleware kiểm tra quyền theo module và action
const requirePermission = (module, action) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Chưa xác thực'
      });
    }
    
    // Admin có toàn quyền
    if (req.user.role === 'admin') {
      return next();
    }
    
    // Kiểm tra quyền cụ thể
    if (!req.user.hasPermission(module, action)) {
      return res.status(403).json({
        success: false,
        message: `Không có quyền ${action} trong module ${module}`
      });
    }
    
    next();
  };
};

// Middleware kiểm tra quyền sở hữu resource
const requireOwnership = (resourceField = 'createdBy') => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Chưa xác thực'
      });
    }
    
    // Admin có thể truy cập mọi resource
    if (req.user.role === 'admin') {
      return next();
    }
    
    // Kiểm tra ownership sẽ được thực hiện trong controller
    // Middleware này chỉ đánh dấu cần kiểm tra
    req.requireOwnership = resourceField;
    next();
  };
};

// Middleware rate limiting cho login
const loginRateLimit = async (req, res, next) => {
  try {
    const { username } = req.body;
    
    if (!username) {
      return next();
    }
    
    const user = await User.findOne({ username });
    
    if (user && user.isLocked) {
      const lockTimeRemaining = Math.ceil((user.lockUntil - Date.now()) / 1000 / 60);
      return res.status(423).json({
        success: false,
        message: `Tài khoản bị khóa. Thử lại sau ${lockTimeRemaining} phút`
      });
    }
    
    next();
  } catch (error) {
    console.error('Login rate limit error:', error);
    next();
  }
};

// Middleware log hoạt động
const logActivity = (action, resource) => {
  return (req, res, next) => {
    req.activityLog = {
      action,
      resource,
      userId: req.user?.id,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date()
    };

    res.on('finish', () => {
      if (process.env.NODE_ENV === 'test') return;
      ActivityLog.create({
        user: req.user?.id || null,
        username: req.user?.username || 'anonymous',
        action,
        resource,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      }).catch((err) => console.error('ActivityLog save error:', err.message));
    });

    next();
  };
};

// Middleware validate session timeout
const validateSession = (req, res, next) => {
  if (!req.user) {
    return next();
  }
  
  const sessionTimeout = process.env.SESSION_TIMEOUT || 1800000; // 30 minutes
  const lastActivity = req.user.lastLogin;
  
  if (lastActivity && (Date.now() - lastActivity.getTime()) > sessionTimeout) {
    return res.status(401).json({
      success: false,
      message: 'Phiên làm việc đã hết hạn'
    });
  }
  
  next();
};

// Middleware kiểm tra IP whitelist (nếu cần)
const checkIPWhitelist = (req, res, next) => {
  const allowedIPs = process.env.ALLOWED_IPS?.split(',') || [];
  
  if (allowedIPs.length === 0) {
    return next(); // Không có whitelist, cho phép tất cả
  }
  
  const clientIP = req.ip || req.connection.remoteAddress;
  
  if (!allowedIPs.includes(clientIP)) {
    return res.status(403).json({
      success: false,
      message: 'IP không được phép truy cập'
    });
  }
  
  next();
};

module.exports = {
  authenticateToken,
  requireRole,
  requirePermission,
  requireOwnership,
  loginRateLimit,
  logActivity,
  validateSession,
  checkIPWhitelist
};