'use client';

import React, { useState, useRef, useEffect } from 'react';
import Particles from './Particles';

interface QuestionInputProps {
  onSubmit: (question: string) => void;
  onCancel?: () => void;
  initialQuestion?: string;
}

/**
 * 问题输入组件
 * 提供问题输入框、示例问题展示和输入验证
 */
export const QuestionInput: React.FC<QuestionInputProps> = ({
  onSubmit,
  onCancel,
  initialQuestion = '',
}) => {
  const [question, setQuestion] = useState(initialQuestion);
  const [selectedExample, setSelectedExample] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 组件挂载动画
  useEffect(() => {
    // 使用 requestAnimationFrame 延迟状态更新，避免同步 setState
    requestAnimationFrame(() => {
      setIsMounted(true);
    });
  }, []);

  // 示例问题列表（来自 PRD）
  const exampleQuestions = [
    '创业还是留在大公司更适合我？',
    '对方不喜欢我，我该如何让自己放下？',
    '为何我在社交场合难以做真实的自己？',
    '异地恋还要继续坚持吗？',
    '如何处理与同事的项目分歧？',
    '如何与伴侣谈论金钱问题？',
    '如何应对突如其来的职位调整？',
    '我该怎样让喜欢的人注意到我？',
    '这段感情值得继续投入吗？',
    '现在换城市发展对我有利吗？',
    '如何与新上司建立良好关系？',
    '转行的决定是否明智？',
    '是否应该搬到新的城市生活？',
    '该接受这个高薪但高压的工作吗？',
  ];

  // 自动调整文本域高度
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [question]);

  // 处理示例问题点击
  const handleExampleClick = (example: string) => {
    setQuestion(example);
    setSelectedExample(example);
    textareaRef.current?.focus();
  };

  // 处理提交
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedQuestion = question.trim();

    if (trimmedQuestion.length < 3 || isSubmitting || isExiting) {
      return;
    }

    setIsSubmitting(true);
    setIsExiting(true);
    
    // 延迟提交，让动画完成
    setTimeout(() => {
      onSubmit(trimmedQuestion);
    }, 500);
  };

  // 处理取消
  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      setQuestion('');
      setSelectedExample(null);
    }
  };

  return (
    <div className={`relative w-full h-screen flex flex-col items-center justify-center bg-slate-900 text-amber-50 overflow-hidden ${isExiting ? 'page-fade-out' : ''}`}>
      {/* 背景层 */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,#1e293b_0%,#020617_100%)] opacity-80 z-0" />
      <div className="absolute inset-0 opacity-20 pointer-events-none z-0 bg-stardust"></div>

      {/* Particles Background */}
      <Particles
        className="absolute inset-0 z-0 pointer-events-none"
        particleColors={["#fbbf24", "#f59e0b", "#d97706"]}
        particleCount={200}
        particleSpread={10}
        speed={0.1}
        particleBaseSize={100}
        moveParticlesOnHover={true}
        alphaParticles={false}
        disableRotation={false}
      />

      {/* 内容层 */}
      <div className={`relative z-10 w-full max-w-2xl mx-auto px-4 space-y-6 ${isMounted ? 'question-input-enter' : 'opacity-0'}`}>
        {/* 标题 */}
        <div className="text-center space-y-2">
          <h2 className="text-3xl md:text-4xl font-serif text-amber-100 cinzel drop-shadow-[0_0_15px_rgba(251,191,36,0.3)]">
            提出您的问题
          </h2>
          <p className="text-sm text-slate-400 tracking-wider">
            让塔罗牌为您揭示答案
          </p>
        </div>

        {/* 问题输入表单 */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <textarea
              ref={textareaRef}
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                setSelectedExample(null);
              }}
              placeholder="在此输入您想要占卜的问题..."
              className="w-full min-h-[120px] px-4 py-3 bg-slate-800/60 border border-slate-700/50 rounded-lg 
                     text-slate-200 placeholder-slate-500 
                     focus:outline-none focus:border-amber-500/50 focus:bg-slate-800/80
                     transition-all duration-300 resize-none
                     font-serif text-base leading-relaxed
                     backdrop-blur-sm"
              rows={3}
              maxLength={500}
            />
            <div className="absolute bottom-2 right-2 text-xs text-slate-500">
              {question.length}/500
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={question.trim().length < 3 || isSubmitting}
              className={`flex-1 px-6 py-3 bg-gradient-to-r from-amber-600 to-amber-700 
                     hover:from-amber-500 hover:to-amber-600
                     disabled:from-slate-700 disabled:to-slate-800
                     disabled:cursor-not-allowed
                     text-white font-serif text-lg tracking-wider rounded-lg
                     transition-all duration-300
                     shadow-lg shadow-amber-900/30
                     hover:shadow-xl hover:shadow-amber-900/40
                     disabled:shadow-none
                     ${isSubmitting ? 'button-click-animation button-glow-animation' : ''}`}
            >
              {isSubmitting ? '正在抽取...' : '抽取塔罗牌'}
            </button>

            {onCancel && (
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSubmitting}
                className="px-6 py-3 bg-slate-800/60 border border-slate-700/50
                       hover:bg-slate-800/80 hover:border-slate-600
                       disabled:opacity-50 disabled:cursor-not-allowed
                       text-slate-300 font-serif text-lg tracking-wider rounded-lg
                       transition-all duration-300"
              >
                取消
              </button>
            )}
          </div>
        </form>

        {/* 示例问题 */}
        <div className="space-y-3">
          <div className="text-sm text-slate-400 text-center">
            或从以下示例中选择：
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[300px] overflow-y-auto 
                      scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent pr-2">
            {exampleQuestions.map((example, index) => (
              <button
                key={index}
                type="button"
                onClick={() => handleExampleClick(example)}
                disabled={isSubmitting}
                className={`px-4 py-2 text-left text-sm font-serif text-slate-300
                        rounded-lg border transition-all duration-300
                        disabled:opacity-50 disabled:cursor-not-allowed
                        example-item-enter
                        ${selectedExample === example
                    ? 'bg-amber-900/30 border-amber-500/50 text-amber-200 shadow-lg shadow-amber-900/20'
                    : 'bg-slate-800/40 border-slate-700/30 hover:bg-slate-800/60 hover:border-slate-600/50 hover:shadow-md'
                  }`}
                data-delay={Math.min(index * 50, 700).toString()}
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuestionInput;

