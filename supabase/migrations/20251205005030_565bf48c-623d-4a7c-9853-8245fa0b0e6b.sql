-- Add student-only savings tracking columns to redemption table
ALTER TABLE public.redemption
ADD COLUMN IF NOT EXISTS student_bill_amount numeric NULL,
ADD COLUMN IF NOT EXISTS student_discount_amount numeric NULL;

-- Add original_price and discount_price columns to deal table for price-type deals
ALTER TABLE public.deal
ADD COLUMN IF NOT EXISTS original_price numeric NULL,
ADD COLUMN IF NOT EXISTS discount_price numeric NULL;

-- Add comments for clarity
COMMENT ON COLUMN public.redemption.student_bill_amount IS 'Student-entered bill amount for savings tracking (student-only, not shown to businesses)';
COMMENT ON COLUMN public.redemption.student_discount_amount IS 'Calculated savings amount for this redemption (student-only, not shown to businesses)';
COMMENT ON COLUMN public.deal.original_price IS 'Original price before discount (for price-type deals)';
COMMENT ON COLUMN public.deal.discount_price IS 'Discounted price student pays (for price-type deals)';