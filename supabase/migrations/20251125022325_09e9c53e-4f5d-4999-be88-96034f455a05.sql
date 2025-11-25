-- Add average ticket value and discount percentage to business table for ROI calculations
ALTER TABLE public.business 
ADD COLUMN IF NOT EXISTS avg_ticket_value NUMERIC(10,2) NULL,
ADD COLUMN IF NOT EXISTS avg_discount_percent NUMERIC(5,2) NULL;

COMMENT ON COLUMN public.business.avg_ticket_value IS 'Average amount a Youngberry student spends per visit (in £)';
COMMENT ON COLUMN public.business.avg_discount_percent IS 'Typical discount percentage given to Youngberry students';

-- Add indexes for performance on redemption queries
CREATE INDEX IF NOT EXISTS idx_redemption_business_id ON public.redemption(business_id);
CREATE INDEX IF NOT EXISTS idx_redemption_redeemed_at ON public.redemption(redeemed_at);
CREATE INDEX IF NOT EXISTS idx_redemption_student_user_id ON public.redemption(student_user_id);