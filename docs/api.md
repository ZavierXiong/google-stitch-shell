# API 文档

## 基础信息

- 基础URL: `https://api.yourdomain.com/api/v1`
- 认证方式: Bearer Token (JWT)
- 响应格式: JSON

## 通用响应格式

### 成功响应
```json
{
  "success": true,
  "data": {},
  "message": "操作成功"
}
```

### 错误响应
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "错误描述"
  }
}
```

## 认证相关 API

### 用户注册
```
POST /auth/register
```

**请求体:**
```json
{
  "username": "string",
  "email": "string",
  "password": "string"
}
```

**响应:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "username": "string",
      "email": "string",
      "created_at": "2024-01-01T00:00:00Z"
    },
    "token": "jwt_token_here"
  }
}
```

### 用户登录
```
POST /auth/login
```

**请求体:**
```json
{
  "email": "string",
  "password": "string"
}
```

**响应:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "username": "string",
      "email": "string"
    },
    "token": "jwt_token_here"
  }
}
```

### 获取用户信息
```
GET /auth/profile
```

**Headers:**
```
Authorization: Bearer <token>
```

**响应:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "username": "string",
      "email": "string",
      "created_at": "2024-01-01T00:00:00Z",
      "last_login": "2024-01-01T00:00:00Z"
    },
    "subscription": {
      "plan_type": "basic",
      "credits": 100,
      "expires_at": "2024-12-31T23:59:59Z"
    }
  }
}
```

## 账号管理 API

### 获取账号列表
```
GET /accounts
```

**Headers:**
```
Authorization: Bearer <token>
```

**查询参数:**
- `page`: 页码 (默认: 1)
- `limit`: 每页数量 (默认: 10)
- `status`: 状态筛选 (可选: active, busy, disabled)

**响应:**
```json
{
  "success": true,
  "data": {
    "accounts": [
      {
        "id": 1,
        "email": "account1@gmail.com",
        "status": "active",
        "last_used": "2024-01-01T00:00:00Z",
        "created_at": "2024-01-01T00:00:00Z"
      }
    ],
    "total": 100,
    "page": 1,
    "limit": 10
  }
}
```

### 导入账号
```
POST /accounts/import
```

**Headers:**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**请求体:**
- `file`: Excel 或 CSV 文件

**响应:**
```json
{
  "success": true,
  "data": {
    "total_imported": 10,
    "success_count": 9,
    "failed_count": 1,
    "errors": [
      {
        "row": 5,
        "error": "邮箱格式错误"
      }
    ]
  }
}
```

### 更新账号状态
```
PUT /accounts/:id/status
```

**Headers:**
```
Authorization: Bearer <token>
```

**请求体:**
```json
{
  "status": "active" | "disabled"
}
```

## 使用记录 API

### 获取使用统计
```
GET /usage/stats
```

**Headers:**
```
Authorization: Bearer <token>
```

**查询参数:**
- `period`: 时间范围 (可选: day, week, month)

**响应:**
```json
{
  "success": true,
  "data": {
    "total_usage": 50,
    "remaining_credits": 50,
    "daily_usage": [
      {
        "date": "2024-01-01",
        "usage": 5
      }
    ],
    "success_rate": 95.5
  }
}
```

### 获取使用历史
```
GET /usage/history
```

**Headers:**
```
Authorization: Bearer <token>
```

**查询参数:**
- `page`: 页码
- `limit`: 每页数量
- `start_date`: 开始日期
- `end_date`: 结束日期

**响应:**
```json
{
  "success": true,
  "data": {
    "records": [
      {
        "id": 1,
        "account_email": "account1@gmail.com",
        "start_time": "2024-01-01T00:00:00Z",
        "end_time": "2024-01-01T00:00:30Z",
        "duration": 30,
        "status": "success"
      }
    ],
    "total": 100
  }
}
```

### 开始使用
```
POST /usage/start
```

**Headers:**
```
Authorization: Bearer <token>
```

**响应:**
```json
{
  "success": true,
  "data": {
    "session_id": "session_123456",
    "account": {
      "email": "account1@gmail.com",
      "expires_at": "2024-01-01T00:05:00Z"
    }
  }
}
```

### 停止使用
```
POST /usage/stop
```

**Headers:**
```
Authorization: Bearer <token>
```

**请求体:**
```json
{
  "session_id": "session_123456"
}
```

## 产品和订单 API

### 获取产品列表
```
GET /products
```

**响应:**
```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": 1,
        "name": "基础版",
        "description": "适合个人用户",
        "price": 5.00,
        "credits": 100,
        "features": ["基础访问", "标准响应速度"]
      }
    ]
  }
}
```

### 创建订单
```
POST /orders/create
```

**Headers:**
```
Authorization: Bearer <token>
```

**请求体:**
```json
{
  "product_id": 1,
  "payment_method": "stripe"
}
```

**响应:**
```json
{
  "success": true,
  "data": {
    "order": {
      "id": "order_123456",
      "amount": 5.00,
      "status": "pending"
    },
    "payment_intent": {
      "client_secret": "pi_123456_secret"
    }
  }
}
```

### 支付回调
```
POST /orders/webhook
```

**Headers:**
```
Stripe-Signature: whsec_...
```

**请求体:** (来自 Stripe 的 webhook 事件)

## 错误码说明

| 错误码 | 说明 |
|--------|------|
| AUTH_REQUIRED | 需要登录 |
| INVALID_TOKEN | 无效的 Token |
| INSUFFICIENT_CREDITS | 额度不足 |
| ACCOUNT_UNAVAILABLE | 账号不可用 |
| SESSION_EXPIRED | 会话已过期 |
| PAYMENT_FAILED | 支付失败 |
| RATE_LIMIT_EXCEEDED | 请求频率超限 |
| INTERNAL_ERROR | 服务器内部错误 |

## 限流规则

- 认证接口: 5次/分钟
- 普通接口: 100次/分钟
- 文件上传: 10次/分钟