import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

/**
 * 创建 Stripe 支付链接 API
 * 用于积分充值
 */

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-12-15.clover',
});

// 积分套餐配置
const CREDIT_PACKAGES = {
  BASIC: {
    credits: 100,
    price: 1000, // 10 元 = 1000 分（Stripe 使用分作为单位）
    currency: 'cny',
    name: '100 积分',
    description: '100 积分 = 10 元',
  },
  PREMIUM: {
    credits: 500,
    price: 4500, // 45 元 = 4500 分（9 折优惠）
    currency: 'cny',
    name: '500 积分',
    description: '500 积分 = 45 元（9 折优惠）',
  },
  ULTIMATE: {
    credits: 1000,
    price: 8000, // 80 元 = 8000 分（8 折优惠）
    currency: 'cny',
    name: '1000 积分',
    description: '1000 积分 = 80 元（8 折优惠）',
  },
} as const;

export async function POST(request: NextRequest) {
  try {
    const { packageType, userId, affiliateCode } = await request.json();

    if (!packageType || !['BASIC', 'PREMIUM', 'ULTIMATE'].includes(packageType)) {
      return NextResponse.json(
        { error: 'Invalid package type' },
        { status: 400 }
      );
    }

    const packageConfig = CREDIT_PACKAGES[packageType as keyof typeof CREDIT_PACKAGES];
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    // 创建支付链接
    const paymentLink = await stripe.paymentLinks.create({
      line_items: [
        {
          price_data: {
            currency: packageConfig.currency,
            product_data: {
              name: `Ether Arcana - ${packageConfig.name}`,
              description: packageConfig.description,
            },
            unit_amount: packageConfig.price,
          },
          quantity: 1,
        },
      ],
      after_completion: {
        type: 'redirect',
        redirect: {
          url: `${baseUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}&user_id=${userId || ''}&credits=${packageConfig.credits}`,
        },
      },
      metadata: {
        userId: userId || '',
        credits: packageConfig.credits.toString(),
        packageType,
        ...(affiliateCode ? { affiliateCode } : {}),
      },
    });

    return NextResponse.json({
      paymentLinkUrl: paymentLink.url,
      credits: packageConfig.credits,
      price: packageConfig.price / 100, // 转换为元
    });
  } catch (error) {
    console.error('Stripe Payment Link Creation Error:', error);
    return NextResponse.json(
      { error: 'Failed to create payment link' },
      { status: 500 }
    );
  }
}

