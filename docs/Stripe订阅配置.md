# Stripe 订阅配置

## 已创建的产品和价格

### 月会员
- **产品 ID**: `prod_TiwpcMUjoOfROo`
- **产品名称**: Ether Arcana - 月会员
- **价格 ID**: `price_1SlUwNJZSn7migGLHtDlpbS1`
- **价格**: ¥30/月 (3000 分)
- **权益**: 无限次基础抽牌 + 每月 50 积分

### 年会员
- **产品 ID**: `prod_Tiwpea6vZVCAvi`
- **产品名称**: Ether Arcana - 年会员
- **价格 ID**: `price_1SlUwQJZSn7migGLBNy06NYg`
- **价格**: ¥300/年 (30000 分)
- **权益**: 无限次基础抽牌 + 每年 600 积分

## 环境变量配置

在 `.env.local` 文件中添加以下环境变量：

```env
# Stripe 订阅价格 ID
STRIPE_MONTHLY_PRICE_ID=price_1SlUwNJZSn7migGLHtDlpbS1
STRIPE_YEARLY_PRICE_ID=price_1SlUwQJZSn7migGLBNy06NYg
```

## 验证配置

1. 登录 [Stripe Dashboard](https://dashboard.stripe.com)
2. 进入 **Products** 页面，确认两个产品已创建
3. 进入 **Prices** 页面，确认两个价格已创建
4. 检查价格是否为订阅类型（Recurring）

## Webhook 配置

在 Stripe Dashboard 中配置 Webhook 端点：

1. 进入 **Developers** > **Webhooks**
2. 添加端点：`https://your-domain.com/api/stripe/webhook`
3. 订阅以下事件：
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`

## 测试

使用 Stripe 测试卡号进行测试：
- 卡号: `4242 4242 4242 4242`
- 过期日期: 任意未来日期
- CVC: 任意 3 位数字
- 邮编: 任意 5 位数字

## 注意事项

1. 这些 Price ID 是在 **Live Mode** 中创建的
2. 如果需要在 Test Mode 中测试，需要在 Test Mode 中重新创建产品和价格
3. 确保 Webhook Secret 已正确配置在环境变量中

