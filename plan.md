# Google Stitch 套壳网站详细实施计划

## 项目概述

创建一个基于 Google Stitch (https://stitch.withgoogle.com/) 的套壳网站，提供以下功能：

1. **免费体验**：新用户可获得少量免费使用次数
2. **付费服务**：用户购买额度后使用服务
3. **账号池管理**：使用多个 Google 账号提供服务
4. **使用统计**：记录用户使用情况和剩余额度
5. **安全机制**：防止滥用和盗用

## 详细实施计划

### 第一阶段：项目初始化与基础架构 (1-2天)

#### 1.1 项目结构搭建
- [ ] 创建项目根目录和子目录
- [ ] 初始化 Git 仓库
- [ ] 配置 ESLint、Prettier 等代码规范工具
- [ ] 设置 .gitignore 文件

#### 1.2 数据库设计
```sql
-- 用户表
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

-- 订阅表
CREATE TABLE subscriptions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  plan_type VARCHAR(50) NOT NULL, -- basic, pro, premium
  credits INTEGER NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  purchased_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  is_active BOOLEAN DEFAULT true
);

-- 使用记录表
CREATE TABLE usage_records (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  account_id INTEGER REFERENCES accounts(id),
  session_id VARCHAR(255),
  used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  duration INTEGER, -- 使用时长（秒）
  status VARCHAR(50) -- success, failed
);

-- 账号池表
CREATE TABLE accounts (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  cookie TEXT,
  user_agent TEXT,
  status VARCHAR(50) DEFAULT 'active', -- active, busy, disabled
  last_used TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户账号关联表
CREATE TABLE user_accounts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  account_id INTEGER REFERENCES accounts(id),
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_active BOOLEAN DEFAULT true
);
```

#### 1.3 后端框架初始化
- [ ] 初始化 Express.js 项目
- [ ] 配置路由和中间件
- [ ] 设置 CORS 和安全头
- [ ] 配置数据库连接

#### 1.4 前端框架初始化
- [ ] 初始化 React + TypeScript 项目
- [ ] 配置路由 (React Router)
- [ ] 设置状态管理 (Redux Toolkit)
- [ ] 配置 UI 组件库 (Ant Design)

### 第二阶段：用户认证系统 (2-3天)

#### 2.1 用户注册功能
- [ ] 设计注册表单（用户名、邮箱、密码）
- [ ] 实现邮箱验证（发送验证码）
- [ ] 密码加密存储 (bcrypt)
- [ ] 用户输入验证

#### 2.2 用户登录功能
- [ ] 登录表单设计
- [ ] JWT Token 生成和验证
- [ ] 登录状态保持
- [ ] 记住我功能

#### 2.3 用户管理功能
- [ ] 个人资料页面
- [ ] 密码修改功能
- [ ] 邮箱修改功能
- [ ] 登录历史查看

#### 2.4 权限控制中间件
- [ ] JWT 认证中间件
- [ ] 角色权限控制
- [ ] API 接口权限

### 第三阶段：账号池管理系统 (2-3天)

#### 3.1 账号导入功能
- [ ] Excel/CSV 文件上传界面
- [ ] 批量账号导入
- [ ] 账号格式验证
- [ ] 导入状态反馈

#### 3.2 账号状态管理
- [ ] 账号列表界面
- [ ] 账号状态切换（启用/禁用）
- [ ] 账号详情查看
- [ ] 账号编辑功能

#### 3.3 账号分配机制
- [ ] 基于负载的分配算法
- [ ] 账号健康检查
- [ ] 账号使用超时处理
- [ ] 自动重新分配机制

#### 3.4 账号监控功能
- [ ] 账号使用统计
- [ ] 失效账号检测
- [ ] 异常账号提醒
- [ ] 账号数量统计图表

### 第四阶段：付费系统 (3-4天)

#### 4.1 产品定价设置
- [ ] 套餐配置界面
- [ ] 价格管理功能
- [ ] 套餐特性设置
- [ ] 促销活动配置

#### 4.2 支付集成 (Stripe)
- [ ] Stripe API 配置
- [ ] 创建支付意图
- [ ] 支付处理流程
- [ ] 支付状态回调

#### 4.3 订单管理系统
- [ ] 订单列表页面
- [ ] 订单详情查看
- [ ] 订单状态管理
- [ ] 退款处理

#### 4.4 邮件通知系统
- [ ] 支付成功邮件
- [ ] 额度不足提醒
- [ ] 账号状态变更通知
- [ ] 系统公告邮件

### 第五阶段：核心功能实现 (4-5天)

#### 5.1 Google Stitch 代理实现
```javascript
// 核心代理逻辑
const puppeteer = require('puppeteer');

class StitchProxy {
  constructor() {
    this.browser = null;
    this.accounts = new Map();
  }

  async initialize() {
    this.browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
  }

  async getSession(userId, accountId) {
    const accountKey = `${userId}_${accountId}`;
    
    if (this.accounts.has(accountKey)) {
      return this.accounts.get(accountKey);
    }

    const page = await this.browser.newPage();
    
    // 设置账号凭证
    await page.setCookie({
      name: 'session',
      value: accounts[accountId].cookie,
      domain: '.withgoogle.com'
    });

    // 创建会话
    const session = {
      page,
      accountId,
      lastUsed: Date.now(),
      isActive: true
    };

    this.accounts.set(accountKey, session);
    return session;
  }

  async proxyRequest(userId, path, method = 'GET', data = null) {
    const account = await this.getUserAccount(userId);
    const session = await this.getSession(userId, account.id);
    
    try {
      const response = await session.page.evaluate(async (path, method, data) => {
        const url = `https://stitch.withgoogle.com${path}`;
        const options = {
          method,
          headers: {
            'Content-Type': 'application/json'
          }
        };

        if (data) {
          options.body = JSON.stringify(data);
        }

        const response = await fetch(url, options);
        return {
          status: response.status,
          data: await response.text()
        };
      }, path, method, data);

      // 更新使用记录
      await this.recordUsage(userId, account.id, 'success');
      
      return response;
    } catch (error) {
      await this.recordUsage(userId, account.id, 'failed');
      throw error;
    }
  }
}
```

#### 5.2 使用计数和限制
- [ ] 每次使用前的额度检查
- [ ] 使用后的扣减逻辑
- [ ] 并发使用控制
- [ ] 使用频率限制

#### 5.3 会话管理
- [ ] 用户会话创建
- [ ] 会话状态保持
- [ ] 会话超时处理
- [ ] 会话清理机制

#### 5.4 错误处理和日志
- [ ] 全局错误处理
- [ ] 详细的错误日志
- [ ] 用户友好的错误提示
- [ ] 性能监控日志

### 第六阶段：前端界面开发 (3-4天)

#### 6.1 首页设计
- [ ] 产品介绍区域
- [ ] 定价展示
- [ ] 功能特性
- [ ] 用户评价

#### 6.2 用户注册/登录页
- [ ] 响应式设计
- [ ] 表单验证
- [ ] 社交登录选项
- [ ] 验证码组件

#### 6.3 仪表板页面
- [ ] 剩余额度显示
- [ ] 使用统计图表
- [ ] 快速操作按钮
- [ ] 最近使用记录

#### 6.4 使用页面
- [ ] Google Stitch 嵌入
- [ ] 使用时长显示
- [ ] 停止使用按钮
- [ ] 使用提示信息

#### 6.5 购买页面
- [ ] 套餐选择界面
- [ ] 支付表单
- [ ] 订单确认
- [ ] 支付状态显示

#### 6.6 历史记录页面
- [ ] 使用记录列表
- [ ] 筛选和搜索
- [ ] 导出功能
- [ ] 统计图表

### 第七阶段：部署与优化 (2-3天)

#### 7.1 Docker 化部署
- [ ] 前端 Dockerfile
- [ ] 后端 Dockerfile
- [ ] Docker Compose 配置
- [ ] 环境变量管理

#### 7.2 CI/CD 配置
- [ ] GitHub Actions 配置
- [ ] 自动化测试
- [ ] 自动化部署
- [ ] 代码质量检查

#### 7.3 性能优化
- [ ] 数据库查询优化
- [ ] Redis 缓存设置
- [ ] 静态资源 CDN
- [ ] 代码分割和懒加载

#### 7.4 监控系统
- [ ] 错误监控 (Sentry)
- [ ] 性能监控
- [ ] 日志收集 (Winston)
- [ ] 健康检查端点

## 技术栈详细说明

### 前端技术栈
- **框架**: React 18 + TypeScript
- **状态管理**: Redux Toolkit + RTK Query
- **路由**: React Router v6
- **UI 组件**: Ant Design
- **构建工具**: Vite
- **CSS 框架**: Tailwind CSS
- **HTTP 客户端**: Axios
- **图表库**: Chart.js / Recharts

### 后端技术栈
- **运行时**: Node.js 16+
- **框架**: Express.js
- **数据库**: PostgreSQL + Redis
- **ORM**: Sequelize / Prisma
- **认证**: JWT + bcrypt
- **支付**: Stripe SDK
- **自动化**: Puppeteer / Playwright
- **日志**: Winston
- **测试**: Jest + Supertest

### 部署技术栈
- **容器化**: Docker + Docker Compose
- **CI/CD**: GitHub Actions
- **监控**: Sentry + Grafana
- **缓存**: Redis Cluster
- **数据库**: PostgreSQL RDS

## API 设计规范

### 认证相关
```
POST /api/auth/register      # 用户注册
POST /api/auth/login         # 用户登录
POST /api/auth/logout        # 用户登出
POST /api/auth/refresh       # 刷新 Token
GET  /api/auth/profile       # 获取用户信息
```

### 账号管理
```
GET  /api/accounts           # 获取账号列表
POST /api/accounts/import    # 导入账号
PUT  /api/accounts/:id      # 更新账号
DELETE /api/accounts/:id     # 删除账号
GET  /api/accounts/health   # 账号健康检查
```

### 使用记录
```
GET  /api/usage/stats        # 获取使用统计
GET  /api/usage/history      # 获取使用历史
POST /api/usage/start        # 开始使用
POST /api/usage/stop        # 停止使用
```

### 订单和支付
```
GET  /api/products           # 获取产品列表
POST /api/orders/create      # 创建订单
GET  /api/orders/:id        # 获取订单详情
POST /api/orders/webhook     # 支付回调
```

## 安全考虑

### 1. 数据安全
- 所有密码使用 bcrypt 加密存储
- JWT Token 设置合理的过期时间
- 敏感数据传输使用 HTTPS

### 2. 账号安全
- 账号密码加密存储
- 定期轮换 Cookie
- 监控异常登录行为

### 3. 访问控制
- 实现基于角色的访问控制 (RBAC)
- API 接口限流
- 防止 CSRF 攻击

### 4. 业务安全
- 防止并发使用同一账号
- 实现使用频率限制
- 异常行为检测和阻止

## 预算估算

### 开发成本
- 前端开发: $800-1200 (20-30小时)
- 后端开发: $1000-1500 (25-35小时)
- UI/UX 设计: $500-800 (12-20小时)
- 测试调试: $400-600 (10-15小时)
**总计: $2700-4100**

### 运营成本 (月)
- 服务器: $50-100
- 数据库: $20-50
- 域名: $10-15
- SSL 证书: $10-20
**总计: $90-185/月**

### Google 账号成本
- 每个账号成本: $5-10
- 建议初始账号数: 10-20
**总计: $50-200**

## 时间线

| 阶段 | 开始时间 | 结束时间 | 持续时间 |
|------|----------|----------|----------|
| 第一阶段 | 第1天 | 第2天 | 2天 |
| 第二阶段 | 第3天 | 第5天 | 3天 |
| 第三阶段 | 第6天 | 第8天 | 3天 |
| 第四阶段 | 第9天 | 第12天 | 4天 |
| 第五阶段 | 第13天 | 第17天 | 5天 |
| 第六阶段 | 第18天 | 第21天 | 4天 |
| 第七阶段 | 第22天 | 第24天 | 3天 |

**总计: 约 24 天 (4周)**

## 风险管理

### 1. 技术风险
- **Google 服务变更**: 实时监控 Google Stitch 的变化，及时更新代理逻辑
- **账号失效风险**: 定期检查账号状态，建立备用账号池
- **性能瓶颈**: 实施负载均衡，使用 Redis 缓存热点数据

### 2. 业务风险
- **法律合规**: 仔细研读 Google 服务条款，确保合法使用
- **用户投诉**: 建立完善的客服系统，及时响应用户问题
- **支付纠纷**: 保留完整的交易记录，处理退款请求

### 3. 运营风险
- **服务器宕机**: 设置多可用区部署，实现故障自动转移
- **数据丢失**: 定期备份，实施异地容灾
- **DDoS 攻击**: 配置 WAF，限制恶意请求

## 后续迭代计划

### v1.1 功能增强
- [ ] 移动端 PWA 支持
- [ ] 多语言国际化
- [ ] 高级数据分析
- [ ] 团队协作功能

### v1.2 性能优化
- [ ] 微服务架构
- [ ] 数据库分库分表
- [ ] CDN 全球加速
- [ ] 容器编排优化

### v2.0 商业化扩展
- [ ] 开放 API 接口
- [ ] 白标解决方案
- [ ] 企业版功能
- [ ] 推荐返利系统

---

## 联系方式

如有问题或建议，请联系项目负责人。

最后更新: 2026-04-10