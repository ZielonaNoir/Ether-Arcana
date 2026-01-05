'use client';

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface AshParticlesProps {
  position: THREE.Vector3;
  color: string;
  trigger: boolean;
  onComplete: () => void;
}

const AshParticles: React.FC<AshParticlesProps> = ({ position, trigger, onComplete }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 2000; // 减少粒子数量，更收敛
  const timeRef = useRef(0);

  // Math.random() is safe here as it's in useMemo with empty deps (only runs once)
  const [positions, randomness, lifeData] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const rnd = new Float32Array(count * 3);
    const life = new Float32Array(count);

    // 粒子初始化 - 收敛的分布范围
    for (let i = 0; i < count; i++) {
      // 卡片宽度约 1.2，高度约 2.1 (基于 CARD_WIDTH 和 CARD_HEIGHT)
      // eslint-disable-next-line react-hooks/purity
      pos[i * 3] = (Math.random() - 0.5) * 1.0;     // X: 减小宽度范围
      // eslint-disable-next-line react-hooks/purity
      pos[i * 3 + 1] = (Math.random() - 0.5) * 1.8; // Y: 减小高度范围
      // eslint-disable-next-line react-hooks/purity
      pos[i * 3 + 2] = (Math.random() - 0.5) * 0.2; // Z: 减小深度范围

      // 随机性因子 - 减小扩散
      // eslint-disable-next-line react-hooks/purity
      rnd[i * 3] = (Math.random() - 0.5) * 1.2;     // X 方向扩散 - 减小
      // eslint-disable-next-line react-hooks/purity
      rnd[i * 3 + 1] = Math.random() * 1.0;         // Y 方向上升速度 - 减小
      // eslint-disable-next-line react-hooks/purity
      rnd[i * 3 + 2] = (Math.random() - 0.5) * 1.2; // Z 方向扩散 - 减小

      // eslint-disable-next-line react-hooks/purity
      life[i] = 0.4 + Math.random() * 0.6; // 更稳定的生命周期
    }
    return [pos, rnd, life];
  }, [count]);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uBaseColor: { value: new THREE.Color("#fbbf24") },
    uSmokeColor: { value: new THREE.Color("#334155") },
    uTrigger: { value: 0.0 }
  }), []);

  useFrame((state, delta) => {
    if (!pointsRef.current || !pointsRef.current.material) return;
    const material = pointsRef.current.material as THREE.ShaderMaterial;

    // Safety check for uniforms
    if (!material.uniforms) return;

    if (trigger) {
      timeRef.current += delta * 1.0; // 减慢动画速度

      material.uniforms.uTime.value = timeRef.current;
      material.uniforms.uTrigger.value = 1.0;

      if (timeRef.current > 2.5) { // 缩短持续时间
        onComplete();
      }
    } else {
      material.uniforms.uTrigger.value = 0.0;
      timeRef.current = 0;
    }
  });

  const vertexShader = `
    uniform float uTime;
    uniform float uTrigger;
    attribute vec3 aRandom;
    attribute float aLife;
    
    varying float vLifeRatio;
    varying float vHeat;
    varying vec3 vRandom;

    void main() {
      vec3 pos = position;
      float t = uTime;

      if (uTrigger > 0.5) {
        // 延迟启动 - 基于生命周期
        float delayedT = max(0.0, t - aLife * 0.2);
        
        // 移除上升效果，保持原地
        
        // 旋涡/噪声效果 - 更柔和的火焰卷曲
        float curlFreq = 2.5;
        float curlAmp = delayedT * 0.6;
        pos.x += sin(pos.y * curlFreq + t * 2.0 + aRandom.x * 6.0) * curlAmp * aRandom.x * 0.5;
        pos.z += cos(pos.y * curlFreq + t * 1.8 + aRandom.z * 6.0) * curlAmp * aRandom.z * 0.5;
        
        // 向外扩散 - 保留扩散效果
        pos.x += aRandom.x * delayedT * 0.4;
        pos.z += aRandom.z * delayedT * 0.3;
        
        // 生命比例和热度
        float duration = 1.8;
        vLifeRatio = max(0.0, 1.0 - (delayedT / duration));
        vHeat = max(0.0, 1.0 - delayedT * 0.9);
      } else {
        vLifeRatio = 0.0;
        vHeat = 0.0;
      }

      vRandom = aRandom;

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      
      // 收敛的粒子大小
      float baseSize = 10.0;
      if (uTrigger > 0.5) {
         // 粒子随时间略微变大然后消失
         float sizeMult = mix(0.9, 1.5, 1.0 - vLifeRatio);
         float perspectiveScale = 120.0 / -mvPosition.z; // 减小透视缩放
         gl_PointSize = max(0.0, baseSize * sizeMult * vLifeRatio * perspectiveScale);
      } else {
         gl_PointSize = 0.0;
      }

      gl_Position = projectionMatrix * mvPosition;
    }
  `;

  const fragmentShader = `
    uniform vec3 uBaseColor;
    uniform vec3 uSmokeColor;
    
    varying float vLifeRatio;
    varying float vHeat;

    void main() {
      if (vLifeRatio <= 0.01) discard;

      // 圆形粒子，中心更亮
      vec2 coord = gl_PointCoord - vec2(0.5);
      float dist = length(coord);
      if(dist > 0.5) discard;
      
      // 更柔和的边缘渐变
      float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
      float core = 1.0 - smoothstep(0.0, 0.25, dist);
      
      // 火焰颜色：白色核心 -> 黄色 -> 橙色 -> 红色 -> 烟
      vec3 whiteCore = vec3(1.0, 0.95, 0.8);
      vec3 yellowFlame = vec3(1.0, 0.8, 0.2);
      vec3 orangeFlame = vec3(1.0, 0.4, 0.1);
      vec3 redEmber = vec3(0.8, 0.2, 0.1);
      
      vec3 finalColor;
      if (vHeat > 0.7) {
         // 白色核心
         finalColor = mix(yellowFlame, whiteCore, (vHeat - 0.7) * 3.33);
      } else if (vHeat > 0.4) {
         // 黄色火焰
         finalColor = mix(orangeFlame, yellowFlame, (vHeat - 0.4) * 3.33);
      } else if (vHeat > 0.15) {
         // 橙红色余烬
         finalColor = mix(redEmber, orangeFlame, (vHeat - 0.15) * 4.0);
      } else {
         // 烟雾
         finalColor = mix(uSmokeColor, redEmber, vHeat * 6.67);
      }
      
      // 核心更亮 - 降低强度
      finalColor = mix(finalColor, whiteCore, core * vHeat * 0.3);
      
      // 最终透明度 - 降低整体亮度
      float finalAlpha = alpha * vLifeRatio * (0.6 + vHeat * 0.2);

      gl_FragColor = vec4(finalColor, finalAlpha);
    }
  `;

  if (!trigger) return null;

  return (
    <points ref={pointsRef} position={position}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={positions.length / 3}
        />
        <bufferAttribute
          attach="attributes-aRandom"
          args={[randomness, 3]}
          count={randomness.length / 3}
        />
        <bufferAttribute
          attach="attributes-aLife"
          args={[lifeData, 1]}
          count={lifeData.length}
        />
      </bufferGeometry>
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
      />
    </points>
  );
};

export default AshParticles;

