# Supabase 迁移说明

## 概述

本文档说明如何将已完成的功能从 localStorage 迁移到 Supabase 数据库。

## 数据库 Schema

### 1. 用户表 (users)
扩展 `auth.users`，存储用户积分和免费抽牌次数。

```sql
- id: UUID (关联 auth.users)
- email: TEXT
- name: TEXT
- avatar_url: TEXT
- credits: INTEGER (默认 100)
- free_draws_count: INTEGER (默认 0)
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

### 2. 积分交易记录表 (credit_transactions)
记录所有积分交易。

```sql
- id: UUID
- user_id: UUID
- type: TEXT ('consume' | 'add')
- amount: INTEGER
- balance: INTEGER (交易后余额)
- description: TEXT
- created_at: TIMESTAMP
```

### 3. 对话历史表 (chat_histories)
存储 AI Agent 对话历史。

```sql
- id: UUID
- user_id: UUID
- question: TEXT
- style: TEXT ('standard' | 'fire' | 'moonlight' | 'weston')
- messages: JSONB (对话消息数组)
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

### 4. 抽牌历史表 (draw_histories)
存储用户抽牌记录。

```sql
- id: UUID
- user_id: UUID
- question: TEXT
- cards: JSONB (抽到的牌信息)
- created_at: TIMESTAMP
```

## 安全策略 (RLS)

所有表都启用了 Row Level Security (RLS)，用户只能访问自己的数据：

- 用户只能查看和更新自己的资料
- 用户只能查看自己的积分交易记录
- 用户只能查看和管理自己的对话历史
- 用户只能查看自己的抽牌历史

## 迁移步骤

### 1. 执行数据库迁移

在 Supabase Dashboard 的 SQL Editor 中执行 `supabase/migrations/001_initial_schema.sql`。

### 2. 配置环境变量

在 `.env.local` 中添加：

```env
NEXT_PUBLIC_SUPABASE_URL=https://draqfabjgskgbeswgzcf.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_lchG5PHfrmWvBJoMpzbKWQ_TbvoeA1u
```

### 3. 安装依赖

```bash
bun add @supabase/supabase-js
```

### 4. 迁移功能模块

#### 4.1 用户认证
- 集成 Supabase Auth
- 实现登录/注册界面
- 自动创建用户记录（通过触发器）

#### 4.2 积分系统
- 从 `app/lib/credits.ts` 迁移到 Supabase
- 使用 `users.credits` 存储积分余额
- 使用 `credit_transactions` 记录交易

#### 4.3 对话历史
- 从 `localStorage` 迁移到 `chat_histories` 表
- 使用 `chat_histories.messages` 存储对话消息

#### 4.4 抽牌历史
- 可选：将抽牌历史存储到 `draw_histories` 表
- 目前使用组件状态，可选择性迁移

## 自动功能

### 新用户注册
当用户通过 Supabase Auth 注册时，会自动：
1. 在 `auth.users` 中创建认证记录
2. 通过触发器在 `public.users` 中创建用户记录
3. 设置默认 100 积分和 0 次免费抽牌

### 自动更新时间戳
`users` 和 `chat_histories` 表的 `updated_at` 字段会自动更新。

## 注意事项

1. **RLS 策略**：确保所有查询都通过认证用户进行，否则会返回空结果
2. **数据迁移**：现有 localStorage 数据需要手动迁移或提供迁移工具
3. **性能优化**：所有表都创建了必要的索引
4. **数据备份**：Supabase 自动提供数据库备份

## 后续优化

1. 添加数据迁移工具（从 localStorage 导入）
2. 实现数据导出功能
3. 添加数据统计和分析
4. 优化查询性能

