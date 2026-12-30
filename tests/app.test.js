process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const Order = require('../models/Order');
const Supplier = require('../models/Supplier');
const Promotion = require('../models/Promotion');

describe('Sales Management System API & Models', () => {
  test('GET /api/health returns 200 OK', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('OK');
    expect(res.body.environment).toBe('test');
  });

  test('GET / and static UI assets serve properly', async () => {
    const htmlRes = await request(app).get('/');
    expect(htmlRes.statusCode).toBe(200);
    expect(htmlRes.headers['content-type']).toMatch(/html/);
    expect(htmlRes.text).toContain('Ledger &amp; Till');

    const cssRes = await request(app).get('/styles.css');
    expect(cssRes.statusCode).toBe(200);

    const jsRes = await request(app).get('/modules.js');
    expect(jsRes.statusCode).toBe(200);
  });

  test('GET /api/unknown returns 404 JSON', async () => {
    const res = await request(app).get('/api/unknown-endpoint');
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('All protected modules reject unauthenticated requests with 401', async () => {
    const endpoints = [
      '/api/inventory',
      '/api/products',
      '/api/orders',
      '/api/customers',
      '/api/suppliers',
      '/api/promotions',
      '/api/reports/sales',
      '/api/users',
      '/api/audit',
      '/api/payments/config'
    ];
    for (const ep of endpoints) {
      const res = await request(app).get(ep);
      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    }
  });

  test('Order model pre-validate computes orderNumber, subtotal, taxAmount, totalAmount', async () => {
    const order = new Order({
      items: [
        {
          product: new mongoose.Types.ObjectId(),
          productCode: 'SP001',
          productName: 'Coca Cola 330ml',
          quantity: 2,
          unitPrice: 15000,
          taxRate: 0.1
        }
      ],
      discountAmount: 5000,
      paymentMethod: 'cash',
      cashier: new mongoose.Types.ObjectId(),
      cashierName: 'Administrator'
    });

    await order.validate();
    expect(order.orderNumber).toMatch(/^ORD\d+/);
    expect(order.subtotal).toBe(30000);
    expect(order.taxAmount).toBe(3000);
    expect(order.totalAmount).toBe(28000);
  });

  test('Supplier and Promotion models validate required fields', async () => {
    const supplier = new Supplier({
      code: 'SUP001',
      name: 'Test Supplier',
      phone: '0901234567',
      createdBy: new mongoose.Types.ObjectId()
    });
    await expect(supplier.validate()).resolves.toBeUndefined();

    const promo = new Promotion({
      code: 'TEST20',
      name: 'Giảm 20%',
      type: 'percentage',
      discountValue: 20,
      startDate: new Date(),
      endDate: new Date(Date.now() + 86400000),
      createdBy: new mongoose.Types.ObjectId()
    });
    await expect(promo.validate()).resolves.toBeUndefined();
  });
});
