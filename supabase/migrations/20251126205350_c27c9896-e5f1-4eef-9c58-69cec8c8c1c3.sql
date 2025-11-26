-- Add deal_state enum
CREATE TYPE deal_state AS ENUM ('draft', 'scheduled', 'active', 'paused', 'expired');

-- Update deal table with new fields and state
ALTER TABLE public.deal
ADD COLUMN IF NOT EXISTS state deal_state DEFAULT 'active',
ADD COLUMN IF NOT EXISTS max_total_redemptions integer,
ADD COLUMN IF NOT EXISTS discount_type text CHECK (discount_type IN ('percent', 'fixed'));

-- Create support_request table
CREATE TABLE IF NOT EXISTS public.support_request (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.support_request ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Business owners can insert their support requests"
ON public.support_request
FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM public.business
  WHERE business.id = support_request.business_id
  AND business.owner_user_id = auth.uid()
));

CREATE POLICY "Business owners can view their support requests"
ON public.support_request
FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.business
  WHERE business.id = support_request.business_id
  AND business.owner_user_id = auth.uid()
));

CREATE POLICY "Admins can view all support requests"
ON public.support_request
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update support requests"
ON public.support_request
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create announcement table
CREATE TABLE IF NOT EXISTS public.announcement (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  audience text NOT NULL CHECK (audience IN ('student', 'business', 'all')),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.announcement ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage announcements"
ON public.announcement
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Business owners can view business announcements"
ON public.announcement
FOR SELECT
USING (audience IN ('business', 'all'));

CREATE POLICY "Students can view student announcements"
ON public.announcement
FOR SELECT
USING (audience IN ('student', 'all'));

-- Add trigger for support_request updated_at
CREATE TRIGGER update_support_request_updated_at
BEFORE UPDATE ON public.support_request
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_support_request_business_id ON public.support_request(business_id);
CREATE INDEX IF NOT EXISTS idx_support_request_status ON public.support_request(status);
CREATE INDEX IF NOT EXISTS idx_announcement_audience ON public.announcement(audience);
CREATE INDEX IF NOT EXISTS idx_deal_state ON public.deal(state);