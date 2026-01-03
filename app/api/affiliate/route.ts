import { NextRequest, NextResponse } from 'next/server';
import { supabase, TABLES } from '../../lib/supabase';
import { getCurrentUser } from '../../lib/auth';
import { createOrGetAffiliate } from '../../lib/split-payment';

/**
 * 推广者管理 API
 * GET: 获取当前用户的推广者信息
 * POST: 创建推广者账户
 */

export async function GET(_request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: '未登录' },
        { status: 401 }
      );
    }

    const { data, error } = await supabase
      .from(TABLES.AFFILIATES)
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 表示没有找到记录
      console.error('Failed to get affiliate:', error);
      return NextResponse.json(
        { error: '获取推广者信息失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({ affiliate: data || null });
  } catch (error) {
    console.error('Error getting affiliate:', error);
    return NextResponse.json(
      { error: '获取推广者信息失败' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: '未登录' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { commission_rate = 20.00 } = body;

    // 检查是否已存在
    const { data: existing } = await supabase
      .from(TABLES.AFFILIATES)
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: '推广者账户已存在' },
        { status: 400 }
      );
    }

    // 创建推广者
    const affiliateId = await createOrGetAffiliate(user.id, commission_rate);

    if (!affiliateId) {
      return NextResponse.json(
        { error: '创建推广者账户失败' },
        { status: 500 }
      );
    }

    // 获取创建的推广者信息
    const { data, error } = await supabase
      .from(TABLES.AFFILIATES)
      .select('*')
      .eq('id', affiliateId)
      .single();

    if (error) {
      console.error('Failed to get created affiliate:', error);
      return NextResponse.json(
        { error: '获取推广者信息失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({ affiliate: data });
  } catch (error) {
    console.error('Error creating affiliate:', error);
    return NextResponse.json(
      { error: '创建推广者账户失败' },
      { status: 500 }
    );
  }
}

