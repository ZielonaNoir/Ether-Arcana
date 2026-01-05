#!/bin/bash

# Vercel 部署脚本
# 使用方法: bash scripts/deploy-vercel.sh

set -e

echo "🚀 开始部署到 Vercel..."

# 检查 Vercel CLI 是否安装
if ! command -v vercel &> /dev/null; then
    echo "❌ Vercel CLI 未安装"
    echo "请先安装: npm i -g vercel 或 bun add -g vercel"
    exit 1
fi

# 检查是否已登录
if ! vercel whoami &> /dev/null; then
    echo "❌ 未登录 Vercel"
    echo "请先运行: vercel login"
    exit 1
fi

# 检查环境变量文件
if [ ! -f .env.local ]; then
    echo "⚠️  警告: .env.local 文件不存在"
    echo "请确保已配置所有必要的环境变量"
fi

# 运行构建测试
echo "📦 运行构建测试..."
bun run build

if [ $? -ne 0 ]; then
    echo "❌ 构建失败，请检查错误信息"
    exit 1
fi

echo "✅ 构建成功"

# 部署到生产环境
echo "🚀 部署到生产环境..."
vercel --prod

echo "✅ 部署完成！"
echo ""
echo "📝 下一步："
echo "1. 在 Vercel Dashboard 中添加域名: ether.cygnenoir.space"
echo "2. 配置 DNS 记录（CNAME 指向 cname.vercel-dns.com）"
echo "3. 等待 DNS 传播完成"
echo "4. 更新 NEXT_PUBLIC_APP_URL 环境变量为生产域名"

