'use client';

import React, { useRef, useState, Suspense, useLayoutEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree, extend } from '@react-three/fiber';
import { Text, useTexture, shaderMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { Gesture, HandInputState, CardData, DrawResult } from '../../types';
import { FULL_DECK, CARD_BACK_URL } from '../lib/constants';
import AshParticles from './AshParticles';

interface ExperienceProps {
    inputState: React.MutableRefObject<HandInputState>;
    onCardDraw: (result: DrawResult) => void;
    drawnIds: Set<number>;
    ProgressTracker?: React.ComponentType;
    disabled?: boolean;
}

// ------------------------------------------------------------------
// Custom Shader Material for Card Back (Glow & Particles)
// ------------------------------------------------------------------

const CardBackShaderMaterial = shaderMaterial(
    {
        uTexture: new THREE.Texture(),
        uTime: 0,
        uState: 0, // 0: Idle, 1: Hover, 2: Active
        uColor: new THREE.Color('#fbbf24'),
    },
    // Vertex Shader
    `
    varying vec2 vUv;
    varying vec3 vPosition;
    uniform float uTime;
    uniform float uState;

    void main() {
      vUv = uv;
      vec3 pos = position;
      
      // Removed breathing effect on hover to keep it clean
      // Position is handled by React Three Fiber logic
      
      vPosition = pos;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
    // Fragment Shader
    `
    uniform sampler2D uTexture;
    uniform float uTime;
    uniform float uState; // 0.0, 1.0, or 2.0
    uniform vec3 uColor;
    varying vec2 vUv;

    // Pseudo-random function
    float random(vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
    }

    void main() {
      vec4 texColor = texture2D(uTexture, vUv);
      
      // 移除所有闪烁特效，只显示原始纹理
      vec3 finalColor = texColor.rgb;

      gl_FragColor = vec4(finalColor, texColor.a);
    }
  `
);

extend({ CardBackShaderMaterial });

// Type definitions for JSX
// Augment @react-three/fiber ThreeElements interface for R3F v8+ support
declare module '@react-three/fiber' {
    interface ThreeElements {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        cardBackShaderMaterial: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        cardVisualEffectMaterial: any;
    }
}

// Global JSX augmentation for custom shader materials
/* eslint-disable @typescript-eslint/no-namespace */
declare global {
    namespace JSX {
        interface IntrinsicElements {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            cardBackShaderMaterial: any;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            cardVisualEffectMaterial: any;
        }
    }
}
/* eslint-enable @typescript-eslint/no-namespace */

// Wrapper to load texture and supply to shader
const ReactiveCardBackMaterial = ({ state }: { state: number }) => {
    const texture = useTexture(CARD_BACK_URL);
    const materialRef = useRef<THREE.ShaderMaterial>(null);

    useFrame((_rootState, delta) => {
        if (materialRef.current) {
            materialRef.current.uniforms.uTime.value += delta;
            materialRef.current.uniforms.uState.value = THREE.MathUtils.lerp(
                materialRef.current.uniforms.uState.value,
                state,
                delta * 5
            );
        }
    });

    return (
        <cardBackShaderMaterial
            ref={materialRef}
            uTexture={texture}
            transparent
        />
    );
}

// ------------------------------------------------------------------
// Safe Texture Components
// ------------------------------------------------------------------

// Simple Error Boundary for Texture Loading
class TextureErrorBoundary extends React.Component<{ fallback: React.ReactNode, children: React.ReactNode }, { hasError: boolean }> {
    state = { hasError: false };
    static getDerivedStateFromError() { return { hasError: true }; }
    render() {
        if (this.state.hasError) return this.props.fallback;
        return this.props.children;
    }
}

const TextureMaterial = ({ url, opacity = 1, transparent = false, side = THREE.FrontSide }: { url: string, opacity?: number, transparent?: boolean, side?: THREE.Side }) => {
    const texture = useTexture(url);

    useLayoutEffect(() => {
        if (texture) {
            // Texture is ready
        }
    }, [texture]);

    return <meshBasicMaterial map={texture} transparent={transparent} opacity={opacity} side={side} toneMapped={false} />;
};

const FallbackMaterial = ({ color = "#1e293b", opacity = 1 }) => (
    <meshStandardMaterial color={color} transparent opacity={opacity} />
);

const SafeTextureLayer = ({ url, side = THREE.FrontSide }: { url: string, side?: THREE.Side }) => {
    return (
        <TextureErrorBoundary fallback={<FallbackMaterial color="#94a3b8" />}>
            <Suspense fallback={<FallbackMaterial color="#94a3b8" />}>
                <TextureMaterial url={url} side={side} />
            </Suspense>
        </TextureErrorBoundary>
    )
}

// ------------------------------------------------------------------
// Safe Text Component
// ------------------------------------------------------------------
const SafeText = (props: React.ComponentProps<typeof Text>) => {
    return (
        <Suspense fallback={null}>
            <Text
                font="https://fonts.gstatic.com/s/cinzel/v11/8vIJ7ww63mVu7gt78Uk.woff"
                {...props}
            >
                {props.children}
            </Text>
        </Suspense>
    )
}

// ------------------------------------------------------------------
// Card Mesh (Generic)
// ------------------------------------------------------------------
const CardMesh = ({
    textureUrl,
    position,
    rotation,
    scale = 1,
    opacity = 1,
    dim = false,
    state = 0 // 0: Idle, 1: Hover, 2: Active
}: {
    textureUrl: string,
    position?: [number, number, number],
    rotation?: [number, number, number],
    scale?: number,
    opacity?: number,
    dim?: boolean,
    state?: number
}) => {
    return (
        <group position={position ? new THREE.Vector3(...position) : undefined} rotation={rotation ? new THREE.Euler(...rotation) : undefined} scale={scale}>
            <mesh castShadow receiveShadow>
                <boxGeometry args={[2, 3.5, 0.05]} />
                <meshStandardMaterial color={dim ? "#0f172a" : "#1e293b"} roughness={0.6} metalness={0.1} transparent opacity={opacity} />
            </mesh>

            {/* Back (Visible initially in deck) */}
            <mesh position={[0, 0, 0.03]} name="card-back-mesh">
                <planeGeometry args={[1.9, 3.4]} />
                {dim ? (
                    <meshBasicMaterial color="#000000" transparent opacity={0.7} />
                ) : (
                    <Suspense fallback={<FallbackMaterial color="#172554" />}>
                        <ReactiveCardBackMaterial state={state} />
                    </Suspense>
                )}
            </mesh>

            {/* Face (Visible when rotated 180 deg Y) */}
            <mesh position={[0, 0, -0.03]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[1.9, 3.4]} />
                {dim ? (
                    <meshBasicMaterial color="#000000" transparent opacity={0.7} />
                ) : (
                    <SafeTextureLayer url={textureUrl} side={THREE.FrontSide} />
                )}
            </mesh>
        </group>
    );
};

// ------------------------------------------------------------------
// Visual Deck (Top Banner - Infinite Scroll Right to Left)
// ------------------------------------------------------------------
const VisualDeck = () => {
    const groupRef = useRef<THREE.Group>(null);
    // Use the Full Deck for the visual loop for maximum variety
    const cards = useMemo(() => FULL_DECK, []);
    const spacing = 1.4;
    const speed = 1.0;

    // Use full deck length
    const count = cards.length;

    useFrame((state) => {
        if (!groupRef.current) return;
        const time = state.clock.getElapsedTime();
        const totalWidth = count * spacing;

        groupRef.current.children.forEach((child, i) => {
            // Scroll Right to Left
            const rawX = (i * spacing) - (time * speed);
            const normalizedX = ((rawX % totalWidth) + totalWidth) % totalWidth;
            const finalX = normalizedX - (totalWidth / 2);

            child.position.x = finalX;

            // Apply consistent animation style with InteractiveDeck
            // InteractiveDeck uses: y = -1.5 + Math.sin(time * 0.5 + i) * 0.2
            // We use 0 as base relative Y because the group is at y=3.2
            child.position.y = Math.sin(time * 0.5 + i) * 0.2;

            // Rotation animation (same as bottom deck)
            child.rotation.y = Math.sin(time * 0.2 + i) * 0.1;
            child.rotation.z = Math.cos(time * 0.3 + i) * 0.05;

            // Simple frustum culling: Only visible within ~15 units of center
            const isVisible = Math.abs(finalX) < 15;
            child.visible = isVisible;
        });
    });

    return (
        <group ref={groupRef} position={[0, 3.2, -5]} rotation={[0.2, 0, 0]}>
            {cards.map((card, i) => {
                return (
                    <group key={i}>
                        <CardMesh
                            textureUrl={card.image}
                            scale={0.5}
                            opacity={0.6}
                            rotation={[0, Math.PI, 0]}
                            state={0} // Idle for visual deck
                        />
                    </group>
                );
            })}
        </group>
    );
};

// ------------------------------------------------------------------
// Interactive Deck (Bottom Scroll - Input Source)
// ------------------------------------------------------------------
const DECK_COUNT = 78; // Full Deck Size
const SPACING = 1.6; // WIDER spacing for better visibility
// Visible bounds need to cover the screen width plus buffer
const VISIBLE_BOUNDS = 16;

interface InteractiveDeckProps {
    inputState: React.MutableRefObject<HandInputState>;
    onCardSelect: (pos: THREE.Vector3, index: number) => void;
    hiddenIndex: number | null;
    isLocked: boolean;
    removedIndices: Set<number>;
}

const InteractiveDeck = ({ inputState, onCardSelect, hiddenIndex, isLocked, removedIndices }: InteractiveDeckProps) => {
    const groupRef = useRef<THREE.Group>(null);
    const scrollPosRef = useRef(0);
    // Velocity Ref for Inertia
    const velocityRef = useRef(0);
    const [hoveredIndex, setHoveredIndex] = useState<number>(-1);

    const { camera } = useThree();

    // Memoize the sorted removed array to avoid recalculation every frame inside loop
    const removedArray = useMemo(() => Array.from(removedIndices).sort((a, b) => a - b), [removedIndices]);

    useFrame((state, delta) => {
        if (!groupRef.current) return;
        const input = inputState.current;

        // Raycast logic
        const vec = new THREE.Vector3();
        const ix = isNaN(input.x) ? 0.5 : input.x;
        const iy = isNaN(input.y) ? 0.5 : input.y;
        vec.set((ix * 2) - 1, -(iy * 2) + 1, 0.5);
        vec.unproject(camera);
        vec.sub(camera.position).normalize();

        const cardDepth = -4;
        const distToPlane = (cardDepth - camera.position.z) / vec.z;
        const cursorWorldPos = camera.position.clone().add(vec.multiplyScalar(distToPlane));

        let foundHover = -1;
        const totalWidth = DECK_COUNT * SPACING;

        // --- PHYSICS BASED SCROLL LOGIC ---
        let targetSpeed = 0.5; // Default slow drift

        if (input.isActive && !isNaN(input.x)) {
            // Raw distance from center (-0.5 to 0.5)
            const rawDist = input.x - 0.5;
            const absDist = Math.abs(rawDist);
            const deadzone = 0.05;

            if (absDist < deadzone) {
                targetSpeed = 0;
            } else {
                const t = (absDist - deadzone) / (0.5 - deadzone);
                const curve = Math.pow(t, 3);
                const maxSpeed = 60; // Increased max speed for larger deck
                targetSpeed = Math.sign(rawDist) * curve * maxSpeed;
            }
        }

        // Apply Momentum / Inertia
        const inertiaFactor = targetSpeed === 0 ? 2.0 : 6.0;

        if (isLocked || foundHover !== -1) {
            velocityRef.current = THREE.MathUtils.lerp(velocityRef.current, 0, delta * 10);
        } else {
            velocityRef.current = THREE.MathUtils.lerp(velocityRef.current, targetSpeed, delta * inertiaFactor);
        }
        // ----------------------------------

        // 1. Calculate Hover & Update Positions
        groupRef.current.children.forEach((child, i) => {
            const isRemoved = removedIndices.has(i);
            const isHidden = (i === hiddenIndex) && !isRemoved;

            // RECYCLE LOGIC:
            // Calculate position for removed cards too, to keep loop stable, but we will hide them.
            let effectiveIndex = i;

            if (isRemoved) {
                const removedOrder = removedArray.indexOf(i);
                effectiveIndex = (DECK_COUNT - removedArray.length) + removedOrder;
            } else {
                const shiftCount = removedArray.filter(r => r < i).length;
                effectiveIndex = i - shiftCount;
            }

            // Scroll Logic
            const rawX = (effectiveIndex * SPACING) - scrollPosRef.current;

            // Infinite Scroll Modulo
            const normalizedX = ((rawX % totalWidth) + totalWidth) % totalWidth;
            const finalX = normalizedX - (totalWidth / 2);

            // VISIBILITY LOGIC:
            const isOutOfBounds = Math.abs(finalX) > VISIBLE_BOUNDS;

            // FIX: Hide card if it is removed. 
            // Previous logic only checked isHidden (active drag) or bounds. 
            // Removed cards were piling up at the end of the deck.
            if (isHidden || isOutOfBounds || isRemoved) {
                child.visible = false;
            } else {
                child.visible = true;
            }

            // MOVEMENT LOGIC (Lerp vs Snap):
            const dist = Math.abs(child.position.x - finalX);

            // Snap if wrapping around or large jump
            if (dist > 10) {
                child.position.x = finalX;
            } else {
                child.position.x = THREE.MathUtils.lerp(child.position.x, finalX, 0.1);
            }

            child.position.z = THREE.MathUtils.lerp(child.position.z, cardDepth, 0.1);

            const waveTime = state.clock.getElapsedTime();
            // Apply wave based on position to keep it consistent
            child.position.y = THREE.MathUtils.lerp(child.position.y, -1.5 + Math.sin(waveTime * 0.5 + effectiveIndex) * 0.2, 0.1);
            child.rotation.y = Math.sin(waveTime * 0.2 + effectiveIndex) * 0.1;
            child.rotation.z = Math.cos(waveTime * 0.3 + effectiveIndex) * 0.05;

            // Interaction Check 
            if (!isLocked && input.isActive && child.visible) {
                const distToCursor = cursorWorldPos.distanceTo(child.position);
                if (distToCursor < 0.6) { // Tighter hover radius for tighter cards
                    foundHover = i;
                    // Hover Effect
                    child.scale.setScalar(THREE.MathUtils.lerp(child.scale.x, 1.1, 0.1));
                    child.position.z = THREE.MathUtils.lerp(child.position.z, cardDepth + 0.5, 0.1);
                } else {
                    child.scale.setScalar(THREE.MathUtils.lerp(child.scale.x, 0.8, 0.1));
                }
            } else {
                child.scale.setScalar(THREE.MathUtils.lerp(child.scale.x, 0.8, 0.1));
            }
        });

        // 2. Update Scroll Position using VELOCITY
        if (!isLocked) {
            scrollPosRef.current += delta * velocityRef.current;
        }

        // 3. Trigger Selection
        if (foundHover !== -1 && input.gesture === Gesture.PINCH) {
            const child = groupRef.current.children[foundHover];
            onCardSelect(child.position.clone(), foundHover);
        }

        // Sync React State for Shader updates
        if (foundHover !== hoveredIndex) {
            setHoveredIndex(foundHover);
        }
    });

    return (
        <group ref={groupRef}>
            {Array.from({ length: DECK_COUNT }).map((_, i) => (
                <group key={i}>
                    <CardMesh
                        textureUrl={CARD_BACK_URL} // Using dummy URL for back, material handles true texture
                        scale={0.8}
                        state={hoveredIndex === i ? 1 : 0} // Pass Hover state to Shader
                    />
                </group>
            ))}
        </group>
    );
};

// ------------------------------------------------------------------
// Active Card (Interaction Logic)
// ------------------------------------------------------------------
interface ActiveCardProps {
    inputState: React.MutableRefObject<HandInputState>;
    onDraw: (result: DrawResult) => void;
    onCancel: () => void;
    cardData: CardData;
    initialPos: THREE.Vector3;
}

const ActiveCard = ({ inputState, onDraw, onCancel, cardData, initialPos, disabled = false }: ActiveCardProps & { disabled?: boolean }) => {
    const groupRef = useRef<THREE.Group>(null);
    const lightRef = useRef<THREE.PointLight>(null);
    const [status, setStatus] = useState<'GRABBED' | 'REVEALED' | 'DISSOLVING' | 'RETURNING'>('GRABBED');
    const [isReversed] = useState(() => Math.random() < 0.5);

    const physics = useRef({
        position: initialPos.clone(),
        velocity: new THREE.Vector3(0, 0, 0),
        rotation: new THREE.Euler(0, 0, 0),
        targetPos: initialPos.clone(),
        targetRot: new THREE.Euler(0, 0, 0)
    });

    // 粒子效果位置 - 卡片确认时的中心位置
    const particlePosition = useMemo(() => new THREE.Vector3(0, 0.5, -2), []);

    const { camera } = useThree();

    useFrame((state, delta) => {
        if (!groupRef.current) return;

        if (status === 'DISSOLVING' && lightRef.current) {
            lightRef.current.intensity = THREE.MathUtils.lerp(lightRef.current.intensity, 0, delta * 2);
        } else if (lightRef.current) {
            lightRef.current.intensity = 0;
        }

        const input = inputState.current;
        const phys = physics.current;
        const time = state.clock.getElapsedTime();

        // -- Input Mapping --
        const vec = new THREE.Vector3();
        const ix = isNaN(input.x) ? 0.5 : input.x;
        const iy = isNaN(input.y) ? 0.5 : input.y;
        vec.set((ix * 2) - 1, -(iy * 2) + 1, 0.5);
        vec.unproject(camera);
        vec.sub(camera.position).normalize();

        const handDepth = -2;
        const distToHand = (handDepth - camera.position.z) / vec.z;
        const cursorOnHand = camera.position.clone().add(vec.clone().multiplyScalar(distToHand));


        // -- State Machine --

        if (status === 'GRABBED') {
            phys.targetPos.copy(cursorOnHand);

            const liftProgress = THREE.MathUtils.clamp((cursorOnHand.y - initialPos.y) * 0.8, 0, 1);

            phys.targetRot.set(
                0.2 * liftProgress,
                Math.PI * liftProgress,
                0
            );

            if (input.gesture === Gesture.OPEN) {
                if (cursorOnHand.y > -0.5) {
                    setStatus('REVEALED');
                } else {
                    setStatus('RETURNING');
                }
            }
        }
        else if (status === 'RETURNING') {
            phys.targetPos.copy(initialPos);
            phys.targetRot.set(0, 0, 0);

            // If back at origin, cancel
            if (phys.position.distanceTo(initialPos) < 0.2) {
                onCancel();
            }
        }
        else if (status === 'REVEALED') {
            phys.targetPos.set(0, 0.5, -2);

            // Hover Tilt Effect - 根据鼠标位置计算旋转角度和缩放
            // 将鼠标位置 (0-1) 映射到旋转角度
            const normalizedMouseX = THREE.MathUtils.clamp(ix, 0, 1);
            const normalizedMouseY = THREE.MathUtils.clamp(1 - iy, 0, 1);
            const mouseXNormalized = (normalizedMouseX - 0.5) * 2.0; // -1 到 1
            const mouseYNormalized = (normalizedMouseY - 0.5) * 2.0; // -1 到 1

            // hover-tilt 默认参数：tilt-factor="1.5", scale-factor="1.05"
            // 转换为弧度：1.5 * 15度 ≈ 0.39 弧度
            const maxTiltAngle = 0.39; // 约 22.4 度，匹配 hover-tilt 的 tilt-factor="1.5"
            const tiltX = mouseXNormalized * maxTiltAngle; // rotateY (左右倾斜)
            const tiltY = -mouseYNormalized * maxTiltAngle; // rotateX (上下倾斜)

            // 基础旋转：卡片正面朝前 (Math.PI) + 3D 倾斜效果
            phys.targetRot.set(
                tiltY, // rotateX - 上下倾斜
                Math.PI + tiltX, // rotateY - 左右倾斜 + 基础翻转
                isReversed ? Math.PI : 0 // rotateZ - 逆位翻转
            );

            // hover-tilt scale-factor="1.05" - 轻微缩放效果
            const scaleFactor = 1.05;
            if (groupRef.current) {
                groupRef.current.scale.setScalar(scaleFactor);
            }

            if (input.gesture === Gesture.FIST && !disabled) {
                onDraw({ card: cardData, isReversed: isReversed, timestamp: Date.now() });
                if (lightRef.current) lightRef.current.intensity = 8;
                setStatus('DISSOLVING');
            }
        } else {
            // 非 REVEALED 状态时恢复原始缩放
            if (groupRef.current) {
                groupRef.current.scale.setScalar(1.0);
            }
        }

        // -- Physics Solver --
        const stiffness = status === 'GRABBED' ? 150 : 60;
        const damping = status === 'GRABBED' ? 0.8 : 0.92;
        const mass = 1.0;

        const displacement = phys.position.clone().sub(phys.targetPos);
        const springForce = displacement.multiplyScalar(-stiffness);

        if (status !== 'RETURNING') {
            const noiseX = Math.sin(time * 0.5) * 5;
            const noiseY = Math.cos(time * 0.3) * 5;
            springForce.x += noiseX;
            springForce.y += noiseY;
        }

        const acceleration = springForce.divideScalar(mass);
        phys.velocity.add(acceleration.multiplyScalar(delta));
        phys.velocity.multiplyScalar(damping);
        phys.position.add(phys.velocity.clone().multiplyScalar(delta));

        let tiltX = 0;
        let tiltZ = 0;
        if (status === 'GRABBED') {
            const maxTilt = 0.5;
            tiltZ = THREE.MathUtils.clamp(-phys.velocity.x * 0.1, -maxTilt, maxTilt);
            tiltX = THREE.MathUtils.clamp(phys.velocity.y * 0.1, -maxTilt, maxTilt);
        }

        // Smooth rotation interpolation
        const rotSpeed = status === 'REVEALED' ? delta * 15 : delta * 10; // Faster in REVEALED for responsive tilt
        phys.rotation.x = THREE.MathUtils.lerp(phys.rotation.x, phys.targetRot.x + tiltX, rotSpeed);
        phys.rotation.y = THREE.MathUtils.lerp(phys.rotation.y, phys.targetRot.y, rotSpeed);
        phys.rotation.z = THREE.MathUtils.lerp(phys.rotation.z, phys.targetRot.z + tiltZ, rotSpeed);

        groupRef.current.position.copy(phys.position);
        groupRef.current.rotation.copy(phys.rotation);
    });

    return (
        <>
            <pointLight ref={lightRef} distance={6} decay={2} color="#ffaa00" intensity={0} position={[0, 0.5, -1]} />

            <group ref={groupRef} position={initialPos} visible={status !== 'DISSOLVING'}>
                <mesh castShadow receiveShadow>
                    <boxGeometry args={[2, 3.5, 0.05]} />
                    <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.1} transparent />
                </mesh>

                {/* Back (Card Back) */}
                <mesh position={[0, 0, 0.03]}>
                    <planeGeometry args={[1.9, 3.4]} />
                    <Suspense fallback={<FallbackMaterial color="#172554" />}>
                        <ReactiveCardBackMaterial state={2} />
                    </Suspense>
                </mesh>

                {/* Face (Card Front) */}
                <mesh position={[0, 0, -0.03]} rotation={[0, Math.PI, 0]}>
                    <planeGeometry args={[1.9, 3.4]} />
                    <Suspense fallback={<FallbackMaterial color="#94a3b8" />}>
                        <SafeTextureLayer url={cardData.image} side={THREE.FrontSide} />
                    </Suspense>
                </mesh>

                {/* Glow effect for REVEALED state */}
                {status === 'REVEALED' && (
                    <pointLight
                        intensity={3}
                        distance={4}
                        color="#69d1e9"
                        position={[0, 0, 0.5]}
                        decay={2}
                    />
                )}

                {(status === 'GRABBED') && (
                    <pointLight intensity={2} distance={3} color="#fbbf24" position={[0, 0, 1]} />
                )}
            </group>

            <AshParticles
                key={cardData.id}
                position={particlePosition}
                color="#fbbf24"
                trigger={status === 'DISSOLVING'}
                onComplete={() => {
                    onCancel();
                }}
            />

            {status === 'REVEALED' && (
                <group position={[0, -2, -2]}>
                    <SafeText fontSize={0.15} color="#e2e8f0" anchorX="center" anchorY="top">
                        {cardData.name}
                    </SafeText>
                    <SafeText position={[0, -0.2, 0]} fontSize={0.1} color="#94a3b8" anchorX="center" anchorY="top" fillOpacity={0.6}>
                        {isReversed ? "Reverse (逆位)" : "Upright (正位)"}
                    </SafeText>
                    <SafeText position={[0, -0.35, 0]} fontSize={0.08} color="#64748b" anchorX="center" anchorY="top" fillOpacity={0.4}>
                        Space / Fist to Confirm
                    </SafeText>
                </group>
            )}

            {status === 'GRABBED' && (
                <group position={[0, 1.5, -3]}>
                    <SafeText fontSize={0.08} color="#fbbf24" anchorX="center" anchorY="bottom" fillOpacity={0.8}>
                        Drag UP to Reveal
                    </SafeText>
                    <SafeText position={[0, -0.12, 0]} fontSize={0.08} color="#94a3b8" anchorX="center" anchorY="bottom" fillOpacity={0.5}>
                        Drag DOWN to Return
                    </SafeText>
                </group>
            )}
        </>
    );
};

// ------------------------------------------------------------------
// Main Scene
// ------------------------------------------------------------------
const Experience: React.FC<ExperienceProps> = ({ inputState, onCardDraw, drawnIds, ProgressTracker, disabled = false }) => {
    const [activeCard, setActiveCard] = useState<{ data: CardData, startPos: THREE.Vector3, index: number } | null>(null);
    const [removedIndices, setRemovedIndices] = useState<Set<number>>(new Set());

    const handleCardSelect = (pos: THREE.Vector3, index: number) => {
        // Use FULL_DECK logic
        const available = FULL_DECK.filter(c => !drawnIds.has(c.id));
        if (available.length === 0) return;

        const randomCard = available[Math.floor(Math.random() * available.length)];
        setActiveCard({ data: randomCard, startPos: pos, index });
    };

    const handleCancel = () => {
        setActiveCard(null);
    };

    const handleDrawConfirm = (result: DrawResult) => {
        if (activeCard) {
            setRemovedIndices(prev => new Set(prev).add(activeCard.index));
        }
        onCardDraw(result);
    };

    return (
        <Canvas shadows camera={{ position: [0, 0, 5], fov: 50 }} dpr={[1, 2]} gl={{ alpha: true }}>

            {/* Progress Tracker - 必须在 Canvas 内部才能使用 useProgress */}
            {ProgressTracker && <ProgressTracker />}

            <ambientLight intensity={0.5} />
            <directionalLight position={[5, 10, 5]} intensity={1} castShadow shadow-bias={-0.0001} />
            <pointLight position={[-5, 0, 5]} intensity={0.5} color="#8b5cf6" />

            <group position={[0, 0, 0]}>
                <VisualDeck />

                {!activeCard && (
                    <SafeText
                        position={[0, 2, -4]}
                        fontSize={0.2}
                        color={disabled ? "#64748b" : "#fbbf24"}
                        anchorX="center"
                        anchorY="middle"
                        fillOpacity={disabled ? 0.5 : 0.8}
                    >
                        {disabled ? "请先登录" : "Pinch / Click to Draw"}
                    </SafeText>
                )}

                <InteractiveDeck
                    inputState={inputState}
                    onCardSelect={handleCardSelect}
                    hiddenIndex={activeCard ? activeCard.index : null}
                    isLocked={!!activeCard}
                    removedIndices={removedIndices}
                />

                {activeCard && (
                    <ActiveCard
                        key={activeCard.data.id}
                        inputState={inputState}
                        onDraw={handleDrawConfirm}
                        onCancel={handleCancel}
                        cardData={activeCard.data}
                        initialPos={activeCard.startPos}
                        disabled={disabled}
                    />
                )}
            </group>

            <Cursor inputState={inputState} />
        </Canvas>
    );
};

// ------------------------------------------------------------------
// Cursor
// ------------------------------------------------------------------
const Cursor = ({ inputState }: { inputState: React.MutableRefObject<HandInputState> }) => {
    const ref = useRef<THREE.Mesh>(null);
    const { camera } = useThree();

    useFrame(() => {
        if (!ref.current) return;
        const input = inputState.current;
        if (!input.isActive) {
            ref.current.visible = false;
            return;
        }
        ref.current.visible = true;

        const vec = new THREE.Vector3();
        const ix = isNaN(input.x) ? 0.5 : input.x;
        const iy = isNaN(input.y) ? 0.5 : input.y;

        vec.set((ix * 2) - 1, -(iy * 2) + 1, 0.5);
        vec.unproject(camera);
        vec.sub(camera.position).normalize();
        const distance = (-2 - camera.position.z) / vec.z;
        const pos = camera.position.clone().add(vec.multiplyScalar(distance));

        ref.current.position.copy(pos);

        const mat = ref.current.material as THREE.MeshBasicMaterial;
        if (input.gesture === Gesture.PINCH) mat.color.set('#ef4444');
        else if (input.gesture === Gesture.FIST) mat.color.set('#3b82f6');
        else mat.color.set('#fbbf24');
    });

    return (
        <mesh ref={ref}>
            <sphereGeometry args={[0.05, 16, 16]} />
            <meshBasicMaterial color="white" transparent opacity={0.8} depthTest={false} />
        </mesh>
    );
}

export default Experience;

