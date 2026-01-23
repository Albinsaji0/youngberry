-- =============================================================================
-- DROP EXISTING POLICIES (from previous migration)
-- =============================================================================
DROP POLICY IF EXISTS "Admins can manage all leads" ON public.merchant_lead;
DROP POLICY IF EXISTS "Admins can manage all lead activities" ON public.merchant_lead_activity;
DROP POLICY IF EXISTS "Admins can manage all onboarding tasks" ON public.merchant_onboarding_task;

-- =============================================================================
-- RLS POLICIES - Admin only access via user_roles table
-- =============================================================================

-- merchant_lead policies
CREATE POLICY "Admins can select leads"
ON public.merchant_lead FOR SELECT
USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can insert leads"
ON public.merchant_lead FOR INSERT
WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can update leads"
ON public.merchant_lead FOR UPDATE
USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can delete leads"
ON public.merchant_lead FOR DELETE
USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- merchant_lead_activity policies
CREATE POLICY "Admins can select lead activities"
ON public.merchant_lead_activity FOR SELECT
USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can insert lead activities"
ON public.merchant_lead_activity FOR INSERT
WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can update lead activities"
ON public.merchant_lead_activity FOR UPDATE
USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can delete lead activities"
ON public.merchant_lead_activity FOR DELETE
USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- merchant_onboarding_task policies
CREATE POLICY "Admins can select onboarding tasks"
ON public.merchant_onboarding_task FOR SELECT
USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can insert onboarding tasks"
ON public.merchant_onboarding_task FOR INSERT
WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can update onboarding tasks"
ON public.merchant_onboarding_task FOR UPDATE
USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can delete onboarding tasks"
ON public.merchant_onboarding_task FOR DELETE
USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- =============================================================================
-- ADDITIONAL INDEXES (some may already exist, using IF NOT EXISTS pattern)
-- =============================================================================

-- Composite index for activity queries
CREATE INDEX IF NOT EXISTS idx_merchant_lead_activity_lead_created 
ON public.merchant_lead_activity(lead_id, created_at DESC);

-- Composite index for onboarding task queries
CREATE INDEX IF NOT EXISTS idx_merchant_onboarding_task_lead_completed 
ON public.merchant_onboarding_task(lead_id, is_completed);