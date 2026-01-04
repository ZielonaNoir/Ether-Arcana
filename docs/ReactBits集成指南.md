# 🎨 React Bits 集成指南

本指南说明如何在 Ether Arcana 项目中使用 React Bits 组件库。

---

## ✅ 已完成的配置

### 1. 创建 `components.json` 配置文件

已创建配置文件，包含 React Bits registry：

```json
{
  "registries": {
    "@react-bits": "https://reactbits.dev/r/{name}.json"
  }
}
```

### 2. 安装依赖

已安装必要的工具函数：
- `clsx` - 条件类名合并
- `tailwind-merge` - Tailwind CSS 类名合并和去重

### 3. 创建工具函数

已创建 `app/lib/utils.ts`，包含 `cn()` 函数用于合并类名。

### 4. 配置 MCP Server

已初始化 shadcn MCP server，可以在 Cursor 中使用自然语言来浏览和安装 React Bits 组件。

---

## 🚀 如何使用

### 方法 1: 使用 MCP Server（推荐）

在 Cursor 中，您可以直接使用自然语言来操作：

**示例提示：**
```
Show me all the available backgrounds from the React Bits registry
```

```
Add the Dither background from React Bits to the page, make it purple
```

```
Add a new section which fades in on scroll using FadeContent from React Bits
```

### 方法 2: 手动安装组件

使用 shadcn CLI 安装组件：

```bash
# 安装背景组件
npx shadcn@latest add @react-bits/dither

# 安装文本动画组件
npx shadcn@latest add @react-bits/shiny-text

# 安装内容动画组件
npx shadcn@latest add @react-bits/fade-content
```

### 方法 3: 直接使用组件

访问 [React Bits 官网](https://reactbits.dev) 浏览所有可用组件，然后：

1. 复制组件代码
2. 在项目中创建组件文件
3. 根据需要进行自定义

---

## 📦 可用的组件类别

### 文本动画 (Text Animations)
- `SplitText` - 文本分割动画
- `BlurText` - 模糊文本
- `ShinyText` - 闪亮文本效果
- `GradientText` - 渐变文本
- `FallingText` - 下落文本
- `GlitchText` - 故障文本效果
- `RotatingText` - 旋转文本
- 等等...

### 背景效果 (Backgrounds)
- `Aurora` - 极光效果
- `Plasma` - 等离子效果
- `Particles` - 粒子背景
- `Galaxy` - 银河效果
- `Waves` - 波浪效果
- `Dither` - 抖动效果
- `LiquidEther` - 液体以太效果
- 等等...

### 内容动画 (Animated Content)
- `FadeContent` - 淡入淡出内容
- `ElectricBorder` - 电光边框
- `GlareHover` - 悬停光晕
- `Magnet` - 磁铁效果
- `ClickSpark` - 点击火花
- 等等...

### 卡片和导航 (Cards & Navigation)
- `ReflectiveCard` - 反射卡片
- `TiltedCard` - 倾斜卡片
- `SpotlightCard` - 聚光灯卡片
- `Dock` - 停靠栏
- `BubbleMenu` - 气泡菜单
- 等等...

---

## 💡 在项目中使用示例

### 示例 1: 添加背景效果

```tsx
// app/components/BackgroundEffect.tsx
'use client';

import { Aurora } from '@/app/components/ui/aurora';

export function BackgroundEffect() {
  return (
    <div className="fixed inset-0 -z-10">
      <Aurora />
    </div>
  );
}
```

### 示例 2: 添加文本动画

```tsx
// app/components/AnimatedTitle.tsx
'use client';

import { ShinyText } from '@/app/components/ui/shiny-text';

export function AnimatedTitle({ children }: { children: string }) {
  return (
    <ShinyText className="text-4xl font-bold text-amber-100">
      {children}
    </ShinyText>
  );
}
```

### 示例 3: 添加滚动动画

```tsx
// app/components/ScrollReveal.tsx
'use client';

import { FadeContent } from '@/app/components/ui/fade-content';

export function ScrollReveal({ children }: { children: React.ReactNode }) {
  return (
    <FadeContent>
      {children}
    </FadeContent>
  );
}
```

---

## 🎨 与项目主题集成

React Bits 组件可以轻松集成到 Ether Arcana 的神秘主题中：

### 推荐组件

1. **背景效果**
   - `Aurora` - 适合神秘氛围
   - `Galaxy` - 适合星空主题
   - `Plasma` - 适合能量效果
   - `Particles` - 适合粒子特效

2. **文本动画**
   - `ShinyText` - 适合标题
   - `GradientText` - 适合强调文本
   - `GlitchText` - 适合特殊效果

3. **卡片效果**
   - `ReflectiveCard` - 适合塔罗牌展示
   - `SpotlightCard` - 适合重点卡片
   - `TiltedCard` - 适合交互卡片

### 颜色主题

使用项目的颜色变量：

```tsx
// 使用项目主题色
className="text-amber-100 bg-slate-900"
className="text-amber-200 border-amber-500"
```

---

## 📝 使用注意事项

1. **客户端组件**
   - 所有 React Bits 组件都需要 `'use client'` 指令
   - 因为它们使用了浏览器 API 和动画

2. **性能优化**
   - 大量使用动画组件时注意性能
   - 使用 `Suspense` 包裹异步加载的组件
   - 考虑使用 `useMemo` 和 `useCallback` 优化

3. **响应式设计**
   - 确保组件在移动端正常工作
   - 测试不同屏幕尺寸下的表现

4. **类型安全**
   - React Bits 组件都有 TypeScript 类型定义
   - 确保正确导入和使用类型

---

## 🔧 故障排除

### 问题 1: 组件无法找到

**解决方案：**
```bash
# 确保组件已安装
npx shadcn@latest add @react-bits/component-name

# 检查 components.json 配置
cat components.json
```

### 问题 2: 样式不生效

**解决方案：**
- 确保 Tailwind CSS 已正确配置
- 检查 `app/globals.css` 中的 Tailwind 导入
- 确保使用了 `cn()` 函数合并类名

### 问题 3: MCP Server 不工作

**解决方案：**
1. 检查 Cursor 设置中是否启用了 shadcn MCP server
2. 重启 Cursor
3. 检查 `.cursor/mcp.json` 配置文件

---

## 📚 相关资源

- **React Bits 官网**: https://reactbits.dev
- **React Bits GitHub**: https://github.com/react-bits
- **shadcn MCP 文档**: https://ui.shadcn.com/docs/mcp
- **Tailwind CSS 文档**: https://tailwindcss.com/docs

---

## 🎯 下一步

1. **浏览组件**: 访问 https://reactbits.dev 查看所有可用组件
2. **安装组件**: 使用 MCP 或 CLI 安装感兴趣的组件
3. **集成到项目**: 在现有组件中使用 React Bits 组件
4. **自定义样式**: 根据项目主题调整组件样式

---

**最后更新：** 2025-01-03  
**维护者：** Ether 开发团队

