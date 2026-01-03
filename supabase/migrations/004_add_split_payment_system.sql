-- 分账系统数据库迁移
-- 创建分账配置、分账记录、推广者、推广记录和结算表

-- 1. 分账配置表
CREATE TABLE IF NOT EXISTS public.split_payment_configs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  platform_rate DECIMAL(5, 2) NOT NULL DEFAULT 100.00, -- 平台分成比例（%）
  partner_rate DECIMAL(5, 2) NOT NULL DEFAULT 0.00,     -- 合作伙伴分成比例（%）
  channel_rate DECIMAL(5, 2) NOT NULL DEFAULT 0.00,    -- 渠道分成比例（%）
  is_active BOOLEAN DEFAULT true NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  CONSTRAINT check_rates_sum CHECK (platform_rate + partner_rate + channel_rate = 100.00)
);

-- 2. 分账记录表
CREATE TABLE IF NOT EXISTS public.split_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payment_id UUID REFERENCES public.credit_transactions(id) ON DELETE SET NULL,
  stripe_payment_intent_id VARCHAR(255), -- Stripe Payment Intent ID
  total_amount DECIMAL(10, 2) NOT NULL,  -- 总金额（元）
  platform_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,  -- 平台分成金额
  partner_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,     -- 合作伙伴分成金额
  channel_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,    -- 渠道分成金额
  affiliate_id UUID, -- 推广者 ID（如果有）
  config_id UUID REFERENCES public.split_payment_configs(id) ON DELETE SET NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB -- 额外元数据
);

-- 3. 推广者表
CREATE TABLE IF NOT EXISTS public.affiliates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  affiliate_code VARCHAR(50) UNIQUE NOT NULL, -- 推广码
  commission_rate DECIMAL(5, 2) NOT NULL DEFAULT 20.00, -- 佣金比例（%）
  min_payout DECIMAL(10, 2) NOT NULL DEFAULT 100.00,    -- 最低提现金额（元）
  total_earnings DECIMAL(10, 2) NOT NULL DEFAULT 0.00,  -- 总收益
  paid_earnings DECIMAL(10, 2) NOT NULL DEFAULT 0.00,   -- 已提现收益
  pending_earnings DECIMAL(10, 2) NOT NULL DEFAULT 0.00, -- 待提现收益
  is_active BOOLEAN DEFAULT true NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- 4. 推广记录表
CREATE TABLE IF NOT EXISTS public.affiliate_referrals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id) ON DELETE CASCADE,
  referred_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  payment_id UUID REFERENCES public.credit_transactions(id) ON DELETE SET NULL,
  payment_amount DECIMAL(10, 2) NOT NULL,  -- 支付金额（元）
  commission_amount DECIMAL(10, 2) NOT NULL, -- 佣金金额（元）
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  paid_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB -- 额外元数据（如 UTM 参数）
);

-- 5. 结算记录表
CREATE TABLE IF NOT EXISTS public.settlements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,     -- 总金额
  platform_amount DECIMAL(10, 2) NOT NULL,  -- 平台收入
  partner_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,  -- 合作伙伴收入
  channel_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,   -- 渠道收入
  affiliate_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00, -- 推广者收入
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  approved_at TIMESTAMP WITH TIME ZONE,
  paid_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_split_payments_payment_id ON public.split_payments(payment_id);
CREATE INDEX IF NOT EXISTS idx_split_payments_stripe_payment_intent_id ON public.split_payments(stripe_payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_split_payments_status ON public.split_payments(status);
CREATE INDEX IF NOT EXISTS idx_split_payments_created_at ON public.split_payments(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_affiliates_user_id ON public.affiliates(user_id);
CREATE INDEX IF NOT EXISTS idx_affiliates_affiliate_code ON public.affiliates(affiliate_code);
CREATE INDEX IF NOT EXISTS idx_affiliates_is_active ON public.affiliates(is_active);

CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_affiliate_id ON public.affiliate_referrals(affiliate_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_referred_user_id ON public.affiliate_referrals(referred_user_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_status ON public.affiliate_referrals(status);
CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_created_at ON public.affiliate_referrals(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_settlements_period ON public.settlements(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_settlements_status ON public.settlements(status);

-- 创建更新时间触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc', NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为需要的表添加更新时间触发器
CREATE TRIGGER update_split_payment_configs_updated_at
  BEFORE UPDATE ON public.split_payment_configs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_affiliates_updated_at
  BEFORE UPDATE ON public.affiliates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- 插入默认分账配置（平台 100%）
INSERT INTO public.split_payment_configs (name, platform_rate, partner_rate, channel_rate, is_active)
VALUES ('默认配置', 100.00, 0.00, 0.00, true)
ON CONFLICT DO NOTHING;

-- RLS 策略
ALTER TABLE public.split_payment_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.split_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;

-- 分账配置表：管理员可查看和修改
CREATE POLICY "Admins can view split payment configs" ON public.split_payment_configs
  FOR SELECT USING (true); -- 暂时允许所有人查看，生产环境需要限制

CREATE POLICY "Admins can insert split payment configs" ON public.split_payment_configs
  FOR INSERT WITH CHECK (true); -- 暂时允许所有人插入，生产环境需要限制

CREATE POLICY "Admins can update split payment configs" ON public.split_payment_configs
  FOR UPDATE USING (true); -- 暂时允许所有人更新，生产环境需要限制

-- 分账记录表：用户可查看自己的分账记录
CREATE POLICY "Users can view own split payments" ON public.split_payments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.credit_transactions ct
      WHERE ct.id = split_payments.payment_id
      AND ct.user_id = (SELECT auth.uid())
    )
  );

-- 推广者表：用户可查看和管理自己的推广者信息
CREATE POLICY "Users can view own affiliate info" ON public.affiliates
  FOR SELECT USING ((user_id = (SELECT auth.uid())));

CREATE POLICY "Users can insert own affiliate" ON public.affiliates
  FOR INSERT WITH CHECK ((user_id = (SELECT auth.uid())));

CREATE POLICY "Users can update own affiliate" ON public.affiliates
  FOR UPDATE USING ((user_id = (SELECT auth.uid())));

-- 推广记录表：推广者可查看自己的推广记录
CREATE POLICY "Affiliates can view own referrals" ON public.affiliate_referrals
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.affiliates a
      WHERE a.id = affiliate_referrals.affiliate_id
      AND a.user_id = (SELECT auth.uid())
    )
  );

-- 结算记录表：管理员可查看
CREATE POLICY "Admins can view settlements" ON public.settlements
  FOR SELECT USING (true); -- 暂时允许所有人查看，生产环境需要限制

