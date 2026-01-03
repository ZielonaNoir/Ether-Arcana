import { NextRequest, NextResponse } from 'next/server';
import { supabase, TABLES } from '../../../lib/supabase';

/**
 * 分账配置管理 API
 * GET: 获取分账配置列表
 * POST: 创建新的分账配置
 * PUT: 更新分账配置
 */

export async function GET(_request: NextRequest) {
  try {
    const { data, error } = await supabase
      .from(TABLES.SPLIT_PAYMENT_CONFIGS)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to get split configs:', error);
      return NextResponse.json(
        { error: '获取分账配置失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({ configs: data || [] });
  } catch (error) {
    console.error('Error getting split configs:', error);
    return NextResponse.json(
      { error: '获取分账配置失败' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, platform_rate, partner_rate, channel_rate, is_active = true } = body;

    // 验证
    if (!name || platform_rate === undefined || partner_rate === undefined || channel_rate === undefined) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    // 验证比例总和为 100
    const totalRate = platform_rate + partner_rate + channel_rate;
    if (Math.abs(totalRate - 100) > 0.01) {
      return NextResponse.json(
        { error: '分成比例总和必须等于 100%' },
        { status: 400 }
      );
    }

    // 如果设置为激活，先取消其他配置的激活状态
    if (is_active) {
      await supabase
        .from(TABLES.SPLIT_PAYMENT_CONFIGS)
        .update({ is_active: false })
        .eq('is_active', true);
    }

    // 创建新配置
    const { data, error } = await supabase
      .from(TABLES.SPLIT_PAYMENT_CONFIGS)
      .insert({
        name,
        platform_rate,
        partner_rate,
        channel_rate,
        is_active,
      })
      .select('*')
      .single();

    if (error) {
      console.error('Failed to create split config:', error);
      return NextResponse.json(
        { error: '创建分账配置失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({ config: data });
  } catch (error) {
    console.error('Error creating split config:', error);
    return NextResponse.json(
      { error: '创建分账配置失败' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, platform_rate, partner_rate, channel_rate, is_active } = body;

    if (!id) {
      return NextResponse.json(
        { error: '缺少配置 ID' },
        { status: 400 }
      );
    }

    const updateData: Record<string, unknown> = {};

    if (name !== undefined) updateData.name = name;
    if (platform_rate !== undefined) updateData.platform_rate = platform_rate;
    if (partner_rate !== undefined) updateData.partner_rate = partner_rate;
    if (channel_rate !== undefined) updateData.channel_rate = channel_rate;
    if (is_active !== undefined) {
      updateData.is_active = is_active;
      // 如果设置为激活，先取消其他配置的激活状态
      if (is_active) {
        await supabase
          .from(TABLES.SPLIT_PAYMENT_CONFIGS)
          .update({ is_active: false })
          .eq('is_active', true)
          .neq('id', id);
      }
    }

    // 验证比例总和（如果更新了比例）
    if (platform_rate !== undefined || partner_rate !== undefined || channel_rate !== undefined) {
      const { data: currentConfig } = await supabase
        .from(TABLES.SPLIT_PAYMENT_CONFIGS)
        .select('platform_rate, partner_rate, channel_rate')
        .eq('id', id)
        .single();

      const finalPlatformRate = platform_rate ?? currentConfig?.platform_rate ?? 0;
      const finalPartnerRate = partner_rate ?? currentConfig?.partner_rate ?? 0;
      const finalChannelRate = channel_rate ?? currentConfig?.channel_rate ?? 0;

      const totalRate = finalPlatformRate + finalPartnerRate + finalChannelRate;
      if (Math.abs(totalRate - 100) > 0.01) {
        return NextResponse.json(
          { error: '分成比例总和必须等于 100%' },
          { status: 400 }
        );
      }
    }

    const { data, error } = await supabase
      .from(TABLES.SPLIT_PAYMENT_CONFIGS)
      .update(updateData)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      console.error('Failed to update split config:', error);
      return NextResponse.json(
        { error: '更新分账配置失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({ config: data });
  } catch (error) {
    console.error('Error updating split config:', error);
    return NextResponse.json(
      { error: '更新分账配置失败' },
      { status: 500 }
    );
  }
}

