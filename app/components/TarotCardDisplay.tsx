'use client';

import React from 'react';
import { CardData, DrawResult } from '../../types';
import { CARD_BACK_URL } from '../lib/constants';

interface TarotCardDisplayProps {
  card: CardData;
  isReversed?: boolean;
  size?: 'small' | 'medium' | 'large' | 'fill';
  interactive?: boolean;
  className?: string;
}

/**
 * 塔罗牌展示组件
 */
export const TarotCardDisplay: React.FC<TarotCardDisplayProps> = ({
  card,
  isReversed = false,
  size = 'medium',
  interactive = true,
  className = '',
}) => {
  const sizeClasses: Record<string, string> = {
    small: 'w-24 h-40',
    medium: 'w-32 h-56',
    large: 'w-48 h-84',
    fill: 'w-full h-full', // 填充父容器
  };

  return (
    <div
      className={`relative ${sizeClasses[size]} ${className} ${interactive ? 'cursor-pointer' : ''} overflow-hidden rounded-sm`}
    >
      {/* 卡片背面 */}
      <div className="absolute inset-0">
        <img
          src={CARD_BACK_URL}
          alt="Card Back"
          className="absolute inset-0 w-full h-full"
          style={{ 
            objectFit: 'cover', 
            objectPosition: 'center',
            minWidth: '100%',
            minHeight: '100%',
          }}
        />
      </div>
      
      {/* 卡片正面 */}
      <div className="absolute inset-0">
        <img
          src={card.image}
          alt={card.name}
          className={`absolute inset-0 w-full h-full ${isReversed ? 'scale-y-[-1]' : ''}`}
          style={{
            objectFit: 'cover',
            objectPosition: 'center',
            minWidth: '100%',
            minHeight: '100%',
            filter: isReversed 
              ? 'brightness(0.7) contrast(1.2) saturate(0.8) hue-rotate(180deg)' 
              : 'brightness(1.0) contrast(1.0) saturate(1.0)',
          }}
        />
        
        {/* 逆位标识 - 优雅设计 */}
        {isReversed && (
          <div 
            className="absolute top-3 right-3 z-20"
            style={{
              animation: 'reversed-badge-appear 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
            }}
          >
            <div className="relative">
              {/* 背景光晕效果 */}
              <div 
                className="absolute inset-0 blur-md opacity-60"
                style={{
                  background: 'radial-gradient(circle, rgba(139, 92, 246, 0.6) 0%, rgba(99, 102, 241, 0.3) 50%, transparent 100%)',
                  transform: 'scale(1.5)',
                }}
              />
              
              {/* 主容器 */}
              <div 
                className="relative px-1 py-0.5 rounded-lg backdrop-blur-sm border"
                style={{
                  background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.85) 0%, rgba(99, 102, 241, 0.75) 100%)',
                  borderColor: 'rgba(196, 181, 253, 0.1)',
                  borderWidth: '0.2px',
                  boxShadow: '0 4px 12px rgba(139, 92, 246, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
                }}
              >
                {/* 文字 */}
                <span 
                  className="text-sm font-serif tracking-wider"
                  style={{
                    fontFamily: "'Cormorant Garamond', serif",
                    color: '#fef3c7',
                    textShadow: '0 1px 2px rgba(0, 0, 0, 0.3), 0 0 8px rgba(196, 181, 253, 0.5)',
                    letterSpacing: '0.1em',
                  }}
                >
                  逆
                </span>
                
                {/* 装饰性光点 */}
                <div 
                  className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full"
                  style={{
                    background: 'radial-gradient(circle, rgba(255, 255, 255, 0.9) 0%, transparent 70%)',
                    boxShadow: '0 0 4px rgba(255, 255, 255, 0.8)',
                    animation: 'reversed-badge-glow 2s ease-in-out infinite',
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* 卡片信息（可选）- fill 模式下也隐藏 */}
      {size !== 'small' && size !== 'fill' && (
        <div className="absolute bottom-0 left-0 right-0 text-center pb-2">
          <div className="text-xs font-serif text-amber-200">{card.name_cn}</div>
        </div>
      )}
    </div>
  );
};

/**
 * 历史记录卡片组件（简化版）
 */
export const HistoryCard: React.FC<{ result: DrawResult }> = ({ result }) => {
  return (
    <div className="flex items-start gap-4">
      <TarotCardDisplay
        card={result.card}
        isReversed={result.isReversed}
        size="small"
        interactive={true}
      />
      <div className="flex-1">
        <h3 className="text-lg font-bold cinzel text-amber-200">{result.card.name}</h3>
        <span className="text-xs uppercase tracking-wider text-slate-400">
          {result.isReversed ? "Reversed · 逆位" : "Upright · 正位"}
        </span>
        <p className="text-sm leading-relaxed text-slate-300 font-serif mt-2">
          {result.isReversed ? result.card.meaningReversed : result.card.meaningUpright}
        </p>
      </div>
    </div>
  );
};

