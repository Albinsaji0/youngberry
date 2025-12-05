-- Add merchant-only financial columns to redemption table
ALTER TABLE public.redemption
ADD COLUMN IF NOT EXISTS merchant_bill_amount numeric NULL,
ADD COLUMN IF NOT EXISTS merchant_discount_amount numeric NULL;

-- Add comments for clarity
COMMENT ON COLUMN public.redemption.merchant_bill_amount IS 'Merchant-entered bill amount for ROI tracking (merchant-only, not shown to students)';
COMMENT ON COLUMN public.redemption.merchant_discount_amount IS 'Merchant-entered discount amount for ROI tracking (merchant-only, not shown to students)';

-- Create deal_merchant_roi table for aggregate ROI tracking
CREATE TABLE public.deal_merchant_roi (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES public.deal(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  period text NOT NULL DEFAULT 'all_time', -- 'all_time', 'monthly', or specific month like '2025-01'
  bill_total numeric NULL,
  discount_total numeric NULL,
  original_total numeric NULL,
  notes text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(deal_id, period)
);

-- Enable RLS
ALTER TABLE public.deal_merchant_roi ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Business owners can manage their ROI data"
ON public.deal_merchant_roi
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.business
    WHERE business.id = deal_merchant_roi.business_id
    AND business.owner_user_id = auth.uid()
  )
);

CREATE POLICY "Admins can manage all ROI data"
ON public.deal_merchant_roi
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create updated_at trigger for deal_merchant_roi
CREATE TRIGGER update_deal_merchant_roi_updated_at
BEFORE UPDATE ON public.deal_merchant_roi
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();