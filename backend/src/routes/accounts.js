const express = require('express');
const multer = require('multer');
const { body } = require('express-validator');
const { auth } = require('../middleware/auth');
const accountAllocationService = require('../services/AccountAllocationService');
const {
  getAccounts,
  importAccounts,
  updateAccount,
  deleteAccount,
  getAccount,
  getAvailableAccount,
  getAccountStats,
  checkAccountHealth,
} = require('../controllers/accountController');
const router = express.Router();

// 配置文件上传
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    // 只接受 CSV 和 Excel 文件
    if (file.mimetype === 'text/csv' ||
        file.mimetype === 'application/vnd.ms-excel' ||
        file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
      cb(null, true);
    } else {
      cb(new Error('Only CSV and Excel files are allowed'), false);
    }
  },
});

// 获取账号列表
router.get('/', auth, getAccounts);

// 导入账号
router.post('/import', auth, [
  body('accounts')
    .isArray({ min: 1 })
    .withMessage('Accounts must be an array with at least one item'),
  body('accounts.*.email')
    .isEmail()
    .withMessage('Each account must have a valid email'),
  body('accounts.*.password')
    .isLength({ min: 1 })
    .withMessage('Each account must have a password'),
], importAccounts);

// 更新账号
router.put('/:id', auth, [
  body('email')
    .optional()
    .isEmail()
    .withMessage('Email must be valid'),
  body('status')
    .optional()
    .isIn(['active', 'busy', 'disabled', 'maintenance'])
    .withMessage('Status must be one of: active, busy, disabled, maintenance'),
], updateAccount);

// 删除账号
router.delete('/:id', auth, deleteAccount);

// 获取账号详情
router.get('/:id', auth, getAccount);

// 获取可用账号
router.get('/available', auth, getAvailableAccount);

// 获取账号统计
router.get('/stats', auth, getAccountStats);

// 账号健康检查
router.post('/:id/health', auth, checkAccountHealth);

// 批量导入文件
router.post('/import-file', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded',
      });
    }

    // 这里应该处理文件解析逻辑
    // 现在使用模拟数据
    const mockAccounts = [
      { email: 'test1@example.com', password: 'password123' },
      { email: 'test2@example.com', password: 'password123' },
    ];

    const result = await AccountService.importAccounts(mockAccounts, req.user.id);

    res.json({
      success: true,
      message: 'File imported successfully',
      data: result,
    });
  } catch (error) {
    console.error('Import file error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to import file',
    });
  }
});

// 账号分配相关路由
// 分配账号
router.post('/allocate', auth, async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (sessionId) {
      // 续期现有会话
      const session = accountAllocationService.activeSessions.get(sessionId);
      if (session) {
        session.lastActivity = new Date();
        res.json({
          success: true,
          message: 'Session renewed',
          data: {
            sessionId,
            lastActivity: session.lastActivity,
          },
        });
      } else {
        res.status(404).json({
          success: false,
          error: 'Session not found',
        });
      }
    } else {
      // 创建新会话
      const allocation = await accountAllocationService.allocateAccount(req.user.id);
      res.json({
        success: true,
        message: 'Account allocated successfully',
        data: allocation,
      });
    }
  } catch (error) {
    logger.error('Allocate account error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to allocate account',
    });
  }
});

// 释放账号
router.post('/release', auth, async (req, res) => {
  try {
    const { sessionId } = req.body;

    await accountAllocationService.releaseAccount(sessionId);

    res.json({
      success: true,
      message: 'Account released successfully',
    });
  } catch (error) {
    logger.error('Release account error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to release account',
    });
  }
});

// 获取用户活跃会话
router.get('/sessions', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const sessions = [];

    for (const [sessionId, session] of accountAllocationService.activeSessions.entries()) {
      if (session.userId === userId) {
        sessions.push({
          sessionId,
          accountId: session.accountId,
          email: session.email,
          startedAt: session.startedAt,
          lastActivity: session.lastActivity,
          isActive: session.isActive,
        });
      }
    }

    res.json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    logger.error('Get sessions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get sessions',
    });
  }
});

// 获取账号池状态
router.get('/pool-status', auth, async (req, res) => {
  try {
    const status = accountAllocationService.getPoolStatus();
    res.json({
      success: true,
      data: status,
    });
  } catch (error) {
    logger.error('Get pool status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get pool status',
    });
  }
});

module.exports = router;