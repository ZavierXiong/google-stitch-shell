import axios from 'axios';

// 创建 axios 实例
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    const { response } = error;

    if (response) {
      // 处理 401 错误（token 过期或无效）
      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }

      // 处理 429 错误（请求过于频繁）
      if (response.status === 429) {
        const message = response.data.error || '请求过于频繁，请稍后再试';
        console.error('Rate limited:', message);
      }
    } else {
      // 处理网络错误
      console.error('Network error:', error.message);
    }

    return Promise.reject(error);
  }
);

export default api;