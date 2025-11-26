-- Add time window and discount fields to deal table
ALTER TABLE public.deal
ADD COLUMN IF NOT EXISTS days_of_week integer[] NULL,
ADD COLUMN IF NOT EXISTS start_time time NULL,
ADD COLUMN IF NOT EXISTS end_time time NULL,
ADD COLUMN IF NOT EXISTS discount_percent numeric NULL,
ADD COLUMN IF NOT EXISTS discount_amount numeric NULL;

COMMENT ON COLUMN public.deal.days_of_week IS 'Days of week when deal is valid (0=Monday, 6=Sunday)';
COMMENT ON COLUMN public.deal.start_time IS 'Time of day when deal becomes valid';
COMMENT ON COLUMN public.deal.end_time IS 'Time of day when deal expires';
COMMENT ON COLUMN public.deal.discount_percent IS 'Percentage discount for this specific deal';
COMMENT ON COLUMN public.deal.discount_amount IS 'Fixed amount discount for this specific deal';