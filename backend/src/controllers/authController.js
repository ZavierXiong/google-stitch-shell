const { User } = require('../models/User');
const { Subscription } = require('../models/Subscription');
const { generateToken } = require('../utils/jwt');
const logger = require('../utils/logger');

// 用户注册
const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // 检查用户名是否已存在
    const existingUserByUsername = await User.findByUsername(username);
    if (existingUserByUsername) {
      return res.status(409).json({
        success: false,
        error: 'Username already exists',
      });
    }

    // 检查邮箱是否已存在
    const existingUserByEmail = await User.findByEmail(email);
    if (existingUserByEmail) {
      return res.status(409).json({
        success: false,
        error: 'Email already exists',
      });
    }

    // 创建用户
    const user = await User.create({
      username,
      email,
      password_hash: password,
    });

    // 创建基础订阅（免费体验）
    await Subscription.create({
      user_id: user.id,
      plan_type: 'basic',
      credits: 10, // 新用户免费10次
      price: 0,
    });

    // 生成 token
    const token = generateToken(user);

    // 返回用户信息（不包括密码）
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

    logger.info(`User registered: ${user.email}`);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: userResponse,
    });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Registration failed',
    });
  }
};

// 用户登录
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 查找用户
    const user = await User.findByEmail(email);
    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
      });
    }

    // 验证密码
    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
      });
    }

    // 更新最后登录时间
    await user.updateLastLogin();

    // 获取订阅信息
    const subscription = await Subscription.findOne({
      where: {
        user_id: user.id,
        is_active: true,
      },
      order: [['created_at', 'DESC']],
    });

    // 生成 token
    const token = generateToken(user);

    // 返回用户信息
    const userResponse = {
      id: user.id,
      username: user.username,
      email: user.email,
      last_login: user.last_login,
      stats: {
        remainingCredits: subscription?.credits || 0,
        totalUsage: 0, // 实际应用中应该从使用记录计算
        monthlyUsage: 0, // 实际应用中应该从使用记录计算
      },
    };

    logger.info(`User logged in: ${user.email}`);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: userResponse,
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed',
    });
  }
};

// 获取用户信息
const getProfile = async (req, res) => {
  try {
    // 用户信息已经在 auth 中间件中获取
    const user = req.user;

    // 获取最新的订阅信息
    const subscription = await Subscription.findOne({
      where: {
        user_id: user.id,
        is_active: true,
      },
      order: [['created_at', 'DESC']],
    });

    const userResponse = {
      id: user.id,
      username: user.username,
      email: user.email,
      created_at: user.created_at,
      last_login: user.last_login,
      stats: {
        remainingCredits: subscription?.credits || 0,
        totalUsage: 0, // 实际应用中应该从使用记录计算
        monthlyUsage: 0, // 实际应用中应该从使用记录计算
      },
    };

    res.json({
      success: true,
      user: userResponse,
    });
  } catch (error) {
    logger.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get profile',
    });
  }
};

// 更新用户信息
const updateProfile = async (req, res) => {
  try {
    const { username, email } = req.body;
    const user = req.user;

    // 检查用户名是否已被其他用户使用
    if (username && username !== user.username) {
      const existingUser = await User.findByUsername(username);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          error: 'Username already exists',
        });
      }
      user.username = username;
    }

    // 检查邮箱是否已被其他用户使用
    if (email && email !== user.email) {
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          error: 'Email already exists',
        });
      }
      user.email = email;
    }

    await user.save();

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
    logger.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile',
    });
  }
};

// 修改密码
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = req.user;

    // 验证当前密码
    const isValidPassword = await user.comparePassword(currentPassword);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'Current password is incorrect',
      });
    }

    // 更新密码
    user.password_hash = newPassword;
    await user.save();

    logger.info(`Password changed for user: ${user.email}`);

    res.json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    logger.error('Change password error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to change password',
    });
  }
};

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
};