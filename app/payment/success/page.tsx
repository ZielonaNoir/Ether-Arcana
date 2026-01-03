'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { getCurrentUser } from '../../lib/auth';

/**
 * 支付成功页面内容组件
 */
function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState<string>('');

  useEffect(() => {
    const handlePaymentSuccess = async () => {
      const sessionId = searchParams.get('session_id');
      const userId = searchParams.get('user_id');
      const credits = searchParams.get('credits');

      if (!sessionId || !userId || !credits) {
        setStatus('error');
        setMessage('支付信息不完整');
        return;
      }

      try {
        // 验证用户
        const user = await getCurrentUser();
        if (!user || user.id !== userId) {
          setStatus('error');
          setMessage('用户验证失败');
          return;
        }

        // 检查积分是否已经充值（防止重复充值）
        // 注意：实际充值应该由 webhook 处理，这里只是显示成功信息
        setStatus('success');
        setMessage(`成功充值 ${credits} 积分！`);

        // 3 秒后跳转到首页
        setTimeout(() => {
          router.push('/');
        }, 3000);
      } catch (error) {
        console.error('Payment Success Error:', error);
        setStatus('error');
        setMessage('处理支付结果时出错');
      }
    };

    handlePaymentSuccess();
  }, [searchParams, router]);

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-800/50 border border-slate-700/50 rounded-xl p-8 text-center">
        {status === 'loading' && (
          <>
            <div className="w-16 h-16 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin mx-auto mb-4" />
            <h1 className="text-2xl font-serif text-amber-100 cinzel mb-2">
              处理中...
            </h1>
            <p className="text-slate-400">
              正在验证支付信息
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-2xl font-serif text-amber-100 cinzel mb-2">
              支付成功！
            </h1>
            <p className="text-slate-400 mb-4">
              {message}
            </p>
            <p className="text-sm text-slate-500">
              3 秒后自动跳转到首页...
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h1 className="text-2xl font-serif text-red-100 cinzel mb-2">
              支付处理失败
            </h1>
            <p className="text-slate-400 mb-4">
              {message}
            </p>
            <button
              onClick={() => router.push('/')}
              className="px-6 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-colors"
            >
              返回首页
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * 支付成功页面
 * 处理支付回调并显示成功信息
 */
export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-800/50 border border-slate-700/50 rounded-xl p-8 text-center">
          <div className="w-16 h-16 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin mx-auto mb-4" />
          <h1 className="text-2xl font-serif text-amber-100 cinzel mb-2">
            加载中...
          </h1>
        </div>
      </div>
    }>
      <PaymentSuccessContent />
    </Suspense>
  );
}

