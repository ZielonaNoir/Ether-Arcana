'use client';

import React, { useState, useEffect } from 'react';
import { DrawResult } from '../../types';
import VoicePlayer from './VoicePlayer';
import { consumeCredits, hasEnoughCredits, CREDIT_COSTS } from '../lib/credits-supabase';

export type InterpretationStyle = 'standard' | 'fire' | 'moonlight' | 'weston';

interface AIInterpretationProps {
  question: string;
  cards: DrawResult[];
  style: InterpretationStyle;
  onClose?: () => void;
}

interface InterpretationResponse {
  interpretation: string;
  style: InterpretationStyle;
  timestamp: string;
}

/**
 * AI 解读结果展示组件
 */
export const AIInterpretation: React.FC<AIInterpretationProps> = ({
  question,
  cards,
  style,
  onClose,
}) => {
  const [interpretation, setInterpretation] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchInterpretation = async () => {
      // 检查积分
      if (!hasEnoughCredits(CREDIT_COSTS.AI_INTERPRETATION)) {
        setError(`积分不足，需要 ${CREDIT_COSTS.AI_INTERPRETATION} 积分才能进行 AI 解读`);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const response = await fetch('/api/kimi', {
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
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || '解读生成失败');
        }

        const data: InterpretationResponse = await response.json();
        setInterpretation(data.interpretation);
        
        // 消费积分
        const success = await consumeCredits(CREDIT_COSTS.AI_INTERPRETATION, 'AI 解读');
        if (!success) {
          console.error('Failed to consume credits');
        }
      } catch (err) {
        console.error('Interpretation Error:', err);
        setError(err instanceof Error ? err.message : '解读生成失败，请稍后重试');
      } finally {
        setLoading(false);
      }
    };

    if (cards.length > 0) {
      fetchInterpretation();
    }
  }, [question, cards, style]);

  const styleNames: Record<InterpretationStyle, string> = {
    standard: '标准风格',
    fire: '火神风格',
    moonlight: '月光风格',
    weston: '维斯顿风格',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-slate-900/95 border border-slate-700/50 rounded-xl shadow-2xl overflow-hidden animate-scale-in">
        {/* 头部 */}
        <div className="sticky top-0 bg-slate-900/95 border-b border-slate-700/50 p-6 flex items-center justify-between backdrop-blur-sm">
          <div>
            <h2 className="text-2xl font-serif text-amber-100 cinzel mb-1">
              AI 塔罗牌解读
            </h2>
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <span className="px-2 py-1 bg-amber-900/30 border border-amber-700/30 rounded text-amber-200">
                {styleNames[style]}
              </span>
              <span className="text-slate-500">·</span>
              <span>{cards.length} 张牌</span>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="px-4 py-2 text-slate-400 hover:text-amber-100 transition-colors"
            >
              ✕
            </button>
          )}
        </div>

        {/* 内容区域 */}
        <div className="overflow-y-auto max-h-[calc(90vh-120px)] p-6">
          {/* 用户问题 */}
          <div className="mb-6 p-4 bg-slate-800/50 border border-slate-700/30 rounded-lg">
            <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">您的问题</div>
            <div className="text-slate-200 font-serif text-lg">{question}</div>
          </div>

          {/* 加载状态 */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="w-12 h-12 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
              <div className="text-slate-400 font-serif">AI 正在解读中...</div>
            </div>
          )}

          {/* 错误状态 */}
          {error && (
            <div className="p-6 bg-red-900/20 border border-red-700/30 rounded-lg text-red-200">
              <div className="font-bold mb-2">解读失败</div>
              <div className="text-sm">{error}</div>
            </div>
          )}

          {/* 解读内容 */}
          {!loading && !error && interpretation && (
            <div className="space-y-4">
              <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">解读结果</div>
              <div 
                className="text-slate-200 font-serif text-base leading-relaxed whitespace-pre-wrap
                         prose prose-invert max-w-none
                         prose-headings:text-amber-100 prose-headings:font-serif
                         prose-p:text-slate-200 prose-p:leading-relaxed
                         prose-strong:text-amber-200 prose-strong:font-semibold
                         prose-ul:text-slate-200 prose-li:text-slate-300"
                dangerouslySetInnerHTML={{ 
                  __html: interpretation.split('\n').map((line) => {
                    if (line.trim() === '') return '<br />';
                    if (line.startsWith('##')) return `<h2 class="text-xl text-amber-100 mt-6 mb-3">${line.replace(/^##\s*/, '')}</h2>`;
                    if (line.startsWith('#')) return `<h3 class="text-lg text-amber-200 mt-4 mb-2">${line.replace(/^#\s*/, '')}</h3>`;
                    if (line.startsWith('-') || line.startsWith('*')) return `<li class="ml-4">${line.replace(/^[-*]\s*/, '')}</li>`;
                    return `<p class="mb-3">${line}</p>`;
                  }).join('')
                }}
              />
              
              {/* 语音播放器 */}
              <div className="mt-6 pt-6 border-t border-slate-700/30">
                <div className="text-xs text-slate-500 uppercase tracking-wider mb-3">语音播放</div>
                <VoicePlayer
                  text={interpretation}
                  style={style}
                  autoPlay={false}
                  onError={(error) => {
                    console.error('Voice playback error:', error);
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIInterpretation;

