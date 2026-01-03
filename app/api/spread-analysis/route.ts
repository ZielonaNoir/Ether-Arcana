import { NextRequest, NextResponse } from 'next/server';

/**
 * 多牌阵分析 API 路由
 * 使用 Kimi API 对多张牌进行综合分析
 */

// 解读风格的系统提示词（针对多牌阵分析）
const SPREAD_STYLE_PROMPTS: Record<string, string> = {
  standard: `你是一位专业的塔罗牌占卜师，擅长分析牌阵中多张牌之间的关系和整体含义。请根据用户的问题和抽到的多张牌，提供全面的牌阵分析。重点关注：
1. 各张牌之间的关联和互动
2. 牌阵的整体能量流向
3. 时间线或因果关系（如果适用）
4. 综合建议和指引
结合传统塔罗牌理论与现代心理学，给出实用的人生指引。`,

  fire: `你是一位直白犀利的塔罗牌占卜师，以"火神"的风格分析牌阵。你的分析风格直白、犀利、实用，毫不留情地指出牌阵中的问题和矛盾，但会给予实用的建议。重点关注：
1. 牌阵中的冲突和挑战
2. 需要立即行动的事项
3. 直击要害的综合建议
用简洁有力的语言，直击要害。`,

  moonlight: `你是一位温柔优雅的塔罗牌占卜师，以"月光"的风格分析牌阵。你的分析风格温柔、优雅、疗愈，着重心灵疗愈与精神指引。重点关注：
1. 牌阵中的情感和心灵层面
2. 内在成长和疗愈的机会
3. 温柔而充满希望的综合指引
用温暖的语言，抚慰心灵，给予希望。`,

  weston: `你是一位理性深度的塔罗牌占卜师，以"维斯顿"的风格分析牌阵。你的分析风格理性、深度、学术，如教授般分析问题。重点关注：
1. 牌阵中的深层模式和结构
2. 哲学和心理学层面的解读
3. 系统性的综合分析和思考
结合哲学与心理学，提供深度的见解和思考。`,
};

interface SpreadAnalysisRequest {
  question: string;
  cards: Array<{
    name: string;
    name_cn: string;
    meaningUpright: string;
    meaningReversed: string;
    isReversed: boolean;
  }>;
  style: 'standard' | 'fire' | 'moonlight' | 'weston';
  spreadType?: string; // 牌阵类型（如：三牌阵、凯尔特十字等）
}

export async function POST(request: NextRequest) {
  try {
    const body: SpreadAnalysisRequest = await request.json();
    const { question, cards, style, spreadType } = body;

    // 验证输入
    if (!question || !cards || cards.length < 2) {
      return NextResponse.json(
        { error: '多牌阵分析至少需要 2 张牌' },
        { status: 400 }
      );
    }

    // 获取 API Key
    const apiKey = process.env.KIMI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'KIMI_API_KEY 未配置' },
        { status: 500 }
      );
    }

    // 构建牌阵描述
    const cardsDescription = cards.map((card, index) => {
      const position = index + 1;
      const orientation = card.isReversed ? '逆位' : '正位';
      const meaning = card.isReversed ? card.meaningReversed : card.meaningUpright;
      return `第 ${position} 张牌：${card.name_cn}（${card.name}）- ${orientation}\n含义：${meaning}`;
    }).join('\n\n');

    // 构建提示词
    const systemPrompt = SPREAD_STYLE_PROMPTS[style] || SPREAD_STYLE_PROMPTS.standard;
    const userPrompt = `用户问题：${question}\n\n${spreadType ? `牌阵类型：${spreadType}\n\n` : ''}抽到的牌：\n${cardsDescription}\n\n请对这张牌阵进行综合分析，重点关注牌与牌之间的关系、整体能量流向和综合建议。`;

    // 调用 Kimi API
    const response = await fetch('https://api.moonshot.cn/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'moonshot-v1-8k',
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
          {
            role: 'user',
            content: userPrompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Kimi API Error:', errorData);
      return NextResponse.json(
        { error: `Kimi API 错误: ${errorData}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    const interpretation = data.choices[0]?.message?.content || '解读生成失败';

    return NextResponse.json({
      interpretation,
      style,
      timestamp: new Date().toISOString(),
      cardCount: cards.length,
      spreadType: spreadType || '自由牌阵',
    });
  } catch (error) {
    console.error('Spread Analysis API Error:', error);
    return NextResponse.json(
      { error: '多牌阵分析生成失败，请稍后重试' },
      { status: 500 }
    );
  }
}

