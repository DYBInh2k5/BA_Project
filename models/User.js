const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Tên đăng nhập là bắt buộc'],
    unique: true,
    trim: true,
    minlength: [3, 'Tên đăng nhập phải có ít nhất 3 ký tự'],
    maxlength: [50, 'Tên đăng nhập không được quá 50 ký tự']
  },
  email: {
    type: String,
    required: [true, 'Email là bắt buộc'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email không hợp lệ']
  },
  password: {
    type: String,
    required: [true, 'Mật khẩu là bắt buộc'],
    minlength: [6, 'Mật khẩu phải có ít nhất 6 ký tự']
  },
  fullName: {
    type: String,
    required: [true, 'Họ tên là bắt buộc'],
    trim: true,
    maxlength: [100, 'Họ tên không được quá 100 ký tự']
  },
  role: {
    type: String,
    enum: {
      values: ['admin', 'manager', 'cashier', 'warehouse'],
      message: 'Vai trò phải là: admin, manager, cashier, hoặc warehouse'
    },
    required: [true, 'Vai trò là bắt buộc']
  },
  phone: {
    type: String,
    match: [/^[0-9]{10,11}$/, 'Số điện thoại không hợp lệ']
  },
  avatar: {
    type: String,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date,
    default: null
  },
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date,
    default: null
  },
  permissions: [{
    module: {
      type: String,
      enum: ['sales', 'inventory', 'products', 'customers', 'reports', 'users', 'promotions']
    },
    actions: [{
      type: String,
      enum: ['create', 'read', 'update', 'delete']
    }]
  }]
}, {
  timestamps: true,
  toJSON: { 
    transform: function(doc, ret) {
      delete ret.password;
      delete ret.loginAttempts;
      delete ret.lockUntil;
      return ret;
    }
  }
});

// Indexes
userSchema.index({ username: 1 });
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });

// Virtual for account locked status
userSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  if (!candidatePassword) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to increment login attempts
userSchema.methods.incLoginAttempts = function() {
  // If we have a previous lock that has expired, restart at 1
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 }
    });
  }
  
  const updates = { $inc: { loginAttempts: 1 } };
  
  // Lock account after 3 failed attempts for 15 minutes
  if (this.loginAttempts + 1 >= 3 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 15 * 60 * 1000 }; // 15 minutes
  }
  
  return this.updateOne(updates);
};

// Method to reset login attempts
userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $unset: { loginAttempts: 1, lockUntil: 1 },
    $set: { lastLogin: new Date() }
  });
};

// Method to check permissions
userSchema.methods.hasPermission = function(module, action) {
  if (this.role === 'admin') return true;
  
  const permission = this.permissions.find(p => p.module === module);
  return permission && permission.actions.includes(action);
};

// Static method to get default permissions by role
userSchema.statics.getDefaultPermissions = function(role) {
  const permissions = {
    admin: [
      { module: 'sales', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'inventory', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'products', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'customers', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'reports', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'users', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'promotions', actions: ['create', 'read', 'update', 'delete'] }
    ],
    manager: [
      { module: 'sales', actions: ['read', 'update'] },
      { module: 'inventory', actions: ['read', 'update'] },
      { module: 'products', actions: ['create', 'read', 'update'] },
      { module: 'customers', actions: ['create', 'read', 'update'] },
      { module: 'reports', actions: ['read'] },
      { module: 'promotions', actions: ['create', 'read', 'update'] }
    ],
    cashier: [
      { module: 'sales', actions: ['create', 'read'] },
      { module: 'products', actions: ['read'] },
      { module: 'customers', actions: ['create', 'read', 'update'] },
      { module: 'inventory', actions: ['read'] }
    ],
    warehouse: [
      { module: 'inventory', actions: ['create', 'read', 'update'] },
      { module: 'products', actions: ['create', 'read', 'update'] }
    ]
  };
  
  return permissions[role] || [];
};

module.exports = mongoose.model('User', userSchema);