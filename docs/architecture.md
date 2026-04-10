# 架构设计文档

## 系统架构图

```
┌─────────────────────────────────────────────────────────────┐
│                    User (浏览器/客户端)                      │
└─────────────────────┬───────────────────────────────────────┘
                     │ HTTPS/HTTP
┌─────────────────────▼───────────────────────────────────────┐
│                      Nginx (反向代理)                        │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │               Static Files                             │  │
│  └─────────────────────────────────────────────────────────┘  │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │              API Gateway (Node.js)                     │  │
│  └─────────────────────────────────────────────────────────┘  │
└─────────────────────┬───────────────────────────────────────┘
                     │ Internal Traffic
┌─────────────────────▼───────────────────────────────────────┐
│                     Backend Services                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐       │
│  │   Auth      │  │  Business   │  │   Proxy     │       │
│  │  Service    │  │  Logic      │  │  Service    │       │
│  └─────────────┘  └─────────────┘  └─────────────┘       │
│  ┌─────────────┐  ┌─────────────┐                         │
│  │   Queue     │  │   Cache     │                         │
│  │  (Redis)   │  │  (Redis)    │                         │
│  └─────────────┘  └─────────────┘                         │
└─────────────────────┬───────────────────────────────────────┘
                     │ Database Connection
┌─────────────────────▼───────────────────────────────────────┐
│                   Database Layer                           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐       │
│  │ PostgreSQL  │  │   Redis     │  │   File      │       │
│  │ (主数据库)  │  │ (缓存/队列) │  │  Storage    │       │
│  └─────────────┘  └─────────────┘  └─────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

## 核心组件

### 1. 前端架构

#### 技术栈
- **框架**: React 18 + TypeScript
- **状态管理**: Redux Toolkit + RTK Query
- **路由**: React Router v6
- **UI组件**: Ant Design
- **构建工具**: Vite

#### 目录结构
```
frontend/
├── public/                    # 静态资源
│   ├── index.html
│   ├── favicon.ico
│   └── manifest.json
├── src/
│   ├── components/            # 公共组件
│   │   ├── common/           # 通用组件
│   │   ├── layout/           # 布局组件
│   │   └── ui/              # UI组件
│   ├── pages/                # 页面组件
│   │   ├── Auth/            # 认证相关页面
│   │   ├── Dashboard/       # 仪表板
│   │   ├── Usage/           # 使用页面
│   │   └── Billing/         # 计费页面
│   ├── store/               # Redux状态
│   │   ├── slices/          # 状态切片
│   │   └── api/             # API配置
│   ├── services/            # API服务
│   ├── utils/               # 工具函数
│   ├── hooks/               # 自定义Hook
│   ├── types/               # TypeScript类型
│   └── App.tsx             # 根组件
└── package.json
```

#### 状态管理设计
```typescript
// 用户状态
interface UserState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

// 使用状态
interface UsageState {
  stats: UsageStats;
  history: UsageRecord[];
  loading: boolean;
}

// 账号状态
interface AccountState {
  accounts: Account[];
  totalAccounts: number;
  loading: boolean;
}
```

### 2. 后端架构

#### 技术栈
- **框架**: Express.js
- **ORM**: Sequelize
- **认证**: JWT
- **缓存**: Redis
- **任务队列**: Redis + Bull
- **自动化**: Puppeteer

#### 目录结构
```
backend/
├── src/
│   ├── config/               # 配置文件
│   │   ├── database.js       # 数据库配置
│   │   ├── redis.js          # Redis配置
│   │   └── jwt.js           # JWT配置
│   ├── controllers/         # 控制器
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   ├── account.controller.js
│   │   └── usage.controller.js
│   ├── routes/              # 路由定义
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   └── api.routes.js
│   ├── models/              # 数据模型
│   │   ├── User.js
│   │   ├── Account.js
│   │   └── UsageRecord.js
│   ├── services/            # 业务逻辑
│   │   ├── authService.js
│   │   ├── accountService.js
│   │   ├── usageService.js
│   │   └── proxyService.js
│   ├── middleware/          # 中间件
│   │   ├── auth.js
│   │   ├── rateLimiter.js
│   │   └── errorHandler.js
│   ├── utils/               # 工具函数
│   ├── jobs/                # 背景任务
│   │   ├── accountCheck.js
│   │   └── cleanup.js
│   └── index.js            # 入口文件
├── tests/                  # 测试文件
├── logs/                   # 日志目录
└── package.json
```

#### 数据库设计

##### 用户表 (users)
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  username VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP,
  is_active BOOLEAN DEFAULT true
);
```

##### 账号表 (accounts)
```sql
CREATE TABLE accounts (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  cookie TEXT,
  user_agent TEXT,
  status VARCHAR(50) DEFAULT 'active',
  last_used TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

##### 使用记录表 (usage_records)
```sql
CREATE TABLE usage_records (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  account_id INTEGER REFERENCES accounts(id),
  session_id VARCHAR(255),
  start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  end_time TIMESTAMP,
  duration INTEGER,
  status VARCHAR(50) DEFAULT 'success',
  metadata JSONB
);
```

### 3. 核心服务设计

#### 认证服务
```javascript
class AuthService {
  async register(userData) {
    // 1. 验证输入
    // 2. 加密密码
    // 3. 创建用户
    // 4. 生成 JWT
    // 5. 返回用户信息
  }

  async login(email, password) {
    // 1. 查找用户
    // 2. 验证密码
    // 3. 更新登录时间
    // 4. 生成 JWT
  }
}
```

#### 账号管理服务
```javascript
class AccountService {
  async assignAccount(userId) {
    // 1. 查找用户专属账号
    // 2. 如果没有，分配新账号
    // 3. 更新账号状态
    // 4. 返回账号信息
  }

