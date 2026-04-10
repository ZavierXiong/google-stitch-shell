const express = require('express');
const { body } = require('express-validator');
const { auth } = require('../middleware/auth');
const router = express.Router();

// 临时存储（实际应用中应该使用数据库）
let users = [];
let tokens = [];

// 注册路由
router.post(
  '/register',
  [
    body('username')
      .isLength({ min: 3 })
      .withMessage('Username must be at least 3 characters long')
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('Username can only contain letters, numbers, and underscores'),
    body('email')
      .isEmail()
      .withMessage('Please provide a valid email address'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
  ],
  (req, res) => {
    try {
      const { username, email, password } = req.body;

      // 检查用户名是否已存在
      if (users.find(u => u.username === username)) {
        return res.status(409).json({
          success: false,
          error: 'Username already exists',
        });
      }

      // 检查邮箱是否已存在
      if (users.find(u => u.email === email)) {
        return res.status(409).json({
          success: false,
          error: 'Email already exists',
        });
      }

      // 创建用户
      const user = {
        id: users.length + 1,
        username,
        email,
        password_hash: password, // 实际应用中应该加密
        created_at: new Date(),
        is_active: true,
      };

      users.push(user);

      // 生成 token（简化版）
      const token = `token_${user.id}_${Date.now()}`;
      tokens.push({ token, userId: user.id });

      // 返回用户信息
      const userResponse = {
        id: user.id,
        username: user.username,
        email: user.email,
        created_at: user.created_at,
        stats: {
          remainingCredits: 10,
          totalUsage: 0,
          monthlyUsage: 0,
        },
      };

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        token,
        user: userResponse,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Registration failed',
      });
    }
  }
);

// 登录路由
router.post(
  '/login',
  [
    body('email')
      .isEmail()
      .withMessage('Please provide a valid email address'),
    body('password')
      .notEmpty()
      .withMessage('Password is required'),
  ],
  (req, res) => {
    try {
      const { email, password } = req.body;

      // 查找用户
      const user = users.find(u => u.email === email && u.is_active);
      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'Invalid credentials',
        });
      }

      // 验证密码（简化版）
      if (user.password_hash !== password) {
        return res.status(401).json({
          success: false,
          error: 'Invalid credentials',
        });
      }

      // 生成 token
      const token = `token_${user.id}_${Date.now()}`;
      tokens.push({ token, userId: user.id });

      // 返回用户信息
      const userResponse = {
        id: user.id,
        username: user.username,
        email: user.email,
        last_login: new Date(),
        stats: {
          remainingCredits: 10,
          totalUsage: 0,
          monthlyUsage: 0,
        },
      };

      res.json({
        success: true,
        message: 'Login successful',
        token,
        user: userResponse,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Login failed',
      });
    }
  }
);

// 获取用户信息
router.get('/profile', auth, (req, res) => {
  try {
    const user = users.find(u => u.id === req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    const userResponse = {
      id: user.id,
      username: user.username,
      email: user.email,
      created_at: user.created_at,
      last_login: new Date(),
      stats: {
        remainingCredits: 10,
        totalUsage: 0,
        monthlyUsage: 0,
      },
    };

    res.json({
      success: true,
      user: userResponse,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to get profile',
    });
  }
});

// 更新用户信息
router.put('/profile', auth, [
  body('username')
    .optional()
    .isLength({ min: 3 })
    .withMessage('Username must be at least 3 characters long'),
  body('email')
    .optional()
    .isEmail()
    .withMessage('Please provide a valid email address'),
], (req, res) => {
  try {
    const { username, email } = req.body;
    const user = users.find(u => u.id === req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    // 更新用户信息
    if (username) user.username = username;
    if (email) user.email = email;

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to update profile',
    });
  }
});

// 登出
router.post('/logout', auth, (req, res) => {
  // 移除 token
  tokens = tokens.filter(t => t.token !== req.headers.authorization?.replace('Bearer ', ''));
  res.json({
    success: true,
    message: 'Logged out successfully',
  });
});

module.exports = router;