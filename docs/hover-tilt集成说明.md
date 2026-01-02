# Hover Tilt 集成说明

## ✅ 已集成

`hover-tilt` 库已成功集成到 `TarotCardDisplay` 组件中，为卡片添加了 3D 倾斜和光晕效果。

## 📦 安装

```bash
bun add hover-tilt
```

## 🎨 功能特点

### 1. **3D 倾斜效果**
- 鼠标悬停时，卡片会根据鼠标位置进行 3D 倾斜
- 倾斜角度可配置（默认 15 度）
- 平滑的过渡动画

### 2. **光晕效果（Glare）**
- 跟随鼠标的光晕效果
- 可配置光晕颜色、透明度和位置
- 增强卡片的视觉深度

### 3. **缩放效果**
- 悬停时轻微放大（默认 1.05 倍）
- 增强交互反馈

## 🔧 当前配置

在 `TarotCardDisplay` 组件中，`hover-tilt` 的配置如下：

```tsx
<hover-tilt
  perspective={600}          // 3D 透视距离
  maxTilt={15}               // 最大倾斜角度（度）
  scale={1.05}               // 悬停时缩放比例
  transitionSpeed={250}      // 过渡动画速度（毫秒）
  glare={true}               // 启用光晕效果
  glareMaxOpacity={0.3}      // 光晕最大透明度
  glareColor="#ffffff"       // 光晕颜色
  glarePosition="all"        // 光晕位置（all/top/bottom/left/right）
  glareBorderRadius="8px"    // 光晕圆角
>
  {/* 卡片内容 */}
</hover-tilt>
```

## 📝 使用方式

### 自动启用（默认）

当 `interactive={true}` 时，卡片会自动使用 `hover-tilt` 效果：

```tsx
<TarotCardDisplay
  card={cardData}
  isReversed={false}
  size="medium"
  interactive={true}  // 启用 hover-tilt
/>
```

### 禁用效果

设置 `interactive={false}` 即可禁用：

```tsx
<TarotCardDisplay
  card={cardData}
  interactive={false}  // 禁用 hover-tilt
/>
```

## 🎯 与现有效果的兼容性

`hover-tilt` 与现有的视觉效果系统完全兼容：

1. **Pokemon Cards 视觉效果**：`hover-tilt` 的倾斜效果不会影响 shader 中的全息效果
2. **鼠标跟随效果**：`hover-tilt` 和现有的 CSS 变量系统可以同时工作
3. **3D 场景中的卡片**：`hover-tilt` 只应用于 2D 展示组件（`TarotCardDisplay`），不影响 3D 场景中的卡片

## 🔍 技术细节

### Web Component 方式

`hover-tilt` 使用 Web Component 方式集成，这意味着：

- ✅ 框架无关：可以在任何框架中使用
- ✅ 类型安全：通过 TypeScript 类型定义支持
- ✅ 性能优化：原生 Web Component，性能优秀

### 导入方式

```tsx
import 'hover-tilt/web-component';
```

这会：
1. 注册 `hover-tilt` Web Component
2. 添加 TypeScript 类型定义
3. 启用 JSX 支持（`<hover-tilt>` 标签）

## 🎨 自定义配置

如果需要修改配置，可以编辑 `app/components/TarotCardDisplay.tsx` 中的 `hover-tilt` 属性：

```tsx
<hover-tilt
  perspective={800}          // 增加透视距离，效果更明显
  maxTilt={20}               // 增加倾斜角度
  scale={1.1}                // 增加缩放比例
  transitionSpeed={150}      // 加快动画速度
  glare={true}
  glareMaxOpacity={0.5}      // 增加光晕透明度
  glareColor="#69d1e9"       // 使用项目主题色
  // ... 其他配置
>
```

## 📚 参考文档

- **官方文档**: https://hover-tilt.simey.me
- **GitHub**: https://github.com/simeydotme/hover-tilt
- **Props 参考**: https://hover-tilt.simey.me/options/props

## 🐛 常见问题

### Q: 效果不显示？
A: 确保：
1. `interactive={true}` 已设置
2. 已导入 `'hover-tilt/web-component'`
3. 浏览器支持 Web Components

### Q: 与现有效果冲突？
A: `hover-tilt` 只影响卡片的 3D 变换，不会影响：
- Shader 中的视觉效果
- CSS 变量系统
- 鼠标位置跟踪

### Q: 如何禁用光晕？
A: 设置 `glare={false}`：

```tsx
<hover-tilt glare={false}>
  {/* 卡片内容 */}
</hover-tilt>
```

## ✨ 效果预览

使用 `hover-tilt` 后，卡片将具有：

1. **3D 倾斜**：鼠标移动时，卡片会跟随倾斜
2. **光晕效果**：鼠标位置会有光晕跟随
3. **缩放反馈**：悬停时轻微放大
4. **平滑动画**：所有效果都有平滑的过渡

这些效果与 Pokemon Cards 的全息效果结合，创造出更加震撼的视觉体验！

