#!/bin/bash

# 准备服务器部署文件
# 使用方法: bash scripts/prepare-deploy.sh

set -e

echo "🚀 准备服务器部署文件..."

# 检查是否已构建
if [ ! -d ".next" ]; then
    echo "❌ 未找到 .next 目录，请先运行: bun run build"
    exit 1
fi

# 检查 standalone 模式
if [ ! -d ".next/standalone" ]; then
    echo "❌ 未找到 .next/standalone 目录"
    echo "请确保 next.config.ts 中已启用 output: 'standalone'"
    exit 1
fi

# 创建部署目录
DEPLOY_DIR="deploy"
echo "📁 创建部署目录: $DEPLOY_DIR"
rm -rf $DEPLOY_DIR
mkdir -p $DEPLOY_DIR

# 复制必要文件
echo "📋 复制部署文件..."

# 复制 standalone 输出
cp -r .next/standalone/* $DEPLOY_DIR/

# 复制静态资源
mkdir -p $DEPLOY_DIR/.next/static
cp -r .next/static/* $DEPLOY_DIR/.next/static/

# 复制 public 目录
cp -r public $DEPLOY_DIR/

# 创建启动脚本
echo "📝 创建启动脚本..."
cat > $DEPLOY_DIR/start.sh << 'EOF'
#!/bin/bash
cd "$(dirname "$0")"
NODE_ENV=production node server.js
EOF

chmod +x $DEPLOY_DIR/start.sh

# 创建 PM2 配置文件
echo "📝 创建 PM2 配置..."
cat > $DEPLOY_DIR/ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'ether-tarot',
    script: './server.js',
    instances: 2,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000,
      // 注意：环境变量需要在服务器上设置
      // 或使用 pm2 start ecosystem.config.js --update-env
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
  }]
};
EOF

# 创建环境变量模板
echo "📝 创建环境变量模板..."
cat > $DEPLOY_DIR/.env.example << 'EOF'
# 生产环境变量配置
# 复制此文件为 .env.production 并填入实际值

NODE_ENV=production
PORT=3000

# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_MONTHLY_PRICE_ID=
STRIPE_YEARLY_PRICE_ID=

# AI & 语音
KIMI_API_KEY=
FISHAUDIO_API_KEY=

# App URL
NEXT_PUBLIC_APP_URL=https://ether.cygnenoir.space
EOF

# 创建部署说明
echo "📝 创建部署说明..."
cat > $DEPLOY_DIR/README.md << 'EOF'
# 服务器部署说明

## 文件结构

```
deploy/
├── server.js              # Next.js 服务器入口
├── start.sh               # 启动脚本
├── ecosystem.config.js    # PM2 配置文件
├── .env.example          # 环境变量模板
├── .next/                # Next.js 构建输出
│   └── static/          # 静态资源
└── public/              # 公共静态文件
```

## 部署步骤

### 1. 传输文件到服务器

```bash
# 使用 scp
scp -r deploy/* user@server:/path/to/app/

# 或使用 rsync（推荐）
rsync -avz --progress deploy/ user@server:/path/to/app/
```

### 2. 在服务器上设置环境变量

```bash
cd /path/to/app

# 方法 1: 创建 .env.production 文件
cp .env.example .env.production
# 编辑 .env.production 填入实际值

# 方法 2: 使用系统环境变量
export NEXT_PUBLIC_SUPABASE_URL=...
export NEXT_PUBLIC_SUPABASE_ANON_KEY=...
# ... 其他变量
```

### 3. 安装 PM2（如果未安装）

```bash
npm install -g pm2
```

### 4. 启动应用

```bash
# 方法 1: 使用启动脚本
./start.sh

# 方法 2: 使用 PM2（推荐）
pm2 start ecosystem.config.js

# 设置开机自启
pm2 startup
pm2 save
```

### 5. 配置 Nginx 反向代理

参考主项目的 `docs/服务器部署指南.md` 中的 Nginx 配置示例。

## 更新部署

```bash
# 1. 在本地重新运行准备脚本
bash scripts/prepare-deploy.sh

# 2. 传输新文件到服务器
rsync -avz --progress deploy/ user@server:/path/to/app/

# 3. 在服务器上重启应用
pm2 restart ether-tarot
```

## 查看日志

```bash
# PM2 日志
pm2 logs ether-tarot

# 或查看日志文件
tail -f logs/out.log
tail -f logs/err.log
```
EOF

# 计算文件大小
DEPLOY_SIZE=$(du -sh $DEPLOY_DIR | cut -f1)
echo ""
echo "✅ 部署文件已准备完成！"
echo "📦 部署目录: $DEPLOY_DIR"
echo "📊 目录大小: $DEPLOY_SIZE"
echo ""
echo "📤 传输到服务器："
echo "   rsync -avz --progress $DEPLOY_DIR/ user@server:/path/to/app/"
echo ""
echo "📝 详细说明请查看: $DEPLOY_DIR/README.md"

