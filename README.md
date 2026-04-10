# Google Stitch Shell

一个基于 Google Stitch 的套壳网站，提供便捷的 Google Stitch 访问服务。

## 🌟 功能特性

- 🆓 **免费体验** - 新用户可获得 10 次免费使用机会
- 💰 **付费服务** - 提供多种套餐选择，满足不同需求
- 🔐 **安全可靠** - 多重保护机制，确保账号安全
- 📊 **使用统计** - 详细的记录和分析，随时查看使用情况
- 🔄 **自动轮换** - 智能账号分配，避免频繁限制

## 🏗️ 技术架构

### 前端技术栈
- **框架**: React 18 + TypeScript
- **状态管理**: Redux Toolkit
- **UI 组件**: Ant Design
- **构建工具**: Vite

### 后端技术栈
- **运行时**: Node.js 18+
- **框架**: Express.js
- **数据库**: PostgreSQL + Redis
- **自动化**: Puppeteer
- **支付**: Stripe

### 部署方案
- **容器化**: Docker + Docker Compose
- **CI/CD**: GitHub Actions
- **监控**: 日志收集 + 健康检查

## 🚀 快速开始

### 使用 Docker Compose（推荐）

```bash
# 克隆项目
git clone <repository-url>
cd google-stitch-shell

# 启动所有服务
docker-compose up -d

# 访问应用
open http://localhost
```

### 本地开发

1. **环境准备**
```bash
# 克隆项目
git clone <repository-url>
cd google-stitch-shell

# 安装依赖
npm install              # 后端
cd frontend && npm install
```

2. **配置环境**
```bash
# 复制环境变量文件
cp backend/.env.example backend/.env
# 编辑 backend/.env 文件，填入必要的配置
```

3. **启动服务**
```bash
# 启动后端
cd backend
npm run dev

# 启动前端（新终端）
cd frontend
npm start
```

4. **访问应用**
- 前端: http://localhost:3000
- 后端 API: http://localhost:3001/api

## 项目结构

```
google-stitch-shell/
├── README.md                    # 项目说明文档
├── plan.md                     # 项目详细实施计划
├── .env.example                # 环境变量示例
├── docker-compose.yml          # Docker 编排配置
├── frontend/                   # 前端项目
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── ...
├── backend/                    # 后端项目
│   ├── src/
│   ├── routes/
│   ├── models/
│   ├── middleware/
│   ├── package.json
│   └── ...
├── database/                   # 数据库相关
│   ├── migrations/
│   └── seeds/
└── docs/                       # 文档目录
    ├── api.md                  # API 文档
    ├── deployment.md          # 部署文档
    └── architecture.md         # 架构设计
```

## 快速开始

### 环境要求

- Node.js 16+
- PostgreSQL 12+
- Redis 6+

### 安装步骤

1. 克隆项目
```bash
git clone <repository-url>
cd google-stitch-shell
```

2. 配置环境变量
```bash
cp .env.example .env
# 编辑 .env 文件填入实际配置
```

3. 安装依赖
```bash
# 前端
cd frontend
npm install

# 后端
cd ../backend
npm install
```

4. 初始化数据库
```bash
cd backend
npm run migrate
npm run seed
```

5. 启动服务
```bash
# 启动后端
npm run dev

# 启动前端（新终端）
cd ../frontend
npm start
```

## 开发指南

详见 [docs](./docs/) 目录下的详细文档。

## 许可证

MIT License