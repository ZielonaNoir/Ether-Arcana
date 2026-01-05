'use client';

import { supabase, TABLES } from './supabase';
import { getCurrentUser } from './auth';
import { DrawResult, CardType, CardSuit } from '../../types';

/**
 * 抽牌历史管理工具函数
 * 保存和加载抽牌记录到 Supabase
 */

/**
 * 保存抽牌记录到数据库
 */
export async function saveDrawHistory(result: DrawResult, question?: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) {
    // 未登录用户，保存到 localStorage（兼容）
    if (typeof window !== 'undefined') {
      try {
        const history = JSON.parse(localStorage.getItem('draw_history') || '[]');
        history.push({
          ...result,
          question: question || null,
        });
        localStorage.setItem('draw_history', JSON.stringify(history.slice(-100))); // 只保留最近 100 条
      } catch (error) {
        console.error('Failed to save draw history to localStorage:', error);
      }
    }
    return;
  }

  try {
      const { error } = await supabase
      .from(TABLES.DRAW_HISTORIES)
      .insert({
        user_id: user.id,
        question: question || null,
        cards: [{
          card_id: result.card.id,
          card_name: result.card.name,
          card_name_cn: result.card.name_cn,
          is_reversed: result.isReversed,
          timestamp: result.timestamp,
        }],
      });

    if (error) throw error;
  } catch (error) {
    console.error('Failed to save draw history:', error);
    throw error;
  }
}

/**
 * 获取用户的抽牌历史
 */
export async function getDrawHistory(limit: number = 100): Promise<DrawResult[]> {
  const user = await getCurrentUser();
  if (!user) {
    // 未登录用户，从 localStorage 读取（兼容）
    if (typeof window !== 'undefined') {
      try {
        const history = localStorage.getItem('draw_history');
        if (history) {
          return JSON.parse(history).slice(0, limit);
        }
      } catch (error) {
        console.error('Failed to load draw history from localStorage:', error);
      }
    }
    return [];
  }

  try {
    const { data, error } = await supabase
      .from(TABLES.DRAW_HISTORIES)
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;

    // 将数据库记录转换为 DrawResult 格式
    // 注意：这里需要从 constants.ts 获取完整的卡片数据
    const { FULL_DECK } = await import('./constants');
    
    // 展开 cards JSONB 数组，将每条记录转换为多个 DrawResult
    const results: DrawResult[] = [];
    (data || []).forEach((record) => {
      const cards = (record.cards as Array<{
        card_id: number;
        card_name: string;
        card_name_cn: string;
        is_reversed: boolean;
        timestamp: number | string;
      }>) || [];
      
      cards.forEach((cardData) => {
        const card = FULL_DECK.find(c => c.id === cardData.card_id);
        
        // 确保 timestamp 是有效的数字
        let timestamp: number;
        if (typeof cardData.timestamp === 'number') {
          timestamp = cardData.timestamp;
        } else if (typeof cardData.timestamp === 'string') {
          const parsed = new Date(cardData.timestamp).getTime();
          timestamp = isNaN(parsed) ? new Date(record.created_at).getTime() : parsed;
        } else {
          timestamp = new Date(record.created_at).getTime();
        }
        
        if (!card) {
          // 如果找不到卡片，创建一个基本卡片对象
          results.push({
            card: {
              id: cardData.card_id,
              name: cardData.card_name || 'Unknown',
              name_cn: cardData.card_name_cn || '未知',
              meaningUpright: '',
              meaningReversed: '',
              image: '',
              type: CardType.MINOR, // 默认值
              suit: CardSuit.TRUMP, // 默认值
            },
            isReversed: cardData.is_reversed,
            timestamp,
          });
        } else {
          results.push({
            card,
            isReversed: cardData.is_reversed,
            timestamp,
          });
        }
      });
    });
    
    return results;
  } catch (error) {
    console.error('Failed to get draw history:', error);
    return [];
  }
}

/**
 * 删除抽牌记录
 */
export async function deleteDrawHistory(drawId: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) {
    // 未登录用户，从 localStorage 删除（兼容）
    if (typeof window !== 'undefined') {
      try {
        const history = JSON.parse(localStorage.getItem('draw_history') || '[]');
        const filtered = history.filter((h: DrawResult) => h.timestamp.toString() !== drawId);
        localStorage.setItem('draw_history', JSON.stringify(filtered));
      } catch (error) {
        console.error('Failed to delete draw history from localStorage:', error);
      }
    }
    return;
  }

  try {
    const { error } = await supabase
      .from(TABLES.DRAW_HISTORIES)
      .delete()
      .eq('id', drawId)
      .eq('user_id', user.id); // 确保只能删除自己的记录

    if (error) throw error;
  } catch (error) {
    console.error('Failed to delete draw history:', error);
    throw error;
  }
}

/**
 * 获取用户的抽牌统计
 */
export async function getDrawStats(): Promise<{
  totalDraws: number;
  reversedCount: number;
  uprightCount: number;
  lastDrawTime: string | null;
}> {
  const user = await getCurrentUser();
  if (!user) {
    // 未登录用户，从 localStorage 计算（兼容）
    if (typeof window !== 'undefined') {
      try {
        const history = JSON.parse(localStorage.getItem('draw_history') || '[]') as DrawResult[];
        const reversedCount = history.filter((h) => h.isReversed).length;
        const lastDraw = history[0];
        return {
          totalDraws: history.length,
          reversedCount,
          uprightCount: history.length - reversedCount,
          lastDrawTime: lastDraw ? new Date(lastDraw.timestamp).toISOString() : null,
        };
      } catch (error) {
        console.error('Failed to get draw stats from localStorage:', error);
      }
    }
    return {
      totalDraws: 0,
      reversedCount: 0,
      uprightCount: 0,
      lastDrawTime: null,
    };
  }

  try {
    const { data, error } = await supabase
      .from(TABLES.DRAW_HISTORIES)
      .select('is_reversed, timestamp')
      .eq('user_id', user.id);

    if (error) throw error;

    const reversedCount = (data || []).filter(r => r.is_reversed).length;
    const sorted = (data || []).sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    return {
      totalDraws: data?.length || 0,
      reversedCount,
      uprightCount: (data?.length || 0) - reversedCount,
      lastDrawTime: sorted[0]?.timestamp || null,
    };
  } catch (error) {
    console.error('Failed to get draw stats:', error);
    return {
      totalDraws: 0,
      reversedCount: 0,
      uprightCount: 0,
      lastDrawTime: null,
    };
  }
}

