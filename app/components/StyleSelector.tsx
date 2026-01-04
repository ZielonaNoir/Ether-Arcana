'use client';

import React from 'react';
import { InterpretationStyle } from './AIInterpretation';
import { Icon } from './Icon';

interface StyleSelectorProps {
  selectedStyle: InterpretationStyle;
  onStyleChange: (style: InterpretationStyle) => void;
  className?: string;
}

/**
 * AI 解读风格选择组件
 */
export const StyleSelector: React.FC<StyleSelectorProps> = ({
  selectedStyle,
  onStyleChange,
  className = '',
}) => {
  const styles: Array<{ value: InterpretationStyle; label: string; description: string; icon: string }> = [
    {
      value: 'standard',
      label: '标准',
      description: '专业客观，平衡全面',
      icon: 'mdi:scale-balance',
    },
    {
      value: 'fire',
      label: '火神',
      description: '直白犀利，实用建议',
      icon: 'mdi:fire',
    },
    {
      value: 'moonlight',
      label: '月光',
      description: '温柔优雅，心灵疗愈',
      icon: 'mdi:moon-waxing-crescent',
    },
    {
      value: 'weston',
      label: '维斯顿',
      description: '理性深度，学术分析',
      icon: 'mdi:book-open-variant',
    },
  ];

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="text-xs sm:text-sm text-slate-400 uppercase tracking-wider mb-2">
        解读风格
      </div>
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        {styles.map((style) => (
          <button
            key={style.value}
            type="button"
            onClick={() => onStyleChange(style.value)}
            className={`relative px-2 sm:px-4 py-2 sm:py-3 rounded-lg border transition-all duration-300
              ${
                selectedStyle === style.value
                  ? 'bg-amber-900/30 border-amber-500/50 text-amber-100 shadow-lg shadow-amber-900/20'
                  : 'bg-slate-800/40 border-slate-700/30 text-slate-300 hover:bg-slate-800/60 hover:border-slate-600/50'
              }`}
          >
            <div className="text-xl sm:text-2xl mb-0.5 sm:mb-1 flex items-center justify-center">
              <Icon icon={style.icon} width="1.5em" height="1.5em" />
            </div>
            <div className="font-serif text-xs sm:text-sm font-semibold mb-0.5 truncate">{style.label}</div>
            <div className="text-[10px] sm:text-xs opacity-70 line-clamp-2">{style.description}</div>
            {selectedStyle === style.value && (
              <div className="absolute top-1 right-1 w-1.5 h-1.5 sm:w-2 sm:h-2 bg-amber-500 rounded-full" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

export default StyleSelector;

