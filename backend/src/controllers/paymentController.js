const stripeService = require('../services/StripeService');
const Order = require('../models/Order');
const Product = require('../models/Product');
const logger = require('../utils/logger');

// 创建订单
const createOrder = async (req, res) => {
  try {
    const { productId } = req.body;
    const userId = req.user.id;

    // 验证产品
    const product = await Product.findByPk(productId);
    if (!product || !product.is_active) {
      return res.status(404).json({
        success: false,
        error: 'Product not found or inactive',
      });
    }

    // 创建支付意图
    const paymentIntent = await stripeService.createPaymentIntent(userId, productId);

    res.json({
      success: true,
      message: 'Payment intent created successfully',
      data: paymentIntent,
    });
  } catch (error) {
    logger.error('Create order error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create order',
    });
  }
};

// 获取订单列表
const getOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    const orders = await Order.findByUser(userId);

    res.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    logger.error('Get orders error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get orders',
    });
  }
};

// 获取订单详情
const getOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const order = await Order.findOne({
      where: { id, user_id: userId },
      include: [
        {
          model: Product,
          attributes: ['name', 'plan_type', 'credits'],
        },
      ],
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order not found',
      });
    }

    res.json({
      success: true,
      data: order,
    });
  } catch (error) {
    logger.error('Get order error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get order',
    });
  }
};

// Stripe Webhook
const handleWebhook = async (req, res) => {
  try {
    const signature = req.headers['stripe-signature'];
    const event = req.body;

    // 验证签名
    // 在实际应用中应该验证 webhook 签名
    // const event = stripe.webhooks.constructEvent(req.body, signature, endpointSecret);

    await stripeService.handleWebhook(event);

    res.json({ received: true });
  } catch (error) {
    logger.error('Webhook error:', error);
    res.status(400).json({ error: 'Webhook handler failed' });
  }
};

// 处理支付成功回调
const handlePaymentSuccess = async (req, res) => {
  try {
    const { paymentIntentId } = req.body;

    const order = await stripeService.confirmPayment(paymentIntentId);

    res.json({
      success: true,
      message: 'Payment confirmed successfully',
      data: order,
    });
  } catch (error) {
    logger.error('Handle payment success error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to confirm payment',
    });
  }
};

// 处理支付失败回调
const handlePaymentFailed = async (req, res) => {
  try {
    const { paymentIntentId } = req.body;

    const order = await Order.findOne({
      where: { stripe_payment_intent_id: paymentIntentId },
    });

    if (order) {
      await order.update({ status: 'failed' });
    }

    res.json({
      success: true,
      message: 'Payment failed recorded',
    });
  } catch (error) {
    logger.error('Handle payment failed error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to record payment failure',
    });
  }
};

// 获取产品列表
const getProducts = async (req, res) => {
  try {
    const products = await Product.findAll({
      where: { is_active: true },
      order: [['price', 'ASC']],
    });

    res.json({
      success: true,
      data: products,
    });
  } catch (error) {
    logger.error('Get products error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get products',
    });
  }
};

// 申请退款
const requestRefund = async (req, res) => {
  try {
    const { orderId, amount } = req.body;
    const userId = req.user.id;

    const order = await Order.findOne({
      where: { id: orderId, user_id: userId },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order not found',
      });
    }

    if (order.status !== 'paid') {
      return res.status(400).json({
        success: false,
        error: 'Only paid orders can be refunded',
      });
    }

    const refund = await stripeService.processRefund(orderId, amount);

    res.json({
      success: true,
      message: 'Refund processed successfully',
      data: refund,
    });
  } catch (error) {
    logger.error('Request refund error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process refund',
    });
  }
};

// 获取支付状态
const getPaymentStatus = async (req, res) => {
  try {
    const { paymentIntentId } = req.params;

    const paymentIntent = await stripeService.stripe.paymentIntents.retrieve(paymentIntentId);

    res.json({
      success: true,
      data: {
        id: paymentIntent.id,
        status: paymentIntent.status,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
        created: paymentIntent.created,
        latest_charge: paymentIntent.latest_charge,
      },
    });
  } catch (error) {
    logger.error('Get payment status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get payment status',
    });
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrder,
  handleWebhook,
  handlePaymentSuccess,
  handlePaymentFailed,
  getProducts,
  requestRefund,
  getPaymentStatus,
};