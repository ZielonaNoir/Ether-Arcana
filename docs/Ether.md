好的，既然决定采用 **Bun** 作为运行时和包管理器，并锁定 **Next.js 16.1.1**（一个追求极致性能与现代架构的版本），我们的项目 **"Ether / 幻境"** 将获得更快的冷启动速度和更简洁的目录结构。

以下是为你更新后的 **《Ether / 幻境：Next.js 16 开发维护手册》**。

---

# 🌌 Ether / 幻境：Next.js 16.1.1 + Bun 开发维护手册

## 1. 环境初始化 (Environment Setup)

使用 Bun 快速构建 Next.js 16 容器。Next.js 16 采用 App Router 架构，将业务逻辑集中在 `app/` 目录下。

```bash
# 使用 Bun 创建 Next.js 项目
bunx create-next-app@latest ether-tarot

# 进入项目并安装核心依赖
bun add @react-three/fiber @react-three/drei three @mediapipe/tasks-vision
bun add -D tailwindcss postcss autoprefixer @types/three

```

---

## 2. Next.js 16 项目架构 (Project Structure)

Next.js 16 采用 App Router，推荐将组件、自定义 Hooks 等放在 `app/` 目录下，使用 React Server Components 和 Client Components 区分服务端与客户端逻辑。

```bash
.
├── app/                  # Next.js App Router 核心目录
│   ├── components/       # 客户端组件（需 'use client'）
│   │   ├── Experience.tsx      # 3D 场景主逻辑
│   │   ├── VisionController.tsx # MediaPipe 手势控制
│   │   └── AshParticles.tsx     # 粒子化特效
│   ├── lib/              # 工具函数与常量
│   │   └── constants.ts  # 塔罗牌数据、配置
│   ├── page.tsx          # 主页面（App Router）
│   ├── layout.tsx        # 根布局
│   └── globals.css       # 全局样式
├── public/               # 高清塔罗牌组、牌背纹理
├── app/api/              # API 路由 (Gemini API, TTS)
├── types/                # TypeScript 类型定义
├── bun.lockb
└── next.config.ts        # Next.js 配置

```

---

## 3. 核心功能维护：手势与 3D 联动逻辑

### 3.1 手势状态机 (Gesture State Machine)

在 Next.js 16 中，我们将修改了上百次的交互逻辑封装在 `app/components/VisionController.tsx` 中，使用 React Hooks 管理状态。

```typescript
// app/components/VisionController.tsx
'use client';

export const VisionController = () => {
  const [gestureState, setGestureState] = useState<'IDLE' | 'OPEN' | 'PINCH' | 'FIST'>('IDLE')
  
  // 处理 MediaPipe 返回的坐标
  const updateGesture = (landmarks: any) => {
    // 逻辑：判断食指与大拇指距离 -> PINCH
    // 逻辑：判断手掌展开度 -> OPEN
    // ... 这里承载你打磨出的核心判断算法
  }

  return { gestureState, updateGesture }
}

```

### 3.2 灰烬粒子化特效 (Ashes Logic)

利用 Next.js 16 的高效渲染和 React Three Fiber，我们将"确认抽牌"后的粒子化逻辑写在 `app/components/AshParticles.tsx` 中。

* **采样逻辑：** 将选中的 `Texture` 映射到 `BufferAttribute`。
* **物理模拟：** 每一帧根据 `uTime` 计算粒子的上升与湍流。

---

## 4. 关键技术点记录 (Dev Logs)

> [!IMPORTANT]
> **版本维护要点：**
> 1. **权限降级：** 必须在 `useEffect` 阶段进行 `getUserMedia` 检测。若 Bun 环境下的预览出现相机占用，需提供手动释放逻辑。
> 2. **粒子性能：** 针对 Next.js 16，利用 `requestIdleCallback` 处理粒子初始化，避免抽牌瞬间产生的视觉掉帧。
> 3. **高清图源：** 优先尝试加载本地 `/public/cards/*.webp`（建议转码 WebP 提升加载速度），失败后通过 `try-catch` 降级至远程高清 CDN。
> 4. **Client Components：** 所有使用 Three.js、MediaPipe 或需要浏览器 API 的组件必须添加 `'use client'` 指令。
> 5. **React 19 兼容：** Next.js 16.1.1 使用 React 19.2.3，注意 Hooks 和状态管理的最佳实践。

---

## 5. 待办与扩展 (Roadmap)

* [ ] **多模态接入：** 利用 Next.js API Routes 代理 Gemini 1.5 Pro，处理手势视频流的直接解读（实验性）。
* [ ] **情绪 TTS 同步：** 在 `app/api/tts/route.ts` 中实现音频流切片分发，让声音在文字浮现时同步响起。
* [x] **分账系统：** 接入基于 Next.js API Routes 的简易支付回调验证。✅ 已完成

---
