const logger = require('../utils/logger');

class GlobalErrorHandler {
  constructor() {
    this.errorTypes = {
      ValidationError: 400,
      UnauthorizedError: 401,
      ForbiddenError: 403,
      NotFoundError: 404,
      ConflictError: 409,
      TooManyRequestsError: 429,
      InternalServerError: 500,
    };
  }

  // 处理错误
  handleError(error, req, res, next) {
    // 记录错误日志
    this.logError(error, req);

    // 确定错误类型和状态码
    const errorType = error.name || 'InternalServerError';
    const statusCode = this.errorTypes[errorType] || 500;

    // 构造错误响应
    const errorResponse = {
      success: false,
      error: error.message || 'Internal Server Error',
      timestamp: new Date().toISOString(),
      path: req.path,
      method: req.method,
    };

    // 添加更多错误信息（开发环境）
    if (process.env.NODE_ENV === 'development') {
      errorResponse.stack = error.stack;
      errorResponse.details = {
        code: error.code,
        field: error.field,
      };
    }

    // 处理特定错误类型
    if (errorType === 'ValidationError') {
      errorResponse.details = error.errors;
    }

    if (errorType === 'TooManyRequestsError') {
      errorResponse.retryAfter = error.retryAfter;
    }

    // 发送错误响应
    res.status(statusCode).json(errorResponse);
  }

  // 记录错误日志
  logError(error, req) {
    const logData = {
      error: {
        message: error.message,
        name: error.name,
        code: error.code,
      },
      request: {
        method: req.method,
        url: req.url,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
      },
      timestamp: new Date().toISOString(),
    };

    if (process.env.NODE_ENV === 'development') {
      logData.error.stack = error.stack;
    }

    logger.error('Error occurred:', logData);
  }

  // 404 处理
  handleNotFound(req, res, next) {
    const error = new Error('Route not found');
    error.name = 'NotFoundError';
    this.handleError(error, req, res, next);
  }

  // 创建自定义错误类
  createError(type, message, details = {}) {
    const ErrorClass = class extends Error {
      constructor() {
        super(message);
        this.name = type;
        this.details = details;
      }
    };

    return new ErrorClass();
  }

  // 验证错误
  createValidationError(message, errors = []) {
    return this.createError('ValidationError', message, { errors });
  }

  // 未授权错误
  createUnauthorizedError(message = 'Unauthorized') {
    return this.createError('UnauthorizedError', message);
  }

  // 禁止访问错误
  createForbiddenError(message = 'Forbidden') {
    return this.createError('ForbiddenError', message);
  }

  // 资源未找到错误
  createNotFoundError(message = 'Resource not found') {
    return this.createError('NotFoundError', message);
  }

  // 冲突错误
  createConflictError(message = 'Resource already exists') {
    return this.createError('ConflictError', message);
  }

  // 请求过多错误
  createTooManyRequestsError(message = 'Too many requests', retryAfter = 60) {
    const error = this.createError('TooManyRequestsError', message);
    error.retryAfter = retryAfter;
    return error;
  }
}

// 导出单例
module.exports = new GlobalErrorHandler();