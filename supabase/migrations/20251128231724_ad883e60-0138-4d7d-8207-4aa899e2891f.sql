-- Create deletion_request table for GDPR compliance
CREATE TABLE IF NOT EXISTS public.deletion_request (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  role TEXT NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  processed_at TIMESTAMP WITH TIME ZONE,
  processed_by UUID
);

-- Enable RLS
ALTER TABLE public.deletion_request ENABLE ROW LEVEL SECURITY;

-- Users can insert their own deletion requests
CREATE POLICY "Users can insert their own deletion requests"
ON public.deletion_request
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can view their own deletion requests
CREATE POLICY "Users can view their own deletion requests"
ON public.deletion_request
FOR SELECT
USING (auth.uid() = user_id);

-- Admins can view all deletion requests
CREATE POLICY "Admins can view all deletion requests"
ON public.deletion_request
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

-- Admins can update deletion requests
CREATE POLICY "Admins can update deletion requests"
ON public.deletion_request
FOR UPDATE
USING (has_role(auth.uid(), 'admin'));

-- Add indexes for common queries
CREATE INDEX IF NOT EXISTS idx_deletion_request_user_id ON public.deletion_request(user_id);
CREATE INDEX IF NOT EXISTS idx_deletion_request_status ON public.deletion_request(status);
CREATE INDEX IF NOT EXISTS idx_deletion_request_created_at ON public.deletion_request(created_at DESC);

-- Add performance indexes for existing tables
CREATE INDEX IF NOT EXISTS idx_event_log_user_id ON public.event_log(user_id);
CREATE INDEX IF NOT EXISTS idx_event_log_event_type ON public.event_log(event_type);
CREATE INDEX IF NOT EXISTS idx_event_log_created_at ON public.event_log(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_deal_report_status ON public.deal_report(status);
CREATE INDEX IF NOT EXISTS idx_deal_report_created_at ON public.deal_report(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_support_request_status ON public.support_request(status);
CREATE INDEX IF NOT EXISTS idx_support_request_created_at ON public.support_request(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_business_postcode_area ON public.business(postcode_area);
CREATE INDEX IF NOT EXISTS idx_business_category ON public.business(category);
CREATE INDEX IF NOT EXISTS idx_business_is_suspended ON public.business(is_suspended);

CREATE INDEX IF NOT EXISTS idx_deal_category ON public.deal(category);
CREATE INDEX IF NOT EXISTS idx_deal_status ON public.deal(status);
CREATE INDEX IF NOT EXISTS idx_deal_state ON public.deal(state);
CREATE INDEX IF NOT EXISTS idx_deal_business_id ON public.deal(business_id);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_is_suspended ON public.profiles(is_suspended);

-- Add comments for future production hardening
COMMENT ON TABLE public.deletion_request IS 'GDPR compliance: User account deletion requests. TODO: Implement automated processing and data anonymization in production.';
COMMENT ON TABLE public.event_log IS 'User activity tracking. TODO: Add retention policy and consider partitioning for production scale.';

-- TODO: Production security hardening
-- 1. Enable email verification: Update auth settings to require confirmed emails
-- 2. Add rate limiting on auth endpoints (implement via edge functions or external service)
-- 3. Add rate limiting on redemptions (max N per user per hour)
-- 4. Add rate limiting on report submissions (max N per user per day)
-- 5. Review and tighten RLS policies before production launch
-- 6. Implement session timeout and refresh token rotation
-- 7. Add IP-based rate limiting for signup/login attempts