import { NextRequest, NextResponse } from 'next/server';

/**
 * FishAudio API 路由
 * 用于语音合成（TTS）
 */

// 语音风格映射：解读风格 → FishAudio 音色 ID
const VOICE_MAPPING: Record<string, string> = {
  standard: 'default', // 中性、专业音色（需要根据实际可用音色调整）
  fire: 'default', // 有力、直接音色
  moonlight: 'default', // 温柔、优雅音色
  weston: 'default', // 沉稳、学术音色
};

interface TTSRequest {
  text: string;
  style: 'standard' | 'fire' | 'moonlight' | 'weston';
  language?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: TTSRequest = await request.json();
    const { text, style, language = 'zh' } = body;

    // 验证输入
    if (!text || !text.trim()) {
      return NextResponse.json(
        { error: '文本内容不能为空' },
        { status: 400 }
      );
    }

    // 获取 API Key
    const apiKey = process.env.FISHAUDIO_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'FISHAUDIO_API_KEY 未配置' },
        { status: 500 }
      );
    }

    // 选择音色
    const voiceId = VOICE_MAPPING[style] || VOICE_MAPPING.standard;

    // 调用 FishAudio API
    // 注意：这里使用 FishAudio 的 REST API
    // 实际 API 端点需要根据 FishAudio 官方文档调整
    const response = await fetch('https://api.fish.audio/v1/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        text: text.trim(),
        voice_id: voiceId,
        language: language,
        // 可以根据需要添加更多参数
        // speed: 1.0,
        // pitch: 1.0,
        // emotion: 'neutral',
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('FishAudio API Error:', errorData);
      return NextResponse.json(
        { error: '语音合成服务暂时不可用，请稍后重试' },
        { status: response.status }
      );
    }

    // FishAudio API 返回二进制音频流
    const audioBuffer = await response.arrayBuffer();
    const base64Audio = Buffer.from(audioBuffer).toString('base64');
    const contentType = response.headers.get('content-type') || 'audio/mpeg';
    
    return NextResponse.json({
      audio: base64Audio,
      format: contentType.includes('mp3') ? 'mp3' : contentType.split('/')[1] || 'mp3',
    });
  } catch (error) {
    console.error('FishAudio TTS Error:', error);
    return NextResponse.json(
      { error: '语音合成失败，请稍后重试' },
      { status: 500 }
    );
  }
}

