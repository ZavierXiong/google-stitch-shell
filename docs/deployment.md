# 部署文档

## 环境要求

### 开发环境
- Node.js 16+
- PostgreSQL 12+
- Redis 6+
- Docker & Docker Compose

### 生产环境
- Ubuntu 20.04+ / CentOS 7+
- 4GB+ RAM
- 2+ CPU cores
- 50GB+ 存储

## 本地开发部署

### 1. 克隆项目
```bash
git clone <repository-url>
cd google-stitch-shell
```

### 2. 安装依赖
```bash
# 前端依赖
cd frontend
npm install

# 后端依赖
cd ../backend
npm install
```

### 3. 配置环境变量
```bash
cp .env.example .env
# 编辑 .env 文件，填入实际的配置
```

### 4. 启动数据库
```bash
# 使用 Docker 启动 PostgreSQL 和 Redis
docker-compose up -d postgres redis
```

### 5. 运行数据库迁移
```bash
cd backend
npm run migrate
npm run seed
```

### 6. 启动服务
```bash
# 启动后端
npm run dev

# 新终端启动前端
cd ../frontend
npm start
```

## Docker 部署

### 1. 构建镜像
```bash
# 构建前端镜像
cd frontend
docker build -t stitch-shell-frontend .

# 构建后端镜像
cd ../backend
docker build -t stitch-shell-backend .
```

### 2. 使用 Docker Compose 部署
```bash
cd ..
docker-compose up -d
```

### 3. 查看服务状态
```bash
docker-compose ps
docker-compose logs -f
```

## 生产环境部署

### 1. 服务器准备
```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装 Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 安装 PM2
sudo npm install -g pm2
sudo npm install -g pm2-runtime

# 安装 Nginx
sudo apt install -y nginx
```

### 2. 上传项目文件
```bash
# 使用 SCP 上传
scp -r google-stitch-shell user@server:/home/user/

# 或使用 Git
cd /home/user
git clone <repository-url>
cd google-stitch-shell
```

### 3. 安装依赖
```bash
cd frontend
npm install --production

cd ../backend
npm install --production
```

### 4. 配置环境变量
```bash
# 创建生产环境配置
cp .env.example .env.production
vim .env.production
```

### 5. 配置 PM2
```bash
# 创建 ecosystem.config.js
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [
    {
      name: 'stitch-shell-backend',
      script: 'src/index.js',
      cwd: '/home/user/google-stitch-shell/backend',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3001
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true
    },
    {
      name: 'stitch-shell-frontend',
      script: 'build/index.js',
      cwd: '/home/user/google-stitch-shell/frontend',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
EOF
```

### 6. 启动服务
```bash
# 启动后端和前端
pm2 start ecosystem.config.js

# 保存 PM2 配置
pm2 save

# 设置开机自启
pm2 startup
```

### 7. 配置 Nginx
```bash
# 创建 Nginx 配置文件
sudo vim /etc/nginx/sites-available/stitch-shell
```

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # 前端静态文件
    location / {
        root /home/user/google-stitch-shell/frontend/build;
        index index.html;
        try_files $uri $uri/ /index.html;
    }
    
    # 后端 API 代理
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 864s;
    }
    
    # 静态资源缓存
    location /static {
        root /home/user/google-stitch-shell/frontend/build;
        expires 1y;
        add_header Cache-Control "public, no-transform";
    }
}
```

```bash
# 启用站点
sudo ln -s /etc/nginx/sites-available/stitch-shell /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 8. 配置 SSL (使用 Let's Encrypt)
```bash
# 安装 Certbot
sudo apt install -y certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# 自动续期
sudo crontab -e
```

添加定时任务：
```bash
0 12 * * * /usr/bin/certbot renew --quiet
```

## 监控和日志

### 1. PM2 监控
```bash
# 查看 PM2 状态
pm2 status

# 查看 PM2 日志
pm2 logs

# 重启服务
pm2 restart all
```

### 2. Nginx 日志
```bash
# 访问日志
sudo tail -f /var/log/nginx/access.log

# 错误日志
sudo tail -f /var/log/nginx/error.log
```

### 3. 应用日志
```bash
# 后端日志
cd /home/user/google-stitch-shell/backend
tail -f logs/combined.log

# PM2 日志
pm2 logs stitch-shell-backend
```

### 4. 系统监控
```bash
# 查看系统资源
htop

# 查看磁盘使用
df -h

# 查看内存使用
free -h
```

## 备份和恢复

### 1. 数据库备份
```bash
# 创建备份脚本
cat > backup.sh << EOF
#!/bin/bash
DATE=\$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/home/user/backups"
DB_NAME="stitch_shell"
DB_USER="postgres"

mkdir -p \$BACKUP_DIR

# 备份数据库
pg_dump -U \$DB_USER \$DB_NAME > \$BACKUP_DIR/db_backup_\$DATE.sql

# 压缩备份
gzip \$BACKUP_DIR/db_backup_\$DATE.sql

# 删除7天前的备份
find \$BACKUP_DIR -name "db_backup_*.sql.gz" -mtime +7 -delete

echo "Backup completed: db_backup_\$DATE.sql.gz"
EOF

chmod +x backup.sh
```

### 2. 设置定时备份
```bash
# 添加到 crontab
crontab -e
```

添加：
```bash
# 每天凌晨2点备份
0 2 * * * /home/user/google-stitch-shell/backup.sh
```

### 3. 恢复数据库
```bash
# 解压备份
gunzip db_backup_20240101_000000.sql.gz

# 恢复数据库
psql -U postgres stitch_shell < db_backup_20240101_000000.sql
```

## 故障排除

### 1. 常见问题

**端口被占用**
```bash
# 查看端口占用
sudo lsof -i :3001
sudo lsof -i :3000

# 杀死进程
sudo kill -9 <PID>
```

**数据库连接失败**
```bash
# 检查 PostgreSQL 服务
sudo systemctl status postgresql

# 检查数据库连接
psql -U postgres -d stitch_shell -h localhost
```

**内存不足**
```bash
# 优化 PM2 配置
# 增加 instances 或使用 cluster 模式
```

### 2. 性能优化

**启用 Gzip 压缩**
```nginx
# 在 Nginx 配置中添加
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css text/js text/xml text/javascript application/javascript application/xml+rss application/json;
```

**配置缓存**
```nginx
# 静态资源缓存
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, no-transform";
}
```

### 3. 安全加固

**配置防火墙**
```bash
# 安装 UFW
sudo apt install ufw

# 配置规则
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

**定期更新**
```bash
# 设置自动安全更新
sudo apt install unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

## 扩展部署

### 使用 Kubernetes
参考 `k8s/` 目录下的部署文件。

### 使用云服务商
- AWS: 参考 `aws/` 目录
- Azure: 参考 `azure/` 目录
- GCP: 参考 `gcp/` 目录