  async releaseAccount(accountId) {
    // 1. 更新账号状态为可用
    // 2. 清理会话数据
  }
}
```

#### 代理服务
```javascript
class ProxyService {
  constructor() {
    this.browser = null;
    this.sessions = new Map();
  }

  async initialize() {
    // 初始化 Puppeteer 浏览器
    this.browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
  }

  async proxyRequest(userId, path, options = {}) {
    // 1. 获取用户账号
    // 2. 创建或获取会话
    // 3. 执行代理请求
    // 4. 记录使用
    // 5. 返回响应
  }
}
```

### 4. 缓存策略

#### Redis 缓存设计
```
# 用户缓存
users:{user_id}:profile    # 用户基本信息
users:{user_id}:credits    # 用户剩余额度
users:{user_id}:sessions   # 用户活跃会话

# 账号缓存
accounts:{account_id}:status    # 账号状态
accounts:{account_id}:last_used # 最后使用时间
accounts:available              # 可用账号列表
accounts:busy                  # 忙碌账号列表

# 会话缓存
sessions:{session_id}:user      # 会话用户
sessions:{session_id}:account   # 会话账号
sessions:{session_id}:expire   # 会话过期时间

# 热点数据
stats:daily_usage              # 每日使用统计
stats:monthly_revenue         # 月度收入统计
```

#### 缓存更新策略
- **Cache-Aside**: 先查缓存，没有再查数据库，然后更新缓存
- **Write-Through**: 写入时同时更新缓存和数据库
- **Write-Behind**: 先写入缓存，异步写入数据库

### 5. 消息队列设计

#### 任务类型
```javascript
// 账号健康检查
{
  type: 'account:health_check',
  payload: {
    accountId: 1,
    checkItems: ['cookie_valid', 'accessibility']
  }
}

// 会话清理
{
  type: 'session:cleanup',
  payload: {
    expiredOnly: true,
    limit: 100
  }
}

// 使用统计更新
{
  type: 'stats:update',
  payload: {
    userId: 1,
    date: '2024-01-01'
  }
}
```

### 6. 安全设计

#### 认证流程
```mermaid
sequenceDiagram
    participant U as User
    participant S as Server
    participant DB as Database
    
    U->>S: Login Request (email + password)
    S->>DB: Find User
    DB-->>S: User Data
    S->>S: Verify Password
    S->>S: Generate JWT
    S-->>U: JWT Token
```

#### 数据加密
- **密码**: bcrypt + salt
- **Token**: JWT + RS256
- **敏感数据**: AES-256 encryption
- **传输**: TLS 1.2+

#### 权限控制
```javascript
// 基于角色的访问控制
const roles = {
  user: ['read:profile', 'read:usage'],
  premium: ['read:profile', 'read:usage', 'write:usage'],
  admin: ['*']
};

// 资源权限
const resourcePermissions = {
  'account:*': ['admin'],
  'usage:read': ['user', 'premium', 'admin'],
  'usage:write': ['premium', 'admin']
};
```

### 7. 性能优化

#### 数据库优化
- **索引策略**: 为常用查询字段创建索引
- **查询优化**: 使用 JOIN 替代 N+1 查询
- **分页优化**: 使用游标分页替代 OFFSET

#### 缓存优化
- **热点数据识别**: 识别高频访问的数据
- **缓存预热**: 系统启动时预加载缓存
- **缓存失效**: 设置合理的 TTL

#### 代码优化
- **异步处理**: 使用 async/await 处理异步操作
- **连接池**: 数据库连接池管理
- **负载均衡**: 多实例部署

### 8. 监控设计

#### 日志规范
```javascript
// 结构化日志
{
  timestamp: '2024-01-01T00:00:00Z',
  level: 'info',
  service: 'auth-service',
  traceId: 'trace-123456',
  userId: 1,
  action: 'user_login',
  duration: 150,
  metadata: {
    email: 'user@example.com',
    userAgent: 'Chrome/90.0'
  }
}
```

#### 监控指标
```
# 业务指标
- 日活跃用户数 (DAU)
- 月活跃用户数 (MAU)
- 平均使用时长
- 付费转化率

# 技术指标
- API 响应时间
- 错误率
- CPU/内存使用率
- 数据库查询性能

# 系统指标
- 并发连接数
- 队列积压数
- 缓存命中率
```

### 9. 扩展性设计

#### 微服务拆分
```
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│   Auth Service  │  │  Account Service│  │   Proxy Service │
│   (认证服务)    │  │  (账号服务)     │  │   (代理服务)     │
└─────────────────┘  └─────────────────┘  └─────────────────┘
        │                   │                   │
        └───────────────────┼───────────────────┘
                            │
                    ┌─────────────────┐
                    │  API Gateway   │
                    │  (API网关)     │
                    └─────────────────┘
```

#### 水平扩展策略
- **无状态服务**: 会话数据存储在 Redis
- **负载均衡**: Nginx + Round Robin 算法
- **数据库分片**: 按用户 ID 分片
- **CDN 加速**: 静态资源 CDN 分发

### 10. 容灾设计

#### 数据备份
- **实时备份**: 数据库主从复制
- **增量备份**: 每小时增量备份
- **全量备份**: 每日全量备份
- **异地容灾**: 跨可用区部署

#### 故障转移
- **服务发现**: 注册中心自动发现
- **健康检查**: 定期健康检查
- **自动切换**: 故障自动转移
- **降级策略**: 服务降级机制

#### 应急预案
1. **数据库故障**: 切换到从库，修复主库
2. **Redis 故障**: 启用本地缓存，降级处理
3. **账号池耗尽**: 提示用户等待，自动扩容
4. **DDOS 攻击**: 启用 WAF，限制访问频率