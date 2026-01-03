'use client';

import { supabase, TABLES } from './supabase';
import { getCurrentUser } from './auth';

/**
 * Supabase 积分系统工具函数
 * 从数据库读取和更新积分
 */

// 积分消费标准（复用自 credits.ts）
export const CREDIT_COSTS = {
  // 基础功能
  DRAW_CARD: 1, // 免费 20 次，之后需要 1 积分
  FREE_DRAWS_LIMIT: 20, // 免费抽牌次数限制
  
  // AI 功能
  AI_INTERPRETATION: 5, // 基础解读
  AI_AGENT_BASIC: 5, // AI Agent 基础解读
  AI_AGENT_DEEP: 3, // AI Agent 深度追问
  AI_AGENT_ROUND: 2, // AI Agent 多轮对话（每轮）
  AI_AGENT_MULTI_SPREAD: 10, // AI Agent 多牌阵分析
  
  // 语音功能
  VOICE_BASIC: 3, // 基础语音输出
  VOICE_REALTIME: 5, // 实时语音对话（每分钟）
} as const;

// 积分充值标准
export const CREDIT_PACKAGES = {
  BASIC: { credits: 100, price: 10, currency: 'CNY' }, // 100 积分 = 10 元
} as const;

/**
 * 获取用户积分余额（从 Supabase）
 */
export async function getUserCredits(): Promise<number> {
  const user = await getCurrentUser();
  if (!user) {
    // 未登录用户，返回默认值（兼容 localStorage）
    if (typeof window !== 'undefined') {
      try {
        const credits = localStorage.getItem('user_credits');
        return credits ? parseInt(credits, 10) : CREDIT_PACKAGES.BASIC.credits;
      } catch {
        return CREDIT_PACKAGES.BASIC.credits;
      }
    }
    return CREDIT_PACKAGES.BASIC.credits;
  }

  try {
    const { data, error } = await supabase
      .from(TABLES.USERS)
      .select('credits')
      .eq('id', user.id)
      .single();

    if (error) throw error;
    return data?.credits ?? CREDIT_PACKAGES.BASIC.credits;
  } catch (error) {
    console.error('Failed to get user credits:', error);
    return CREDIT_PACKAGES.BASIC.credits;
  }
}

/**
 * 设置用户积分余额
 */
export async function setUserCredits(credits: number): Promise<void> {
  const user = await getCurrentUser();
  if (!user) {
    // 未登录用户，保存到 localStorage（兼容）
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('user_credits', credits.toString());
      } catch (error) {
        console.error('Failed to set user credits:', error);
      }
    }
    return;
  }

  try {
    const { error } = await supabase
      .from(TABLES.USERS)
      .update({ credits })
      .eq('id', user.id);

    if (error) throw error;
  } catch (error) {
    console.error('Failed to set user credits:', error);
    throw error;
  }
}

/**
 * 消费积分
 * @param amount 消费的积分数量
 * @param description 交易描述
 * @returns 是否成功消费
 * 
 * 注意：对于基础抽牌（DRAW_CARD），会员用户不需要消费积分
 */
