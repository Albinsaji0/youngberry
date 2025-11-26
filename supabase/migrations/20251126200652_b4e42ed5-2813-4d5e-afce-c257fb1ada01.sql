-- Add average_order_value to deal table for better ROI calculations
ALTER TABLE public.deal 
ADD COLUMN average_order_value numeric DEFAULT 10.00;

COMMENT ON COLUMN public.deal.average_order_value IS 'Expected average order value per redemption, used for revenue calculations';