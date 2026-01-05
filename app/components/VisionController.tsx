'use client';

import React, { useEffect, useRef, useCallback, useState } from 'react';
import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { InputMode, Gesture, HandInputState } from '../../types';
import { Icon } from './Icon';

interface VisionControllerProps {
  inputMode: InputMode;
  onInputUpdate: (state: HandInputState) => void;
  onModeChange: (mode: InputMode) => void; // 预留：用于未来动态切换输入模式
}

const VisionController: React.FC<VisionControllerProps> = ({
  inputMode,
  onInputUpdate,
  onModeChange // 预留：用于未来动态切换输入模式
}) => {
  // 使用 void 来避免未使用变量的警告
  void onModeChange;
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastVideoTime = useRef(-1);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Mouse handling state
  const isMouseDown = useRef(false);
  const mousePos = useRef({ x: 0.5, y: 0.5 });
  const [cameraPermission, setCameraPermission] = useState<'idle' | 'requesting' | 'granted' | 'denied'>('idle');
  const [retryKey, setRetryKey] = useState(0);
  const [handDetected, setHandDetected] = useState(false);
  const [landmarkCount, setLandmarkCount] = useState(0);
  const [currentGesture, setCurrentGesture] = useState<Gesture>(Gesture.NONE);

  const predictWebcam = useCallback(() => {
    // 条件检查
    if (inputMode !== InputMode.HAND || !handLandmarkerRef.current || !videoRef.current) {
      if (inputMode === InputMode.HAND) {
        console.log('[VisionController] predictWebcam blocked:', {
          hasHandLandmarker: !!handLandmarkerRef.current,
          hasVideo: !!videoRef.current,
          videoReadyState: videoRef.current?.readyState
        });
      }
      return;
    }

    // 检查 video 元素状态
    if (videoRef.current.readyState < 2) {
      return;
    }

    const now = performance.now();
    if (now - lastVideoTime.current >= 33) { // ~30fps
      lastVideoTime.current = now;

      try {
        const results = handLandmarkerRef.current.detectForVideo(videoRef.current, now);

        if (results.landmarks && results.landmarks.length > 0) {
          const landmarks = results.landmarks[0];

          // 更新状态：手部已检测到
          setHandDetected(true);
          setLandmarkCount(landmarks.length);

          // Analyze gesture
          const indexTip = landmarks[8];
          const thumbTip = landmarks[4];
          const wrist = landmarks[0];

          // Calculate pinch distance (Index to Thumb)
          const pinchDist = Math.hypot(indexTip.x - thumbTip.x, indexTip.y - thumbTip.y);

          // Calculate fist (fingertips close to wrist/palm center)
          const tips = [indexTip, landmarks[12], landmarks[16], landmarks[20]];
          const avgDistToWrist = tips.reduce((acc, tip) => acc + Math.hypot(tip.x - wrist.x, tip.y - wrist.y), 0) / 4;

          let gesture = Gesture.OPEN;

          if (pinchDist < 0.05) {
            gesture = Gesture.PINCH;
          } else if (avgDistToWrist < 0.25) {
            gesture = Gesture.FIST;
          } else if (landmarks[8].y < landmarks[6].y && landmarks[12].y > landmarks[10].y) {
            gesture = Gesture.POINT;
          }

          // 更新当前手势状态
          setCurrentGesture(gesture);

          onInputUpdate({
            x: 1 - indexTip.x,
            y: indexTip.y,
            gesture,
            isActive: true
          });

        } else {
          // 更新状态：手部未检测到
          setHandDetected(false);
          setLandmarkCount(0);
          setCurrentGesture(Gesture.NONE);
          onInputUpdate({ x: 0, y: 0, gesture: Gesture.NONE, isActive: false });
        }
      } catch (error) {
        console.error('[VisionController] Detection error:', error);
        setHandDetected(false);
        setLandmarkCount(0);
        setCurrentGesture(Gesture.NONE);
      }
    }
  }, [inputMode, onInputUpdate]);

  // 动画循环 - 独立于 predictWebcam 依赖
  useEffect(() => {
    if (inputMode !== InputMode.HAND) return;

    let animationId: number;
    let isRunning = true;

    const loop = () => {
      if (!isRunning) return;
      predictWebcam();
      animationId = requestAnimationFrame(loop);
    };

    // 等待 HandLandmarker 初始化完成后再启动循环
    let checkTimeout: NodeJS.Timeout | null = null;
    let attempts = 0;
    const maxAttempts = 100; // 10秒 = 100 * 100ms

    const checkAndStart = () => {
      attempts++;
      if (handLandmarkerRef.current && videoRef.current && videoRef.current.readyState >= 2) {
        loop();
      } else if (attempts < maxAttempts) {
        // 如果还没准备好，继续等待
        checkTimeout = setTimeout(checkAndStart, 100);
      } else {
        console.warn('[VisionController] HandLandmarker or video not ready after 10 seconds');
      }
    };

    checkAndStart();

    return () => {
      isRunning = false;
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
      if (checkTimeout) {
        clearTimeout(checkTimeout);
      }
    };

    return () => {
      isRunning = false;
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [inputMode, predictWebcam, cameraPermission]);

  // 初始化 HandLandmarker 和相机
  useEffect(() => {
    if (inputMode !== InputMode.HAND) {
      // 清理相机流
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      // 使用 setTimeout 避免在 effect 中同步调用 setState
      setTimeout(() => {
        setCameraPermission('idle');
        setHandDetected(false);
        setLandmarkCount(0);
        setCurrentGesture(Gesture.NONE);
      }, 0);
      return;
    }

    let isMounted = true;
    const video = videoRef.current; // 保存引用用于清理

    const initializeCamera = async () => {
      // 等待 video 元素挂载
      if (!videoRef.current) {
        // 如果 video 元素还没挂载，等待一下再试
        setTimeout(initializeCamera, 100);
        return;
      }

      try {
        setCameraPermission('requesting');

        // 检查浏览器是否支持 getUserMedia
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('浏览器不支持相机访问。请使用 HTTPS 或 localhost。');
        }

        // 请求相机权限
        console.log('[VisionController] Calling getUserMedia...');
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user'
          }
        });

        console.log('[VisionController] Camera stream obtained');
        if (!isMounted) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          console.log('[VisionController] Video srcObject set', {
            hasStream: !!stream,
            activeTracks: stream.getVideoTracks().length,
            trackSettings: stream.getVideoTracks()[0]?.getSettings()
          });

          // 强制播放视频
          const playPromise = videoRef.current.play();
          if (playPromise !== undefined) {
            playPromise.catch(err => {
              console.error('[VisionController] Video play error:', err);
            });
          }

          // 等待视频元素加载
          await new Promise<void>((resolve) => {
            if (videoRef.current) {
              const onLoadedMetadata = () => {
                if (videoRef.current) {
                  videoRef.current.removeEventListener('loadedmetadata', onLoadedMetadata);
                  console.log('[VisionController] Video metadata loaded', {
                    videoWidth: videoRef.current.videoWidth,
                    videoHeight: videoRef.current.videoHeight,
                    readyState: videoRef.current.readyState
                  });
                  // 确保视频播放
                  videoRef.current.play().catch(err => {
                    console.error('[VisionController] Video play error in onLoadedMetadata:', err);
                  });
                  resolve();
                }
              };
              videoRef.current.addEventListener('loadedmetadata', onLoadedMetadata);
              // 如果已经加载完成，立即解析
              if (videoRef.current.readyState >= 2) {
                videoRef.current.removeEventListener('loadedmetadata', onLoadedMetadata);
                console.log('[VisionController] Video already ready, readyState:', videoRef.current.readyState);
                videoRef.current.play().catch(err => {
                  console.error('[VisionController] Video play error (already ready):', err);
                });
                resolve();
              }
            } else {
              resolve();
            }
          });
        }

        setCameraPermission('granted');
        console.log('[VisionController] Camera permission granted');

        // 初始化 HandLandmarker
        console.log('[VisionController] Initializing HandLandmarker...');
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm"
        );

        if (!isMounted) return;

        const handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          numHands: 1,
          runningMode: "VIDEO"
        });

        if (!isMounted) {
          handLandmarker.close();
          return;
        }

        handLandmarkerRef.current = handLandmarker;
        console.log('[VisionController] HandLandmarker initialized');

      } catch (error) {
        if (!isMounted) return;

        console.error('Camera initialization error:', error);
        setCameraPermission('denied');

      }
    };

    initializeCamera();

    return () => {
      isMounted = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      if (handLandmarkerRef.current) {
        handLandmarkerRef.current.close();
        handLandmarkerRef.current = null;
      }
      if (video) {
        video.srcObject = null;
      }
    };
  }, [inputMode, retryKey]);


  // Mouse Handlers
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (inputMode !== InputMode.MOUSE) return;
    const x = e.clientX / window.innerWidth;
    const y = e.clientY / window.innerHeight;

    mousePos.current = { x, y };

    onInputUpdate({
      x,
      y,
      gesture: isMouseDown.current ? Gesture.PINCH : Gesture.OPEN,
      isActive: true
    });
  }, [inputMode, onInputUpdate]);

  const handleMouseDown = useCallback((e: MouseEvent) => {
    if (inputMode !== InputMode.MOUSE) return;
    if (e.button === 0) { // Left Click only for pinch
      isMouseDown.current = true;
      // Trigger immediate update
      onInputUpdate({
        x: mousePos.current.x,
        y: mousePos.current.y,
        gesture: Gesture.PINCH,
        isActive: true
      });
    }
  }, [inputMode, onInputUpdate]);

  const handleMouseUp = useCallback(() => {
    if (inputMode !== InputMode.MOUSE) return;
    isMouseDown.current = false;
    onInputUpdate({
      x: mousePos.current.x,
      y: mousePos.current.y,
      gesture: Gesture.OPEN,
      isActive: true
    });
  }, [inputMode, onInputUpdate]);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);

    // Keyboard Listener for Spacebar (Fist/Confirm)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (inputMode === InputMode.MOUSE && e.code === 'Space') {
        e.preventDefault(); // Prevent scrolling
        onInputUpdate({
          x: mousePos.current.x,
          y: mousePos.current.y,
          gesture: Gesture.FIST,
          isActive: true
        });
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (inputMode === InputMode.MOUSE && e.code === 'Space') {
        onInputUpdate({
          x: mousePos.current.x,
          y: mousePos.current.y,
          gesture: isMouseDown.current ? Gesture.PINCH : Gesture.OPEN,
          isActive: true
        });
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Right click handler for FIST
    const handleRightClick = (e: MouseEvent) => {
      if (inputMode === InputMode.MOUSE) {
        e.preventDefault();
        onInputUpdate({
          x: e.clientX / window.innerWidth,
          y: e.clientY / window.innerHeight,
          gesture: Gesture.FIST,
          isActive: true
        });

        // Reset after short delay
        setTimeout(() => {
          onInputUpdate({
            x: e.clientX / window.innerWidth,
            y: e.clientY / window.innerHeight,
            gesture: isMouseDown.current ? Gesture.PINCH : Gesture.OPEN,
            isActive: true
          });
        }, 200);
      }
    };

    window.addEventListener('contextmenu', handleRightClick);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('contextmenu', handleRightClick);
    };
  }, [inputMode, handleMouseMove, onInputUpdate, handleMouseDown, handleMouseUp]);


  return (
    <>
      {/* 视频元素 - 始终存在，通过 className 控制显示/隐藏，位置：页面中间下方 */}
      <div className={inputMode === InputMode.HAND && cameraPermission === 'granted'
        ? "fixed bottom-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
        : "hidden"
      }>
        <div className="pointer-events-auto bg-slate-900/90 p-1 rounded border border-amber-500/30 shadow-lg">
          <video
            ref={videoRef}
            className="w-32 h-24 object-cover rounded video-mirror"
            autoPlay
            playsInline
            muted
          />
        </div>
      </div>

      {/* 游戏UI风格的状态栏 - 页面中下方 */}
      {inputMode === InputMode.HAND && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <div className="flex items-center gap-3 px-4 py-2 bg-slate-900/80 backdrop-blur-md border border-amber-500/30 rounded-full shadow-lg pointer-events-auto">
            {/* 手部识别状态 */}
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${handDetected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
              <span className="text-xs text-slate-300 font-medium">
                {handDetected ? '手部已检测' : '未检测'}
              </span>
            </div>

            {/* 分隔线 */}
            {handDetected && (
              <>
                <div className="w-px h-4 bg-slate-700/50" />
                {/* 关键点数量 */}
                <div className="flex items-center gap-1.5">
                  <Icon icon="mdi:hand-pointing" width="1em" height="1em" className="text-amber-400" />
                  <span className="text-xs text-amber-400 font-medium">{landmarkCount}/21</span>
                </div>
                {/* 当前手势 */}
                <div className="w-px h-4 bg-slate-700/50" />
                <div className="flex items-center gap-1.5">
                  <span className={`text-xs font-medium ${currentGesture === Gesture.PINCH ? 'text-red-400' :
                    currentGesture === Gesture.FIST ? 'text-blue-400' :
                      currentGesture === Gesture.POINT ? 'text-purple-400' :
                        'text-slate-400'
                    }`}>
                    {currentGesture === Gesture.PINCH ? '捏取' :
                      currentGesture === Gesture.FIST ? '握拳' :
                        currentGesture === Gesture.POINT ? '指向' :
                          '张开'}
                  </span>
                </div>
              </>
            )}

            {/* 相机权限状态 */}
            {cameraPermission === 'requesting' && (
              <>
                <div className="w-px h-4 bg-slate-700/50" />
                <div className="flex items-center gap-1.5 animate-pulse">
                  <Icon icon="mdi:camera" width="1em" height="1em" className="text-amber-400" />
                  <span className="text-xs text-amber-400">请求权限...</span>
                </div>
              </>
            )}

            {cameraPermission === 'denied' && (
              <>
                <div className="w-px h-4 bg-slate-700/50" />
                <div className="flex items-center gap-1.5">
                  <Icon icon="mdi:camera-off" width="1em" height="1em" className="text-red-400" />
                  <button
                    onClick={() => {
                      setCameraPermission('idle');
                      setRetryKey(prev => prev + 1);
                    }}
                    className="text-xs text-red-400 hover:text-red-300 transition-colors"
                  >
                    重试
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 鼠标模式提示 - 简化版 */}
      {inputMode === InputMode.MOUSE && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <div className="flex items-center gap-4 px-4 py-2 bg-slate-900/80 backdrop-blur-md border border-amber-500/30 rounded-full shadow-lg pointer-events-auto">
            <div className="flex items-center gap-1.5">
              <Icon icon="mdi:cursor-pointer" width="1em" height="1em" className="text-amber-400" />
              <span className="text-xs text-slate-300">鼠标模式</span>
            </div>
            <div className="w-px h-4 bg-slate-700/50" />
            <span className="text-xs text-slate-400">点击选择 · 空格确认</span>
          </div>
        </div>
      )}
    </>
  );
};

export default VisionController;

