#!/bin/bash

# Ether Arcana 自动更新脚本
# 使用方法: ./update.sh

set -e  # 遇到错误立即退出

echo "🚀 开始更新 Ether Arcana..."

# 进入项目目录
cd "$(dirname "$0")"

# 检查 Git 状态
echo "📦 检查 Git 状态..."
git fetch origin

# 检查是否有更新
if [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ]; then
    echo "✅ 代码已是最新版本，无需更新"
    exit 0
fi

echo "📥 拉取最新代码..."
git pull origin main

echo "📚 安装依赖..."
if command -v bun &> /dev/null; then
    bun install
else
    npm install
fi

echo "🔨 构建项目..."
if command -v bun &> /dev/null; then
    bun run build
else
    npm run build
fi

echo "🔄 重启应用..."
if command -v pm2 &> /dev/null; then
    pm2 restart ether-arcana
    echo "✅ PM2 重启完成"
else
    echo "⚠️  PM2 未安装，请手动重启应用"
fi

echo "✨ 更新完成！"

