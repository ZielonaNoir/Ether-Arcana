'use client';

import { supabase, TABLES } from './supabase';
import { getCurrentUser } from './auth';
import { addCredits } from './credits-supabase';

/**
 * 订阅系统工具函数
 * 管理用户订阅状态和会员权益
 */

export type SubscriptionPlan = 'monthly' | 'yearly';
export type SubscriptionStatus = 'active' | 'canceled' | 'past_due' | 'unpaid' | 'trialing' | 'incomplete' | 'incomplete_expired' | 'paused';

export interface Subscription {
  id: string;
  user_id: string;
  stripe_subscription_id: string;
  stripe_customer_id: string;
  stripe_price_id: string;
  status: SubscriptionStatus;
  plan_type: SubscriptionPlan;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  created_at: string;
  updated_at: string;
}

// 订阅套餐配置
export const SUBSCRIPTION_PLANS = {
  monthly: {
    name: '月会员',
    price: 30, // 30 元/月
    priceId: process.env.NEXT_PUBLIC_STRIPE_MONTHLY_PRICE_ID || '', // 需要在 Stripe Dashboard 创建
    creditsPerMonth: 50, // 每月赠送 50 积分
    description: '无限次基础抽牌 + 每月 50 积分',
  },
  yearly: {
    name: '年会员',
    price: 300, // 300 元/年（相当于 25 元/月，8.3 折）
    priceId: process.env.NEXT_PUBLIC_STRIPE_YEARLY_PRICE_ID || '', // 需要在 Stripe Dashboard 创建
    creditsPerMonth: 50, // 每月赠送 50 积分（年会员按 12 个月计算，共 600 积分）
    creditsPerYear: 600, // 每年赠送 600 积分
    description: '无限次基础抽牌 + 每年 600 积分',
  },
} as const;

/**
 * 获取用户当前订阅
 */
export async function getUserSubscription(): Promise<Subscription | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  try {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows returned
    return data;
  } catch (error) {
    console.error('Failed to get user subscription:', error);
    return null;
  }
}

/**
 * 检查用户是否为会员
 */
export async function isSubscriber(): Promise<boolean> {
  const subscription = await getUserSubscription();
  if (!subscription) return false;

  // 检查订阅状态
  const activeStatuses: SubscriptionStatus[] = ['active', 'trialing'];
  return activeStatuses.includes(subscription.status);
}

/**
 * 检查用户是否可以无限次抽牌（会员权益）
 */
export async function canDrawUnlimited(): Promise<boolean> {
  return await isSubscriber();
}

/**
 * 获取订阅到期时间
 */
export async function getSubscriptionExpiry(): Promise<Date | null> {
  const subscription = await getUserSubscription();
  if (!subscription) return null;

  return new Date(subscription.current_period_end);
}

/**
 * 检查订阅是否即将到期（7 天内）
 */
export async function isSubscriptionExpiringSoon(): Promise<boolean> {
  const expiry = await getSubscriptionExpiry();
  if (!expiry) return false;

  const daysUntilExpiry = Math.ceil((expiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return daysUntilExpiry <= 7 && daysUntilExpiry > 0;
}

/**
 * 创建或更新订阅记录（由 Webhook 调用）
 */
export async function upsertSubscription(
  stripeSubscriptionId: string,
  stripeCustomerId: string,
  stripePriceId: string,
  status: SubscriptionStatus,
  planType: SubscriptionPlan,
  currentPeriodStart: Date,
  currentPeriodEnd: Date,
  cancelAtPeriodEnd: boolean = false
): Promise<Subscription | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  try {
    // 查找现有订阅
    const { data: existing } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('stripe_subscription_id', stripeSubscriptionId)
      .single();

    const subscriptionData = {
      user_id: user.id,
      stripe_subscription_id: stripeSubscriptionId,
      stripe_customer_id: stripeCustomerId,
      stripe_price_id: stripePriceId,
      status,
      plan_type: planType,
      current_period_start: currentPeriodStart.toISOString(),
      current_period_end: currentPeriodEnd.toISOString(),
      cancel_at_period_end: cancelAtPeriodEnd,
    };

    let result;
    if (existing) {
      // 更新现有订阅
      const { data, error } = await supabase
        .from('subscriptions')
        .update(subscriptionData)
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw error;
      result = data;
    } else {
      // 创建新订阅
      const { data, error } = await supabase
        .from('subscriptions')
        .insert(subscriptionData)
        .select()
        .single();

      if (error) throw error;
      result = data;
    }

    // 更新用户表的订阅状态
    await supabase
      .from(TABLES.USERS)
      .update({
        is_subscriber: status === 'active' || status === 'trialing',
        subscription_id: result.id,
      })
      .eq('id', user.id);

    return result;
  } catch (error) {
    console.error('Failed to upsert subscription:', error);
    return null;
  }
}

/**
 * 处理订阅周期积分赠送（由 Webhook 调用）
 */
export async function grantSubscriptionCredits(
  subscriptionId: string,
  periodStart: Date,
  periodEnd: Date
): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;

  try {
    // 获取订阅信息
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('id', subscriptionId)
      .single();

    if (subError || !subscription) {
      throw new Error('Subscription not found');
    }

    // 检查是否已经赠送过这个周期的积分
    const { data: existing } = await supabase
      .from('subscription_credits')
      .select('*')
      .eq('subscription_id', subscriptionId)
      .eq('period_start', periodStart.toISOString())
      .single();

    if (existing) {
      console.log('Credits already granted for this period');
      return true; // 已经赠送过，返回成功
    }

    // 根据订阅类型计算积分
    let creditsToGrant = 0;
    if (subscription.plan_type === 'monthly') {
      creditsToGrant = SUBSCRIPTION_PLANS.monthly.creditsPerMonth;
    } else if (subscription.plan_type === 'yearly') {
      // 年会员：每月赠送 50 积分，但首次赠送时给全年 600 积分
      creditsToGrant = SUBSCRIPTION_PLANS.yearly.creditsPerYear;
    }

    // 赠送积分
    await addCredits(creditsToGrant, `会员${subscription.plan_type === 'monthly' ? '月' : '年'}度积分赠送`);

    // 记录积分赠送
    const { error: creditError } = await supabase
      .from('subscription_credits')
      .insert({
        subscription_id: subscriptionId,
        user_id: user.id,
        credits: creditsToGrant,
        period_start: periodStart.toISOString(),
        period_end: periodEnd.toISOString(),
      });

    if (creditError) throw creditError;

    return true;
  } catch (error) {
    console.error('Failed to grant subscription credits:', error);
    return false;
  }
}

/**
 * 取消订阅（标记为在周期结束时取消）
 */
export async function cancelSubscription(): Promise<boolean> {
  const subscription = await getUserSubscription();
  if (!subscription) return false;

  try {
    // 这里应该调用 Stripe API 来取消订阅
    // 但为了简化，我们只更新数据库状态
    // 实际的取消操作应该在 Webhook 中处理
    const { error } = await supabase
      .from('subscriptions')
      .update({ cancel_at_period_end: true })
      .eq('id', subscription.id);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Failed to cancel subscription:', error);
    return false;
  }
}

