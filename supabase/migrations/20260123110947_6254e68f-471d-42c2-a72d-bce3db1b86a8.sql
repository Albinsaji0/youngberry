-- Add performance indexes for merchant_lead table
-- These support the common query patterns in the outreach CRM

-- Index for stage filtering (most common filter)
CREATE INDEX IF NOT EXISTS idx_merchant_lead_stage ON public.merchant_lead(stage);

-- Index for lead_score ordering (default sort order)
CREATE INDEX IF NOT EXISTS idx_merchant_lead_score ON public.merchant_lead(lead_score DESC);

-- Index for overdue follow-up queries (stage + next_follow_up_at)
CREATE INDEX IF NOT EXISTS idx_merchant_lead_follow_up ON public.merchant_lead(next_follow_up_at) 
  WHERE next_follow_up_at IS NOT NULL;

-- Index for assigned admin filtering
CREATE INDEX IF NOT EXISTS idx_merchant_lead_assigned_admin ON public.merchant_lead(assigned_admin_id) 
  WHERE assigned_admin_id IS NOT NULL;

-- Index for postcode area filtering
CREATE INDEX IF NOT EXISTS idx_merchant_lead_postcode ON public.merchant_lead(postcode_area) 
  WHERE postcode_area IS NOT NULL;

-- Index for category filtering  
CREATE INDEX IF NOT EXISTS idx_merchant_lead_category ON public.merchant_lead(category) 
  WHERE category IS NOT NULL;

-- Composite index for common listing query (stage + score + created_at)
CREATE INDEX IF NOT EXISTS idx_merchant_lead_stage_score ON public.merchant_lead(stage, lead_score DESC, created_at DESC);

-- Index for activity lookups by lead
CREATE INDEX IF NOT EXISTS idx_merchant_lead_activity_lead ON public.merchant_lead_activity(lead_id, created_at DESC);

-- Index for onboarding task lookups by lead
CREATE INDEX IF NOT EXISTS idx_merchant_onboarding_task_lead ON public.merchant_onboarding_task(lead_id);

-- GIN index for text search on name, contact_name, email, phone
CREATE INDEX IF NOT EXISTS idx_merchant_lead_search ON public.merchant_lead 
  USING gin(to_tsvector('english', coalesce(name, '') || ' ' || coalesce(contact_name, '') || ' ' || coalesce(email, '') || ' ' || coalesce(phone, '')));