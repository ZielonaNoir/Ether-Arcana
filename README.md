# 🌌 Ether Arcana - AI 塔罗牌占卜系统

> 结合传统塔罗牌智慧与尖端人工智能技术的专业占卜平台

[![Next.js](https://img.shields.io/badge/Next.js-16.1.1-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2.3-blue)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Enabled-green)](https://supabase.com/)
[![Stripe](https://img.shields.io/badge/Stripe-Enabled-635BFF)](https://stripe.com/)

## ✨ 核心特性

- 🎴 **3D 塔罗牌体验** - 使用 React Three Fiber 打造的沉浸式 3D 抽牌体验
- 🤖 **AI 智能解读** - 集成 Kimi (Moonshot AI) 提供专业的塔罗牌解读
- 🎨 **多种解读风格** - 支持标准、火神、月光、维斯顿四种解读风格
- 🎤 **语音输出** - FishAudio 情感语音合成，让解读更生动
- 💬 **AI Agent 对话** - 多轮智能对话，深入探讨牌意
- 📊 **多牌阵分析** - 支持多张牌的综合分析和牌阵关系解读
- 💳 **积分系统** - 灵活的积分定价和充值系统
- 🔐 **用户系统** - Supabase Auth 认证，数据云端同步
- 💰 **支付集成** - Stripe 支付集成，安全便捷的充值体验
- ⭐ **会员订阅** - 月会员/年会员，无限次基础抽牌 + 积分赠送
- 🖐️ **手势识别** - MediaPipe 手势识别，支持手势和鼠标双模式
- ✨ **视觉效果** - Pokemon Cards CSS 效果，动态光效跟随鼠标

## 🚀 快速开始

### 环境要求

- **Node.js**: 18+ 或 **Bun**: 1.0+
- **包管理器**: Bun (推荐) 或 npm/yarn/pnpm

### 安装依赖

```bash
# 使用 Bun (推荐)
bun install

# 或使用 npm
npm install
```

### 环境变量配置

复制 `env.example` 文件为 `.env.local` 并填入必要的环境变量：

```bash
cp env.example .env.local
```

必需的环境变量：

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_MONTHLY_PRICE_ID=price_...  # 月会员价格 ID
STRIPE_YEARLY_PRICE_ID=price_...   # 年会员价格 ID

# AI & 语音
KIMI_API_KEY=sk-...
FISHAUDIO_API_KEY=your_fishaudio_api_key
```

详细配置说明请参考：
- [快速开始指南](./docs/快速开始指南.md) - 完整的设置步骤
- [环境变量设置说明](./docs/环境变量设置说明.md) - 环境变量详细说明
- [Supabase配置完成.md](./docs/Supabase配置完成.md) - Supabase 配置信息
- [Stripe订阅配置.md](./docs/Stripe订阅配置.md) - Stripe 产品和价格配置

### 运行开发服务器

```bash
# 使用 Bun
bun dev

# 或使用 npm
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 查看应用。

### 构建生产版本

```bash
# 使用 Bun
bun run build
bun start

# 或使用 npm
npm run build
npm start
```

## 📁 项目结构

```
ether-tarot/
├── app/                      # Next.js App Router
│   ├── api/                  # API 路由
│   │   ├── kimi/            # AI 解读 API
│   │   ├── ai-agent/       # AI Agent 对话 API
│   │   ├── fishaudio/       # 语音合成 API
│   │   ├── spread-analysis/ # 多牌阵分析 API
│   │   └── stripe/          # Stripe 支付 API
│   ├── components/           # React 组件
│   │   ├── Experience.tsx   # 3D 场景主组件
│   │   ├── VisionController.tsx # 手势识别
│   │   ├── AIInterpretation.tsx # AI 解读显示
│   │   ├── ChatInterface.tsx    # AI Agent 对话
│   │   └── ...              # 其他组件
│   ├── lib/                  # 工具函数和常量
│   │   ├── credits-supabase.ts # 积分系统
│   │   ├── auth.ts          # 认证工具
│   │   └── constants.ts     # 塔罗牌数据
│   └── page.tsx             # 主页面
├── supabase/                 # Supabase 迁移文件
│   └── migrations/
│       └── 001_initial_schema.sql
├── docs/                     # 项目文档
│   ├── PRD.md               # 产品需求文档
│   ├── 项目完成状态总结.md  # 项目状态
│   └── ...                  # 其他文档
└── public/                   # 静态资源
    └── images/
        └── cards/           # 塔罗牌图片
```

## 🎮 使用指南

### 基础抽牌

1. 输入您想要占卜的问题
2. 选择输入模式（鼠标或手势）
3. 在 3D 场景中抽取塔罗牌
4. 查看抽到的牌和基本信息

### AI 解读

1. 抽牌后，选择解读风格
2. 点击"AI 解读"按钮
3. 等待 AI 生成专业解读
4. 可选择语音播放解读内容

### AI Agent 对话

1. 在 AI 解读后，点击"AI Agent"按钮
2. 与 AI 进行多轮对话
3. 深入探讨牌意和问题
4. 对话历史会自动保存

### 多牌阵分析

1. 抽取 2 张或更多牌
2. 点击"多牌阵分析"按钮
3. 获得多张牌的综合分析
4. 了解牌阵关系和整体能量流向

### 积分充值

1. 点击积分显示区域
2. 查看积分历史
3. 点击"充值积分"按钮
4. 选择套餐并完成支付

## 💰 积分定价

| 功能 | 积分消耗 | 说明 |
|------|---------|------|
| 基础抽牌 | 1 积分 | 免费 20 次后开始收费 |
| AI 解读（标准） | 5 积分 | 单次解读 |
| AI Agent 基础解读 | 5 积分 | 首次对话 |
| AI Agent 深度追问 | 3 积分 | 后续追问 |
| AI Agent 多牌阵分析 | 10 积分 | 多张牌综合分析 |
| 语音输出 | 3 积分 | 每次播放 |

### 充值套餐

| 套餐 | 积分数量 | 价格 | 折扣 |
|------|---------|------|------|
| 基础套餐 | 100 积分 | ¥10 | - |
| 高级套餐 | 500 积分 | ¥45 | 9 折 |
| 终极套餐 | 1000 积分 | ¥80 | 8 折 |

## 🛠️ 技术栈

### 前端

- **框架**: Next.js 16.1.1 (App Router)
- **UI 库**: React 19.2.3
- **3D 渲染**: React Three Fiber 9.5.0 + Three.js 0.182.0
- **样式**: Tailwind CSS 4
- **类型**: TypeScript 5

### 后端

- **数据库**: Supabase (PostgreSQL)
- **认证**: Supabase Auth
- **支付**: Stripe Payment Links
- **AI**: Kimi (Moonshot AI)
- **语音**: FishAudio

### 核心依赖

- `@supabase/supabase-js` - Supabase 客户端
- `stripe` - Stripe 支付 SDK
- `@mediapipe/tasks-vision` - 手势识别
- `@react-three/fiber` - 3D 渲染
- `@react-three/drei` - 3D 工具库

## 📚 文档

- [产品需求文档 (PRD)](./docs/PRD.md)
- [项目完成状态总结](./docs/项目完成状态总结.md)
- [未完成功能清单](./docs/未完成功能清单.md)
- [Supabase 迁移指南](./docs/Supabase迁移指南.md)
- [Stripe 支付集成说明](./docs/Stripe支付集成完成.md)
- [环境变量设置说明](./docs/环境变量设置说明.md)

## 🗄️ 数据库设置

### Supabase 初始化

1. 创建 Supabase 项目
2. 执行数据库迁移：

```bash
# 在 Supabase Dashboard 中执行
# 或使用 Supabase CLI
supabase db push
```

迁移文件位置：`supabase/migrations/001_initial_schema.sql`

### 数据库表结构

- **users** - 用户表和积分信息
- **credit_transactions** - 积分交易记录
- **chat_histories** - 对话历史
- **draw_histories** - 抽牌历史

详细结构请参考迁移文件。

## 🔐 认证设置

项目使用 Supabase Auth 进行用户认证。支持的认证方式：

- 邮箱/密码注册和登录
- OAuth 登录（可配置）

认证相关代码：
- `app/lib/auth.ts` - 认证工具函数
- `app/components/AuthModal.tsx` - 认证模态框
- `app/auth/callback/route.ts` - OAuth 回调处理

## 💳 支付设置

### Stripe 配置

1. 创建 Stripe 账户
2. 获取 API 密钥（测试和生产环境）
3. 配置 Webhook 端点：
   - URL: `https://your-domain.com/api/stripe/webhook`
   - 事件: `checkout.session.completed`

### Webhook 安全

确保在生产环境中正确配置 `STRIPE_WEBHOOK_SECRET`，用于验证 Webhook 请求的真实性。

## 🚀 部署

### 服务器部署（推荐）

详细的服务器部署指南请参考：

- **[完整部署指南](./docs/部署指南.md)** - 从零开始的完整部署步骤
- **[快速部署检查清单](./docs/快速部署检查清单.md)** - 部署检查清单

#### 快速部署步骤

1. **准备服务器环境**
   - 安装 Bun/Node.js、Nginx、PM2、Certbot
   - 配置防火墙开放 22、80、443 端口

2. **部署项目**
   ```bash
   # 克隆项目
   git clone https://github.com/ZielonaNoir/Ether-Arcana.git /var/www/ether-arcana
   cd /var/www/ether-arcana
   
   # 安装依赖
   bun install
   
   # 配置环境变量
   cp env.example .env.local
   # 编辑 .env.local 填入生产环境配置
   
   # 构建项目
   bun run build
   
   # 使用 PM2 启动
   pm2 start ecosystem.config.js
   pm2 save
   ```

3. **配置 Nginx 反向代理**
   - 参考 `nginx.conf.example` 创建 Nginx 配置
   - 使用 Certbot 申请 SSL 证书

4. **配置 Stripe Webhook**
   - 在 Stripe Dashboard 设置 Webhook URL: `https://ether.cygnenoir.space/api/stripe/webhook`
   - 更新 `.env.local` 中的 `STRIPE_WEBHOOK_SECRET`

详细步骤请查看 [部署指南](./docs/部署指南.md)。

### Vercel 部署（可选）

1. 将代码推送到 Git 仓库
2. 在 Vercel 中导入项目
3. 配置环境变量
4. 部署

### 环境变量配置

在部署平台配置以下环境变量：

- `NEXT_PUBLIC_APP_URL` - 应用 URL（生产环境）
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase 项目 URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase 匿名密钥
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Stripe 公钥（生产环境）
- `STRIPE_SECRET_KEY` - Stripe 密钥（生产环境）
- `STRIPE_WEBHOOK_SECRET` - Stripe Webhook 签名密钥
- `STRIPE_MONTHLY_PRICE_ID` - 月会员价格 ID
- `STRIPE_YEARLY_PRICE_ID` - 年会员价格 ID
- `KIMI_API_KEY` - Kimi API 密钥
- `FISHAUDIO_API_KEY` - FishAudio API 密钥（可选）

### Supabase 配置

1. 在 Supabase Dashboard 中配置生产环境 URL
2. 更新 RLS 策略（如需要）
3. 配置 OAuth 重定向 URL

### Stripe 配置

1. 在 Stripe Dashboard 中配置 Webhook 端点
   - URL: `https://your-domain.com/api/stripe/webhook`
   - 事件: `checkout.session.completed`, `customer.subscription.*`, `invoice.payment_succeeded`
2. 使用生产环境的 API 密钥
3. 测试支付流程

## 🧪 开发

### 代码质量检查

```bash
# TypeScript 类型检查
bunx tsc --noEmit

# ESLint 检查
bun run lint
```

### 项目规范

- 使用 TypeScript 进行类型检查
- 遵循 ESLint 规则
- 组件使用函数式组件和 Hooks
- 3D 相关组件必须使用 `'use client'` 指令

详细规范请参考项目根目录的 `.cursorrules` 文件。

## 📊 项目状态

### 核心功能：✅ 100% 完成

- ✅ 3D 抽牌体验
- ✅ AI 解读系统
- ✅ 积分和支付系统
- ✅ 用户认证和数据管理
- ✅ 多牌阵分析

### 增强功能：🟡 75% 完成

- ✅ 语音输出
- ✅ AI Agent 对话
- ✅ 多牌阵分析
- ✅ Stripe 支付
- ❌ 视觉效果分类系统（待实现）

### 扩展功能：🟢 33% 完成

- ❌ 实时语音对话（待实现）
- ❌ 会员订阅系统（待实现）

详细状态请参考：[项目完成状态总结](./docs/项目完成状态总结.md)

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

本项目为私有项目。

## 🙏 致谢

- [Next.js](https://nextjs.org/) - React 框架
- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber) - 3D 渲染
- [Supabase](https://supabase.com/) - 后端服务
- [Stripe](https://stripe.com/) - 支付处理
- [Kimi (Moonshot AI)](https://www.moonshot.cn/) - AI 服务
- [FishAudio](https://fish.audio/) - 语音合成

---

**Ether Arcana** - 探索生命的奥秘，寻找内心的答案 ✨
