import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

/**
 * OAuth 回调路由
 * 处理 Google 等 OAuth 提供商的回调
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const error = requestUrl.searchParams.get('error');
  const errorDescription = requestUrl.searchParams.get('error_description');

  // 如果有错误，重定向到首页并显示错误
  if (error) {
    console.error('OAuth Error:', error, errorDescription);
    const redirectUrl = new URL('/', requestUrl.origin);
    redirectUrl.searchParams.set('error', 'oauth_failed');
    redirectUrl.searchParams.set('message', errorDescription || error);
    return NextResponse.redirect(redirectUrl);
  }

  // 如果有 code，交换会话
  if (code) {
    try {
      // 创建 Supabase 客户端，使用 cookies 来存储会话
      const cookieStore = await cookies();
      const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: 'pkce',
        },
        global: {
          headers: {
            'x-client-info': 'nextjs',
          },
        },
      });

      // 交换 code 获取会话
      const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

      if (exchangeError) {
        console.error('Exchange Code Error:', exchangeError);
        const redirectUrl = new URL('/', requestUrl.origin);
        redirectUrl.searchParams.set('error', 'exchange_failed');
        redirectUrl.searchParams.set('message', exchangeError.message);
        return NextResponse.redirect(redirectUrl);
      }

      // 如果成功，设置 cookies
      if (data.session) {
        // Supabase 客户端会自动处理 cookies，但我们需要确保它们被设置
        const response = NextResponse.redirect(new URL('/', requestUrl.origin));
        
        // 设置 session cookie
        if (data.session.access_token) {
          response.cookies.set('sb-access-token', data.session.access_token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 7 days
            path: '/',
          });
        }

        if (data.session.refresh_token) {
          response.cookies.set('sb-refresh-token', data.session.refresh_token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 30, // 30 days
            path: '/',
          });
        }

        return response;
      }
    } catch (err) {
      console.error('OAuth Callback Error:', err);
      const redirectUrl = new URL('/', requestUrl.origin);
      redirectUrl.searchParams.set('error', 'callback_failed');
      redirectUrl.searchParams.set('message', err instanceof Error ? err.message : 'Unknown error');
      return NextResponse.redirect(redirectUrl);
    }
  }

  // 如果没有 code 也没有错误，重定向到首页
  return NextResponse.redirect(new URL('/', requestUrl.origin));
}

