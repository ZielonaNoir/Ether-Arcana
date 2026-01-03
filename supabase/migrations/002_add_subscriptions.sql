-- 订阅表
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT UNIQUE NOT NULL, -- Stripe 订阅 ID
  stripe_customer_id TEXT NOT NULL, -- Stripe 客户 ID
  stripe_price_id TEXT NOT NULL, -- Stripe 价格 ID
  status TEXT NOT NULL CHECK (status IN ('active', 'canceled', 'past_due', 'unpaid', 'trialing', 'incomplete', 'incomplete_expired', 'paused')),
  plan_type TEXT NOT NULL CHECK (plan_type IN ('monthly', 'yearly')), -- 月会员/年会员
  current_period_start TIMESTAMP WITH TIME ZONE NOT NULL, -- 当前计费周期开始时间
  current_period_end TIMESTAMP WITH TIME ZONE NOT NULL, -- 当前计费周期结束时间
  cancel_at_period_end BOOLEAN DEFAULT FALSE, -- 是否在周期结束时取消
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- 订阅积分赠送记录表
CREATE TABLE IF NOT EXISTS public.subscription_credits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subscription_id UUID NOT NULL REFERENCES public.subscriptions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  credits INTEGER NOT NULL, -- 赠送的积分数量
  period_start TIMESTAMP WITH TIME ZONE NOT NULL, -- 赠送周期开始时间
  period_end TIMESTAMP WITH TIME ZONE NOT NULL, -- 赠送周期结束时间
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- 在 users 表中添加订阅相关字段（如果不存在）
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'users' 
    AND column_name = 'is_subscriber'
  ) THEN
    ALTER TABLE public.users ADD COLUMN is_subscriber BOOLEAN DEFAULT FALSE;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'users' 
    AND column_name = 'subscription_id'
  ) THEN
    ALTER TABLE public.users ADD COLUMN subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL;
  END IF;
END $$;

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_subscription_id ON public.subscriptions(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscription_credits_subscription_id ON public.subscription_credits(subscription_id);
CREATE INDEX IF NOT EXISTS idx_subscription_credits_user_id ON public.subscription_credits(user_id);

-- 启用 Row Level Security (RLS)
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_credits ENABLE ROW LEVEL SECURITY;

-- RLS 策略：用户只能访问自己的订阅数据
CREATE POLICY "Users can view own subscriptions" ON public.subscriptions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own subscriptions" ON public.subscriptions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own subscriptions" ON public.subscriptions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own subscription credits" ON public.subscription_credits
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own subscription credits" ON public.subscription_credits
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 创建触发器：自动更新 updated_at
CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

