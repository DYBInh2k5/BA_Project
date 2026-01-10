const express = require('express');
const multer = require('multer');
const path = require('path');
const Product = require('../models/Product');
const { authenticateToken, requirePermission, logActivity } = require('../middleware/auth');

const router = express.Router();

// Multer configuration for image upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/products/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'product-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Chỉ chấp nhận file hình ảnh (JPEG, JPG, PNG, GIF, WebP)'));
    }
  }
});

// @route   GET /api/products
// @desc    Lấy danh sách sản phẩm
// @access  Private
router.get('/', authenticateToken, requirePermission('products', 'read'), async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      category,
      isActive,
      stockStatus,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build query
    let query = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (category) {
      query.category = category;
    }
    
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }
    
    // Stock status filter
    if (stockStatus) {
      switch (stockStatus) {
        case 'out_of_stock':
          query.currentStock = 0;
          break;
        case 'low_stock':
          query.$expr = { $lte: ['$currentStock', '$minStockLevel'] };
          break;
        case 'in_stock':
          query.$expr = { $gt: ['$currentStock', '$minStockLevel'] };
          break;
      }
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Sort
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const products = await Product.find(query)
      .populate('createdBy', 'fullName username')
      .populate('updatedBy', 'fullName username')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Product.countDocuments(query);

    res.json({
      success: true,
      data: {
        products,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách sản phẩm'
    });
  }
});

// @route   GET /api/products/:id
// @desc    Lấy thông tin sản phẩm theo ID
// @access  Private
router.get('/:id', authenticateToken, requirePermission('products', 'read'), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('createdBy', 'fullName username')
      .populate('updatedBy', 'fullName username');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sản phẩm'
      });
    }

    res.json({
      success: true,
      data: { product }
    });

  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy thông tin sản phẩm'
    });
  }
});

// @route   GET /api/products/code/:code
// @desc    Lấy sản phẩm theo mã
// @access  Private
router.get('/code/:code', authenticateToken, requirePermission('products', 'read'), async (req, res) => {
  try {
    const product = await Product.findByCode(req.params.code);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sản phẩm với mã này'
      });
    }

    res.json({
      success: true,
      data: { product }
    });

  } catch (error) {
    console.error('Get product by code error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tìm sản phẩm theo mã'
    });
  }
});

// @route   POST /api/products
// @desc    Tạo sản phẩm mới
// @access  Private
router.post('/', 
  authenticateToken, 
  requirePermission('products', 'create'),
  logActivity('create', 'product'),
  async (req, res) => {
    try {
      const productData = {
        ...req.body,
        createdBy: req.user.id
      };

      const product = new Product(productData);
      await product.save();

      await product.populate('createdBy', 'fullName username');

      res.status(201).json({
        success: true,
        message: 'Tạo sản phẩm thành công',
        data: { product }
      });

    } catch (error) {
      console.error('Create product error:', error);
      
      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        return res.status(400).json({
          success: false,
          message: `${field === 'code' ? 'Mã sản phẩm' : 'Mã vạch'} đã tồn tại`
        });
      }
      
      if (error.name === 'ValidationError') {
        const errors = Object.values(error.errors).map(e => e.message);
        return res.status(400).json({
          success: false,
          message: 'Dữ liệu không hợp lệ',
          errors
        });
      }

      res.status(500).json({
        success: false,
        message: 'Lỗi server khi tạo sản phẩm'
      });
    }
  }
);

// @route   PUT /api/products/:id
// @desc    Cập nhật sản phẩm
// @access  Private
router.put('/:id', 
  authenticateToken, 
  requirePermission('products', 'update'),
  logActivity('update', 'product'),
  async (req, res) => {
    try {
      const updateData = {
        ...req.body,
        updatedBy: req.user.id
      };

      const product = await Product.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true, runValidators: true }
      ).populate('createdBy updatedBy', 'fullName username');

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy sản phẩm'
        });
      }

      res.json({
        success: true,
        message: 'Cập nhật sản phẩm thành công',
        data: { product }
      });

    } catch (error) {
      console.error('Update product error:', error);
      
      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        return res.status(400).json({
          success: false,
          message: `${field === 'code' ? 'Mã sản phẩm' : 'Mã vạch'} đã tồn tại`
        });
      }

      res.status(500).json({
        success: false,
        message: 'Lỗi server khi cập nhật sản phẩm'
      });
    }
  }
);

// @route   DELETE /api/products/:id
// @desc    Xóa sản phẩm (soft delete)
// @access  Private
router.delete('/:id', 
  authenticateToken, 
  requirePermission('products', 'delete'),
  logActivity('delete', 'product'),
  async (req, res) => {
    try {
      const product = await Product.findByIdAndUpdate(
        req.params.id,
        { 
          isActive: false,
          isDiscontinued: true,
          updatedBy: req.user.id
        },
        { new: true }
      );

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy sản phẩm'
        });
      }

      res.json({
        success: true,
        message: 'Xóa sản phẩm thành công'
      });

    } catch (error) {
      console.error('Delete product error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi xóa sản phẩm'
      });
    }
  }
);

