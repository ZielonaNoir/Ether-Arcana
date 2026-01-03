'use client';

import { supabase, TABLES } from './supabase';
import { getCurrentUser } from './auth';
import { DrawResult } from '../../types';

/**
 * 数据迁移工具
 * 将 localStorage 中的数据迁移到 Supabase
 */

/**
 * 迁移抽牌历史从 localStorage 到 Supabase
 */
export async function migrateDrawHistory(): Promise<{
  success: boolean;
  migrated: number;
  errors: string[];
}> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      migrated: 0,
      errors: ['用户未登录'],
    };
  }

  if (typeof window === 'undefined') {
    return {
      success: false,
      migrated: 0,
      errors: ['仅在客户端可用'],
    };
  }

  const errors: string[] = [];
  let migrated = 0;

  try {
    // 从 localStorage 读取历史
    const historyStr = localStorage.getItem('draw_history');
    if (!historyStr) {
      return {
        success: true,
        migrated: 0,
        errors: [],
      };
    }

    const history = JSON.parse(historyStr) as Array<DrawResult & { question?: string }>;
    
    if (!Array.isArray(history) || history.length === 0) {
      return {
        success: true,
        migrated: 0,
        errors: [],
      };
    }

    // 检查数据库中是否已有记录
    const { data: existingData } = await supabase
      .from(TABLES.DRAW_HISTORIES)
      .select('cards')
      .eq('user_id', user.id);

    const existingTimestamps = new Set<string>();
    (existingData || []).forEach((record) => {
      const cards = (record.cards as Array<{ timestamp: number }>) || [];
      cards.forEach(card => {
        existingTimestamps.add(card.timestamp.toString());
      });
    });

    // 批量迁移（每次 10 条）
    const batchSize = 10;
    for (let i = 0; i < history.length; i += batchSize) {
      const batch = history.slice(i, i + batchSize);
      
      const recordsToInsert = batch
        .filter(item => {
          // 跳过已存在的记录
          return !existingTimestamps.has(item.timestamp.toString());
        })
        .map(item => ({
          user_id: user.id,
          question: item.question || null,
          cards: [{
            card_id: item.card.id,
            card_name: item.card.name,
            card_name_cn: item.card.name_cn,
            is_reversed: item.isReversed,
            timestamp: item.timestamp,
          }],
        }));

      if (recordsToInsert.length > 0) {
        const { error } = await supabase
          .from(TABLES.DRAW_HISTORIES)
          .insert(recordsToInsert);

        if (error) {
          errors.push(`批次 ${Math.floor(i / batchSize) + 1} 迁移失败: ${error.message}`);
        } else {
          migrated += recordsToInsert.length;
        }
      }
    }

    // 迁移成功后，可以选择清空 localStorage
    // localStorage.removeItem('draw_history');

    return {
      success: errors.length === 0,
      migrated,
      errors,
    };
  } catch (error) {
    return {
      success: false,
      migrated,
      errors: [error instanceof Error ? error.message : '未知错误'],
    };
  }
}

/**
 * 迁移积分数据（如果有 localStorage 版本）
 */
export async function migrateCredits(): Promise<{
  success: boolean;
  message: string;
}> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      message: '用户未登录',
    };
  }

  if (typeof window === 'undefined') {
    return {
      success: false,
      message: '仅在客户端可用',
    };
  }

  try {
    // 检查是否有 localStorage 积分数据
    const creditsStr = localStorage.getItem('credits');
    const freeDrawsStr = localStorage.getItem('free_draws_count');

    if (!creditsStr && !freeDrawsStr) {
      return {
        success: true,
        message: '没有需要迁移的积分数据',
      };
    }

    const credits = creditsStr ? parseInt(creditsStr, 10) : 0;
    const freeDraws = freeDrawsStr ? parseInt(freeDrawsStr, 10) : 0;

    // 获取当前数据库中的积分
    const { data: userData } = await supabase
      .from(TABLES.USERS)
      .select('credits, free_draws_count')
      .eq('id', user.id)
      .single();

    const currentCredits = userData?.credits || 0;
    const currentFreeDraws = userData?.free_draws_count || 0;

    // 如果数据库中的值更小，则更新（保留更大的值）
    const updates: { credits?: number; free_draws_count?: number } = {};
    
    if (credits > currentCredits) {
      updates.credits = credits;
    }
    
    if (freeDraws > currentFreeDraws) {
      updates.free_draws_count = freeDraws;
    }

    if (Object.keys(updates).length > 0) {
      const { error } = await supabase
        .from(TABLES.USERS)
        .update(updates)
        .eq('id', user.id);

      if (error) {
        return {
          success: false,
          message: `迁移失败: ${error.message}`,
        };
      }

      // 迁移成功后，可以选择清空 localStorage
      // localStorage.removeItem('credits');
      // localStorage.removeItem('free_draws_count');

      return {
        success: true,
        message: `成功迁移积分数据（积分: ${updates.credits || currentCredits}, 免费次数: ${updates.free_draws_count || currentFreeDraws}）`,
      };
    }

    return {
      success: true,
      message: '数据库中的积分数据已是最新，无需迁移',
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : '未知错误',
    };
  }
}

/**
 * 执行完整的数据迁移
 */
export async function migrateAllData(): Promise<{
  success: boolean;
  results: {
    drawHistory: { success: boolean; migrated: number; errors: string[] };
    credits: { success: boolean; message: string };
  };
}> {
  const [drawHistoryResult, creditsResult] = await Promise.all([
    migrateDrawHistory(),
    migrateCredits(),
  ]);

  return {
    success: drawHistoryResult.success && creditsResult.success,
    results: {
      drawHistory: drawHistoryResult,
      credits: creditsResult,
    },
  };
}


