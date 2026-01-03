import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

/**
 * 创建 Stripe 订阅 Checkout Session API
 * 用于会员订阅
 */

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-12-15.clover',
});

// 订阅套餐配置
// 注意：实际价格和产品信息在 Stripe Dashboard 中配置
// 这里只用于文档说明，实际使用环境变量中的 Price ID

export async function POST(request: NextRequest) {
  try {
    const { planType, userId, userEmail } = await request.json();

    if (!planType || !['monthly', 'yearly'].includes(planType)) {
      return NextResponse.json(
        { error: 'Invalid plan type' },
        { status: 400 }
      );
    }

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    // 获取或创建 Stripe Customer
    // 这里应该从数据库查询用户的 stripe_customer_id
    // 为了简化，我们每次都创建新的 Customer（实际应该复用）
    // TODO: 从数据库查询用户的 stripe_customer_id
    
    const customer = await stripe.customers.create({
      email: userEmail || undefined,
      metadata: {
        userId,
      },
    });
    const customerId = customer.id;

    // 获取 Price ID（从环境变量读取）
    let priceId: string;
    
    if (planType === 'monthly') {
      priceId = process.env.STRIPE_MONTHLY_PRICE_ID || 'price_1SlUwNJZSn7migGLHtDlpbS1';
    } else {
      priceId = process.env.STRIPE_YEARLY_PRICE_ID || 'price_1SlUwQJZSn7migGLBNy06NYg';
    }

    if (!priceId) {
      return NextResponse.json(
        { error: 'Price ID not configured' },
        { status: 500 }
      );
    }

    // 创建 Checkout Session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${baseUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}&type=subscription&plan=${planType}`,
      cancel_url: `${baseUrl}/payment/cancel`,
      metadata: {
        userId,
        planType,
      },
      subscription_data: {
        metadata: {
          userId,
          planType,
        },
      },
    });

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
      planType,
    });
  } catch (error) {
    console.error('Stripe Subscription Creation Error:', error);
    return NextResponse.json(
      { error: 'Failed to create subscription' },
      { status: 500 }
    );
  }
}

