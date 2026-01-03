/**
 * 分账系统工具函数
 * 处理分账计算、推广者佣金等逻辑
 */

import { supabase, TABLES } from './supabase';

export interface SplitPaymentConfig {
  id: string;
  name: string;
  platform_rate: number;
  partner_rate: number;
  channel_rate: number;
  is_active: boolean;
}

export interface SplitPaymentResult {
  platform_amount: number;
  partner_amount: number;
  channel_amount: number;
  affiliate_amount?: number;
}

/**
 * 获取当前激活的分账配置
 */
export async function getActiveSplitConfig(): Promise<SplitPaymentConfig | null> {
  try {
    const { data, error } = await supabase
      .from(TABLES.SPLIT_PAYMENT_CONFIGS)
      .select('*')
      .eq('is_active', true)
      .single();

    if (error) {
      console.error('Failed to get split config:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error getting split config:', error);
    return null;
  }
}

/**
 * 计算分账金额
 */
export function calculateSplit(
  totalAmount: number,
  config: SplitPaymentConfig,
  affiliateCommissionRate?: number
): SplitPaymentResult {
  const platformAmount = totalAmount * (config.platform_rate / 100);
  const partnerAmount = totalAmount * (config.partner_rate / 100);
  const channelAmount = totalAmount * (config.channel_rate / 100);

  let affiliateAmount = 0;
  if (affiliateCommissionRate && affiliateCommissionRate > 0) {
    // 推广者佣金从平台分成中扣除
    affiliateAmount = totalAmount * (affiliateCommissionRate / 100);
  }

  return {
    platform_amount: Number(platformAmount.toFixed(2)),
    partner_amount: Number(partnerAmount.toFixed(2)),
    channel_amount: Number(channelAmount.toFixed(2)),
    affiliate_amount: affiliateAmount > 0 ? Number(affiliateAmount.toFixed(2)) : undefined,
  };
}

/**
 * 记录分账信息
 */
export async function recordSplitPayment(
  paymentId: string,
  stripePaymentIntentId: string | null,
  totalAmount: number,
  splitResult: SplitPaymentResult,
  affiliateId?: string,
  configId?: string,
  metadata?: Record<string, unknown>
): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from(TABLES.SPLIT_PAYMENTS)
      .insert({
        payment_id: paymentId,
        stripe_payment_intent_id: stripePaymentIntentId,
        total_amount: totalAmount,
        platform_amount: splitResult.platform_amount,
        partner_amount: splitResult.partner_amount,
        channel_amount: splitResult.channel_amount,
        affiliate_id: affiliateId || null,
        config_id: configId || null,
        status: 'completed',
        completed_at: new Date().toISOString(),
        metadata: metadata || {},
      })
      .select('id')
      .single();

    if (error) {
      console.error('Failed to record split payment:', error);
      return null;
    }

    return data.id;
  } catch (error) {
    console.error('Error recording split payment:', error);
    return null;
  }
}

/**
 * 根据推广码查找推广者
 */
export async function findAffiliateByCode(affiliateCode: string) {
  try {
    const { data, error } = await supabase
      .from(TABLES.AFFILIATES)
      .select('*')
      .eq('affiliate_code', affiliateCode)
      .eq('is_active', true)
      .single();

    if (error) {
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error finding affiliate:', error);
    return null;
  }
}

/**
 * 记录推广佣金
 */
export async function recordAffiliateCommission(
  affiliateId: string,
  referredUserId: string,
  paymentId: string,
  paymentAmount: number,
  commissionAmount: number,
  metadata?: Record<string, unknown>
): Promise<string | null> {
  try {
    // 记录推广记录
    const { data: referralData, error: referralError } = await supabase
      .from(TABLES.AFFILIATE_REFERRALS)
      .insert({
        affiliate_id: affiliateId,
        referred_user_id: referredUserId,
        payment_id: paymentId,
        payment_amount: paymentAmount,
        commission_amount: commissionAmount,
        status: 'pending',
        metadata: metadata || {},
      })
      .select('id')
      .single();

    if (referralError) {
      console.error('Failed to record affiliate referral:', referralError);
      return null;
    }

    // 更新推广者的收益
    const { error: updateError } = await supabase.rpc('increment_affiliate_earnings', {
      affiliate_id: affiliateId,
      earnings: commissionAmount,
    });

    // 如果 RPC 函数不存在，使用直接更新
    if (updateError) {
      const { data: affiliateData } = await supabase
        .from(TABLES.AFFILIATES)
        .select('total_earnings, pending_earnings')
        .eq('id', affiliateId)
        .single();

      if (affiliateData) {
        await supabase
          .from(TABLES.AFFILIATES)
          .update({
            total_earnings: (affiliateData.total_earnings || 0) + commissionAmount,
            pending_earnings: (affiliateData.pending_earnings || 0) + commissionAmount,
          })
          .eq('id', affiliateId);
      }
    }

    return referralData.id;
  } catch (error) {
    console.error('Error recording affiliate commission:', error);
    return null;
  }
}

/**
 * 创建或获取推广者
 */
export async function createOrGetAffiliate(
  userId: string,
  commissionRate: number = 20.00
): Promise<string | null> {
  try {
    // 检查是否已存在
    const { data: existing } = await supabase
      .from(TABLES.AFFILIATES)
      .select('id')
      .eq('user_id', userId)
      .single();

    if (existing) {
      return existing.id;
    }

    // 生成推广码
    const affiliateCode = `AFF${Date.now()}${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    // 创建新推广者
    const { data, error } = await supabase
      .from(TABLES.AFFILIATES)
      .insert({
        user_id: userId,
        affiliate_code: affiliateCode,
        commission_rate: commissionRate,
      })
      .select('id')
      .single();

    if (error) {
      console.error('Failed to create affiliate:', error);
      return null;
    }

    return data.id;
  } catch (error) {
    console.error('Error creating affiliate:', error);
    return null;
  }
}

