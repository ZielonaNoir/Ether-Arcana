'use client';

import React, { useEffect, useRef, useCallback } from 'react';
import { HandLandmarker } from '@mediapipe/tasks-vision';
import { InputMode, Gesture, HandInputState } from '../../types';

interface VisionControllerProps {
  inputMode: InputMode;
  onInputUpdate: (state: HandInputState) => void;
  onModeChange: (mode: InputMode) => void; // 预留：用于未来动态切换输入模式
}

const VisionController: React.FC<VisionControllerProps> = ({ 
  inputMode, 
  onInputUpdate, 
  onModeChange: _onModeChange // 预留：用于未来动态切换输入模式
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastVideoTime = useRef(-1);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number | null>(null);

  // Mouse handling state
  const isMouseDown = useRef(false);
  const mousePos = useRef({ x: 0.5, y: 0.5 });
  // 预留：用于未来错误处理和显示
  // const [error, setError] = useState<string | null>(null);
  const predictWebcamRef = useRef<() => void>(() => {});

  const predictWebcam = useCallback(() => {
    if (inputMode !== InputMode.HAND || !handLandmarkerRef.current || !videoRef.current) return;

    const now = performance.now();
    if (now - lastVideoTime.current >= 30) { // Limit to ~30fps processing
      lastVideoTime.current = now;
      const startTimeMs = performance.now();
      const results = handLandmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);

      if (results.landmarks && results.landmarks.length > 0) {
        const landmarks = results.landmarks[0];
        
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

        onInputUpdate({
          x: 1 - indexTip.x, 
          y: indexTip.y,
          gesture,
          isActive: true
        });

      } else {
        onInputUpdate({ x: 0, y: 0, gesture: Gesture.NONE, isActive: false });
      }
    }
    // 使用 ref 来避免循环依赖
    if (predictWebcamRef.current && requestRef.current) {
      requestRef.current = requestAnimationFrame(predictWebcamRef.current);
    }
  }, [inputMode, onInputUpdate]);

  // 更新 ref 以支持递归调用
  useEffect(() => {
    predictWebcamRef.current = predictWebcam;
  }, [predictWebcam]);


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
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [inputMode, handleMouseMove, onInputUpdate, handleMouseDown, handleMouseUp]);


  return (
    <div className="fixed top-4 left-4 z-50 flex flex-col gap-2 pointer-events-none">
      {/* Hidden Video for MediaPipe */}
      <video 
        ref={videoRef} 
        className="hidden" 
        autoPlay 
        playsInline
        muted
        style={{ transform: 'scaleX(-1)' }}
      />
      
      {/* Error / Status Messages - 预留：用于未来错误处理和显示 */}
      {/* {error && (
        <div className="text-red-400 text-xs bg-black/80 p-2 rounded border border-red-900/50 animate-pulse">
          {error}
        </div>
      )} */}
      
      {/* Control Guide */}
      {inputMode === InputMode.MOUSE && (
        <div className="text-xs text-slate-300 bg-slate-900/90 p-3 rounded-lg border border-slate-700 shadow-xl backdrop-blur-md max-w-[200px]">
          <div className="flex flex-col gap-2">
             <div className="flex justify-between items-center">
                 <span className="text-slate-500">Find</span>
                 <span className="font-bold text-amber-500">Move Mouse</span>
             </div>
             <div className="flex justify-between items-center">
                 <span className="text-slate-500">Grab</span>
                 <span className="font-bold text-red-500">Hold L-Click</span>
             </div>
             <div className="flex justify-between items-center">
                 <span className="text-slate-500">Reveal</span>
                 <span className="font-bold text-green-500">Release Click</span>
             </div>
             <div className="flex justify-between items-center">
                 <span className="text-slate-500">Confirm</span>
                 <span className="font-bold text-blue-500">Space / R-Click</span>
             </div>
          </div>
        </div>
      )}
      {inputMode === InputMode.HAND && (
        <div className="text-xs text-slate-300 bg-slate-900/90 p-3 rounded-lg border border-slate-700 shadow-xl backdrop-blur-md max-w-[200px]">
           <div className="flex flex-col gap-2">
             <div className="flex justify-between items-center">
                 <span className="text-slate-500">Grab</span>
                 <span className="font-bold text-red-500">Pinch (Index+Thumb)</span>
             </div>
             <div className="flex justify-between items-center">
                 <span className="text-slate-500">Confirm</span>
                 <span className="font-bold text-blue-500">Fist (Clench)</span>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VisionController;

