module.exports = {
  // 代理服务配置
  proxy: {
    maxSessions: 50,
    sessionTimeout: 30 * 60 * 1000, // 30分钟
    requestTimeout: 30000, // 30秒
    retryAttempts: 3,
    retryDelay: 1000, // 1秒
  },

  // 账号池配置
  accountPool: {
    maxConcurrentSessions: 5,
    accountTimeout: 30 * 60 * 1000, // 30分钟
    healthCheckInterval: 5 * 60 * 1000, // 5分钟
    accountRotationInterval: 24 * 60 * 60 * 1000, // 24小时
  },

  // 使用限制配置
  usage: {
    maxConcurrentSessions: 3,
    sessionTimeout: 30 * 60 * 1000, // 30分钟
    minUsageDuration: 5, // 最小使用时长（秒）
    maxUsageDuration: 60 * 60, // 最大使用时长（秒）
  },

  // 支付配置
  payment: {
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    currency: 'cny',
    supportedMethods: ['card', 'alipay', 'wechat'],
    refundPolicy: {
      allowedWithin: 7 * 24 * 60 * 60 * 1000, // 7天内可退款
      autoRefund: true,
    },
  },

  // 邮件配置
  email: {
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    templates: {
      welcome: {
        subject: '欢迎使用 Google Stitch Shell',
        html: require('../templates/welcome.html'),
      },
      paymentSuccess: {
        subject: '支付成功 - 订单 #{{orderId}}',
        html: require('../templates/payment-success.html'),
      },
      paymentFailed: {
        subject: '支付失败 - 订单 #{{orderId}}',
        html: require('../templates/payment-failed.html'),
      },
      lowBalance: {
        subject: '余额不足提醒',
        html: require('../templates/low-balance.html'),
      },
      systemAnnouncement: {
        subject: '系统公告',
        html: require('../templates/system-announcement.html'),
      },
      passwordReset: {
        subject: '密码重置请求',
        html: require('../templates/password-reset.html'),
      },
    },
  },

  // 安全配置
  security: {
    jwt: {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      refreshExpiresIn: '30d',
    },
    password: {
      minLength: 8,
      requireUppercase: true,
      requireLowercase: true,
      requireNumbers: true,
      requireSpecialChars: false,
    },
    rateLimit: {
      windowMs: 15 * 60 * 1000, // 15分钟
      max: 100, // 最多100次请求
      skipSuccessfulRequests: false,
      skipFailedRequests: false,
    },
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
      credentials: true,
      maxAge: 86400, // 24小时
    },
  },

  // 数据库配置
  database: {
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    replication: {
      read: [],
      write: {},
    },
  },

  // 缓存配置
  cache: {
    redis: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT) || 6379,
      password: process.env.REDIS_PASSWORD,
      db: 0,
    },
    ttl: {
      session: 30 * 60, // 30分钟
      user: 24 * 60 * 60, // 24小时
      account: 12 * 60 * 60, // 12小时
    },
  },

  // 监控配置
  monitoring: {
    logging: {
      level: process.env.LOG_LEVEL || 'info',
      format: 'json',
    },
    metrics: {
      enabled: true,
      interval: 60 * 1000, // 1分钟
      retention: 7 * 24 * 60 * 60 * 1000, // 7天
    },
    alerts: {
      enabled: true,
      thresholds: {
        errorRate: 0.05, // 5%
        responseTime: 5000, // 5秒
        failureCount: 10, // 10次
      },
    },
  },

  // 功能开关
  features: {
    enableRegistration: true,
    enablePayment: true,
    enableRefund: true,
    enableAccountManagement: true,
    enableUsageAnalytics: true,
    enableEmailNotifications: true,
    enableApiRateLimiting: true,
    enableSessionTimeout: true,
    enableAccountRotation: true,
  },
};