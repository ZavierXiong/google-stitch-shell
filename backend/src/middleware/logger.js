const logger = require('../utils/logger');

const loggerMiddleware = (req, res, next) => {
  const startTime = Date.now();

  // 监听响应完成
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const logData = {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.get('User-Agent'),
      ip: req.ip,
    };

    // 根据状态码选择日志级别
    if (res.statusCode >= 500) {
      logger.error('Server Error:', logData);
    } else if (res.statusCode >= 400) {
      logger.warn('Client Error:', logData);
    } else {
      logger.info('Request:', logData);
    }
  });

  next();
};

module.exports = loggerMiddleware;