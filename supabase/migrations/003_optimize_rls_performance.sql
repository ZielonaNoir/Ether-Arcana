-- 性能优化：优化 RLS 策略中的 auth.uid() 调用
-- 将 auth.uid() 替换为 (select auth.uid()) 以提高性能

-- 删除现有策略
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
DROP POLICY IF EXISTS "Users can view own credit transactions" ON public.credit_transactions;
DROP POLICY IF EXISTS "Users can insert own credit transactions" ON public.credit_transactions;
DROP POLICY IF EXISTS "Users can view own chat histories" ON public.chat_histories;
DROP POLICY IF EXISTS "Users can insert own chat histories" ON public.chat_histories;
DROP POLICY IF EXISTS "Users can update own chat histories" ON public.chat_histories;
DROP POLICY IF EXISTS "Users can view own draw histories" ON public.draw_histories;
DROP POLICY IF EXISTS "Users can insert own draw histories" ON public.draw_histories;
DROP POLICY IF EXISTS "Users can view own subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can insert own subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can update own subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can view own subscription credits" ON public.subscription_credits;
DROP POLICY IF EXISTS "Users can insert own subscription credits" ON public.subscription_credits;

-- 重新创建优化后的策略（使用 select auth.uid()）
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT USING ((select auth.uid()) = id);

CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING ((select auth.uid()) = id);

CREATE POLICY "Users can view own credit transactions" ON public.credit_transactions
  FOR SELECT USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own credit transactions" ON public.credit_transactions
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can view own chat histories" ON public.chat_histories
  FOR SELECT USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own chat histories" ON public.chat_histories
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own chat histories" ON public.chat_histories
  FOR UPDATE USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can view own draw histories" ON public.draw_histories
  FOR SELECT USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own draw histories" ON public.draw_histories
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can view own subscriptions" ON public.subscriptions
  FOR SELECT USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own subscriptions" ON public.subscriptions
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own subscriptions" ON public.subscriptions
  FOR UPDATE USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can view own subscription credits" ON public.subscription_credits
  FOR SELECT USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own subscription credits" ON public.subscription_credits
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);

-- 添加 users.subscription_id 索引
CREATE INDEX IF NOT EXISTS idx_users_subscription_id ON public.users(subscription_id);

