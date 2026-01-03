'use client';

import React, { useState } from 'react';
import { getCurrentUser } from '../lib/auth';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void; // Called after successful payment redirect // 支付成功回调（可选）
}

type PackageType = 'BASIC' | 'PREMIUM' | 'ULTIMATE';

interface PackageInfo {
  credits: number;
  price: number;
  name: string;
  description: string;
  discount?: string;
}

const PACKAGES: Record<PackageType, PackageInfo> = {
  BASIC: {
    credits: 100,
    price: 10,
    name: '基础套餐',
    description: '适合偶尔使用的用户',
  },
  PREMIUM: {
    credits: 500,
    price: 45,
    name: '高级套餐',
    description: '9 折优惠，适合经常使用的用户',
    discount: '9折',
  },
  ULTIMATE: {
    credits: 1000,
    price: 80,
    name: '终极套餐',
    description: '8 折优惠，适合重度用户',
    discount: '8折',
  },
};

/**
 * 支付模态框组件
 * 显示积分套餐并创建支付链接
 */
export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [selectedPackage, setSelectedPackage] = useState<PackageType>('BASIC');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handlePayment = async () => {
    setLoading(true);
    setError(null);

    try {
      // 获取当前用户
      const user = await getCurrentUser();
      if (!user) {
        setError('请先登录');
        setLoading(false);
        return;
      }

      // 创建支付链接
      const response = await fetch('/api/stripe/create-payment-link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          packageType: selectedPackage,
          userId: user.id,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '创建支付链接失败');
      }

      const data = await response.json();

      // 在跳转前调用成功回调（如果提供）
      if (onSuccess) {
        onSuccess();
      }

      // 跳转到 Stripe 支付页面
      window.location.href = data.paymentLinkUrl;
    } catch (err) {
      console.error('Payment Error:', err);
      setError(err instanceof Error ? err.message : '支付失败，请稍后重试');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-slate-900/95 border border-slate-700/50 rounded-xl shadow-2xl overflow-hidden animate-scale-in">
        {/* 头部 */}
        <div className="sticky top-0 bg-slate-900/95 border-b border-slate-700/50 p-6 flex items-center justify-between backdrop-blur-sm">
          <h2 className="text-2xl font-serif text-amber-100 cinzel">
            积分充值
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-amber-100 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* 内容 */}
        <div className="p-6">
          {/* 错误消息 */}
          {error && (
            <div className="mb-4 p-3 bg-red-900/20 border border-red-700/30 rounded-lg text-red-200 text-sm">
              {error}
            </div>
          )}

          {/* 套餐选择 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {Object.entries(PACKAGES).map(([key, pkg]) => (
              <button
                key={key}
                onClick={() => setSelectedPackage(key as PackageType)}
                className={`p-4 rounded-lg border-2 transition-all duration-300 ${
                  selectedPackage === key
                    ? 'border-amber-500 bg-amber-500/10'
                    : 'border-slate-700/50 bg-slate-800/50 hover:border-amber-500/50'
                }`}
              >
                {pkg.discount && (
                  <div className="absolute -top-2 -right-2 bg-gradient-to-r from-amber-500 to-amber-600 text-white text-xs px-2 py-1 rounded-full font-bold">
                    {pkg.discount}
                  </div>
                )}
                <div className="text-center">
                  <div className="text-lg font-serif text-amber-100 mb-1">
                    {pkg.name}
                  </div>
                  <div className="text-2xl font-bold text-amber-400 mb-1">
                    {pkg.credits} 积分
                  </div>
                  <div className="text-sm text-slate-400 mb-2">
                    ¥{pkg.price}
                  </div>
                  <div className="text-xs text-slate-500">
                    {pkg.description}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* 支付按钮 */}
          <button
            onClick={handlePayment}
            disabled={loading}
            className="w-full px-6 py-3 bg-gradient-to-r from-amber-600 to-amber-700 
                     hover:from-amber-500 hover:to-amber-600
                     disabled:from-slate-700 disabled:to-slate-800
                     disabled:cursor-not-allowed
                     text-white font-serif text-base tracking-wider rounded-lg
                     transition-all duration-300
                     shadow-lg shadow-amber-900/30
                     hover:shadow-xl hover:shadow-amber-900/40
                     disabled:shadow-none
                     flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>处理中...</span>
              </>
            ) : (
              <>
                <span>支付 ¥{PACKAGES[selectedPackage].price}</span>
                <span className="text-sm opacity-80">
                  ({PACKAGES[selectedPackage].credits} 积分)
                </span>
              </>
            )}
          </button>

          {/* 提示信息 */}
          <div className="mt-4 text-xs text-slate-500 text-center">
            支付完成后，积分将自动充值到您的账户
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;

