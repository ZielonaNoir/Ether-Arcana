import { NextRequest, NextResponse } from 'next/server';

/**
 * 重定向 /home 到首页
 * 用于处理浏览器或扩展自动请求 /home 的情况
 */
export async function GET(request: NextRequest) {
  const url = new URL('/', request.url);
  return NextResponse.redirect(url, {
    status: 301, // 永久重定向
  });
}

