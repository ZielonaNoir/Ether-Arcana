# Google OAuth 配置指南

本指南将帮助您在 Supabase Dashboard 中启用 Google OAuth 登录功能。

## 前置要求

1. 拥有 Google 账号
2. 拥有 Supabase 项目
3. 拥有 Google Cloud Console 访问权限

---

## 步骤 1: 在 Google Cloud Console 中创建 OAuth 凭证

### 1.1 访问 Google Cloud Console

1. 访问 [Google Cloud Console](https://console.cloud.google.com/)
2. 选择或创建一个项目

### 1.2 启用 Google+ API

1. 在左侧菜单中，点击 **"API 和服务"** > **"库"**
2. 搜索 **"Google+ API"** 或 **"Google Identity"**
3. 点击 **"启用"**

### 1.3 创建 OAuth 2.0 客户端 ID

1. 在左侧菜单中，点击 **"API 和服务"** > **"凭据"**
2. 点击页面顶部的 **"+ 创建凭据"** > **"OAuth 客户端 ID"**
3. 如果这是第一次创建，系统会要求您配置 OAuth 同意屏幕：
   - **用户类型**：选择 **"外部"**（除非您有 Google Workspace）
   - **应用名称**：输入您的应用名称（例如："Ether Arcana"）
   - **用户支持电子邮件**：选择您的邮箱
   - **开发者联系信息**：输入您的邮箱
   - 点击 **"保存并继续"**
   - 在 **"作用域"** 页面，点击 **"保存并继续"**（使用默认作用域即可）
   - 在 **"测试用户"** 页面，可以添加测试用户（可选），然后点击 **"保存并继续"**
   - 在 **"摘要"** 页面，点击 **"返回到仪表板"**

4. 创建 OAuth 客户端 ID：
   - **应用类型**：选择 **"Web 应用"**
   - **名称**：输入一个描述性名称（例如："Ether Arcana Web Client"）
   - **已授权的 JavaScript 来源**：
     - 添加：`https://<your-project-ref>.supabase.co`
     - 添加：`http://localhost:3000`（用于本地开发）
   - **已授权的重定向 URI**：
     - 添加：`https://<your-project-ref>.supabase.co/auth/v1/callback`
     - 添加：`http://localhost:3000/auth/callback`（用于本地开发）
   - 点击 **"创建"**

5. **重要**：复制生成的 **"客户端 ID"** 和 **"客户端密钥"**，稍后需要在 Supabase 中使用

---

## 步骤 2: 在 Supabase Dashboard 中配置 Google OAuth

### 2.1 访问 Supabase Dashboard

1. 访问 [Supabase Dashboard](https://app.supabase.com/)
2. 选择您的项目

### 2.2 进入 Authentication 设置

1. 在左侧菜单中，点击 **"Authentication"**
2. 点击 **"Providers"** 标签页

### 2.3 启用 Google Provider

1. 在提供商列表中，找到 **"Google"**
2. 点击 **"Google"** 旁边的开关，启用它
3. 在配置表单中填写：
   - **Client ID (for OAuth)**：粘贴从 Google Cloud Console 复制的客户端 ID
   - **Client Secret (for OAuth)**：粘贴从 Google Cloud Console 复制的客户端密钥
4. 点击 **"Save"** 保存配置

### 2.4 配置重定向 URL（重要）

1. 在 **"Authentication"** > **"URL Configuration"** 中
2. 确保 **"Redirect URLs"** 包含：
   - `http://localhost:3000/auth/callback`（本地开发）
   - `https://your-domain.com/auth/callback`（生产环境）
3. 点击 **"Save"** 保存

---

## 步骤 3: 验证配置

### 3.1 检查环境变量

确保您的 `.env.local` 文件包含：

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

### 3.2 测试 Google 登录

1. 启动开发服务器：`bun dev`
2. 访问应用并点击 **"使用 Google 登录"**
3. 应该会重定向到 Google 登录页面
4. 登录后应该会重定向回应用

---

## 常见问题

### Q1: 重定向后显示 "redirect_uri_mismatch" 错误

**解决方案**：
- 检查 Google Cloud Console 中的 **"已授权的重定向 URI"** 是否包含：
  - `https://<your-project-ref>.supabase.co/auth/v1/callback`
  - `http://localhost:3000/auth/callback`（本地开发）
- 确保 URL 完全匹配，包括协议（http/https）和端口号

### Q2: 显示 "invalid_client" 错误

**解决方案**：
- 检查 Supabase Dashboard 中的 Client ID 和 Client Secret 是否正确
- 确保没有多余的空格或换行符
- 重新复制粘贴凭据

### Q3: OAuth 同意屏幕显示 "未验证的应用"

**解决方案**：
- 这是正常的，因为应用尚未通过 Google 验证
- 对于测试，可以添加测试用户
- 对于生产环境，需要提交应用进行验证（如果面向公众）

### Q4: 本地开发无法使用 Google 登录

**解决方案**：
- 确保在 Google Cloud Console 中添加了 `http://localhost:3000/auth/callback`
- 确保 Supabase 的 Redirect URLs 包含本地 URL
- 检查防火墙或代理设置

---

## 生产环境部署注意事项

1. **更新重定向 URL**：
   - 在 Google Cloud Console 中添加生产环境的回调 URL
   - 在 Supabase Dashboard 中添加生产环境的 Redirect URL

2. **提交应用验证**（如果面向公众）：
   - 在 Google Cloud Console 中提交应用进行验证
   - 这可能需要几天时间

3. **使用 HTTPS**：
   - 生产环境必须使用 HTTPS
   - Google OAuth 不允许在 HTTP 上使用（localhost 除外）

---

## 参考链接

- [Supabase Authentication 文档](https://supabase.com/docs/guides/auth)
- [Google OAuth 2.0 文档](https://developers.google.com/identity/protocols/oauth2)
- [Supabase Google Provider 配置](https://supabase.com/docs/guides/auth/social-login/auth-google)

---

**最后更新**：2025-01-02

