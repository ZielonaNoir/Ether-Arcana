'use client';

import React, { useRef, useEffect, useState } from 'react';
import Image from 'next/image';
import { CardData, DrawResult } from '../../types';
import { CARD_BACK_URL } from '../lib/constants';
import { getCardDataAttributes, getCardClassName } from '../lib/card-visual-effects';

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
  const cardRef = useRef<HTMLDivElement>(null);
  const [isRevealed, setIsRevealed] = useState(true); // 默认显示正面（已抽出的牌）

  const sizeClasses: Record<string, string> = {
    small: 'w-24 h-40',
    medium: 'w-32 h-56',
    large: 'w-48 h-84',
    fill: 'w-full h-full', // 填充父容器
  };

  // 鼠标跟随效果
  useEffect(() => {
    if (!interactive || !cardRef.current) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = cardRef.current?.getBoundingClientRect();
      if (!rect || !cardRef.current) return;

      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;

      // 更新 CSS 变量
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const deltaX = e.clientX - (rect.left + centerX);
      const deltaY = e.clientY - (rect.top + centerY);
      const hyp = Math.sqrt(deltaX * deltaX + deltaY * deltaY) / Math.max(rect.width, rect.height) * 100;

      cardRef.current.style.setProperty('--mx', `${x}%`);
      cardRef.current.style.setProperty('--my', `${y}%`);
      cardRef.current.style.setProperty('--posx', `${x}%`);
      cardRef.current.style.setProperty('--posy', `${y}%`);
      cardRef.current.style.setProperty('--hyp', `${Math.min(hyp, 50)}`);
    };

    const handleMouseLeave = () => {
      if (cardRef.current) {
        cardRef.current.style.setProperty('--mx', '50%');
        cardRef.current.style.setProperty('--my', '50%');
        cardRef.current.style.setProperty('--posx', '50%');
        cardRef.current.style.setProperty('--posy', '50%');
        cardRef.current.style.setProperty('--hyp', '0');
      }
    };

    const cardElement = cardRef.current;
    if (cardElement) {
      cardElement.addEventListener('mousemove', handleMouseMove);
      cardElement.addEventListener('mouseleave', handleMouseLeave);
    }

    return () => {
      if (cardElement) {
        cardElement.removeEventListener('mousemove', handleMouseMove);
        cardElement.removeEventListener('mouseleave', handleMouseLeave);
      }
    };
  }, [interactive]);

  const visualClassName = getCardClassName(card, isReversed);
  const dataAttributes = getCardDataAttributes(card, isReversed);

  // 点击翻转卡片
  const handleCardClick = () => {
    if (interactive) {
      setIsRevealed(!isRevealed);
    }
  };

  return (
    <div
      ref={cardRef}
      className={`card ${visualClassName} ${sizeClasses[size]} ${className} ${interactive ? 'cursor-pointer' : ''} overflow-hidden rounded-sm ${isRevealed ? 'revealed' : ''}`}
      {...dataAttributes}
      onClick={handleCardClick}
      style={{
        position: 'relative',
        transformStyle: 'preserve-3d',
      }}
    >
      {/* Pokemon Cards CSS 结构 */}
      <div className="card__translater" style={{ width: '100%', height: '100%', position: 'relative' }}>
        <div
          className="card__rotator"
          style={{
            '--rx': isRevealed ? '0deg' : '180deg',
            width: '100%',
            height: '100%',
            position: 'relative',
          } as React.CSSProperties & { '--rx': string }}
        >
          {/* 卡片背面 */}
          <div
            className="card__back"
            style={{
              position: 'absolute',
              inset: 0,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            <Image
              src={CARD_BACK_URL}
              alt="Card Back"
              fill
              className="object-cover object-center"
              unoptimized
            />
          </div>

          {/* 卡片正面 */}
          <div
            className="card__front"
            style={{
              position: 'absolute',
              inset: 0,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            <Image
              src={card.image}
              alt={card.name}
              fill
              className={`object-cover object-center ${isReversed ? 'scale-y-[-1]' : ''}`}
              style={{
                filter: isReversed
                  ? 'brightness(0.7) contrast(1.2) saturate(0.8) hue-rotate(180deg)'
                  : 'brightness(1.0) contrast(1.0) saturate(1.0)',
              }}
              unoptimized
            />

            {/* 视觉效果层 */}
            <div className="card__shine" />
            <div className="card__glare" />

            {/* 逆位标识 - 简洁设计，符合首页设计语言 */}
            {isReversed && (
              <div
                className="absolute top-1.5 right-1.5 z-20"
              >
                <div
                  className="px-1.5 py-0.5 bg-slate-900/80 backdrop-blur-sm border border-amber-500/30 rounded-sm"
                  style={{
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
                  }}
                >
                  <span
                    className="text-xs font-serif tracking-wider text-amber-200"
                    style={{
                      fontFamily: "'Cormorant Garamond', serif",
                    }}
                  >
                    逆
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 卡片信息（可选）- fill 模式下也隐藏 */}
      {size !== 'small' && size !== 'fill' && (
        <div className="absolute bottom-0 left-0 right-0 text-center pb-2 z-10">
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
    <div className="flex items-start gap-3 sm:gap-4">
      <div className="flex-shrink-0">
        <TarotCardDisplay
          card={result.card}
          isReversed={result.isReversed}
          size="small"
          interactive={true}
        />
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="text-base sm:text-lg font-bold cinzel text-amber-200 truncate">{result.card.name}</h3>
        <span className="text-xs uppercase tracking-wider text-slate-400 block mt-1">
          {result.isReversed ? "Reversed · 逆位" : "Upright · 正位"}
        </span>
        <p className="text-xs sm:text-sm leading-relaxed text-slate-300 font-serif mt-2 line-clamp-3">
          {result.isReversed ? result.card.meaningReversed : result.card.meaningUpright}
        </p>
      </div>
    </div>
  );
};
