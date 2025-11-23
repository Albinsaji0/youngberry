-- Add postcode prefix to business table for simple location filtering
ALTER TABLE public.business ADD COLUMN postcode_prefix text;

-- Create redemptions table to track deal usage
CREATE TABLE public.redemption (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id uuid NOT NULL REFERENCES public.deal(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL,
  business_id uuid NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  redeemed_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on redemptions
ALTER TABLE public.redemption ENABLE ROW LEVEL SECURITY;

-- Anyone can view redemptions (for counts)
CREATE POLICY "Anyone can view redemptions"
ON public.redemption
FOR SELECT
USING (true);

-- Students can create redemptions
CREATE POLICY "Students can create redemptions"
ON public.redemption
FOR INSERT
WITH CHECK (auth.uid() = student_user_id);

-- Business owners can view their redemptions
CREATE POLICY "Business owners can view their redemptions"
ON public.redemption
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.business
    WHERE business.id = redemption.business_id
    AND business.owner_user_id = auth.uid()
  )
);

-- Admins can manage all redemptions
CREATE POLICY "Admins can manage all redemptions"
ON public.redemption
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));