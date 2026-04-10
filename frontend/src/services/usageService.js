import api from '../utils/api';

export const usageService = {
  // 开始使用
  startUsage: async () => {
    const response = await api.post('/api/usage/start');
    return response;
  },

  // 停止使用
  stopUsage: async (sessionId) => {
    const response = await api.post('/api/usage/stop', { sessionId });
    return response;
  },

  // 检查余额
  checkCredits: async () => {
    const response = await api.get('/api/usage/credits');
    return response;
  },

  // 获取活跃会话
  getActiveSessions: async () => {
    const response = await api.get('/api/usage/sessions');
    return response;
  },

  // 代理请求
  proxyRequest: async (sessionId, path, method = 'GET', data = null) => {
    const response = await api.post('/api/usage/proxy', {
      sessionId,
      path,
      method,
      data,
    });
    return response;
  },

  // 获取使用统计
  getUsageStats: async (options = {}) => {
    const params = new URLSearchParams(options);
    const response = await api.get(`/api/usage/stats?${params}`);
    return response;
  },

  // 获取使用历史
  getUsageHistory: async (options = {}) => {
    const params = new URLSearchParams(options);
    const response = await api.get(`/api/usage/history?${params}`);
    return response;
  },

  // 获取月度使用统计
  getMonthlyUsage: async () => {
    const response = await api.get('/api/usage/monthly');
    return response;
  },

  // 自动停止使用
  autoStopUsage: async (sessionId) => {
    const response = await api.post(`/api/usage/auto-stop/${sessionId}`);
    return response;
  },
};