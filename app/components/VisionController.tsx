'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { InputMode, Gesture, HandInputState } from '../../types';

interface VisionControllerProps {
  inputMode: InputMode;
  onInputUpdate: (state: HandInputState) => void;
  onModeChange: (mode: InputMode) => void;
}

const VisionController: React.FC<VisionControllerProps> = ({ inputMode, onInputUpdate, onModeChange }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastVideoTime = useRef(-1);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number | null>(null);

  // Mouse handling state
  const isMouseDown = useRef(false);
  const mousePos = useRef({ x: 0.5, y: 0.5 });
  const [error, setError] = useState<string | null>(null);

  // Initialize MediaPipe
  useEffect(() => {
    if (inputMode === InputMode.MOUSE) return;

    const initMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });
        
        startCamera();
      } catch (err) {
        console.error("MediaPipe Init Error:", err);
        setError("AI Load Failed. Switched to Mouse.");
        onModeChange(InputMode.MOUSE);
      }
    };

    initMediaPipe();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, [inputMode, onModeChange]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480 } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.addEventListener('loadeddata', predictWebcam);
      }
    } catch (err) {
      console.error("Camera Error:", err);
      setError("Camera Denied. Switched to Mouse.");
      onModeChange(InputMode.MOUSE);
    }
  };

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
    requestRef.current = requestAnimationFrame(predictWebcam);
  }, [inputMode, onInputUpdate]);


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
      
      {/* Error / Status Messages */}
      {error && (
        <div className="text-red-400 text-xs bg-black/80 p-2 rounded border border-red-900/50 animate-pulse">
          {error}
        </div>
      )}
      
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

