# Trainer Gallery Holofoil 效果测试说明

## 🧪 测试模式已启用

所有卡片现在都强制使用 **Trainer Gallery Holofoil** (`rare holo gallery`) 效果进行测试。

## 📋 Trainer Gallery 效果特点

根据 `poke.css` 的实现，Trainer Gallery Holofoil 效果包含：

### 1. **基础效果**
- **纯CSS实现**：不需要外部图片资源
- **-22度彩虹渐变**：倾斜的彩虹条纹
- **椭圆径向光晕**：跟随鼠标的椭圆光晕效果（在 `:after` 伪元素中）

### 2. **CSS参数**
```css
--space: 5%
--angle: -22deg
--imgsize: 200% 400%
```

### 3. **混合模式**
- 主层：`background-blend-mode: color-dodge`（颜色减淡）
- `:after` 层：`mix-blend-mode: hard-light`（强光混合）

### 4. **滤镜效果**
- 主层：`filter: brightness(calc((var(--hyp) * 0.3) + 0.6)) contrast(2.3) saturate(1.1)`
  - 亮度：根据鼠标距离动态调整（0.6-0.9）
  - 对比度：2.3
  - 饱和度：1.1
- `:after` 层：`filter: brightness(calc((var(--hyp) * 0.2) + 0.4)) contrast(0.85) saturate(1.1)`
  - 亮度：根据鼠标距离动态调整（0.4-0.6）
  - 对比度：0.85
  - 饱和度：1.1

### 5. **背景位置**
- 主渐变：`0% calc(var(--posy) * 1)`（垂直跟随鼠标Y）
- 第二层：`var(--posx) var(--posy)`（跟随鼠标XY）
- 径向光晕：`calc(((var(--mx)) * 0.5) + 25%) calc(((var(--my)) * 0.5) + 25%)`（偏移位置）

### 6. **遮罩区域**
- `clip-path: inset(2.8% 4% round 2.55% / 1.5%)`
- 圆角遮罩，边缘有圆角效果

### 7. **彩虹颜色**
```css
rgba(174, 102, 202, 0.75)  // 紫色
rgba(228, 77, 72, 0.75)    // 红色
rgba(216, 197, 55, 0.75)   // 黄色
rgba(124, 201, 62, 0.75)   // 绿色
rgba(80, 177, 170, 0.75)   // 青色
rgba(136, 160, 255, 0.75)  // 蓝色
rgba(176, 105, 204, 0.75)  // 紫色
```

---

## 🎯 测试步骤

### 1. 启动应用
```bash
bun run dev
```

### 2. 抽牌测试
- 使用鼠标左键拖拽抽牌
- 松开鼠标后，卡片进入 `REVEALED` 状态
- 所有卡片应该显示相同的 Trainer Gallery 效果

### 3. 观察效果
- **移动鼠标**：观察光晕是否跟随鼠标移动（注意：光晕位置有偏移）
- **检查渐变**：观察 -22度彩虹渐变是否正确显示
- **检查椭圆光晕**：观察椭圆形状的光晕效果
- **检查混合**：观察 color-dodge 和 hard-light 混合效果
- **检查圆角**：观察遮罩边缘是否有圆角效果

### 4. 检查控制台
- 打开浏览器开发者工具
- 查看是否有错误信息
- 检查 shader uniform 值是否正确

---

## 🔍 预期效果

### 视觉效果
1. **彩虹渐变**：-22度倾斜的彩虹条纹（7种颜色循环）
2. **椭圆光晕**：跟随鼠标的椭圆形状光晕（位置偏移到 25% + 鼠标位置 * 0.5）
3. **圆角遮罩**：边缘有圆角的遮罩区域
4. **整体色调**：中等亮度、高对比度、正常饱和度

### 交互效果
1. **鼠标跟随**：光晕和背景图案应该跟随鼠标移动
2. **动态亮度**：根据鼠标距离中心的距离动态调整亮度
3. **平滑过渡**：效果应该平滑过渡，没有闪烁
4. **响应速度**：鼠标移动时，效果应该立即响应

---

## 🐛 常见问题排查

### 问题1：效果不显示
- **检查**：shader 是否正确加载
- **检查**：`uRarity` uniform 值是否为 9（Trainer Gallery）
- **检查**：卡片是否处于 `REVEALED` 状态

### 问题2：光晕位置不对
- **检查**：光晕中心计算是否正确
  - 应该是：`mx * 0.5 + 0.25, my * 0.5 + 0.25`
- **检查**：椭圆形状是否正确（Y轴压缩为0.5）

### 问题3：渐变角度不对
- **检查**：角度计算是否正确（-22度 = 向上倾斜）
- **检查**：UV坐标映射是否正确

### 问题4：混合效果不对
- **检查**：color-dodge 和 hard-light blend mode 函数实现是否正确
- **检查**：图层顺序是否正确（主层 + :after层）

### 问题5：圆角遮罩不显示
- **检查**：clip-path 是否正确实现
- **检查**：遮罩区域是否正确（inset 2.8% 4%）

---

## 📊 调试信息

在 `Experience.tsx` 中，可以添加调试日志：

```typescript
if (status === 'REVEALED' && Math.floor(state.clock.elapsedTime * 60) % 60 === 0) {
  console.log('[Trainer Gallery Debug]', {
    rarity: materialRef.current.uniforms.uRarity.value, // 应该是 9
    mx: normalizedMouseX.toFixed(3),
    my: normalizedMouseY.toFixed(3),
    posx: normalizedMouseX.toFixed(3),
    posy: normalizedMouseY.toFixed(3),
    hyp: hyp.toFixed(3),
    o: materialRef.current.uniforms.uO.value
  });
}
```

---

## ✅ 测试检查清单

- [ ] 所有卡片显示相同的 Trainer Gallery 效果
- [ ] 彩虹渐变 -22度倾斜显示
- [ ] 椭圆光晕跟随鼠标移动（位置偏移）
- [ ] 背景图案跟随鼠标移动
- [ ] 混合效果正确（color-dodge, hard-light）
- [ ] 滤镜效果正确（动态亮度、对比度、饱和度）
- [ ] 圆角遮罩正确显示
- [ ] 没有控制台错误
- [ ] 性能良好（60fps）

---

## 🔄 恢复原始分类

测试完成后，取消注释 `getCardRarity` 函数中的原始分类逻辑，并删除测试代码：

```typescript
export function getCardRarity(card: CardData): CardRarity {
  // 删除这行：
  // return 'rare holo gallery';
  
  // 取消注释原始逻辑
  // ...
}
```

---

## 📝 参考

- **CSS实现**：`poke/poke.css` 第 863-906 行
- **Shader实现**：`app/lib/card-shader.ts` 第 737-800 行（需要检查）
- **分类逻辑**：`app/lib/card-visual-effects.ts` 第 47-90 行

---

## 🎨 视觉效果对比

### Trainer Gallery vs Pokemon V

| 特性 | Trainer Gallery | Pokemon V |
|------|----------------|-----------|
| 渐变角度 | -22度 | 0度（垂直） |
| 光晕形状 | 椭圆 | 圆形 |
| 光晕位置 | 偏移（25% + 鼠标*0.5） | 直接跟随鼠标 |
| 混合模式 | color-dodge + hard-light | screen + hue + hard-light |
| 遮罩 | 圆角遮罩 | 矩形遮罩 |
| 亮度 | 动态（0.6-0.9） | 固定（0.8） |

