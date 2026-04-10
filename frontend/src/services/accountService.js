import api from '../utils/api';

export const accountService = {
  // 获取账号列表
  getAccounts: async (params = {}) => {
    const response = await api.get('/accounts', { params });
    return response;
  },

  // 导入账号
  importAccounts: async (accounts) => {
    const response = await api.post('/accounts/import', { accounts });
    return response;
  },

  // 导入文件
  importAccountsFromFile: async (formData) => {
    const response = await api.post('/accounts/import-file', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  },

  // 更新账号
  updateAccount: async (id, data) => {
    const response = await api.put(`/accounts/${id}`, data);
    return response;
  },

  // 删除账号
  deleteAccount: async (id) => {
    const response = await api.delete(`/accounts/${id}`);
    return response;
  },

  // 获取账号详情
  getAccount: async (id) => {
    const response = await api.get(`/accounts/${id}`);
    return response;
  },

  // 获取可用账号
  getAvailableAccount: async () => {
    const response = await api.get('/accounts/available');
    return response;
  },

  // 获取账号统计
  getAccountStats: async () => {
    const response = await api.get('/accounts/stats');
    return response;
  },

  // 账号健康检查
  checkAccountHealth: async (id) => {
    const response = await api.post(`/accounts/${id}/health`);
    return response;
  },

  // 分配账号
  allocateAccount: async () => {
    const response = await api.post('/accounts/allocate');
    return response;
  },

  // 释放账号
  releaseAccount: async (sessionId) => {
    const response = await api.post('/accounts/release', { sessionId });
    return response;
  },

  // 获取用户会话
  getSessions: async () => {
    const response = await api.get('/accounts/sessions');
    return response;
  },

  // 获取账号池状态
  getPoolStatus: async () => {
    const response = await api.get('/accounts/pool-status');
    return response;
  },
};