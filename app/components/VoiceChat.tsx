'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { getCurrentUser } from '../lib/auth';
import { hasEnoughCredits, consumeCredits, CREDIT_COSTS } from '../lib/credits-supabase';
import { InterpretationStyle } from './AIInterpretation';

interface VoiceChatProps {
  question?: string;
  cards?: Array<{
    name: string;
    name_cn: string;
    meaningUpright: string;
    meaningReversed: string;
    isReversed: boolean;
  }>;
  style?: InterpretationStyle;
  onClose?: () => void;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

/**
 * 实时语音对话组件
 * 支持语音输入识别和语音输出
 */
export const VoiceChat: React.FC<VoiceChatProps> = ({
  question = '',
  cards = [],
  style = 'standard',
  onClose,
}) => {
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sessionActive, setSessionActive] = useState<boolean>(false);
  const [sessionStartTime, setSessionStartTime] = useState<Date | null>(null);
  const [elapsedMinutes, setElapsedMinutes] = useState<number>(0);
  const [creditsUsed, setCreditsUsed] = useState<number>(0);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const messagesRef = useRef<Message[]>([]);

  // 同步 messages 到 ref
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // 播放语音回复
  const playVoiceReply = useCallback(async (text: string, voiceStyle: InterpretationStyle) => {
    try {
      const response = await fetch('/api/fishaudio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          style: voiceStyle,
          language: 'zh',
        }),
      });

      if (!response.ok) {
        throw new Error('语音生成失败');
      }

      const data = await response.json();
      const audioBlob = base64ToBlob(data.audio, `audio/${data.format || 'mp3'}`);
      const audioUrl = URL.createObjectURL(audioBlob);

      if (audioRef.current) {
        audioRef.current.pause();
      }

      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      await audio.play();

