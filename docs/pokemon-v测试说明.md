# Pokemon V 效果测试说明

## 🧪 测试模式已启用

所有卡片现在都强制使用 **Pokemon V** (`rare holo v`) 效果进行测试。

## 📋 Pokemon V 效果特点

根据 `poke.css` 的实现，Pokemon V 效果包含：

### 1. **基础效果**
- **纯CSS实现**：不需要外部图片资源
- **Grain纹理**：使用 base64 SVG 噪声纹理（`--grain`）
- **垂直彩虹渐变**：0度方向的彩虹条纹
- **133度条形图案**：倾斜的条形纹理
- **径向光晕**：跟随鼠标的光晕效果

### 2. **CSS参数**
```css
--space: 5%
--angle: 133deg
--imgsize: 500px
```

### 3. **混合模式**
- `background-blend-mode: screen, hue, hard-light`
- 主层：screen（屏幕混合）
- 第二层：hue（色相混合）
- 第三层：hard-light（强光混合）

### 4. **滤镜效果**
- `filter: brightness(0.8) contrast(2.95) saturate(0.5)`
- 亮度：0.8
- 对比度：2.95
- 饱和度：0.5

### 5. **背景位置**
- 彩虹渐变：`0% var(--posy)`（垂直跟随鼠标Y）
- 条形图案：`var(--posx) var(--posy)`（跟随鼠标XY）
- 径向光晕：`var(--posx) var(--posy)`（跟随鼠标XY）

---

## 🎯 测试步骤

### 1. 启动应用
```bash
bun run dev
```

### 2. 抽牌测试
- 使用鼠标左键拖拽抽牌
- 松开鼠标后，卡片进入 `REVEALED` 状态
- 所有卡片应该显示相同的 Pokemon V 效果

### 3. 观察效果
- **移动鼠标**：观察光晕是否跟随鼠标移动
- **检查渐变**：观察垂直彩虹渐变是否正确显示
- **检查条形**：观察133度条形图案是否可见
- **检查混合**：观察各图层的混合效果是否正确

### 4. 检查控制台
- 打开浏览器开发者工具
- 查看是否有错误信息
- 检查 shader uniform 值是否正确

---

## 🔍 预期效果

### 视觉效果
1. **彩虹渐变**：垂直方向的彩虹条纹（红→黄→绿→青→蓝→紫）
2. **条形图案**：133度倾斜的条形纹理
3. **径向光晕**：跟随鼠标的圆形光晕
4. **整体色调**：偏暗、高对比度、低饱和度

### 交互效果
1. **鼠标跟随**：光晕和背景图案应该跟随鼠标移动
2. **平滑过渡**：效果应该平滑过渡，没有闪烁
3. **响应速度**：鼠标移动时，效果应该立即响应

---

## 🐛 常见问题排查

### 问题1：效果不显示
- **检查**：shader 是否正确加载
- **检查**：`uRarity` uniform 值是否为 2（Pokemon V）
- **检查**：卡片是否处于 `REVEALED` 状态

### 问题2：光晕不跟随鼠标
- **检查**：`uMx`, `uMy`, `uPosx`, `uPosy` uniform 值是否正确更新
- **检查**：鼠标坐标映射是否正确（0-1范围）

### 问题3：渐变方向不对
- **检查**：角度计算是否正确（0度 = 垂直）
- **检查**：UV坐标映射是否正确

### 问题4：混合效果不对
- **检查**：blend mode 函数实现是否正确
- **检查**：图层顺序是否正确

---

## 📊 调试信息

在 `Experience.tsx` 中，可以添加调试日志：

```typescript
if (status === 'REVEALED' && Math.floor(state.clock.elapsedTime * 60) % 60 === 0) {
  console.log('[Pokemon V Debug]', {
    rarity: materialRef.current.uniforms.uRarity.value, // 应该是 2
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

- [ ] 所有卡片显示相同的 Pokemon V 效果
- [ ] 彩虹渐变垂直显示（0度）
- [ ] 条形图案倾斜显示（133度）
- [ ] 径向光晕跟随鼠标移动
- [ ] 背景图案跟随鼠标移动
- [ ] 混合效果正确（screen, hue, hard-light）
- [ ] 滤镜效果正确（brightness 0.8, contrast 2.95, saturate 0.5）
- [ ] 没有控制台错误
- [ ] 性能良好（60fps）

---

## 🔄 恢复原始分类

测试完成后，取消注释 `getCardRarity` 函数中的原始分类逻辑，并删除测试代码：

```typescript
export function getCardRarity(card: CardData): CardRarity {
  // 删除这行：
  // return 'rare holo v';
  
  // 取消注释原始逻辑
  // ...
}
```

---

## 📝 参考

- **CSS实现**：`poke/poke.css` 第 334-383 行
- **Shader实现**：`app/lib/card-shader.ts` 第 298-396 行
- **分类逻辑**：`app/lib/card-visual-effects.ts` 第 47-90 行

