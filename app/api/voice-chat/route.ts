import { NextRequest, NextResponse } from 'next/server';

/**
 * 实时语音对话 API 路由
 * 基于 AI Agent 实现，支持语音输入和输出
 */

// 解读风格的系统提示词
const STYLE_PROMPTS: Record<string, string> = {
  standard: `你是一位专业的塔罗牌占卜师，擅长客观、全面地解读塔罗牌。请根据用户的问题和抽到的牌，提供平衡、全面的命运分析。结合传统塔罗牌理论与现代心理学，给出实用的人生指引。`,
  
  fire: `你是一位直白犀利的塔罗牌占卜师，以"火神"的风格解读塔罗牌。你的解读风格直白、犀利、实用，毫不留情地指出问题，但会给予实用的建议。用简洁有力的语言，直击要害。`,
  
  moonlight: `你是一位温柔优雅的塔罗牌占卜师，以"月光"的风格解读塔罗牌。你的解读风格温柔、优雅、疗愈，着重心灵疗愈与精神指引。用温暖的语言，抚慰心灵，给予希望。`,
  
  weston: `你是一位理性深度的塔罗牌占卜师，以"维斯顿"的风格解读塔罗牌。你的解读风格理性、深度、学术，如教授般分析问题。结合哲学与心理学，提供深度的见解和思考。`,
};

interface VoiceChatRequest {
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
    const body: VoiceChatRequest = await request.json();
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

    // 构建牌信息
    const cardsInfo = cards
      .map((card) => {
        const meaning = card.isReversed ? card.meaningReversed : card.meaningUpright;
        return `${card.name_cn}${card.isReversed ? '（逆位）' : '（正位）'}: ${meaning}`;
      })
      .join('\n');

    // 构建对话历史
    const systemPrompt = `${STYLE_PROMPTS[style] || STYLE_PROMPTS.standard}

用户的问题：${question}

抽到的塔罗牌：
${cardsInfo}

请根据用户的问题和抽到的牌，以${style === 'standard' ? '标准' : style === 'fire' ? '火神' : style === 'moonlight' ? '月光' : '维斯顿'}的风格进行解读。

现在用户通过语音与你对话，请自然地回应，就像在面对面交流一样。保持对话的流畅性和自然性。`;

    // 构建消息列表
    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: systemPrompt },
    ];

    // 添加对话历史（最近 10 轮）
    const recentHistory = conversationHistory.slice(-10);
    for (const msg of recentHistory) {
      messages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content,
      });
    }

    // 添加当前消息
    messages.push({
      role: 'user',
      content: currentMessage,
    });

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
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      console.error('Kimi API Error:', errorData);
      return NextResponse.json(
        { error: errorData.error?.message || 'AI 服务暂时不可用，请稍后重试' },
        { status: response.status }
      );
    }

    const data = await response.json();
    const reply = data.choices[0]?.message?.content || '抱歉，我无法理解您的问题。';

    return NextResponse.json({
      reply,
    });
  } catch (error) {
    console.error('Voice Chat API Error:', error);
    return NextResponse.json(
      { error: '处理语音对话失败，请稍后重试' },
      { status: 500 }
    );
  }
}

