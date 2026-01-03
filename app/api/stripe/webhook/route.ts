import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { supabase, TABLES } from '../../../lib/supabase';
import {
  getActiveSplitConfig,
  calculateSplit,
  recordSplitPayment,
  findAffiliateByCode,
  recordAffiliateCommission,
} from '../../../lib/split-payment';

/**
 * Stripe Webhook 处理
 * 处理支付成功事件并充值积分
 * 处理订阅生命周期事件
 */

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-12-15.clover',
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

/**
 * 从 Stripe Price ID 判断订阅类型
 */
function getPlanTypeFromPriceId(priceId: string): 'monthly' | 'yearly' {
  // 这里需要根据实际的 Price ID 来判断
  // 或者从 Price 对象中获取 interval
  // 为了简化，我们假设可以通过环境变量或 Price 对象来判断
  if (process.env.STRIPE_MONTHLY_PRICE_ID && priceId === process.env.STRIPE_MONTHLY_PRICE_ID) {
    return 'monthly';
  }
  if (process.env.STRIPE_YEARLY_PRICE_ID && priceId === process.env.STRIPE_YEARLY_PRICE_ID) {
    return 'yearly';
  }
  // 默认返回 monthly，实际应该从 Price 对象获取
  return 'monthly';
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get('stripe-signature');

  if (!signature) {
    return NextResponse.json(
      { error: 'No signature' },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return NextResponse.json(
      { error: 'Webhook signature verification failed' },
      { status: 400 }
    );
  }

  // 处理支付成功事件
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    
    try {
      const userId = session.metadata?.userId;
      const credits = parseInt(session.metadata?.credits || '0', 10);

      if (!userId || !credits) {
        console.error('Missing userId or credits in metadata');
        return NextResponse.json({ received: true });
      }

      // 获取当前积分
      const { data: userData, error: userError } = await supabase
        .from(TABLES.USERS)
        .select('credits')
        .eq('id', userId)
        .single();

      if (userError) {
        console.error('Failed to get user credits:', userError);
        return NextResponse.json({ received: true });
      }

      const currentCredits = userData?.credits || 0;
      const newCredits = currentCredits + credits;

      // 更新积分
      const { error: updateError } = await supabase
        .from(TABLES.USERS)
        .update({ credits: newCredits })
        .eq('id', userId);

      if (updateError) {
        console.error('Failed to update credits:', updateError);
        return NextResponse.json({ received: true });
      }

      // 记录交易
      const { data: transactionData, error: transactionError } = await supabase
        .from(TABLES.CREDIT_TRANSACTIONS)
        .insert({
          user_id: userId,
          type: 'add',
          amount: credits,
          balance: newCredits,
          description: `Stripe 支付充值 - ${credits} 积分`,
        })
        .select('id')
        .single();

      if (transactionError) {
        console.error('Failed to record transaction:', transactionError);
      }

      // 分账处理
      if (transactionData?.id) {
        try {
          // 获取支付金额（从 Stripe Session 获取）
          const paymentAmount = session.amount_total ? session.amount_total / 100 : 0; // 转换为元
          
          // 获取分账配置
          const splitConfig = await getActiveSplitConfig();
          if (splitConfig) {
            // 检查是否有推广者
            const affiliateCode = session.metadata?.affiliateCode;
            let affiliateId: string | undefined;
            let affiliateCommissionRate: number | undefined;

            if (affiliateCode) {
              const affiliate = await findAffiliateByCode(affiliateCode);
              if (affiliate) {
                affiliateId = affiliate.id;
                affiliateCommissionRate = affiliate.commission_rate;
              }
            }

            // 计算分账
            const splitResult = calculateSplit(paymentAmount, splitConfig, affiliateCommissionRate);

            // 记录分账
            const paymentIntentId = typeof session.payment_intent === 'string' 
              ? session.payment_intent 
              : session.payment_intent?.id || null;

            await recordSplitPayment(
              transactionData.id,
              paymentIntentId,
              paymentAmount,
              splitResult,
              affiliateId,
              splitConfig.id,
              {
                stripe_session_id: session.id,
                credits: credits,
              }
            );

            // 如果有推广者，记录佣金
            if (affiliateId && splitResult.affiliate_amount && splitResult.affiliate_amount > 0) {
              await recordAffiliateCommission(
                affiliateId,
                userId,
                transactionData.id,
                paymentAmount,
                splitResult.affiliate_amount,
                {
                  stripe_session_id: session.id,
                  credits: credits,
                }
              );
            }

            console.log(`Split payment recorded: Platform ${splitResult.platform_amount}, Partner ${splitResult.partner_amount}, Channel ${splitResult.channel_amount}, Affiliate ${splitResult.affiliate_amount || 0}`);
          }
        } catch (splitError) {
          console.error('Error processing split payment:', splitError);
          // 不阻止支付流程，只记录错误
        }
      }

      console.log(`Successfully added ${credits} credits to user ${userId}`);
    } catch (error) {
      console.error('Error processing checkout.session.completed:', error);
    }
  }

  // 处理延迟支付成功事件（如银行转账）
  if (event.type === 'checkout.session.async_payment_succeeded') {
    const session = event.data.object as Stripe.Checkout.Session;
    
    try {
      const userId = session.metadata?.userId;
      const credits = parseInt(session.metadata?.credits || '0', 10);

      if (!userId || !credits) {
        console.error('Missing userId or credits in metadata');
        return NextResponse.json({ received: true });
      }

      // 获取当前积分
      const { data: userData, error: userError } = await supabase
        .from(TABLES.USERS)
        .select('credits')
        .eq('id', userId)
        .single();

      if (userError) {
        console.error('Failed to get user credits:', userError);
        return NextResponse.json({ received: true });
      }

      const currentCredits = userData?.credits || 0;
      const newCredits = currentCredits + credits;

      // 更新积分
      const { error: updateError } = await supabase
        .from(TABLES.USERS)
        .update({ credits: newCredits })
        .eq('id', userId);

      if (updateError) {
        console.error('Failed to update credits:', updateError);
        return NextResponse.json({ received: true });
      }

      // 记录交易
      const { data: transactionData, error: transactionError } = await supabase
        .from(TABLES.CREDIT_TRANSACTIONS)
        .insert({
          user_id: userId,
          type: 'add',
          amount: credits,
          balance: newCredits,
          description: `Stripe 支付充值（延迟到账）- ${credits} 积分`,
        })
        .select('id')
        .single();

      if (transactionError) {
        console.error('Failed to record transaction:', transactionError);
      }

      // 分账处理（与同步支付相同逻辑）
      if (transactionData?.id) {
        try {
          const paymentAmount = session.amount_total ? session.amount_total / 100 : 0;
          const splitConfig = await getActiveSplitConfig();
          
          if (splitConfig) {
            const affiliateCode = session.metadata?.affiliateCode;
            let affiliateId: string | undefined;
            let affiliateCommissionRate: number | undefined;

            if (affiliateCode) {
              const affiliate = await findAffiliateByCode(affiliateCode);
              if (affiliate) {
                affiliateId = affiliate.id;
                affiliateCommissionRate = affiliate.commission_rate;
              }
            }

            const splitResult = calculateSplit(paymentAmount, splitConfig, affiliateCommissionRate);
            const paymentIntentId = typeof session.payment_intent === 'string' 
              ? session.payment_intent 
              : session.payment_intent?.id || null;

            await recordSplitPayment(
              transactionData.id,
              paymentIntentId,
              paymentAmount,
              splitResult,
              affiliateId,
              splitConfig.id,
              {
                stripe_session_id: session.id,
                credits: credits,
                async_payment: true,
              }
            );

            if (affiliateId && splitResult.affiliate_amount && splitResult.affiliate_amount > 0) {
              await recordAffiliateCommission(
                affiliateId,
                userId,
                transactionData.id,
                paymentAmount,
                splitResult.affiliate_amount,
                {
                  stripe_session_id: session.id,
                  credits: credits,
                  async_payment: true,
                }
              );
            }
          }
        } catch (splitError) {
          console.error('Error processing split payment (async):', splitError);
        }
      }

      console.log(`Successfully added ${credits} credits to user ${userId} (async payment)`);
    } catch (error) {
      console.error('Error processing checkout.session.async_payment_succeeded:', error);
    }
  }

  // 处理订阅创建/更新事件
  if (event.type === 'customer.subscription.created' || event.type === 'customer.subscription.updated') {
    const subscription = event.data.object as Stripe.Subscription;
    
    // 获取订阅周期时间（从时间戳转换为 Date）
    // current_period_start 和 current_period_end 是 Unix 时间戳（秒）
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const currentPeriodStart = new Date((subscription as any).current_period_start * 1000);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const currentPeriodEnd = new Date((subscription as any).current_period_end * 1000);
    
    try {
      const userId = subscription.metadata?.userId;
      const planType = subscription.metadata?.planType as 'monthly' | 'yearly' || getPlanTypeFromPriceId(subscription.items.data[0]?.price.id || '');

      if (!userId) {
        console.error('Missing userId in subscription metadata');
        return NextResponse.json({ received: true });
      }

      // 获取或创建订阅记录
      const { data: existing } = await supabase
        .from(TABLES.SUBSCRIPTIONS)
        .select('*')
        .eq('stripe_subscription_id', subscription.id)
        .single();

      const subscriptionData = {
        user_id: userId,
        stripe_subscription_id: subscription.id,
        stripe_customer_id: subscription.customer as string,
        stripe_price_id: subscription.items.data[0]?.price.id || '',
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        status: subscription.status as any,
        plan_type: planType,
        current_period_start: currentPeriodStart.toISOString(),
        current_period_end: currentPeriodEnd.toISOString(),
        cancel_at_period_end: subscription.cancel_at_period_end || false,
      };

      if (existing) {
        // 更新现有订阅
        await supabase
          .from(TABLES.SUBSCRIPTIONS)
          .update(subscriptionData)
          .eq('id', existing.id);
      } else {
        // 创建新订阅
        await supabase
          .from(TABLES.SUBSCRIPTIONS)
          .insert(subscriptionData);
      }

      // 更新用户表的订阅状态
      await supabase
        .from(TABLES.USERS)
        .update({
          is_subscriber: subscription.status === 'active' || subscription.status === 'trialing',
        })
        .eq('id', userId);

      console.log(`Subscription ${subscription.id} ${event.type} for user ${userId}`);
    } catch (error) {
      console.error('Error processing subscription event:', error);
    }
  }

  // 处理订阅周期续费事件（赠送积分）
  if (event.type === 'invoice.payment_succeeded') {
    const invoice = event.data.object as Stripe.Invoice;
    
    try {
      // 检查是否是订阅相关的发票
      // invoice.subscription 可能是 string (ID) 或 Stripe.Subscription 对象
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const subscriptionId = typeof (invoice as any).subscription === 'string' 
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ? (invoice as any).subscription 
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        : (invoice as any).subscription?.id;
      
      if (!subscriptionId) {
        // 不是订阅相关的发票，跳过
        return NextResponse.json({ received: true });
      }
      
      // 获取订阅信息
      const { data: subscriptionData, error: subError } = await supabase
        .from(TABLES.SUBSCRIPTIONS)
        .select('*')
        .eq('stripe_subscription_id', subscriptionId)
        .single();

      if (subError || !subscriptionData) {
        console.error('Subscription not found:', subscriptionId);
        return NextResponse.json({ received: true });
      }

      // 检查是否已经赠送过这个周期的积分
      const periodStart = new Date(subscriptionData.current_period_start);
      const periodEnd = new Date(subscriptionData.current_period_end);

      const { data: existing } = await supabase
        .from(TABLES.SUBSCRIPTION_CREDITS)
        .select('*')
        .eq('subscription_id', subscriptionData.id)
        .eq('period_start', periodStart.toISOString())
        .single();

      if (existing) {
        console.log('Credits already granted for this period');
        return NextResponse.json({ received: true });
      }

      // 计算应赠送的积分
      let creditsToGrant = 0;
      if (subscriptionData.plan_type === 'monthly') {
        creditsToGrant = 50; // 月会员每月 50 积分
      } else if (subscriptionData.plan_type === 'yearly') {
        // 年会员：首次赠送 600 积分，后续每月 50 积分
        // 这里简化处理，每次赠送 50 积分（实际应该判断是否是首次）
        creditsToGrant = 50;
      }

      // 赠送积分
      const { data: userData } = await supabase
        .from(TABLES.USERS)
        .select('credits')
        .eq('id', subscriptionData.user_id)
        .single();

      const currentCredits = userData?.credits || 0;
      const newCredits = currentCredits + creditsToGrant;

      await supabase
        .from(TABLES.USERS)
        .update({ credits: newCredits })
        .eq('id', subscriptionData.user_id);

      // 记录积分交易
      await supabase
        .from(TABLES.CREDIT_TRANSACTIONS)
        .insert({
          user_id: subscriptionData.user_id,
          type: 'add',
          amount: creditsToGrant,
          balance: newCredits,
          description: `会员${subscriptionData.plan_type === 'monthly' ? '月' : '年'}度积分赠送`,
        });

      // 记录订阅积分赠送
      await supabase
        .from(TABLES.SUBSCRIPTION_CREDITS)
        .insert({
          subscription_id: subscriptionData.id,
          user_id: subscriptionData.user_id,
          credits: creditsToGrant,
          period_start: periodStart.toISOString(),
          period_end: periodEnd.toISOString(),
        });

      console.log(`Granted ${creditsToGrant} credits to user ${subscriptionData.user_id} for subscription ${subscriptionId}`);
    } catch (error) {
      console.error('Error processing invoice.payment_succeeded:', error);
    }
  }

  // 处理订阅取消事件
  if (event.type === 'customer.subscription.deleted') {
    const subscription = event.data.object as Stripe.Subscription;
    
    try {
      const { error } = await supabase
        .from(TABLES.SUBSCRIPTIONS)
        .update({ status: 'canceled' })
        .eq('stripe_subscription_id', subscription.id);

      if (error) {
        console.error('Failed to update subscription status:', error);
      }

      // 更新用户表的订阅状态
      const userId = subscription.metadata?.userId;
      if (userId) {
        await supabase
          .from(TABLES.USERS)
          .update({ is_subscriber: false })
          .eq('id', userId);
      }

      console.log(`Subscription ${subscription.id} canceled`);
    } catch (error) {
      console.error('Error processing subscription deletion:', error);
    }
  }

  return NextResponse.json({ received: true });
}

