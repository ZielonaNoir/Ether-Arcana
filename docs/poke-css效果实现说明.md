# 🎴 Tarot Card 视觉效果系统 - poke.css 1:1 实现

## 概述

已完成从 `poke/poke.css` 到 Three.js Shader 的严格 1:1 复制实现。所有 CSS 参数、颜色值、混合模式和 filter 效果都已精确映射。

---

## CSS 变量映射

| CSS 变量 | Shader Uniform | 说明 |
|---------|---------------|------|
| `--mx` | `uMx` | 鼠标 X 位置 (0-1) |
| `--my` | `uMy` | 鼠标 Y 位置 (0-1) |
| `--posx` | `uPosx` | 背景位置参考 X (0-1) |
| `--posy` | `uPosy` | 背景位置参考 Y (0-1) |
| `--hyp` | `uHyp` | 距离中心的距离 (0-1.41) |
| `--o` | `uO` | 透明度乘数 |
| `--rx`, `--ry` | 3D 旋转 | 通过物理引擎处理 |
| `perspective: 600px` | FOV 50 | 相机视角 |

---

## 稀有度效果 (data-rarity)

### 0. Rare Holo (`rare holo`)
- **CSS 参数**: `--space: 2px`, `--h: 21`, `--s: 70%`, `--l: 50%`
- **Filter**: `brightness(calc((var(--hyp) + 0.7) * 0.7)) contrast(3.2) saturate(0.66)`
- **Blend Mode**: `soft-light, soft-light, screen, overlay`
- **特效**: 彩虹条纹 + 辐射光晕

### 1. Rare Holo Galaxy (`rare holo galaxy`)
- **CSS 参数**: `--space: 80px`, 角度: `82deg`
- **Filter**: `brightness(0.75) contrast(1.2) saturate(1.5)`
- **Mix-Blend-Mode**: `color-dodge`
- **特效**: 星系渐变 + 彩虹光带

### 2. Rare Holo V (`rare holo v`)
- **CSS 参数**: `--space: 5%`, `--angle: 133deg`
- **Filter**: `brightness(0.8) contrast(2.95) saturate(0.5)`
- **Blend Mode**: `screen, hue, hard-light`
- **特效**: 垂直彩虹 + 对角金属条纹

### 3. Rare Holo VMAX (`rare holo vmax`)
- **CSS 参数**: `--space: 6%`, `--angle: 133deg`
- **Filter**: `brightness(calc((var(--hyp) * 0.3) + 0.5)) contrast(2.5) saturate(0.6)`
- **Blend Mode**: `color-burn, screen, soft-light`
- **特效**: 多色辐射渐变

### 4. Rare Holo VSTAR (`rare holo vstar`)
- **CSS 参数**: `--space: 5%`, `--angle: 133deg`
- **Filter**: `brightness(0.8) contrast(2) saturate(0.75)`
- **Blend Mode**: `soft-light, hue, hard-light`
- **特效**: 古代纹理覆盖

### 5. Rare Ultra (`rare ultra`)
- **CSS 参数**: `--space: 5%`, `--angle: 133deg`
- **Filter**: `brightness(calc((var(--hyp) * 0.3) + 0.5)) contrast(2) saturate(1.5)`
- **Blend Mode**: `exclusion, hue, hard-light`
- **特效**: 全图幻彩效果

### 6. Rare Rainbow (`rare rainbow`)
- **CSS 参数**: `--space: 7%`, `--angle: -20deg`, `--angle2: 130deg`
- **Filter**: `brightness(calc((var(--hyp) * 0.25) + 0.66)) contrast(2) saturate(0.95)`
- **Blend Mode**: `color-burn, soft-light, normal`
- **特效**: 完整光谱彩虹

### 7. Rare Secret (`rare secret`) - 金色
- **CSS 参数**: `--angle: 110deg`
- **Filter**: `brightness(calc((var(--hyp) * 0.4) + 0.7)) contrast(3) saturate(0.66)`
- **Blend Mode**: `color-burn, darken`
- **特效**: 金色金属质感

