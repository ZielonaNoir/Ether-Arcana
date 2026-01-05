'use client';

import React, { useState, useEffect } from 'react';
import { signOut, getUserProfile } from '../lib/auth';
import { User } from '@supabase/supabase-js';
import { formatCredits } from '../lib/credits-supabase';
import { SubscriptionModal } from './SubscriptionModal';
import { isSubscriber, getSubscriptionExpiry } from '../lib/subscription';

interface UserProfile {
  id: string;
  email: string | null;
  name: string | null;
  credits: number;
  free_draws_count: number;
}

interface UserProfileProps {
  user: User;
  onSignOut: () => void;
}

/**
 * 用户资料组件
 * 显示用户信息和积分
 */
export const UserProfile: React.FC<UserProfileProps> = ({ user, onSignOut }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isMember, setIsMember] = useState<boolean>(false);
  const [subscriptionExpiry, setSubscriptionExpiry] = useState<Date | null>(null);
  const [showSubscription, setShowSubscription] = useState<boolean>(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const [profileData, memberStatus, expiry] = await Promise.all([
          getUserProfile(user.id),
          isSubscriber(),
          getSubscriptionExpiry(),
        ]);
        setProfile(profileData);
        setIsMember(memberStatus);
        setSubscriptionExpiry(expiry);
      } catch (error) {
        console.error('Failed to load profile:', error);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [user.id]);

  const handleSignOut = async () => {
    try {
      await signOut();
      onSignOut();
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 bg-slate-800/60 border border-slate-700/50 rounded-lg">
        <div className="w-4 h-4 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
        <span className="text-slate-400 text-sm">加载中...</span>
      </div>
    );
  }

  return (
    <div className="relative group">
      {/* 用户信息按钮 */}
      <button
        className="flex items-center gap-2 px-4 py-2 bg-slate-800/60 hover:bg-slate-800/80 
                   border border-slate-700/50 rounded-lg text-amber-200 
                   transition-all duration-300 backdrop-blur-sm
                   hover:border-amber-500/50"
      >
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-amber-700 
                      flex items-center justify-center text-white font-serif text-sm">
          {user.email?.[0]?.toUpperCase() || 'U'}
        </div>
        <div className="text-left">
          <div className="text-xs text-slate-400">{user.email}</div>
          {profile && (
            <div className="text-sm font-serif">
              {formatCredits(profile.credits)} 积分
            </div>
          )}
        </div>
      </button>

      {/* 下拉菜单 - 在按钮上方显示 */}
      <div className="absolute bottom-full right-0 mb-2 w-64 bg-slate-900/95 
                    border border-slate-700/50 rounded-lg shadow-2xl opacity-0 
                    invisible group-hover:opacity-100 group-hover:visible
                    transition-all duration-300 z-50 backdrop-blur-sm">
        <div className="p-4 space-y-3">
          {/* 用户信息 */}
          <div className="pb-3 border-b border-slate-700/50">
            <div className="text-sm font-serif text-amber-100 mb-1">
              {profile?.name || '用户'}
            </div>
            <div className="text-xs text-slate-400">{user.email}</div>
            {profile && (
              <div className="mt-2 text-xs text-slate-500">
                免费抽牌: {profile.free_draws_count} / 20
              </div>
            )}
            {isMember && subscriptionExpiry && (
              <div className="mt-2 text-xs text-purple-400">
                ⭐ 会员至: {subscriptionExpiry.toLocaleDateString('zh-CN')}
              </div>
            )}
          </div>

          {/* 订阅按钮 */}
          {!isMember && (
            <button
              onClick={() => setShowSubscription(true)}
              className="w-full px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-700 
                       hover:from-purple-500 hover:to-purple-600
                       border border-purple-500/30 rounded-lg text-white 
                       text-sm transition-all duration-300 font-serif"
            >
              成为会员
            </button>
          )}

          {/* 操作按钮 */}
          <button
            onClick={handleSignOut}
            className="w-full px-4 py-2 bg-red-900/30 hover:bg-red-900/50 
                     border border-red-700/30 rounded-lg text-red-200 
                     text-sm transition-all duration-300"
          >
            退出登录
          </button>
        </div>
      </div>

      {/* 订阅模态框 */}
      <SubscriptionModal
        isOpen={showSubscription}
        onClose={() => setShowSubscription(false)}
        onSuccess={() => {
          setShowSubscription(false);
          // 重新加载资料
          const loadProfile = async () => {
            try {
              const [profileData, memberStatus, expiry] = await Promise.all([
                getUserProfile(user.id),
                isSubscriber(),
                getSubscriptionExpiry(),
              ]);
              setProfile(profileData);
              setIsMember(memberStatus);
              setSubscriptionExpiry(expiry);
            } catch (error) {
              console.error('Failed to reload profile:', error);
            }
          };
          loadProfile();
        }}
      />
    </div>
  );
};

export default UserProfile;

