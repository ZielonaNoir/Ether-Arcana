'use client';

import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: () => void;
}

type AuthMode = 'signin' | 'signup';

/**
 * 用户认证模态框组件
 * 支持登录和注册
 */
export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === 'signup') {
        // 注册
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              name: name || undefined,
            },
          },
        });

        if (signUpError) throw signUpError;

        if (data.user) {
          setMessage('注册成功！正在登录...');
          // 等待用户记录创建（通过触发器）
          setTimeout(() => {
            onAuthSuccess();
            onClose();
          }, 1000);
        }
      } else {
        // 登录
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) throw signInError;

        if (data.user) {
          onAuthSuccess();
          onClose();
        }
      }
    } catch (err) {
      console.error('Auth Error:', err);
      setError(err instanceof Error ? err.message : '认证失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);

    try {
      // 使用环境变量或当前 origin 作为回调 URL
      const redirectUrl = process.env.NEXT_PUBLIC_APP_URL
        ? `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`
        : `${window.location.origin}/auth/callback`;

      const { data, error: googleError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });

      if (googleError) {
        throw googleError;
      }

      // OAuth 会重定向，所以这里不需要处理成功情况
      // 如果返回了 URL，说明重定向成功
      if (data?.url) {
        // 重定向到 Google 登录页面
        window.location.href = data.url;
      }
    } catch (err) {
      console.error('Google Sign In Error:', err);
      setError(err instanceof Error ? err.message : 'Google 登录失败，请检查网络连接或稍后重试');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-slate-900/95 border border-slate-700/50 rounded-xl shadow-2xl overflow-hidden animate-scale-in">
        {/* 头部 */}
        <div className="sticky top-0 bg-slate-900/95 border-b border-slate-700/50 p-6 flex items-center justify-between backdrop-blur-sm">
          <h2 className="text-2xl font-serif text-amber-100 cinzel">
            {mode === 'signin' ? '登录' : '注册'}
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
          {/* 错误/成功消息 */}
          {error && (
            <div className="mb-4 p-3 bg-red-900/20 border border-red-700/30 rounded-lg text-red-200 text-sm">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-4 p-3 bg-green-900/20 border border-green-700/30 rounded-lg text-green-200 text-sm">
              {message}
            </div>
          )}

          {/* 表单 */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-sm text-slate-400 mb-2">姓名（可选）</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800/60 border border-slate-700/50 rounded-lg 
                           text-slate-200 placeholder-slate-500 
                           focus:outline-none focus:border-amber-500/50 focus:bg-slate-800/80
                           transition-all duration-300"
                  placeholder="输入您的姓名"
                />
              </div>
            )}

            <div>
              <label className="block text-sm text-slate-400 mb-2">邮箱</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 bg-slate-800/60 border border-slate-700/50 rounded-lg 
                         text-slate-200 placeholder-slate-500 
                         focus:outline-none focus:border-amber-500/50 focus:bg-slate-800/80
                         transition-all duration-300"
                placeholder="your@email.com"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-2">密码</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full px-4 py-3 bg-slate-800/60 border border-slate-700/50 rounded-lg 
                         text-slate-200 placeholder-slate-500 
                         focus:outline-none focus:border-amber-500/50 focus:bg-slate-800/80
                         transition-all duration-300"
                placeholder="至少 6 个字符"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full px-6 py-3 bg-gradient-to-r from-amber-600 to-amber-700 
                       hover:from-amber-500 hover:to-amber-600
                       disabled:from-slate-700 disabled:to-slate-800
                       disabled:cursor-not-allowed
                       text-white font-serif text-base tracking-wider rounded-lg
                       transition-all duration-300
                       shadow-lg shadow-amber-900/30
                       hover:shadow-xl hover:shadow-amber-900/40
                       disabled:shadow-none"
            >
              {loading ? '处理中...' : mode === 'signin' ? '登录' : '注册'}
            </button>
          </form>

          {/* 分隔线 */}
          <div className="my-6 flex items-center">
            <div className="flex-1 border-t border-slate-700/50" />
            <span className="px-4 text-sm text-slate-500">或</span>
            <div className="flex-1 border-t border-slate-700/50" />
          </div>

          {/* Google 登录 */}
          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full px-6 py-3 bg-slate-800/60 hover:bg-slate-800/80 
                     border border-slate-700/50 rounded-lg 
                     text-slate-200 hover:text-white
                     disabled:opacity-50 disabled:cursor-not-allowed
                     transition-all duration-300 flex items-center justify-center gap-3"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>使用 Google 登录</span>
          </button>

          {/* 切换模式 */}
          <div className="mt-6 text-center text-sm text-slate-400">
            {mode === 'signin' ? (
              <>
                还没有账号？{' '}
                <button
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                    setMessage(null);
                  }}
                  className="text-amber-400 hover:text-amber-300 transition-colors"
                >
                  立即注册
                </button>
              </>
            ) : (
              <>
                已有账号？{' '}
                <button
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                    setMessage(null);
                  }}
                  className="text-amber-400 hover:text-amber-300 transition-colors"
                >
                  立即登录
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;

