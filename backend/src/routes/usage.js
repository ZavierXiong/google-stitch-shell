const express = require('express');
const { body } = require('express-validator');
const { auth } = require('../middleware/auth');
const {
  startUsage,
  stopUsage,
  getUsageStats,
  checkCredits,
  getActiveSessions,
  proxyRequest,
  getUsageHistory,
  getMonthlyUsage,
  autoStopUsage,
} = require('../controllers/usageController');
const router = express.Router();

// 开始使用
router.post('/start', auth, startUsage);

// 停止使用
router.post('/stop', auth, [
  body('sessionId')
    .notEmpty()
    .withMessage('Session ID is required'),
], stopUsage);

// 检查余额
router.get('/credits', auth, checkCredits);

// 获取活跃会话
router.get('/sessions', auth, getActiveSessions);

// 代理请求
router.post('/proxy', auth, [
  body('sessionId')
    .notEmpty()
    .withMessage('Session ID is required'),
  body('path')
    .notEmpty()
    .withMessage('Path is required'),
], proxyRequest);

// 获取使用统计
router.get('/stats', auth, getUsageStats);

// 获取使用历史
router.get('/history', auth, getUsageHistory);

// 获取月度使用统计
router.get('/monthly', auth, getMonthlyUsage);

// 自动停止使用（超时处理）
router.post('/auto-stop/:sessionId', auth, autoStopUsage);

module.exports = router;