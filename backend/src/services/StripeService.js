const Stripe = require('stripe');
const logger = require('../utils/logger');
const { Order, Product, Subscription, User } = require('../models');

class StripeService {
  constructor() {
    this.stripe = Stripe(process.env.STRIPE_SECRET_KEY);
  }

  // 创建支付意图
  async createPaymentIntent(userId, productId) {
    try {
      const product = await Product.findByPk(productId);
      if (!product || !product.is_active) {
        throw new Error('Product not found or inactive');
      }

      // 创建支付意图
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(product.price * 100), // 转换为分
        currency: 'cny',
        metadata: {
          userId,
          productId,
          productName: product.name,
        },
        automatic_payment_methods: {
          enabled: true,
        },
      });

      // 保存订单
      const order = await Order.create({
        user_id: userId,
        product_id: productId,
        amount: product.price,
        stripe_payment_intent_id: paymentIntent.id,
        status: 'pending',
      });

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        orderId: order.id,
        amount: product.price,
        productName: product.name,
      };
    } catch (error) {
      logger.error('Create payment intent error:', error);
      throw error;
    }
  }

  // 确认支付
  async confirmPayment(paymentIntentId) {
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentIntentId);

      if (paymentIntent.status === 'succeeded') {
        const order = await Order.findByPaymentIntent(paymentIntentId);

        if (!order) {
          throw new Error('Order not found');
        }

        // 更新订单状态
        await order.update({
          status: 'paid',
          transaction_id: paymentIntent.charges.data[0]?.id,
          payment_method: paymentIntent.payment_method,
        });

        // 创建订阅并添加积分
        const product = await Product.findByPk(order.product_id);
        if (product) {
          await Subscription.createSubscription(
            order.user_id,
            product.plan_type,
            product.credits,
            product.price,
            {
              purchased_at: new Date(),
            }
          );
        }

        logger.info(`Payment succeeded: ${paymentIntentId}`);
        return order;
      }

      throw new Error('Payment not succeeded');
    } catch (error) {
      logger.error('Confirm payment error:', error);
      throw error;
    }
  }

  // 处理 Webhook
  async handleWebhook(event) {
    try {
      logger.info('Received webhook event:', event.type);

      switch (event.type) {
        case 'payment_intent.succeeded':
          await this.handlePaymentSucceeded(event.data.object);
          break;
        case 'payment_intent.payment_failed':
          await this.handlePaymentFailed(event.data.object);
          break;
        case 'customer.subscription.updated':
        case 'customer.subscription.deleted':
          await this.handleSubscriptionChange(event.data.object);
          break;
        default:
          logger.info(`Unhandled event type: ${event.type}`);
      }
    } catch (error) {
      logger.error('Webhook error:', error);
      throw error;
    }
  }

  // 处理支付成功
  async handlePaymentSucceeded(paymentIntent) {
    const order = await Order.findByPaymentIntent(paymentIntent.id);
    if (order && order.status === 'pending') {
      await order.update({
        status: 'paid',
        transaction_id: paymentIntent.charges.data[0]?.id,
        payment_method: paymentIntent.payment_method,
      });

      // 创建订阅
      const product = await Product.findByPk(order.product_id);
      if (product) {
        await Subscription.createSubscription(
          order.user_id,
          product.plan_type,
          product.credits,
          product.price,
          {
            stripe_subscription_id: paymentIntent.subscription,
          }
        );
      }

      // 发送支付成功邮件
      await this.sendPaymentSuccessEmail(order, product);
    }
  }

  // 处理支付失败
  async handlePaymentFailed(paymentIntent) {
    const order = await Order.findByPaymentIntent(paymentIntent.id);
    if (order) {
      await order.update({
        status: 'failed',
      });

      // 发送支付失败邮件
      await this.sendPaymentFailedEmail(order);
    }
  }

  // 处理订阅变更
  async handleSubscriptionChange(subscription) {
    // 这里可以处理订阅续费、取消等逻辑
    logger.info('Subscription change:', subscription);
  }

  // 创建产品
  async createProduct(productData) {
    try {
      const stripeProduct = await this.stripe.products.create({
        name: productData.name,
        description: productData.description,
        metadata: {
          planType: productData.plan_type,
          credits: productData.credits.toString(),
        },
      });

      const stripePrice = await this.stripe.prices.create({
        product: stripeProduct.id,
        unit_amount: Math.round(productData.price * 100),
        currency: 'cny',
        recurring: productData.recurring || undefined,
      });

      // 保存到数据库
      const product = await Product.create({
        name: productData.name,
        description: productData.description,
        plan_type: productData.plan_type,
        credits: productData.credits,
        price: productData.price,
        stripe_price_id: stripePrice.id,
        stripe_product_id: stripeProduct.id,
        is_active: true,
      });

      return product;
    } catch (error) {
      logger.error('Create product error:', error);
      throw error;
    }
  }

  // 获取所有 Stripe 产品
  async getStripeProducts() {
    try {
      const products = await this.stripe.products.list({
        active: true,
        limit: 100,
      });

      const prices = await this.stripe.prices.list({
        active: true,
        limit: 100,
      });

      return {
        products: products.data,
        prices: prices.data,
      };
    } catch (error) {
      logger.error('Get Stripe products error:', error);
      throw error;
    }
  }

  // 发送支付成功邮件
  async sendPaymentSuccessEmail(order, product) {
    // 这里应该集成邮件服务
    logger.info(`Sending payment success email to user ${order.user_id} for order ${order.id}`);
  }

  // 发送支付失败邮件
  async sendPaymentFailedEmail(order) {
    // 这里应该集成邮件服务
    logger.info(`Sending payment failed email to user ${order.user_id} for order ${order.id}`);
  }

  // 处理退款
  async processRefund(orderId, amount = null) {
    try {
      const order = await Order.findByPk(orderId);
      if (!order || order.status !== 'paid') {
        throw new Error('Order not found or not paid');
      }

      const refundAmount = amount || Math.round(order.amount * 100);

      const refund = await this.stripe.refunds.create({
        payment_intent: order.stripe_payment_intent_id,
        amount: refundAmount,
      });

      // 更新订单状态
      await order.update({
        status: 'refunded',
        metadata: {
          refundId: refund.id,
          refundedAt: new Date(),
        },
      });

      // 处理订阅退款（如果需要）
      if (order.subscription_id) {
        const subscription = await Subscription.findByPk(order.subscription_id);
        if (subscription) {
          // 根据实际业务逻辑处理退款
          subscription.credits += order.product.credits;
          await subscription.save();
        }
      }

      return refund;
    } catch (error) {
      logger.error('Process refund error:', error);
      throw error;
    }
  }
}

// 创建全局实例
const stripeService = new StripeService();

module.exports = stripeService;