// @route   POST /api/products/:id/images
// @desc    Upload hình ảnh sản phẩm
// @access  Private
router.post('/:id/images', 
  authenticateToken, 
  requirePermission('products', 'update'),
  upload.array('images', 5), // Max 5 images
  async (req, res) => {
    try {
      const product = await Product.findById(req.params.id);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy sản phẩm'
        });
      }

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Vui lòng chọn ít nhất một hình ảnh'
        });
      }

      // Add new images
      const newImages = req.files.map((file, index) => ({
        url: `/uploads/products/${file.filename}`,
        alt: req.body.alt || product.name,
        isPrimary: index === 0 && product.images.length === 0
      }));

      product.images.push(...newImages);
      product.updatedBy = req.user.id;
      await product.save();

      res.json({
        success: true,
        message: 'Upload hình ảnh thành công',
        data: {
          images: newImages
        }
      });

    } catch (error) {
      console.error('Upload images error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi upload hình ảnh'
      });
    }
  }
);

// @route   PUT /api/products/:id/stock
// @desc    Cập nhật tồn kho
// @access  Private
router.put('/:id/stock', 
  authenticateToken, 
  requirePermission('inventory', 'update'),
  logActivity('update_stock', 'product'),
  async (req, res) => {
    try {
      const { quantity, type = 'set', reason } = req.body;

      if (typeof quantity !== 'number' || quantity < 0) {
        return res.status(400).json({
          success: false,
          message: 'Số lượng phải là số dương'
        });
      }

      const product = await Product.findById(req.params.id);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy sản phẩm'
        });
      }

      const oldStock = product.currentStock;
      await product.updateStock(quantity, type);

      // Log stock change (có thể lưu vào collection riêng)
      console.log(`Stock updated for ${product.code}: ${oldStock} -> ${product.currentStock} (${type}: ${quantity}) by ${req.user.username}. Reason: ${reason || 'N/A'}`);

      res.json({
        success: true,
        message: 'Cập nhật tồn kho thành công',
        data: {
          product: {
            id: product._id,
            code: product.code,
            name: product.name,
            oldStock,
            newStock: product.currentStock,
            stockStatus: product.stockStatus
          }
        }
      });

    } catch (error) {
      console.error('Update stock error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi cập nhật tồn kho'
      });
    }
  }
);

// @route   GET /api/products/low-stock
// @desc    Lấy danh sách sản phẩm tồn kho thấp
// @access  Private
router.get('/reports/low-stock', authenticateToken, requirePermission('inventory', 'read'), async (req, res) => {
  try {
    const products = await Product.findLowStock()
      .select('code name currentStock minStockLevel category location')
      .sort({ currentStock: 1 });

    res.json({
      success: true,
      data: {
        products,
        count: products.length
      }
    });

  } catch (error) {
    console.error('Get low stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách tồn kho thấp'
    });
  }
});

// @route   GET /api/products/search
// @desc    Tìm kiếm sản phẩm
// @access  Private
router.get('/search/:query', authenticateToken, requirePermission('products', 'read'), async (req, res) => {
  try {
    const { query } = req.params;
    const { limit = 10 } = req.query;

    const products = await Product.searchProducts(query)
      .select('code name sellingPrice currentStock category primaryImage')
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: {
        products,
        query,
        count: products.length
      }
    });

  } catch (error) {
    console.error('Search products error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tìm kiếm sản phẩm'
    });
  }
});

// @route   GET /api/products/categories
// @desc    Lấy danh sách categories
// @access  Private
router.get('/meta/categories', authenticateToken, requirePermission('products', 'read'), async (req, res) => {
  try {
    const categories = await Product.distinct('category');
    
    // Get count for each category
    const categoryStats = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        categories,
        stats: categoryStats
      }
    });

  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách categories'
    });
  }
});

// @route   POST /api/products/bulk-update
// @desc    Cập nhật hàng loạt sản phẩm
// @access  Private
router.post('/bulk-update', 
  authenticateToken, 
  requirePermission('products', 'update'),
  logActivity('bulk_update', 'products'),
  async (req, res) => {
    try {
      const { productIds, updateData } = req.body;

      if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Danh sách sản phẩm không hợp lệ'
        });
      }

      const result = await Product.updateMany(
        { _id: { $in: productIds } },
        { 
          ...updateData,
          updatedBy: req.user.id,
          updatedAt: new Date()
        }
      );

      res.json({
        success: true,
        message: `Cập nhật thành công ${result.modifiedCount} sản phẩm`,
        data: {
          matched: result.matchedCount,
          modified: result.modifiedCount
        }
      });

    } catch (error) {
      console.error('Bulk update error:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server khi cập nhật hàng loạt'
      });
    }
  }
);

module.exports = router;