      audio.addEventListener('ended', () => {
        URL.revokeObjectURL(audioUrl);
      });
    } catch (err) {
      console.error('Voice playback error:', err);
      setError('语音播放失败');
    }
  }, []);

  // 处理用户消息
  const handleUserMessage = useCallback(async (text: string) => {
    if (!text.trim()) return;

    const userMessage: Message = {
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsProcessing(true);
    setError(null);

    try {
      // 调用 API 获取 AI 回复
      const response = await fetch('/api/voice-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: question || text,
          cards,
          style,
          conversationHistory: messagesRef.current.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          currentMessage: text,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '获取回复失败');
      }

      const data = await response.json();
      const assistantMessage: Message = {
        role: 'assistant',
        content: data.reply,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // 播放语音回复
      await playVoiceReply(data.reply, style);
    } catch (err) {
      console.error('Voice chat error:', err);
      setError(err instanceof Error ? err.message : '处理消息失败');
    } finally {
      setIsProcessing(false);
    }
  }, [question, cards, style, playVoiceReply]);

  // 初始化语音识别
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 检查浏览器支持
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('您的浏览器不支持语音识别功能，请使用 Chrome 或 Edge 浏览器');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'zh-CN';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
      setError(null);
    };

    recognition.onresult = async (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0][0].transcript;
      if (transcript.trim()) {
        await handleUserMessage(transcript);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
      
      if (event.error === 'no-speech') {
        setError('未检测到语音，请重试');
      } else if (event.error === 'not-allowed') {
        setError('请允许浏览器访问麦克风权限');
      } else {
        setError(`语音识别错误: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [handleUserMessage]);

  // 按分钟计费
  useEffect(() => {
    if (!sessionActive || !sessionStartTime) return;

    intervalRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - sessionStartTime.getTime()) / 60000) + 1;
      setElapsedMinutes(elapsed);
      setCreditsUsed(elapsed * CREDIT_COSTS.VOICE_REALTIME);
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [sessionActive, sessionStartTime]);

  // 开始语音对话会话
  const startSession = async () => {
    try {
      const user = await getCurrentUser();
      if (!user) {
        setError('请先登录');
        return;
      }

      // 检查积分（至少需要 1 分钟的积分）
      const hasCredits = await hasEnoughCredits(CREDIT_COSTS.VOICE_REALTIME);
      if (!hasCredits) {
        setError(`积分不足，需要 ${CREDIT_COSTS.VOICE_REALTIME} 积分/分钟`);
        return;
      }

      setSessionActive(true);
      setSessionStartTime(new Date());
      setElapsedMinutes(0);
      setCreditsUsed(0);
      setError(null);

      // 如果有初始问题，发送第一条消息
      if (question && cards.length > 0) {
        await handleUserMessage(question);
      }
    } catch (err) {
      console.error('Failed to start session:', err);
      setError('启动会话失败，请稍后重试');
    }
  };

  // 结束会话并扣费
  const endSession = async () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    setSessionActive(false);

    // 扣费（按实际使用的分钟数，向上取整）
    if (creditsUsed > 0) {
      try {
        // 确保有足够积分
        const hasCredits = await hasEnoughCredits(creditsUsed);
        if (hasCredits) {
          await consumeCredits(creditsUsed, `实时语音对话 (${elapsedMinutes} 分钟)`);
        } else {
          setError(`积分不足，无法完成扣费。需要 ${creditsUsed} 积分`);
        }
      } catch (err) {
        console.error('Failed to consume credits:', err);
        setError('扣费失败，请稍后重试');
      }
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    onClose?.();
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

  // 开始/停止语音识别
  const toggleListening = () => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  if (!sessionActive) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <div className="relative w-full max-w-2xl bg-slate-900/95 border border-slate-700/50 rounded-xl shadow-2xl p-6">
          <h2 className="text-2xl font-serif text-amber-100 mb-4">实时语音对话</h2>
          <p className="text-slate-300 mb-6">
            通过语音与 AI 进行实时对话，深入探讨塔罗牌的含义。
            <br />
            <span className="text-amber-400">费用：{CREDIT_COSTS.VOICE_REALTIME} 积分/分钟</span>
          </p>

          {error && (
            <div className="mb-4 p-3 bg-red-900/20 border border-red-700/30 rounded-lg text-red-200 text-sm">
              {error}
            </div>
          )}

          <div className="flex gap-4">
            <button
              onClick={startSession}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-700 
                       hover:from-purple-500 hover:to-purple-600
                       text-white font-serif text-base tracking-wider rounded-lg
                       transition-all duration-300"
            >
              开始对话
            </button>
            <button
              onClick={onClose}
              className="px-6 py-3 bg-slate-700/50 hover:bg-slate-700/70
                       text-slate-300 font-serif text-base rounded-lg
                       transition-all duration-300"
            >
              取消
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="relative w-full max-w-3xl h-[80vh] bg-slate-900/95 border border-slate-700/50 rounded-xl shadow-2xl flex flex-col">
        {/* Header */}
        <div className="sticky top-0 bg-slate-900/95 border-b border-slate-700/50 p-4 flex items-center justify-between backdrop-blur-sm">
          <div>
            <h2 className="text-xl font-serif text-amber-100">实时语音对话</h2>
            <div className="text-xs text-slate-400 mt-1">
              已用时: {elapsedMinutes} 分钟 | 消耗: {creditsUsed} 积分
            </div>
          </div>
          <button
            onClick={endSession}
            className="text-slate-400 hover:text-amber-100 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-slate-400 py-8">
              <p>点击下方麦克风按钮开始语音对话</p>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] p-3 rounded-lg ${
                  message.role === 'user'
                    ? 'bg-purple-600/30 text-purple-100'
                    : 'bg-slate-800/50 text-slate-200'
                }`}
              >
                <div className="text-sm whitespace-pre-wrap">{message.content}</div>
                <div className="text-xs opacity-60 mt-1">
                  {message.timestamp.toLocaleTimeString('zh-CN')}
                </div>
              </div>
            </div>
          ))}

          {isProcessing && (
            <div className="flex justify-start">
              <div className="bg-slate-800/50 text-slate-200 p-3 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
                  <span className="text-sm">AI 正在思考...</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mx-4 mb-4 p-3 bg-red-900/20 border border-red-700/30 rounded-lg text-red-200 text-sm">
            {error}
          </div>
        )}

        {/* Controls */}
        <div className="sticky bottom-0 bg-slate-900/95 border-t border-slate-700/50 p-4 backdrop-blur-sm">
          <div className="flex items-center gap-4">
            <button
              onClick={toggleListening}
              disabled={isProcessing}
              className={`flex-shrink-0 w-14 h-14 flex items-center justify-center rounded-full
                         transition-all duration-300 ${
                isListening
                  ? 'bg-red-600/80 hover:bg-red-600 animate-pulse'
                  : 'bg-purple-600/80 hover:bg-purple-600'
              } text-white disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isListening ? (
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 012 0v4a1 1 0 11-2 0V7zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V7a1 1 0 00-1-1z" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" />
                </svg>
              )}
            </button>

            <div className="flex-1 text-sm text-slate-400">
              {isListening ? '正在聆听...' : isProcessing ? '处理中...' : '点击麦克风开始说话'}
            </div>

            <button
              onClick={endSession}
              className="px-4 py-2 bg-slate-700/50 hover:bg-slate-700/70
                       text-slate-300 text-sm rounded-lg
                       transition-all duration-300"
            >
              结束对话
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// TypeScript 类型定义
interface SpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onstart: ((this: SpeechRecognition, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => void) | null;
  onend: ((this: SpeechRecognition, ev: Event) => void) | null;
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

export default VoiceChat;

