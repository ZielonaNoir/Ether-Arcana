# 🔑 Stripe 密钥获取指南

本指南将详细说明如何从 Stripe Dashboard 获取项目所需的三个密钥。

**您的 Stripe 账户 ID:** `acct_1SQkChJZSn7migGL`  
**Dashboard 链接:** https://dashboard.stripe.com/acct_1SQkChJZSn7migGL/apikeys

---

## 📋 需要获取的密钥

1. **NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY** - 可发布的 API 密钥（前端使用）
2. **STRIPE_SECRET_KEY** - 密钥 API 密钥（后端使用，需保密）
3. **STRIPE_WEBHOOK_SECRET** - Webhook 签名密钥（用于验证 Webhook 请求）

---

## 🔑 步骤 1: 获取 API 密钥

### 1.1 访问 Stripe Dashboard

1. 打开浏览器，访问：https://dashboard.stripe.com
2. 登录您的 Stripe 账户
3. 确保您处于**测试模式**（Test mode）或**生产模式**（Live mode）

   > 💡 **提示**: 开发环境使用**测试模式**，生产环境使用**生产模式**

### 1.2 进入 API 密钥页面

**方法 1: 直接链接**
- 访问：https://dashboard.stripe.com/acct_1SQkChJZSn7migGL/apikeys

**方法 2: 通过导航**
1. 点击左侧菜单的 **"Developers"**（开发者）
2. 点击 **"API keys"**（API 密钥）

### 1.3 获取 Publishable Key（可发布密钥）

在 API keys 页面，您会看到：

```
Publishable key
pk_test_... 或 pk_live_...
```

**操作步骤：**
1. 找到 **"Publishable key"** 部分
2. 点击 **"Reveal test key"**（显示测试密钥）或 **"Reveal live key"**（显示生产密钥）
3. 复制密钥（格式：`pk_test_...` 或 `pk_live_...`）
4. 这就是 `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`

**示例：**
```env
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51SQkChJZSn7migGL...
```

### 1.4 获取 Secret Key（密钥）

在同一个页面，找到：

```
Secret key
sk_test_... 或 sk_live_...
```

**操作步骤：**
1. 找到 **"Secret key"** 部分
2. 点击 **"Reveal test key"**（显示测试密钥）或 **"Reveal live key"**（显示生产密钥）
3. 复制密钥（格式：`sk_test_...` 或 `sk_live_...`）
4. 这就是 `STRIPE_SECRET_KEY`

**⚠️ 重要提示：**
- Secret Key 必须保密，**永远不要**提交到 Git 仓库
- 测试密钥以 `sk_test_` 开头
- 生产密钥以 `sk_live_` 开头

**示例：**
```env
STRIPE_SECRET_KEY=sk_test_51SQkChJZSn7migGL...
```

---

## 🔔 步骤 2: 配置 Webhook 并获取 Webhook Secret

### 2.1 进入 Webhooks 页面

**方法 1: 直接链接**
- 访问：https://dashboard.stripe.com/test/webhooks

**方法 2: 通过导航**
1. 点击左侧菜单的 **"Developers"**（开发者）
2. 点击 **"Webhooks"**（Webhooks）

### 2.2 添加 Webhook 端点

**开发环境配置：**

1. 点击 **"Add endpoint"**（添加端点）按钮
2. 填写端点信息：
   - **Endpoint URL（端点 URL）**: 
     - 本地测试：使用 Stripe CLI（见下方说明）
     - 生产环境：`https://your-domain.com/api/stripe/webhook`
   
3. 选择要监听的事件（Events to send）：
   - ✅ `checkout.session.completed` - 支付完成
   - ✅ `checkout.session.async_payment_succeeded` - 异步支付成功
   - ✅ `customer.subscription.created` - 订阅创建
   - ✅ `customer.subscription.updated` - 订阅更新
   - ✅ `customer.subscription.deleted` - 订阅取消
   - ✅ `invoice.payment_succeeded` - 发票支付成功

4. 点击 **"Add endpoint"**（添加端点）

### 2.3 获取 Webhook Secret

端点创建后：

1. 点击您刚创建的端点
2. 在端点详情页面，找到 **"Signing secret"**（签名密钥）
3. 点击 **"Reveal"**（显示）或 **"Click to reveal"**（点击显示）
4. 复制密钥（格式：`whsec_...`）
5. 这就是 `STRIPE_WEBHOOK_SECRET`

**示例：**
```env
STRIPE_WEBHOOK_SECRET=whsec_1234567890abcdef...
```

---

## 🛠️ 步骤 3: 本地开发 Webhook 测试（可选）

如果您想在本地测试 Webhook，可以使用 Stripe CLI：

### 3.1 安装 Stripe CLI

**Windows:**
```powershell
# 使用 Scoop
scoop install stripe

# 或下载安装包
# https://github.com/stripe/stripe-cli/releases
```

