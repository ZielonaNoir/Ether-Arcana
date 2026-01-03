'use client';

import React, { useState } from 'react';
import { getCurrentUser } from '../lib/auth';
import { SUBSCRIPTION_PLANS, SubscriptionPlan } from '../lib/subscription';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>('monthly');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubscribe = async () => {
    setLoading(true);
    setError(null);

    try {
      const user = await getCurrentUser();
      if (!user) {
        setError('请先登录');
        setLoading(false);
        return;
      }

      // 调用 API 创建订阅
      const response = await fetch('/api/stripe/create-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planType: selectedPlan,
          userId: user.id,
          userEmail: user.email,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || '创建订阅失败');
      }

      const data = await response.json();

      // 跳转到 Stripe Checkout 页面
      if (data.url) {
        window.location.href = data.url;
        // 订阅链接创建成功后，调用 onSuccess 回调
        if (onSuccess) {
          onSuccess();
        }
      } else {
        throw new Error('未收到支付链接');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '订阅失败，请重试');
      setLoading(false);
    }
  };

  const monthlyPlan = SUBSCRIPTION_PLANS.monthly;
  const yearlyPlan = SUBSCRIPTION_PLANS.yearly;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl mx-4 bg-slate-900/95 border border-amber-500/30 rounded-lg shadow-2xl overflow-hidden">
        {/* 关闭按钮 */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-amber-200 transition-colors z-10"
          aria-label="关闭"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* 内容 */}
        <div className="p-6 md:p-8">
          <h2 className="text-2xl md:text-3xl font-serif text-amber-200 mb-2 text-center">
            成为会员
          </h2>
          <p className="text-slate-400 text-center mb-8">
            解锁无限次基础抽牌，每月赠送积分
          </p>

          {/* 套餐选择 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {/* 月会员 */}
            <div
              onClick={() => setSelectedPlan('monthly')}
              className={`relative p-6 rounded-lg border-2 cursor-pointer transition-all ${
                selectedPlan === 'monthly'
                  ? 'border-amber-500 bg-amber-500/10'
                  : 'border-slate-700 hover:border-amber-500/50'
              }`}
            >
              {selectedPlan === 'monthly' && (
                <div className="absolute top-2 right-2 w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-slate-900" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
              <h3 className="text-xl font-serif text-amber-200 mb-2">月会员</h3>
              <div className="text-3xl font-bold text-white mb-1">
                ¥{monthlyPlan.price}
                <span className="text-sm text-slate-400 font-normal">/月</span>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-slate-300">
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  无限次基础抽牌
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  每月赠送 {monthlyPlan.creditsPerMonth} 积分
                </li>
              </ul>
            </div>

            {/* 年会员 */}
            <div
              onClick={() => setSelectedPlan('yearly')}
              className={`relative p-6 rounded-lg border-2 cursor-pointer transition-all ${
                selectedPlan === 'yearly'
                  ? 'border-amber-500 bg-amber-500/10'
                  : 'border-slate-700 hover:border-amber-500/50'
              }`}
            >
              {selectedPlan === 'yearly' && (
                <div className="absolute top-2 right-2 w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-slate-900" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
              <div className="absolute top-2 left-2 px-2 py-1 bg-amber-500 text-slate-900 text-xs font-bold rounded">
                推荐
              </div>
              <h3 className="text-xl font-serif text-amber-200 mb-2">年会员</h3>
              <div className="text-3xl font-bold text-white mb-1">
                ¥{yearlyPlan.price}
                <span className="text-sm text-slate-400 font-normal">/年</span>
              </div>
              <div className="text-sm text-amber-400 mb-2">
                相当于 ¥{Math.round(yearlyPlan.price / 12)}/月（省 {Math.round((1 - yearlyPlan.price / (monthlyPlan.price * 12)) * 100)}%）
              </div>
              <ul className="mt-4 space-y-2 text-sm text-slate-300">
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  无限次基础抽牌
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  每年赠送 {yearlyPlan.creditsPerYear} 积分
                </li>
              </ul>
            </div>
          </div>

          {/* 错误提示 */}
          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded text-red-200 text-sm">
              {error}
            </div>
          )}

          {/* 操作按钮 */}
          <div className="flex gap-4">
            <button
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 
                       border border-slate-700 rounded-lg transition-all"
            >
              取消
            </button>
            <button
              onClick={handleSubscribe}
              disabled={loading}
              className="flex-1 px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white 
                       rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed
                       font-serif"
            >
              {loading ? '处理中...' : `订阅 ${selectedPlan === 'monthly' ? '月会员' : '年会员'}`}
            </button>
          </div>

          {/* 说明文字 */}
          <p className="mt-4 text-xs text-slate-500 text-center">
            订阅将自动续费，可随时取消。支付由 Stripe 安全处理。
          </p>
        </div>
      </div>
    </div>
  );
};

