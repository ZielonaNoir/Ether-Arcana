import { createClient } from '@supabase/supabase-js';

/**
 * Supabase 客户端配置
 * 从环境变量读取配置
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.');
}

/**
 * Supabase 客户端实例
 * 用于客户端组件
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

/**
 * 数据库表名常量
 */
export const TABLES = {
  USERS: 'users',
  CREDITS: 'credits',
  CREDIT_TRANSACTIONS: 'credit_transactions',
  CHAT_HISTORIES: 'chat_histories',
  DRAW_HISTORIES: 'draw_histories',
  SUBSCRIPTIONS: 'subscriptions',
  SUBSCRIPTION_CREDITS: 'subscription_credits',
  SPLIT_PAYMENT_CONFIGS: 'split_payment_configs',
  SPLIT_PAYMENTS: 'split_payments',
  AFFILIATES: 'affiliates',
  AFFILIATE_REFERRALS: 'affiliate_referrals',
  SETTLEMENTS: 'settlements',
} as const;

