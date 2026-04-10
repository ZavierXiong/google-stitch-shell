import api from '../utils/api';

export const paymentService = {
  // 获取产品列表
  getProducts: async () => {
    const response = await api.get('/payments/products');
    return response;
  },

  // 创建订单
  createOrder: async (productId) => {
    const response = await api.post('/payments/orders', { productId });
    return response;
  },

  // 获取订单列表
  getOrders: async () => {
    const response = await api.get('/payments/orders');
    return response;
  },

  // 获取订单详情
  getOrder: async (orderId) => {
    const response = await api.get(`/payments/orders/${orderId}`);
    return response;
  },

  // 确认支付
  confirmPayment: async (data) => {
    const response = await api.post('/payments/payment/success', data);
    return response;
  },

  // 处理支付失败
  handlePaymentFailed: async (data) => {
    const response = await api.post('/payments/payment/failed', data);
    return response;
  },

  // 获取支付状态
  getPaymentStatus: async (paymentIntentId) => {
    const response = await api.get(`/payments/payment/${paymentIntentId}`);
    return response;
  },

  // 申请退款
  requestRefund: async (orderId, amount) => {
    const response = await api.post('/payments/refund', { orderId, amount });
    return response;
  },
};