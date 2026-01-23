-- =============================================================================
-- MERCHANT OUTREACH CRM TABLES
-- =============================================================================

-- 1) merchant_lead - Core lead tracking table
CREATE TABLE public.merchant_lead (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NULL,
  postcode_area text NULL,
  contact_name text NULL,
  phone text NULL,
  email text NULL,
  website text NULL,
  instagram text NULL,
  stage text NOT NULL DEFAULT 'to_contact' 
    CHECK (stage IN ('to_contact', 'approached', 'accepted', 'onboarded', 'rejected')),
  assigned_admin_id uuid NULL REFERENCES auth.users(id),
  source text NULL,
  lead_score int NOT NULL DEFAULT 0,
  last_contacted_at timestamptz NULL,
  next_follow_up_at timestamptz NULL,
  rejection_reason text NULL,
  rejection_notes text NULL,
  linked_business_id uuid NULL REFERENCES public.business(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for common queries
CREATE INDEX idx_merchant_lead_stage ON public.merchant_lead(stage);
CREATE INDEX idx_merchant_lead_assigned_admin ON public.merchant_lead(assigned_admin_id);
CREATE INDEX idx_merchant_lead_postcode_area ON public.merchant_lead(postcode_area);
CREATE INDEX idx_merchant_lead_next_follow_up ON public.merchant_lead(next_follow_up_at) WHERE next_follow_up_at IS NOT NULL;
CREATE INDEX idx_merchant_lead_linked_business ON public.merchant_lead(linked_business_id) WHERE linked_business_id IS NOT NULL;

-- 2) merchant_lead_activity - Activity log for leads
CREATE TABLE public.merchant_lead_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.merchant_lead(id) ON DELETE CASCADE,
  activity_type text NOT NULL 
    CHECK (activity_type IN ('note', 'call', 'email', 'meeting', 'visit', 'status_change', 'followup_set')),
  note text NULL,
  metadata jsonb NULL,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_merchant_lead_activity_lead ON public.merchant_lead_activity(lead_id);
CREATE INDEX idx_merchant_lead_activity_created_at ON public.merchant_lead_activity(created_at DESC);

-- 3) merchant_onboarding_task - Onboarding checklist for accepted leads
CREATE TABLE public.merchant_onboarding_task (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.merchant_lead(id) ON DELETE CASCADE,
  task_key text NOT NULL,
  label text NOT NULL,
  is_completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz NULL,
  completed_by uuid NULL REFERENCES auth.users(id),
  note text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(lead_id, task_key)
);

CREATE INDEX idx_merchant_onboarding_task_lead ON public.merchant_onboarding_task(lead_id);

-- =============================================================================
-- TRIGGERS
-- =============================================================================

-- Auto-update updated_at on merchant_lead
CREATE OR REPLACE FUNCTION public.update_merchant_lead_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_merchant_lead_updated_at
BEFORE UPDATE ON public.merchant_lead
FOR EACH ROW
EXECUTE FUNCTION public.update_merchant_lead_updated_at();

-- Auto-create default onboarding tasks when stage changes to 'accepted'
CREATE OR REPLACE FUNCTION public.create_default_onboarding_tasks()
RETURNS TRIGGER AS $$
BEGIN
  -- Only trigger when stage changes TO 'accepted'
  IF (TG_OP = 'UPDATE' AND OLD.stage IS DISTINCT FROM 'accepted' AND NEW.stage = 'accepted')
     OR (TG_OP = 'INSERT' AND NEW.stage = 'accepted') THEN
    
    -- Upsert default onboarding tasks
    INSERT INTO public.merchant_onboarding_task (lead_id, task_key, label)
    VALUES 
      (NEW.id, 'confirm_decision_maker', 'Confirm decision maker'),
      (NEW.id, 'gather_address', 'Gather business address'),
      (NEW.id, 'agree_discount', 'Agree discount terms'),
      (NEW.id, 'collect_assets', 'Collect logo & images'),
      (NEW.id, 'create_owner_account', 'Create owner account'),
      (NEW.id, 'create_first_deal', 'Create first deal'),
      (NEW.id, 'qr_training_done', 'QR code training completed')
    ON CONFLICT (lead_id, task_key) DO NOTHING;
    
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_create_onboarding_tasks
AFTER INSERT OR UPDATE OF stage ON public.merchant_lead
FOR EACH ROW
EXECUTE FUNCTION public.create_default_onboarding_tasks();

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================

ALTER TABLE public.merchant_lead ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_lead_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_onboarding_task ENABLE ROW LEVEL SECURITY;

-- merchant_lead policies (admin only)
CREATE POLICY "Admins can manage all leads"
ON public.merchant_lead
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- merchant_lead_activity policies (admin only)
CREATE POLICY "Admins can manage all lead activities"
ON public.merchant_lead_activity
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- merchant_onboarding_task policies (admin only)
CREATE POLICY "Admins can manage all onboarding tasks"
ON public.merchant_onboarding_task
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));