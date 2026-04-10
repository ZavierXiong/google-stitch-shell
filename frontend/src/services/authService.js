import api from '../utils/api';

export const authService = {
  // 注册
  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  // 登录
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  // 获取用户信息
  getProfile: async () => {
    const response = await api.get('/auth/profile');
    return response.data;
  },

  // 更新用户信息
  updateProfile: async (userData) => {
    const response = await api.put('/auth/profile', userData);
    return response.data;
  },

  // 修改密码
  changePassword: async (passwordData) => {
    const response = await api.put('/auth/change-password', passwordData);
    return response.data;
  },

  // 登出
  logout: async () => {
    await api.post('/auth/logout');
  },
};