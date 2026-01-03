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
  const count = 3000; // Optimized particle count
  const timeRef = useRef(0);

  // Math.random() is safe here as it's in useMemo with empty deps (only runs once)
  const [positions, randomness, lifeData] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const rnd = new Float32Array(count * 3);
    const life = new Float32Array(count);
    
    // 粒子初始化需要随机数，这是预期的行为
    for (let i = 0; i < count; i++) {
      // eslint-disable-next-line react-hooks/purity
      pos[i * 3] = (Math.random() - 0.5) * 2.0; 
      // eslint-disable-next-line react-hooks/purity
      pos[i * 3 + 1] = (Math.random() - 0.5) * 3.5; 
      // eslint-disable-next-line react-hooks/purity
      pos[i * 3 + 2] = (Math.random() - 0.5) * 0.1; 

      // eslint-disable-next-line react-hooks/purity
      rnd[i * 3] = (Math.random() - 0.5); 
      // eslint-disable-next-line react-hooks/purity
      rnd[i * 3 + 1] = Math.random();     
      // eslint-disable-next-line react-hooks/purity
      rnd[i * 3 + 2] = (Math.random() - 0.5); 
      
      // eslint-disable-next-line react-hooks/purity
      life[i] = 0.5 + Math.random() * 0.5;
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
      timeRef.current += delta * 1.5;
      
      material.uniforms.uTime.value = timeRef.current;
      material.uniforms.uTrigger.value = 1.0;

      if (timeRef.current > 3.0) {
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
        // Lift
        float lift = pow(t, 1.2) * (1.5 + aRandom.y);
        pos.y += lift;

        // Curl / Noise
        float curlFreq = 2.0;
        float curlAmp = t * 0.5;
        pos.x += sin(pos.y * curlFreq + t * 2.0 + aRandom.x * 10.0) * curlAmp * 0.5;
        pos.z += cos(pos.y * curlFreq + t * 1.5 + aRandom.z * 10.0) * curlAmp * 0.5;
        
        // Expansion
        pos += normal * sin(t * 3.14) * 0.2 * (1.0 - step(0.5, t)); 
        
        vLifeRatio = 1.0 - (t / 2.5);
        vHeat = max(0.0, 1.0 - t * 1.2);
      } else {
        vLifeRatio = 0.0;
        vHeat = 0.0;
      }

      vRandom = aRandom;

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      
      float baseSize = 8.0;
      if (uTrigger > 0.5) {
         float sizeMult = mix(1.0, 4.0, 1.0 - vLifeRatio); 
         gl_PointSize = (baseSize * sizeMult * vLifeRatio) / -mvPosition.z; // Perspective scaling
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

      vec2 coord = gl_PointCoord - vec2(0.5);
      float dist = length(coord);
      if(dist > 0.5) discard;
      
      float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
      
      vec3 finalColor;
      if (vHeat > 0.5) {
         finalColor = mix(uBaseColor, vec3(1.0), (vHeat - 0.5) * 2.0);
      } else {
         finalColor = mix(uSmokeColor, uBaseColor, vHeat * 2.0);
      }

      gl_FragColor = vec4(finalColor, alpha * vLifeRatio);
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

