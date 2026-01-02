# 直接使用 poke.css 说明

## ✅ 已更新

现在项目**直接使用** `poke/poke.css`，而不是维护两套代码。

## 📁 文件结构

### 1. **CSS 文件**
- **`poke/poke.css`** - 原始 Pokemon Cards CSS 效果（直接使用）
- **`app/styles/card-effects.css`** - 已废弃（可以删除）

### 2. **导入位置**
- **`app/layout.tsx`** - 全局导入 `poke/poke.css`

```tsx
import "../poke/poke.css";
```

## 🎨 使用方式

### 2D 展示组件（TarotCardDisplay）

**直接使用 CSS 类名和结构**：

```tsx
<div className="card">
  <div className="card__translater">
    <div className="card__rotator">
      <div className="card__back">
        {/* 卡片背面 */}
      </div>
      <div className="card__front">
        {/* 卡片正面 */}
        <div className="card__shine" />  {/* 视觉效果层 */}
        <div className="card__glare" />  {/* 光晕层 */}
      </div>
    </div>
  </div>
</div>
```

### 3D 场景组件（Experience）

**仍然使用 Shader**，因为 WebGL 无法直接使用 CSS：

- `app/lib/card-shader.ts` - GLSL shader 实现
- 模拟 `poke.css` 的效果，但运行在 GPU 上

## 🔧 CSS 变量映射

`poke.css` 使用以下 CSS 变量，需要在 JavaScript 中动态设置：

```css
:root {
  --mx: 50%;      /* 鼠标 X 位置 (0%-100%) */
  --my: 50%;      /* 鼠标 Y 位置 (0%-100%) */
  --posx: 50%;    /* 背景位置 X */
  --posy: 50%;    /* 背景位置 Y */
  --hyp: 0;       /* 距离中心距离 */
  --o: 0;         /* 透明度 */
  --rx: 0deg;     /* 旋转 X */
  --ry: 0deg;     /* 旋转 Y */
}
```

在 `TarotCardDisplay` 中，这些变量通过 `style` 属性设置：

```tsx
style={{
  '--mx': `${mousePosRef.current.x * 100}%`,
  '--my': `${mousePosRef.current.y * 100}%`,
  '--posx': `${mousePosRef.current.x * 100}%`,
  '--posy': `${mousePosRef.current.y * 100}%`,
  '--hyp': hyp.toString(),
  '--o': isHovering ? '1' : '0.6',
} as React.CSSProperties}
```

## 📋 数据结构要求

`poke.css` 使用 `data-rarity` 属性来选择效果：

```tsx
<div 
  className="card"
  data-rarity="rare holo gallery"  // 对应保留的效果
  data-effect="fire"              // 元素效果
  data-orientation="upright"      // 正位/逆位
>
```

这些属性由 `getCardDataAttributes()` 函数生成。

## 🎯 优势

### ✅ 直接使用 poke.css 的好处

1. **无需维护两套代码** - 不需要在 `card-effects.css` 中重新实现
2. **效果完全一致** - 直接使用原始 CSS，效果 100% 匹配
3. **易于更新** - 如果 `poke.css` 更新，直接替换文件即可
4. **性能更好** - CSS 由浏览器原生渲染，性能优秀

### ⚠️ 注意事项

1. **3D 场景仍需 Shader** - WebGL 无法直接使用 CSS，所以 3D 场景中的卡片仍然使用 shader 实现
2. **CSS 变量必须正确设置** - 确保所有 CSS 变量都正确映射
3. **类名结构必须匹配** - 必须使用 `card__translater`、`card__rotator`、`card__front`、`card__back` 等类名

## 🔍 效果对应关系

| 效果名称 | data-rarity 值 | CSS 选择器 |
|---------|---------------|-----------|
| GALAXY HOLO | `rare holo galaxy` | `.card[data-rarity="rare holo galaxy"]` |
| Holofoil Amazing Rare | `rare rainbow` | `.card[data-rarity^="rare rainbow"]` |
| radiant holofoil | `radiant` | `.card[data-rarity*="radiant"]` |
| Trainer Gallery | `rare holo gallery` | `.card[data-rarity="rare holo"][data-gallery="true"]` |
| Pokemon V | `rare holo v` | `.card[data-rarity*="rare holo v"]` |
| Pokemon V(Full Art) | `rare ultra` | `.card[data-rarity="rare ultra"]` |
| VMAX | `rare holo vmax` | `.card[data-rarity="rare holo vmax"]` |
| VStar | `rare holo vstar` | `.card[data-rarity="rare holo vstar"]` |

## 🐛 调试

如果效果不显示，检查：

1. **CSS 是否加载** - 检查浏览器开发者工具的 Network 标签
2. **CSS 变量是否正确** - 检查元素的计算样式
3. **data 属性是否正确** - 检查 DOM 元素的 `data-rarity` 等属性
4. **类名是否匹配** - 确保使用了 `card__shine`、`card__glare` 等类名

## 📝 下一步

- ✅ 2D 展示已直接使用 `poke.css`
- ⚠️ 3D 场景仍使用 shader（WebGL 限制）
- 🔄 可以考虑在 3D 场景中使用 HTML overlay 来应用 CSS 效果（如果性能允许）

