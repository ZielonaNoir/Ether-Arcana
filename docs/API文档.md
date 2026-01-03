# 🌌 Ether Arcana - API 文档

本文档描述了 Ether Arcana 项目的所有 API 端点。

**最后更新：** 2025-01-02  
**API 版本：** v1.0.0

---

## 📋 目录

- [认证相关](#认证相关)
- [AI 功能](#ai-功能)
- [支付相关](#支付相关)
- [数据管理](#数据管理)

---

## 🔐 认证相关

### GET `/auth/callback`

OAuth 认证回调端点。

**查询参数：**
- `code` (string): 授权码
- `state` (string): 状态参数

**响应：**
- 成功：重定向到首页
- 失败：返回错误信息

---

## 🤖 AI 功能

### POST `/api/kimi`

AI 塔罗牌解读 API。

**请求体：**
```json
{
  "question": "string",
  "cards": [
    {
      "name": "string",
      "name_cn": "string",
      "meaningUpright": "string",
      "meaningReversed": "string",
      "isReversed": boolean
    }
  ],
  "style": "standard" | "fire" | "moonlight" | "weston"
}
```

**响应：**
```json
{
  "interpretation": "string",
  "style": "string",
  "timestamp": "string"
}
```

**错误响应：**
```json
{
  "error": "string"
}
```

**积分消耗：** 5 积分

---

### POST `/api/ai-agent`

AI Agent 智能对话 API。

**请求体：**
```json
{
  "question": "string",
  "cards": [
    {
      "name": "string",
      "name_cn": "string",
      "meaningUpright": "string",
      "meaningReversed": "string",
      "isReversed": boolean
    }
  ],
  "style": "standard" | "fire" | "moonlight" | "weston",
  "messages": [
    {
      "role": "user" | "assistant",
      "content": "string"
    }
  ],
  "isFirstMessage": boolean
}
```

**响应：**
```json
{
  "message": "string",
  "timestamp": "string"
}
```

**错误响应：**
```json
{
  "error": "string"
}
```

**积分消耗：**
- 基础解读：5 积分
- 深度追问：3 积分

---

### POST `/api/spread-analysis`

多牌阵分析 API。

**请求体：**
```json
{
  "question": "string",
  "cards": [
    {
      "name": "string",
      "name_cn": "string",
      "meaningUpright": "string",
      "meaningReversed": "string",
      "isReversed": boolean
    }
  ],
  "style": "standard" | "fire" | "moonlight" | "weston"
}
```

**响应：**
```json
{
  "interpretation": "string",
  "style": "string",
  "timestamp": "string"
}
```

**错误响应：**
```json
{
  "error": "string"
}
```

**积分消耗：** 10 积分

**说明：**
- 自动识别牌阵类型（三牌阵、五牌阵、七牌阵、十牌阵等）
- 提供牌阵关系解读和综合分析

---

## 🎤 语音功能

### POST `/api/fishaudio`

FishAudio 语音合成 API。

**请求体：**
```json
{
  "text": "string",
  "style": "standard" | "fire" | "moonlight" | "weston"
}
```

**响应：**
- 成功：返回音频流（audio/mpeg）
- 失败：返回错误信息

**积分消耗：** 3 积分

**说明：**
- 根据解读风格自动选择音色
- 支持情感语音合成

---

## 💳 支付相关

### POST `/api/stripe/create-payment-link`

创建 Stripe 支付链接。

**请求体：**
```json
{
  "packageType": "BASIC" | "PREMIUM" | "ULTIMATE",
  "userId": "string"
}
```

**响应：**
```json
{
  "paymentLinkUrl": "string"
}
```

**错误响应：**
```json
{
  "error": "string"
}
```

**说明：**
- 需要用户认证
- 返回 Stripe Payment Link URL
- 用户重定向到 Stripe 完成支付

---

### POST `/api/stripe/webhook`

Stripe Webhook 回调端点。

**请求：**
- Stripe 发送的 Webhook 事件
- 需要验证签名

**处理事件：**
- `checkout.session.completed`: 支付成功，自动充值积分

**响应：**
- 成功：200 OK
- 失败：返回错误信息

**说明：**
- 需要配置 `STRIPE_WEBHOOK_SECRET` 进行签名验证
- 自动处理积分充值
- 记录交易历史

---

## 📊 数据管理

### 客户端数据管理

以下功能通过客户端库实现，不提供独立的 API 端点：

#### 积分管理
- `getUserCredits()`: 获取用户积分余额
- `consumeCredits(amount, description)`: 消费积分
- `addCredits(amount, description)`: 充值积分
- `hasEnoughCredits(amount)`: 检查积分是否足够
- `getCreditHistory()`: 获取积分交易历史

**文件：** `app/lib/credits-supabase.ts`

#### 抽牌历史
- `saveDrawHistory(result, question)`: 保存抽牌历史
- `getDrawHistory()`: 获取抽牌历史
- `deleteDrawHistory(id)`: 删除抽牌历史
- `getDrawStats()`: 获取抽牌统计

**文件：** `app/lib/draw-history.ts`

#### 对话历史
- 对话历史自动保存到 Supabase
- 按用户、问题、风格分组存储
- 支持多轮对话上下文

**文件：** `app/components/ChatInterface.tsx`

---

## 🔒 认证要求

### 需要认证的端点

以下端点需要用户登录：

- `POST /api/stripe/create-payment-link`
- `POST /api/stripe/webhook` (服务器端验证)

### 可选认证的端点

以下端点支持未登录用户（使用 localStorage 后备方案）：

- `POST /api/kimi`
- `POST /api/ai-agent`
- `POST /api/spread-analysis`
- `POST /api/fishaudio`

**注意：** 未登录用户的功能会受到限制，建议用户登录以获得完整体验。

---

## 📝 错误处理

### 标准错误响应

所有 API 端点都遵循以下错误响应格式：

```json
{
  "error": "错误描述信息"
}
```

### HTTP 状态码

- `200 OK`: 请求成功
- `400 Bad Request`: 请求参数错误
- `401 Unauthorized`: 未认证
- `403 Forbidden`: 权限不足
- `404 Not Found`: 资源不存在
- `500 Internal Server Error`: 服务器错误

---

## 🔐 安全说明

### API 密钥

- 所有 API 密钥存储在环境变量中
- 客户端代码不包含敏感密钥
- 服务器端验证所有请求

### 数据验证

- 所有输入数据都经过验证
- 防止 SQL 注入和 XSS 攻击
- 使用 Supabase RLS 保护数据

### 积分系统

- 所有积分操作都经过验证
- 防止重复消费
- 记录所有交易历史

---

## 📊 速率限制

当前版本未实现速率限制，但建议：

- AI 解读：建议限制为每分钟 10 次
- AI Agent：建议限制为每分钟 20 次
- 语音合成：建议限制为每分钟 30 次

**注意：** 速率限制将在未来版本中实现。

---

## 🧪 测试

### 测试环境

- 开发环境：`http://localhost:3000`
- 测试环境：根据部署配置

### 测试工具

- 使用 Postman 或类似工具测试 API
- 确保所有环境变量已配置
- 使用测试 Stripe 密钥进行支付测试

---

## 📚 相关文档

- [环境变量设置说明](./环境变量设置说明.md)
- [Supabase 迁移指南](./Supabase迁移指南.md)
- [Stripe 支付集成说明](./Stripe支付集成完成.md)
- [项目完成状态总结](./项目完成状态总结.md)

---

**API 版本：** v1.0.0  
**最后更新：** 2025-01-02  
**维护者：** Ether 开发团队

