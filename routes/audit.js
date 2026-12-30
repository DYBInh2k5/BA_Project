const express = require('express');
const ActivityLog = require('../models/ActivityLog');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/audit
router.get('/', authenticateToken, requireRole('admin', 'manager'), async (req, res) => {
  try {
    const { page = 1, limit = 30, resource, action } = req.query;
    const query = {};
    if (resource) query.resource = resource;
    if (action) query.action = action;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [logs, total] = await Promise.all([
      ActivityLog.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      ActivityLog.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server khi lấy nhật ký hoạt động' });
  }
});

module.exports = router;
