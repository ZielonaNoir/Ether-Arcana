'use client';

import React, { useState, useEffect } from 'react';
import { getUserCredits, formatCredits, getCreditHistory, CreditTransaction } from '../lib/credits-supabase';
import PaymentModal from './PaymentModal';
import { SubscriptionModal } from './SubscriptionModal';
import { isSubscriber } from '../lib/subscription';

/**
 * 积分余额显示组件
 */
export const CreditDisplay: React.FC = () => {
  const [credits, setCredits] = useState<number>(0);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [showPayment, setShowPayment] = useState<boolean>(false);
  const [showSubscription, setShowSubscription] = useState<boolean>(false);
  const [history, setHistory] = useState<CreditTransaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isMember, setIsMember] = useState<boolean>(false);
  
  // 加载积分和历史
  const loadData = async () => {
    try {
      const [currentCredits, creditHistory, memberStatus] = await Promise.all([
        getUserCredits(),
        getCreditHistory(),
        isSubscriber(),
      ]);
      setCredits(currentCredits);
      setHistory(creditHistory);
      setIsMember(memberStatus);
    } catch (error) {
      console.error('Failed to load credit data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    
    // 定期更新（每 2 秒）
    const interval = setInterval(() => {
      loadData();
    }, 2000);
    
    return () => {
      clearInterval(interval);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 bg-slate-800/60 border border-slate-700/50 rounded-lg">
        <div className="w-4 h-4 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
        <span className="text-slate-400 text-sm">加载中...</span>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* 积分余额 */}
      <div
        className="flex items-center gap-2 px-4 py-2 bg-slate-800/60 hover:bg-slate-800/80 
                   border border-slate-700/50 rounded-lg text-amber-200 
                   transition-all duration-300 backdrop-blur-sm
                   hover:border-amber-500/50 cursor-pointer"
        onClick={() => {
          setShowHistory(!showHistory);
          if (!showHistory) {
            loadData(); // 打开历史时刷新数据
          }
        }}
      >
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
        </svg>
        <span className="font-serif text-sm tracking-wider">
          {formatCredits(credits)} 积分
        </span>
        {!isMember && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowSubscription(true);
            }}
            className="ml-2 px-2 py-1 bg-purple-600/20 hover:bg-purple-600/30 
                     border border-purple-500/30 rounded text-purple-200 text-xs
                     transition-all duration-300"
          >
            会员
          </button>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowPayment(true);
          }}
          className="ml-2 px-2 py-1 bg-amber-600/20 hover:bg-amber-600/30 
                   border border-amber-500/30 rounded text-amber-200 text-xs
                   transition-all duration-300"
        >
          充值
        </button>
      </div>

      {/* 支付模态框 */}
      <PaymentModal
        isOpen={showPayment}
        onClose={() => setShowPayment(false)}
        onSuccess={() => {
          setShowPayment(false);
          loadData(); // 刷新积分
        }}
      />

      {/* 订阅模态框 */}
      <SubscriptionModal
        isOpen={showSubscription}
        onClose={() => setShowSubscription(false)}
        onSuccess={() => {
          setShowSubscription(false);
          loadData(); // 刷新状态
        }}
      />

      {/* 积分历史弹窗 */}
      {showHistory && (
        <>
          {/* 背景遮罩 */}
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowHistory(false)}
          />
          
          {/* 历史记录面板 - 在按钮上方显示 */}
          <div className="absolute bottom-full right-0 mb-2 w-80 max-h-96 bg-slate-900/95 
                        border border-slate-700/50 rounded-lg shadow-2xl z-50 
                        overflow-hidden backdrop-blur-sm">
            {/* 头部 */}
            <div className="sticky top-0 bg-slate-900/95 border-b border-slate-700/50 p-4 
                          flex items-center justify-between backdrop-blur-sm">
              <h3 className="text-sm font-serif text-amber-100 tracking-wider">
                积分历史
              </h3>
              <button
                onClick={() => setShowHistory(false)}
                className="text-slate-400 hover:text-amber-100 transition-colors"
              >
                ✕
              </button>
            </div>
            
            {/* 历史记录列表 */}
            <div className="overflow-y-auto max-h-80 p-2 space-y-2 
                          scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
              {history.length === 0 ? (
                <div className="text-center text-slate-500 py-8 text-sm">
                  暂无交易记录
                </div>
              ) : (
                history.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="p-3 bg-slate-800/50 border border-slate-700/30 rounded-lg"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`text-xs font-semibold ${
                          transaction.type === 'add'
                            ? 'text-green-400'
                            : 'text-red-400'
                        }`}
                      >
                        {transaction.type === 'add' ? '+' : '-'}
                        {formatCredits(transaction.amount)}
                      </span>
                      <span className="text-xs text-slate-500">
                        {new Date(transaction.created_at).toLocaleString('zh-CN', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      余额: {formatCredits(transaction.balance)}
                    </div>
                    {transaction.description && (
                      <div className="text-xs text-slate-500 mt-1">
                        {transaction.description}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CreditDisplay;
