'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Icon } from './Icon';
import { DrawResult } from '../../types';
import { InterpretationStyle } from './AIInterpretation';
import { consumeCredits, hasEnoughCredits, CREDIT_COSTS } from '../lib/credits-supabase';

interface ChatInterfaceProps {
  question: string;
  cards: DrawResult[];
  style: InterpretationStyle;
  onClose: () => void;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

/**
 * AI Agent 智能对话界面组件
 */
export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  question,
  cards,
  style,
  onClose,
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 加载对话历史（从 Supabase）
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const { supabase, TABLES } = await import('../lib/supabase');
        const { getCurrentUser } = await import('../lib/auth');
        
        const user = await getCurrentUser();
        if (!user) {
          // 未登录用户，从 localStorage 读取（兼容）
          const savedHistory = localStorage.getItem(`chat-history-${question}`);
          if (savedHistory) {
            try {
              const history = JSON.parse(savedHistory);
              setMessages(history);
            } catch (err) {
              console.error('Failed to load chat history:', err);
            }
          }
          return;
        }

        // 从数据库加载
        const { data, error } = await supabase
          .from(TABLES.CHAT_HISTORIES)
          .select('messages')
          .eq('user_id', user.id)
          .eq('question', question)
          .eq('style', style)
          .order('updated_at', { ascending: false })
          .limit(1)
          .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
          console.error('Failed to load chat history:', error);
          return;
        }

        if (data?.messages) {
          setMessages(data.messages);
        }
      } catch (err) {
        console.error('Failed to load chat history:', err);
      }
    };

    loadHistory();
  }, [question, style]);

  // 保存对话历史到 Supabase
  const saveHistory = async (newMessages: Message[]) => {
    try {
      const { supabase, TABLES } = await import('../lib/supabase');
      const { getCurrentUser } = await import('../lib/auth');
      
      const user = await getCurrentUser();
      if (!user) {
        // 未登录用户，保存到 localStorage（兼容）
        localStorage.setItem(`chat-history-${question}`, JSON.stringify(newMessages));
        return;
      }

      // 保存到数据库（upsert）
      const { error } = await supabase
        .from(TABLES.CHAT_HISTORIES)
        .upsert({
          user_id: user.id,
          question,
          style,
          messages: newMessages,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id,question,style',
        });

      if (error) throw error;
    } catch (err) {
      console.error('Failed to save chat history:', err);
    }
  };

  // 发送消息
  const handleSend = async () => {
    const trimmedMessage = inputMessage.trim();
    if (!trimmedMessage || loading) return;

    // 计算需要的积分（第一轮是基础解读，后续是深度追问）
    const isFirstMessage = messages.length === 0;
    const requiredCredits = isFirstMessage
      ? CREDIT_COSTS.AI_AGENT_BASIC
      : CREDIT_COSTS.AI_AGENT_DEEP;

    // 检查积分
    const hasEnough = await hasEnoughCredits(requiredCredits);
    if (!hasEnough) {
      setError(`积分不足，需要 ${requiredCredits} 积分才能继续对话`);
      return;
    }

    const userMessage: Message = {
      role: 'user',
      content: trimmedMessage,
      timestamp: new Date().toISOString(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputMessage('');
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/ai-agent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question,
          cards: cards.map(card => ({
            name: card.card.name,
            name_cn: card.card.name_cn,
            meaningUpright: card.card.meaningUpright,
            meaningReversed: card.card.meaningReversed,
            isReversed: card.isReversed,
          })),
          style,
          conversationHistory: messages.map(msg => ({
            role: msg.role,
            content: msg.content,
          })),
          currentMessage: trimmedMessage,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '对话生成失败');
      }

      const data = await response.json();
      const assistantMessage: Message = {
        role: 'assistant',
        content: data.reply,
        timestamp: data.timestamp,
      };

      const updatedMessages = [...newMessages, assistantMessage];
      setMessages(updatedMessages);
      saveHistory(updatedMessages);

      // 消费积分（在函数开始处已计算）
      const success = await consumeCredits(requiredCredits, isFirstMessage ? 'AI Agent 基础解读' : 'AI Agent 深度追问');
      if (!success) {
        console.error('Failed to consume credits');
      }
    } catch (err) {
      console.error('Chat Error:', err);
      setError(err instanceof Error ? err.message : '对话生成失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  // 处理 Enter 键发送（Shift+Enter 换行）
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const styleNames: Record<InterpretationStyle, string> = {
    standard: '标准风格',
    fire: '火神风格',
    moonlight: '月光风格',
    weston: '维斯顿风格',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900/95 border border-slate-700/50 rounded-xl shadow-2xl overflow-hidden animate-scale-in flex flex-col">
        {/* 头部 */}
        <div className="sticky top-0 bg-slate-900/95 border-b border-slate-700/50 p-6 flex items-center justify-between backdrop-blur-sm">
          <div>
            <h2 className="text-2xl font-serif text-amber-100 cinzel mb-1">
              AI 智能对话
            </h2>
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <span className="px-2 py-1 bg-amber-900/30 border border-amber-700/30 rounded text-amber-200">
                {styleNames[style]}
              </span>
              <span className="text-slate-500">·</span>
              <span>{cards.length} 张牌</span>
              <span className="text-slate-500">·</span>
              <span>{messages.length} 轮对话</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 text-slate-400 hover:text-amber-100 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* 消息列表 */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
          {messages.length === 0 && (
            <div className="text-center text-slate-500 py-12">
              <div className="text-4xl mb-4 flex items-center justify-center">
                <Icon icon="mdi:message-text" width="4rem" height="4rem" />
              </div>
              <div className="font-serif text-lg mb-2">开始与 AI 对话</div>
              <div className="text-sm">您可以追问、细化解读，或深入探讨塔罗牌的含义</div>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-lg p-4 ${
                  message.role === 'user'
                    ? 'bg-amber-900/30 border border-amber-700/30 text-amber-100'
                    : 'bg-slate-800/50 border border-slate-700/30 text-slate-200'
                }`}
              >
                <div className="font-serif text-base leading-relaxed whitespace-pre-wrap">
                  {message.content}
                </div>
                <div className="text-xs opacity-50 mt-2">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-800/50 border border-slate-700/30 rounded-lg p-4">
                <div className="flex items-center gap-2 text-slate-400">
                  <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                  <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                  <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }} />
                  <span className="ml-2 text-sm">AI 正在思考...</span>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-900/20 border border-red-700/30 rounded-lg text-red-200">
              <div className="font-bold mb-1">对话失败</div>
              <div className="text-sm">{error}</div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* 输入区域 */}
        <div className="sticky bottom-0 bg-slate-900/95 border-t border-slate-700/50 p-4 backdrop-blur-sm">
          <div className="flex gap-3">
            <textarea
              ref={inputRef}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入您的问题..."
              disabled={loading}
              className="flex-1 min-h-[60px] max-h-[120px] px-4 py-3 bg-slate-800/60 border border-slate-700/50 rounded-lg 
                     text-slate-200 placeholder-slate-500 
                     focus:outline-none focus:border-amber-500/50 focus:bg-slate-800/80
                     transition-all duration-300 resize-none
                     font-serif text-base leading-relaxed
                     disabled:opacity-50 disabled:cursor-not-allowed"
              rows={2}
            />
            <button
              onClick={handleSend}
              disabled={!inputMessage.trim() || loading}
              className="px-6 py-3 bg-gradient-to-r from-amber-600 to-amber-700 
                     hover:from-amber-500 hover:to-amber-600
                     disabled:from-slate-700 disabled:to-slate-800
                     disabled:cursor-not-allowed
                     text-white font-serif text-base tracking-wider rounded-lg
                     transition-all duration-300
                     shadow-lg shadow-amber-900/30
                     hover:shadow-xl hover:shadow-amber-900/40
                     disabled:shadow-none"
            >
              发送
            </button>
          </div>
          <div className="text-xs text-slate-500 mt-2 text-center">
            Shift + Enter 换行，Enter 发送
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;

