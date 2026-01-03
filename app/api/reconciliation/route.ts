import { NextRequest, NextResponse } from 'next/server';
import { supabase, TABLES } from '../../lib/supabase';

/**
 * 对账报表 API
 * GET: 生成对账报表
 */

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('start_date');
    const endDate = searchParams.get('end_date');
    const period = searchParams.get('period') || 'month'; // day, week, month

    // 如果没有指定日期，使用默认周期
    let periodStart: Date;
    let periodEnd: Date = new Date();

    if (startDate && endDate) {
      periodStart = new Date(startDate);
      periodEnd = new Date(endDate);
    } else {
      // 根据 period 计算日期范围
      periodEnd = new Date();
      periodStart = new Date();

      switch (period) {
        case 'day':
          periodStart.setDate(periodEnd.getDate() - 1);
          break;
        case 'week':
          periodStart.setDate(periodEnd.getDate() - 7);
          break;
        case 'month':
          periodStart.setMonth(periodEnd.getMonth() - 1);
          break;
        default:
          periodStart.setMonth(periodEnd.getMonth() - 1);
      }
    }

    // 查询该时间段内的分账记录
    const { data: splitPayments, error: splitError } = await supabase
      .from(TABLES.SPLIT_PAYMENTS)
      .select('*')
      .gte('created_at', periodStart.toISOString())
      .lte('created_at', periodEnd.toISOString())
      .eq('status', 'completed');

    if (splitError) {
      console.error('Failed to get split payments:', splitError);
      return NextResponse.json(
        { error: '获取分账记录失败' },
        { status: 500 }
      );
    }

    // 计算汇总
    const totals = {
      total_revenue: 0,
      platform_revenue: 0,
      partner_revenue: 0,
      channel_revenue: 0,
      affiliate_revenue: 0,
      transaction_count: splitPayments?.length || 0,
    };

    splitPayments?.forEach((payment) => {
      totals.total_revenue += Number(payment.total_amount || 0);
      totals.platform_revenue += Number(payment.platform_amount || 0);
      totals.partner_revenue += Number(payment.partner_amount || 0);
      totals.channel_revenue += Number(payment.channel_amount || 0);
      
      // 推广者收入从推广记录中统计
      if (payment.affiliate_id) {
        // 这里需要查询推广记录来计算推广者收入
        // 为了简化，我们假设推广者收入已经在分账记录中
      }
    });

    // 查询推广记录
    const { data: referrals, error: referralError } = await supabase
      .from(TABLES.AFFILIATE_REFERRALS)
      .select('commission_amount')
      .gte('created_at', periodStart.toISOString())
      .lte('created_at', periodEnd.toISOString())
      .eq('status', 'paid');

    if (!referralError && referrals) {
      referrals.forEach((referral) => {
        totals.affiliate_revenue += Number(referral.commission_amount || 0);
      });
    }

    // 格式化金额（保留两位小数）
    const formatAmount = (amount: number) => Number(amount.toFixed(2));

    return NextResponse.json({
      period: {
        start: periodStart.toISOString().split('T')[0],
        end: periodEnd.toISOString().split('T')[0],
      },
      summary: {
        total_revenue: formatAmount(totals.total_revenue),
        platform_revenue: formatAmount(totals.platform_revenue),
        partner_revenue: formatAmount(totals.partner_revenue),
        channel_revenue: formatAmount(totals.channel_revenue),
        affiliate_revenue: formatAmount(totals.affiliate_revenue),
        transaction_count: totals.transaction_count,
      },
      details: splitPayments || [],
    });
  } catch (error) {
    console.error('Error generating reconciliation report:', error);
    return NextResponse.json(
      { error: '生成对账报表失败' },
      { status: 500 }
    );
  }
}