export async function consumeCredits(amount: number, description?: string): Promise<boolean> {
  // 如果是基础抽牌且用户是会员，不需要消费积分
  if (amount === CREDIT_COSTS.DRAW_CARD) {
    const { canDrawUnlimited } = await import('./subscription');
    const isUnlimited = await canDrawUnlimited();
    if (isUnlimited) {
      return true; // 会员免费抽牌
    }
  }
  const user = await getCurrentUser();
  if (!user) {
    // 未登录用户，使用 localStorage（兼容）
    if (typeof window !== 'undefined') {
      try {
        const currentCredits = parseInt(localStorage.getItem('user_credits') || '100', 10);
        if (currentCredits < amount) return false;
        
        const newCredits = currentCredits - amount;
        localStorage.setItem('user_credits', newCredits.toString());
        
        // 记录交易（localStorage）
        const history = JSON.parse(localStorage.getItem('credit_history') || '[]');
        history.push({
          type: 'consume',
          amount,
          balance: newCredits,
          timestamp: new Date().toISOString(),
          description,
        });
        localStorage.setItem('credit_history', JSON.stringify(history.slice(-100)));
        
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  try {
    // 获取当前积分
    const currentCredits = await getUserCredits();
    if (currentCredits < amount) return false;

    const newCredits = currentCredits - amount;

    // 更新积分
    await setUserCredits(newCredits);

    // 记录交易
    const { error: transactionError } = await supabase
      .from(TABLES.CREDIT_TRANSACTIONS)
      .insert({
        user_id: user.id,
        type: 'consume',
        amount,
        balance: newCredits,
        description,
      });

    if (transactionError) throw transactionError;

    return true;
  } catch (error) {
    console.error('Failed to consume credits:', error);
    return false;
  }
}

/**
 * 充值积分
 * @param amount 充值的积分数量
 * @param description 交易描述
 */
export async function addCredits(amount: number, description?: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) {
    // 未登录用户，使用 localStorage（兼容）
    if (typeof window !== 'undefined') {
      try {
        const currentCredits = parseInt(localStorage.getItem('user_credits') || '100', 10);
        const newCredits = currentCredits + amount;
        localStorage.setItem('user_credits', newCredits.toString());
        
        // 记录交易（localStorage）
        const history = JSON.parse(localStorage.getItem('credit_history') || '[]');
        history.push({
          type: 'add',
          amount,
          balance: newCredits,
          timestamp: new Date().toISOString(),
          description,
        });
        localStorage.setItem('credit_history', JSON.stringify(history.slice(-100)));
      } catch (error) {
        console.error('Failed to add credits:', error);
      }
    }
    return;
  }

  try {
    // 获取当前积分
    const currentCredits = await getUserCredits();
    const newCredits = currentCredits + amount;

    // 更新积分
    await setUserCredits(newCredits);

    // 记录交易
    const { error: transactionError } = await supabase
      .from(TABLES.CREDIT_TRANSACTIONS)
      .insert({
        user_id: user.id,
        type: 'add',
        amount,
        balance: newCredits,
        description,
      });

    if (transactionError) throw transactionError;
  } catch (error) {
    console.error('Failed to add credits:', error);
    throw error;
  }
}

/**
 * 检查是否有足够的积分
 */
export async function hasEnoughCredits(amount: number): Promise<boolean> {
  const credits = await getUserCredits();
  return credits >= amount;
}

/**
 * 获取免费抽牌次数
 */
export async function getFreeDrawsCount(): Promise<number> {
  const user = await getCurrentUser();
  if (!user) {
    // 未登录用户，使用 localStorage（兼容）
    if (typeof window !== 'undefined') {
      try {
        const count = localStorage.getItem('free_draws_count');
        return count ? parseInt(count, 10) : 0;
      } catch {
        return 0;
      }
    }
    return 0;
  }

  try {
    const { data, error } = await supabase
      .from(TABLES.USERS)
      .select('free_draws_count')
      .eq('id', user.id)
      .single();

    if (error) throw error;
    return data?.free_draws_count ?? 0;
  } catch (error) {
    console.error('Failed to get free draws count:', error);
    return 0;
  }
}

/**
 * 增加免费抽牌次数
 */
export async function incrementFreeDraws(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) {
    // 未登录用户，使用 localStorage（兼容）
    if (typeof window !== 'undefined') {
      try {
        const current = await getFreeDrawsCount();
        localStorage.setItem('free_draws_count', (current + 1).toString());
      } catch (error) {
        console.error('Failed to increment free draws:', error);
      }
    }
    return;
  }

  try {
    const current = await getFreeDrawsCount();
    const { error } = await supabase
      .from(TABLES.USERS)
      .update({ free_draws_count: current + 1 })
      .eq('id', user.id);

    if (error) throw error;
  } catch (error) {
    console.error('Failed to increment free draws:', error);
    throw error;
  }
}

/**
 * 检查是否可以免费抽牌
 * 会员用户无限次抽牌，非会员用户有 20 次免费额度
 */
export async function canDrawFree(): Promise<boolean> {
  // 检查是否为会员（会员无限次抽牌）
  const { canDrawUnlimited } = await import('./subscription');
  const isUnlimited = await canDrawUnlimited();
  if (isUnlimited) {
    return true; // 会员无限次
  }

  // 非会员检查免费次数
  const count = await getFreeDrawsCount();
  return count < CREDIT_COSTS.FREE_DRAWS_LIMIT;
}

/**
 * 积分交易记录类型
 */
export interface CreditTransaction {
  id: string;
  user_id: string;
  type: 'consume' | 'add';
  amount: number;
  balance: number;
  description?: string | null;
  created_at: string;
}

/**
 * 获取积分交易历史
 */
export async function getCreditHistory(): Promise<CreditTransaction[]> {
  const user = await getCurrentUser();
  if (!user) {
    // 未登录用户，从 localStorage 读取（兼容）
    if (typeof window !== 'undefined') {
      try {
        const history = localStorage.getItem('credit_history');
        return history ? JSON.parse(history) : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  try {
    const { data, error } = await supabase
      .from(TABLES.CREDIT_TRANSACTIONS)
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw error;
    return data ?? [];
  } catch (error) {
    console.error('Failed to get credit history:', error);
    return [];
  }
}

/**
 * 格式化积分显示
 */
export function formatCredits(credits: number): string {
  return credits.toLocaleString('zh-CN');
}

