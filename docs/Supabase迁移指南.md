# Supabase 迁移指南

## 📋 迁移概览

本指南将帮助您将已完成的功能从 localStorage 迁移到 Supabase 数据库。

## ✅ 已完成的基础工作

1. ✅ 安装 `@supabase/supabase-js` 依赖
2. ✅ 创建 Supabase 客户端配置 (`app/lib/supabase.ts`)
3. ✅ 设计数据库 Schema (`supabase/migrations/001_initial_schema.sql`)
4. ✅ 更新环境变量配置 (`env.example`)

## 🚀 迁移步骤

### 第一步：执行数据库迁移

1. 登录 [Supabase Dashboard](https://supabase.com/dashboard)
2. 选择您的项目：**Ether**
3. 进入 **SQL Editor**
4. 点击 **New Query**
5. 复制 `supabase/migrations/001_initial_schema.sql` 的全部内容
6. 粘贴到 SQL Editor 中
7. 点击 **Run** 执行迁移

### 第二步：配置环境变量

在 `.env.local` 文件中添加（如果还没有）：

```env
NEXT_PUBLIC_SUPABASE_URL=https://draqfabjgskgbeswgzcf.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_lchG5PHfrmWvBJoMpzbKWQ_TbvoeA1u
```

### 第三步：验证迁移

执行迁移后，您应该看到：

- ✅ 4 个新表：`users`, `credit_transactions`, `chat_histories`, `draw_histories`
- ✅ 所有表都启用了 RLS (Row Level Security)
- ✅ 创建了必要的索引
- ✅ 创建了自动触发器（新用户注册、更新时间戳）

## 📊 数据库结构

### 表结构说明

#### 1. `users` 表
扩展 `auth.users`，存储用户积分和免费抽牌次数。

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 关联 auth.users |
| email | TEXT | 用户邮箱 |
| credits | INTEGER | 积分余额（默认 100） |
| free_draws_count | INTEGER | 免费抽牌次数（默认 0） |

#### 2. `credit_transactions` 表
记录所有积分交易。

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 交易 ID |
| user_id | UUID | 用户 ID |
| type | TEXT | 'consume' 或 'add' |
| amount | INTEGER | 交易金额 |
| balance | INTEGER | 交易后余额 |

#### 3. `chat_histories` 表
存储 AI Agent 对话历史。

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 对话 ID |
| user_id | UUID | 用户 ID |
| question | TEXT | 用户问题 |
| style | TEXT | 解读风格 |
| messages | JSONB | 对话消息数组 |

#### 4. `draw_histories` 表
存储用户抽牌记录（可选）。

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 记录 ID |
| user_id | UUID | 用户 ID |
| question | TEXT | 用户问题 |
| cards | JSONB | 抽到的牌信息 |

## 🔒 安全策略 (RLS)

所有表都启用了 Row Level Security，确保：

- ✅ 用户只能访问自己的数据
- ✅ 所有查询都需要通过认证
- ✅ 自动防止数据泄露

## 🔄 下一步迁移工作

### 待实现的功能

1. **用户认证集成**
   - 创建登录/注册界面
   - 集成 Supabase Auth
   - 实现会话管理

2. **积分系统迁移**
   - 修改 `app/lib/credits.ts` 使用 Supabase
   - 从 `users.credits` 读取积分
   - 使用 `credit_transactions` 记录交易

3. **对话历史迁移**
   - 修改 `app/components/ChatInterface.tsx`
   - 从 `chat_histories` 表加载历史
   - 保存对话到数据库

4. **数据迁移工具**（可选）
   - 从 localStorage 导入现有数据
   - 批量迁移用户数据

## 📝 注意事项

1. **RLS 策略**：所有查询必须通过认证用户进行
2. **数据迁移**：现有 localStorage 数据需要手动迁移
3. **性能优化**：已创建必要的索引
4. **自动功能**：新用户注册会自动创建用户记录

## 🛠️ 测试迁移

迁移完成后，可以测试：

1. 在 Supabase Dashboard 的 **Table Editor** 中查看表结构
2. 检查 RLS 策略是否正确应用
3. 测试触发器是否正常工作

## 📚 相关文档

- [Supabase 官方文档](https://supabase.com/docs)
- [Supabase Auth 文档](https://supabase.com/docs/guides/auth)
- [Row Level Security 文档](https://supabase.com/docs/guides/auth/row-level-security)

---

**迁移完成后，请继续实现用户认证和功能迁移！**

