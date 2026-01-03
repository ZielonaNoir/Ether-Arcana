'use client';

import React, { useState, useEffect } from 'react';
import { DrawResult } from '../../types';
import VoicePlayer from './VoicePlayer';
import { consumeCredits, hasEnoughCredits, CREDIT_COSTS } from '../lib/credits-supabase';
import { InterpretationStyle } from './AIInterpretation';

interface SpreadAnalysisProps {
  question: string;
  cards: DrawResult[];
  style: InterpretationStyle;
  onClose?: () => void;
}

interface SpreadAnalysisResponse {
  interpretation: string;
  style: InterpretationStyle;
  timestamp: string;
  cardCount: number;
  spreadType: string;
}

/**
 * 多牌阵分析组件
 * 支持对多张牌进行综合分析
 */
export const SpreadAnalysis: React.FC<SpreadAnalysisProps> = ({
  question,
  cards,
  style,
  onClose,
}) => {
  const [interpretation, setInterpretation] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [spreadType, setSpreadType] = useState<string>('');

  useEffect(() => {
    const fetchAnalysis = async () => {
      // 检查积分
      if (!(await hasEnoughCredits(CREDIT_COSTS.AI_AGENT_MULTI_SPREAD))) {
        setError(`积分不足，需要 ${CREDIT_COSTS.AI_AGENT_MULTI_SPREAD} 积分才能进行多牌阵分析`);
        setLoading(false);
        return;
      }

      // 检查牌数
      if (cards.length < 2) {
        setError('多牌阵分析至少需要 2 张牌');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        // 根据牌数自动选择牌阵类型
        let autoSpreadType = '';
        if (cards.length === 3) {
          autoSpreadType = '三牌阵（过去-现在-未来）';
        } else if (cards.length === 5) {
          autoSpreadType = '五牌阵（十字牌阵）';
        } else if (cards.length === 7) {
          autoSpreadType = '七牌阵（凯尔特十字简化版）';
        } else if (cards.length === 10) {
          autoSpreadType = '十牌阵（凯尔特十字）';
        } else {
          autoSpreadType = `自由牌阵（${cards.length} 张牌）`;
        }

        const response = await fetch('/api/spread-analysis', {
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
            spreadType: autoSpreadType,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || '分析生成失败');
        }

        const data: SpreadAnalysisResponse = await response.json();
        setInterpretation(data.interpretation);
        setSpreadType(data.spreadType);
        
        // 消费积分
        const success = await consumeCredits(CREDIT_COSTS.AI_AGENT_MULTI_SPREAD, '多牌阵分析');
        if (!success) {
          console.error('Failed to consume credits');
        }
      } catch (err) {
        console.error('Spread Analysis Error:', err);
        setError(err instanceof Error ? err.message : '分析生成失败，请稍后重试');
      } finally {
        setLoading(false);
      }
    };

    if (cards.length >= 2) {
      fetchAnalysis();
    } else {
      setError('多牌阵分析至少需要 2 张牌');
      setLoading(false);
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
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900/95 border border-slate-700/50 rounded-xl shadow-2xl overflow-hidden animate-scale-in">
        {/* 头部 */}
        <div className="sticky top-0 bg-slate-900/95 border-b border-slate-700/50 p-6 flex items-center justify-between backdrop-blur-sm">
          <div>
            <h2 className="text-2xl font-serif text-amber-100 cinzel mb-1">
              多牌阵分析
            </h2>
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <span className="px-2 py-1 bg-amber-900/30 border border-amber-700/30 rounded text-amber-200">
                {styleNames[style]}
              </span>
              <span className="text-slate-500">·</span>
              <span>{cards.length} 张牌</span>
              {spreadType && (
                <>
                  <span className="text-slate-500">·</span>
                  <span className="px-2 py-1 bg-indigo-900/30 border border-indigo-700/30 rounded text-indigo-200">
                    {spreadType}
                  </span>
                </>
              )}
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

          {/* 牌阵预览 */}
          <div className="mb-6 p-4 bg-slate-800/50 border border-slate-700/30 rounded-lg">
            <div className="text-xs text-slate-500 uppercase tracking-wider mb-3">牌阵</div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {cards.map((card, index) => (
                <div
                  key={index}
                  className="p-3 bg-slate-700/30 border border-slate-600/30 rounded-lg text-center"
                >
                  <div className="text-xs text-slate-400 mb-1">位置 {index + 1}</div>
                  <div className="text-sm font-serif text-amber-200">{card.card.name_cn}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    {card.isReversed ? '逆位' : '正位'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 加载状态 */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="w-12 h-12 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
              <div className="text-slate-400 font-serif">AI 正在分析牌阵...</div>
            </div>
          )}

          {/* 错误状态 */}
          {error && (
            <div className="p-6 bg-red-900/20 border border-red-700/30 rounded-lg text-red-200">
              <div className="font-bold mb-2">分析失败</div>
              <div className="text-sm">{error}</div>
            </div>
          )}

          {/* 分析内容 */}
          {!loading && !error && interpretation && (
            <div className="space-y-4">
              <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">综合分析</div>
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

export default SpreadAnalysis;

