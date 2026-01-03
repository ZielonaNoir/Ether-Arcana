import { NextRequest, NextResponse } from 'next/server';

/**
 * AI Agent 智能对话 API 路由
 * 基于 Kimi API 实现多轮对话功能
 */

// 解读风格的系统提示词（复用自 kimi/route.ts）
const STYLE_PROMPTS: Record<string, string> = {
  standard: `你是一位专业的塔罗牌占卜师，擅长客观、全面地解读塔罗牌。请根据用户的问题和抽到的牌，提供平衡、全面的命运分析。结合传统塔罗牌理论与现代心理学，给出实用的人生指引。`,
  
  fire: `你是一位直白犀利的塔罗牌占卜师，以"火神"的风格解读塔罗牌。你的解读风格直白、犀利、实用，毫不留情地指出问题，但会给予实用的建议。用简洁有力的语言，直击要害。`,
  
  moonlight: `你是一位温柔优雅的塔罗牌占卜师，以"月光"的风格解读塔罗牌。你的解读风格温柔、优雅、疗愈，着重心灵疗愈与精神指引。用温暖的语言，抚慰心灵，给予希望。`,
  
  weston: `你是一位理性深度的塔罗牌占卜师，以"维斯顿"的风格解读塔罗牌。你的解读风格理性、深度、学术，如教授般分析问题。结合哲学与心理学，提供深度的见解和思考。`,
};

interface AgentRequest {
  question: string;
  cards: Array<{
    name: string;
    name_cn: string;
    meaningUpright: string;
    meaningReversed: string;
    isReversed: boolean;
  }>;
  style: 'standard' | 'fire' | 'moonlight' | 'weston';
  conversationHistory: Array<{
    role: 'user' | 'assistant';
    content: string;
  }>;
  currentMessage: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: AgentRequest = await request.json();
    const { question, cards, style, conversationHistory, currentMessage } = body;

    // 验证输入
    if (!question || !cards || cards.length === 0 || !currentMessage) {
      return NextResponse.json(
        { error: '缺少必要参数' },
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

    // 构建牌面信息（只在第一次对话时包含）
    const cardsInfo = cards.map((card, index) => {
      const meaning = card.isReversed ? card.meaningReversed : card.meaningUpright;
      const position = card.isReversed ? '逆位' : '正位';
      return `第${index + 1}张牌：${card.name_cn} (${card.name}) - ${position}\n含义：${meaning}`;
    }).join('\n\n');

    // 构建系统提示词
    const systemPrompt = `${STYLE_PROMPTS[style] || STYLE_PROMPTS.standard}

用户原始问题：${question}

抽到的牌：
${cardsInfo}

请根据以上信息，回答用户的问题。如果这是对话的第一轮，请提供完整的塔罗牌解读。如果是后续追问，请基于之前的对话内容，深入回答用户的问题。`;

    // 构建消息历史（限制最近 10 轮对话）
    const recentHistory = conversationHistory.slice(-10);
    const messages = [
      {
        role: 'system' as const,
        content: systemPrompt,
      },
      ...recentHistory.map(msg => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
      })),
      {
        role: 'user' as const,
        content: currentMessage,
      },
    ];

    // 调用 Kimi API
    const response = await fetch('https://api.moonshot.cn/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'moonshot-v1-8k',
        messages,
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Kimi API Error:', errorData);
      return NextResponse.json(
        { error: 'AI 对话服务暂时不可用，请稍后重试' },
        { status: response.status }
      );
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || '回复生成失败';

    return NextResponse.json({
      reply,
      style,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Agent Error:', error);
    return NextResponse.json(
      { error: '对话生成失败，请稍后重试' },
      { status: 500 }
    );
  }
}

