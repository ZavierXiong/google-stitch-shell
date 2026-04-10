const express = require('express');
const { body } = require('express-validator');
const { auth } = require('../middleware/auth');
const {
  createOrder,
  getOrders,
  getOrder,
  handleWebhook,
  handlePaymentSuccess,
  handlePaymentFailed,
  getProducts,
  requestRefund,
  getPaymentStatus,
} = require('../controllers/paymentController');
const router = express.Router();

// 获取产品列表
router.get('/products', auth, getProducts);

// 创建订单
router.post('/orders', auth, [
  body('productId')
    .isInt({ min: 1 })
    .withMessage('Product ID is required'),
], createOrder);

// 获取订单列表
router.get('/orders', auth, getOrders);

// 获取订单详情
router.get('/orders/:id', auth, getOrder);

// 处理支付成功
router.post('/payment/success', auth, [
  body('paymentIntentId')
    .notEmpty()
    .withMessage('Payment intent ID is required'),
], handlePaymentSuccess);

// 处理支付失败
router.post('/payment/failed', auth, [
  body('paymentIntentId')
    .notEmpty()
    .withMessage('Payment intent ID is required'),
], handlePaymentFailed);

// 获取支付状态
router.get('/payment/:paymentIntentId', auth, getPaymentStatus);

// 申请退款
router.post('/refund', auth, [
  body('orderId')
    .isInt({ min: 1 })
    .withMessage('Order ID is required'),
  body('amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Refund amount must be positive'),
], requestRefund);

// Stripe Webhook（不需要认证）
router.post('/webhook', handleWebhook);

module.exports = router;