const express = require('express');
const Order = require('../models/Order');
const { authenticateToken, requirePermission, logActivity } = require('../middleware/auth');

const router = express.Router();

// GET /api/payments/config
router.get('/config', authenticateToken, (req, res) => {
  res.json({
    success: true,
    data: {
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
      stripeAccountId: process.env.STRIPE_ACCOUNT_ID || 'acct_1T4dcs8AkQeDqokO',
      mode: process.env.STRIPE_SECRET_KEY?.startsWith('sk_live_') ? 'live' : 'test',
      supportedMethods: ['cash', 'card', 'transfer', 'ewallet', 'stripe']
    }
  });
});

// POST /api/payments/stripe/checkout
router.post(
  '/stripe/checkout',
  authenticateToken,
  requirePermission('sales', 'create'),
  logActivity('stripe_checkout', 'payment'),
  async (req, res) => {
    try {
      const { orderId } = req.body;
      if (!orderId) {
        return res.status(400).json({ success: false, message: 'orderId là bắt buộc' });
      }

      const order = await Order.findById(orderId);
      if (!order) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
      }

      const amountVnd = Math.round(order.totalAmount || 0);
      if (process.env.STRIPE_SECRET_KEY) {
        const params = new URLSearchParams({
          mode: 'payment',
          success_url: `${process.env.CLIENT_URL || 'http://localhost:5000'}/?stripe_success=1&order=${order.orderNumber}`,
          cancel_url: `${process.env.CLIENT_URL || 'http://localhost:5000'}/?stripe_cancel=1`,
          'line_items[0][price_data][currency]': 'vnd',
          'line_items[0][price_data][product_data][name]': `Đơn hàng ${order.orderNumber}`,
          'line_items[0][price_data][unit_amount]': String(amountVnd),
          'line_items[0][quantity]': '1'
        });

        const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: params.toString()
        });
        const session = await stripeRes.json();
        if (!stripeRes.ok) {
          return res.status(400).json({
            success: false,
            message: session.error?.message || 'Lỗi tạo phiên thanh toán Stripe'
          });
        }

        return res.json({
          success: true,
          message: 'Đã tạo phiên thanh toán Stripe',
          data: {
            sessionId: session.id,
            checkoutUrl: session.url,
            mode: 'live_api'
          }
        });
      }

      // Test-mode sandbox simulation when STRIPE_SECRET_KEY is not configured in .env
      const mockIntentId = `pi_test_${Date.now().toString(36)}`;
      return res.json({
        success: true,
        message: 'Đã xác thực thanh toán Stripe (Test Mode)',
        data: {
          paymentIntentId: mockIntentId,
          accountId: process.env.STRIPE_ACCOUNT_ID || 'acct_1T4dcs8AkQeDqokO',
          amount: amountVnd,
          currency: 'vnd',
          mode: 'test_simulation'
        }
      });
    } catch (error) {
      console.error('Stripe checkout error:', error);
      res.status(500).json({ success: false, message: 'Lỗi xử lý thanh toán Stripe' });
    }
  }
);

module.exports = router;
