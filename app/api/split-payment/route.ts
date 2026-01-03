import { NextRequest, NextResponse } from 'next/server';
import { supabase, TABLES } from '../../lib/supabase';
import { getCurrentUser } from '../../lib/auth';

/**
 * 分账记录查询 API
 * GET: 获取分账记录列表
 */

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: '未登录' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    // 获取用户相关的分账记录（通过支付记录关联）
    const { data, error } = await supabase
      .from(TABLES.SPLIT_PAYMENTS)
      .select(`
        *,
        credit_transactions!inner(user_id)
      `)
      .eq('credit_transactions.user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('Failed to get split payments:', error);
      return NextResponse.json(
        { error: '获取分账记录失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      payments: data || [],
      limit,
      offset,
    });
  } catch (error) {
    console.error('Error getting split payments:', error);
    return NextResponse.json(
      { error: '获取分账记录失败' },
      { status: 500 }
    );
  }
}