**macOS:**
```bash
brew install stripe/stripe-cli/stripe
```

**Linux:**
```bash
# 下载二进制文件
wget https://github.com/stripe/stripe-cli/releases/download/v1.19.0/stripe_1.19.0_windows_x86_64.zip
```

### 3.2 登录 Stripe CLI

```bash
stripe login
```

### 3.3 转发 Webhook 到本地

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

运行后，Stripe CLI 会显示一个 Webhook signing secret，格式类似：
```
> Ready! Your webhook signing secret is whsec_... (^C to quit)
```

将这个 secret 复制到 `.env.local` 作为 `STRIPE_WEBHOOK_SECRET`。

---

## ✅ 步骤 4: 更新 .env.local 文件

打开项目根目录的 `.env.local` 文件，更新以下配置：

```env
# Stripe Configuration
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_你的测试密钥
STRIPE_SECRET_KEY=sk_test_你的测试密钥
STRIPE_WEBHOOK_SECRET=whsec_你的webhook密钥

# 如果使用生产环境，使用以下格式：
# NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_你的生产密钥
# STRIPE_SECRET_KEY=sk_live_你的生产密钥
# STRIPE_WEBHOOK_SECRET=whsec_你的生产webhook密钥
```

---

## 🧪 步骤 5: 验证配置

### 5.1 检查环境变量

确保所有密钥都已正确配置：

```bash
# 在项目根目录运行
# Windows PowerShell
Get-Content .env.local | Select-String "STRIPE"

# 或直接查看文件
notepad .env.local
```

### 5.2 测试 API 连接

您可以在代码中测试 Stripe API 连接（仅用于验证）：

```typescript
// 临时测试文件（测试后删除）
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const account = await stripe.accounts.retrieve();
console.log('Stripe 连接成功:', account.id);
```

---

## 📝 完整配置示例

您的 `.env.local` 文件应该包含：

```env
# Stripe Keys (支付集成)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51SQkChJZSn7migGL...
STRIPE_SECRET_KEY=sk_test_51SQkChJZSn7migGL...
STRIPE_WEBHOOK_SECRET=whsec_1234567890abcdef...

# Stripe 订阅价格 ID（已配置）
STRIPE_MONTHLY_PRICE_ID=price_1SlUwNJZSn7migGLHtDlpbS1
STRIPE_YEARLY_PRICE_ID=price_1SlUwQJZSn7migGLBNy06NYg

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## ⚠️ 重要注意事项

### 测试模式 vs 生产模式

1. **开发环境**：使用测试模式密钥
   - `pk_test_...` / `sk_test_...`
   - 不会产生真实费用
   - 使用测试卡号：`4242 4242 4242 4242`

2. **生产环境**：使用生产模式密钥
   - `pk_live_...` / `sk_live_...`
   - 会产生真实费用
   - 需要验证账户信息

### 安全提示

- ✅ 将密钥存储在环境变量中（`.env.local`）
- ✅ 使用 `.gitignore` 排除 `.env.local`
- ❌ **永远不要**将密钥提交到 Git
- ❌ **永远不要**在客户端代码中使用 Secret Key
- ❌ **永远不要**在公开场合分享密钥

### Webhook 端点配置

- **开发环境**：使用 Stripe CLI 转发
- **生产环境**：配置真实的 HTTPS URL
- 确保 Webhook 端点可以接收 POST 请求
- 确保端点 URL 可以从互联网访问（生产环境）

---

## 🆘 常见问题

### Q1: 找不到 API 密钥页面？

**A:** 确保您已登录 Stripe Dashboard，并且有开发者权限。访问：https://dashboard.stripe.com/test/apikeys

### Q2: Webhook 端点应该使用什么 URL？

**A:** 
- 开发环境：使用 Stripe CLI 转发到 `localhost:3000/api/stripe/webhook`
- 生产环境：使用您的域名，如 `https://yourdomain.com/api/stripe/webhook`

### Q3: 测试模式和生产模式有什么区别？

**A:** 
- 测试模式：用于开发和测试，不会产生真实费用
- 生产模式：用于真实交易，会产生真实费用

### Q4: 如何切换测试模式和生产模式？

**A:** 在 Stripe Dashboard 右上角有一个切换开关，可以切换测试模式（Test mode）和生产模式（Live mode）。

---

## 📚 相关资源

- [Stripe Dashboard](https://dashboard.stripe.com)
- [Stripe API 文档](https://stripe.com/docs/api)
- [Stripe Webhooks 指南](https://stripe.com/docs/webhooks)
- [Stripe CLI 文档](https://stripe.com/docs/stripe-cli)

---

**完成配置后，重启开发服务器以使环境变量生效：**

```bash
# 停止当前服务器（Ctrl+C）
# 然后重新启动
bun dev
```

---

**最后更新：** 2025-01-03  
**维护者：** Ether 开发团队