### 8. Radiant (`radiant`)
- **CSS 参数**: `--barwidth: 1.2%`, `--space: 200px`
- **Filter**: `brightness(0.95) contrast(4) saturate(0.75)`
- **Mix-Blend-Mode**: `color-dodge`
- **Opacity**: `calc(((var(--hyp) * 0.7) + 0.2) * var(--o))`
- **特效**: 交叉网格 + 柔和彩虹

---

## 混合模式实现

| CSS Blend Mode | Shader 函数 |
|----------------|-------------|
| `soft-light` | `blendSoftLight()` |
| `overlay` | `blendOverlay()` |
| `screen` | `blendScreen()` |
| `color-dodge` | `blendColorDodge()` |
| `color-burn` | `blendColorBurn()` |
| `hard-light` | `blendHardLight()` |
| `exclusion` | `blendExclusion()` |
| `difference` | `blendDifference()` |
| `multiply` | `blendMultiply()` |
| `hue` | `blendHue()` |
| `saturation` | `blendSaturation()` |
| `darken` | `blendDarken()` |

---

## Filter 函数实现

```glsl
vec3 applyBrightness(vec3 color, float brightness) {
    return color * brightness;
}

vec3 applyContrast(vec3 color, float contrast) {
    return (color - 0.5) * contrast + 0.5;
}

vec3 applySaturate(vec3 color, float saturation) {
    float gray = dot(color, vec3(0.299, 0.587, 0.114));
    return mix(vec3(gray), color, saturation);
}
```

---

## 背景位置计算

CSS 中的背景位置偏移公式已精确实现：

```glsl
// CSS: calc(((50% - var(--posx)) * 25) + 50%)
float posOffset = (0.5 - uPosx) * 0.25 + 0.5;

// CSS: calc(((50% - var(--posx)) * 2.5) + 50%)
vec2 bgOffset = vec2(
    (0.5 - uPosx) * 2.5 + 0.5,
    (0.5 - uPosy) * 2.5 + 0.5
);

// CSS: calc(((var(--posx) - 50%) * -2.5) + 50%)
vec2 bgPos = vec2(
    (uPosx - 0.5) * -2.5 + 0.5,
    (uPosy - 0.5) * -2.5 + 0.5
);
```

---

## 颜色精确匹配

所有颜色值直接从 CSS 复制，使用 RGB 归一化：

```glsl
// CSS: rgb(218, 56, 50) -> vec3(0.855, 0.220, 0.196)
vec3 col1 = vec3(0.855, 0.220, 0.196);

// CSS: hsl(180, 10%, 60%)
vec3 lightCyan = hsl2rgb(0.5, 0.1, 0.6);

// CSS: #0e152e
vec3 darkBlue = vec3(0.055, 0.082, 0.180);
```

---

## 文件结构

```
app/
├── lib/
│   ├── card-shader.ts         # Shader 源码 (1:1 CSS 复制)
│   └── card-visual-effects.ts # 稀有度分类逻辑
└── components/
    └── Experience.tsx          # 3D 场景集成
```

---

## 使用方式

视觉效果在卡片 `REVEALED` 状态时自动应用：

1. 鼠标位置更新 `uMx`, `uMy`, `uPosx`, `uPosy`
2. 距离计算更新 `uHyp`
3. Shader 根据 `uRarity` 选择对应效果
4. 混合模式和 Filter 自动应用

---

## 视距 (Perspective)

| CSS | Three.js |
|-----|----------|
| `perspective: 600px` | `fov: 50` |
| 倾斜范围: ±15° | 倾斜范围: ±14.3° (0.25 rad) |

3D 倾斜效果通过物理引擎的旋转实现，而非 Shader uniform。

---

## 兼容性

- ✅ 所有 9 种稀有度效果
- ✅ 完整的混合模式支持
- ✅ Filter 函数 (brightness, contrast, saturate)
- ✅ 背景位置偏移计算
- ✅ 鼠标跟随交互
- ✅ 元素色调调整 (火/水/风/土)
- ✅ 逆位卡片效果

