'use client';

import React, { useState, useRef, useEffect } from 'react';
import { InterpretationStyle } from './AIInterpretation';

interface VoicePlayerProps {
  text: string;
  style: InterpretationStyle;
  autoPlay?: boolean;
  onPlayStart?: () => void;
  onPlayEnd?: () => void;
  onError?: (error: string) => void;
}

/**
 * 语音播放组件
 * 支持自动播放、手动控制、进度显示
 */
export const VoicePlayer: React.FC<VoicePlayerProps> = ({
  text,
  style,
  autoPlay = false,
  onPlayStart,
  onPlayEnd,
  onError,
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sourceRef = useRef<string | null>(null);

  // 生成语音
  const generateSpeech = async () => {
    if (!text.trim()) {
      setError('文本内容为空');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/fishaudio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          style,
          language: 'zh',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '语音生成失败');
      }

      const data = await response.json();
      
      // 将 base64 音频转换为 blob URL
      const audioData = data.audio;
      const audioBlob = base64ToBlob(audioData, `audio/${data.format || 'mp3'}`);
      const audioUrl = URL.createObjectURL(audioBlob);
      
      return audioUrl;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '语音生成失败';
      setError(errorMessage);
      onError?.(errorMessage);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Base64 转 Blob
  const base64ToBlob = (base64: string, mimeType: string): Blob => {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
  };

  // 播放音频
  const playAudio = async () => {
    // 如果已有音频源，直接播放
    if (sourceRef.current && audioRef.current) {
      audioRef.current.play();
      return;
    }

    // 生成新音频
    const audioUrl = await generateSpeech();
    if (!audioUrl) return;

    sourceRef.current = audioUrl;

    // 创建 Audio 对象
    const audio = new Audio(audioUrl);
    audioRef.current = audio;

    // 监听播放事件
    audio.addEventListener('play', () => {
      setIsPlaying(true);
      onPlayStart?.();
    });

    audio.addEventListener('pause', () => {
      setIsPlaying(false);
    });

    audio.addEventListener('ended', () => {
      setIsPlaying(false);
      setProgress(0);
      onPlayEnd?.();
    });

    audio.addEventListener('timeupdate', () => {
      if (audio.duration) {
        setProgress((audio.currentTime / audio.duration) * 100);
      }
    });

    audio.addEventListener('error', (e) => {
      console.error('Audio playback error:', e);
      setError('音频播放失败');
      setIsPlaying(false);
      onError?.('音频播放失败');
    });

    // 播放
    try {
      await audio.play();
    } catch (err) {
      console.error('Play error:', err);
      setError('无法播放音频，请检查浏览器权限');
      onError?.('无法播放音频');
    }
  };

  // 暂停/继续
  const togglePlay = () => {
    if (isLoading) return;

    if (isPlaying) {
      audioRef.current?.pause();
    } else {
      playAudio();
    }
  };

  // 停止
  const stop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      setProgress(0);
    }
  };

  // 自动播放
  useEffect(() => {
    if (autoPlay && text.trim() && !isLoading && !isPlaying) {
      playAudio();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, text]);

  // 清理
  useEffect(() => {
    return () => {
      if (sourceRef.current) {
        URL.revokeObjectURL(sourceRef.current);
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  return (
    <div className="flex items-center gap-3 p-3 bg-slate-800/50 border border-slate-700/30 rounded-lg">
      {/* 播放按钮 */}
      <button
        onClick={togglePlay}
        disabled={isLoading || !text.trim()}
        className="flex-shrink-0 w-10 h-10 flex items-center justify-center 
                   bg-amber-600/30 hover:bg-amber-600/50 
                   border border-amber-700/30 rounded-full
                   text-amber-200 transition-all duration-300
                   disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <div className="w-4 h-4 border-2 border-amber-200 border-t-transparent rounded-full animate-spin" />
        ) : isPlaying ? (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M6 4h2v12H6V4zm6 0h2v12h-2V4z" />
          </svg>
        ) : (
          <svg className="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M6.5 4l9 6-9 6V4z" />
          </svg>
        )}
      </button>

      {/* 进度条 */}
      <div className="flex-1 min-w-0">
        <div className="h-1.5 bg-slate-700/50 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-600 to-amber-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* 状态文本 */}
      <div className="flex-shrink-0 text-xs text-slate-400 min-w-[60px] text-right">
        {error ? (
          <span className="text-red-400">{error}</span>
        ) : isLoading ? (
          <span>生成中...</span>
        ) : isPlaying ? (
          <span>播放中</span>
        ) : (
          <span>就绪</span>
        )}
      </div>

      {/* 停止按钮 */}
      {isPlaying && (
        <button
          onClick={stop}
          className="flex-shrink-0 w-8 h-8 flex items-center justify-center
                     text-slate-400 hover:text-slate-200 transition-colors"
          title="停止"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M4 4h12v12H4V4z" />
          </svg>
        </button>
      )}
    </div>
  );
};

export default VoicePlayer;

