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
    <div className={`space-y-2 ${className}`}>
      <div className="text-xs text-slate-500 uppercase tracking-wider">
        解读风格
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {styles.map((style) => (
          <button
            key={style.value}
            type="button"
            onClick={() => onStyleChange(style.value)}
            className={`relative px-2 py-2 rounded-sm border transition-all duration-300 backdrop-blur-sm
              ${
                selectedStyle === style.value
                  ? 'bg-slate-800 border-amber-500/50 text-amber-100'
                  : 'bg-slate-800/50 border-slate-700 text-slate-300 hover:bg-slate-800 hover:border-slate-600'
              }`}
          >
            <div className="flex items-center gap-1.5">
              <Icon icon={style.icon} width="1em" height="1em" className="flex-shrink-0" />
              <span className="font-serif text-xs font-medium truncate">{style.label}</span>
            </div>
            {selectedStyle === style.value && (
              <div className="absolute top-1 right-1 w-1 h-1 bg-amber-400 rounded-full" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

export default StyleSelector;

